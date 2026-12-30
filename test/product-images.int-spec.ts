import { ChildProcess, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { AddressInfo, createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import sharp from 'sharp';
import request from 'supertest';
import { PrismaService } from '../src/infra/db/prisma/prisma-service';
import type { Cart } from '../src/modules/cart/domain/cart';
import type {
  Product,
  ProductPage,
} from '../src/modules/products/domain/product';
import type { ProductImage } from '../src/modules/products/domain/product-image';
import { Role } from '../src/shared/constants/role';

const MAX_BYTES = 5 * 1024 * 1024;
const PASSWORD = 'secret123';

const prisma = new PrismaService();

let server: ChildProcess;
let baseUrl: string;
let imagesDir: string;
let serverLog = '';
let admin: { Authorization: string };
let customer: { Authorization: string };
let photo: Buffer;

const http = () => request(baseUrl);

const freePort = async () => {
  const probe = createServer().listen(0);
  await once(probe, 'listening');
  const { port } = probe.address() as AddressInfo;
  probe.close();
  return port;
};

const startServer = async () => {
  const port = await freePort();
  baseUrl = `http://127.0.0.1:${port}`;
  server = spawn(
    process.execPath,
    ['-r', 'ts-node/register/transpile-only', 'src/main.ts'],
    {
      env: {
        ...process.env,
        NODE_ENV: 'test',
        PORT: String(port),
        TRUST_PROXY: '0',
        IMAGES_DIR: imagesDir,
        JWT_SECRET: 'integration-test-secret-with-32-characters',
      },
    },
  );
  for (const stream of [server.stdout, server.stderr]) {
    stream?.on('data', (chunk: Buffer) => (serverLog += chunk.toString()));
  }

  for (let attempt = 0; attempt < 300 && server.exitCode === null; attempt++) {
    const ready = await fetch(`${baseUrl}/products/categories`).then(
      ({ ok }) => ok,
      () => false,
    );
    if (ready) return;
    await sleep(100);
  }
  throw new Error(`The application did not start:\n${serverLog}`);
};

const assertTestDatabase = async () => {
  const [{ name }] = await prisma.$queryRaw<{ name: string }[]>`
    SELECT current_database() AS name`;
  if (!name.endsWith('_test')) {
    throw new Error(
      'Refusing to erase a database that does not end with _test',
    );
  }
};

const signIn = async (email: string, role: Role) => {
  await http()
    .post('/auth/signup')
    .send({ name: 'Person', email, password: PASSWORD })
    .expect(201);
  await prisma.account.update({ where: { email }, data: { role } });
  const response = await http()
    .post('/auth/login')
    .send({ email, password: PASSWORD })
    .expect(200);
  const { accessToken } = response.body as { accessToken: string };
  return { Authorization: `Bearer ${accessToken}` };
};

const createProduct = () =>
  prisma.product.create({
    data: {
      name: 'Product',
      description: 'A generic product',
      price: 10,
      stock: 5,
      category: 'Geral',
      status: true,
    },
  });

const upload = (productId: number, content = photo) =>
  http()
    .post(`/products/${productId}/images`)
    .set(admin)
    .attach('file', content, 'photo.jpg');

const addImage = async (productId: number) =>
  (await upload(productId).expect(201)).body as ProductImage;

const imagesOf = async (productId: number) =>
  (
    (await http().get(`/admin/products/${productId}`).set(admin).expect(200))
      .body as Product
  ).images;

const storedFiles = async () => (await readdir(imagesDir)).sort();

const filesOf = (...images: ProductImage[]) =>
  images
    .flatMap(({ thumb, full }) => [thumb, full])
    .map((path) => path.replace('/images/', ''))
    .sort();

describe('Product images over HTTP', () => {
  beforeAll(async () => {
    await prisma.$connect();
    await assertTestDatabase();
    imagesDir = await mkdtemp(join(tmpdir(), 'emarket-images-'));
    photo = await sharp({
      create: { width: 1600, height: 800, channels: 3, background: '#c00' },
    })
      .jpeg()
      .withExif({ IFD3: { GPSLatitudeRef: 'N' } })
      .withMetadata({ orientation: 6 })
      .toBuffer();
    await startServer();
  }, 60_000);

  beforeEach(async () => {
    await assertTestDatabase();
    await prisma.$executeRaw`
      TRUNCATE "Payment", "OrderItem", "Order", "CartItem", "ProductImage", "Product",
        "Account", "RevokedToken"
      RESTART IDENTITY`;
    for (const file of await readdir(imagesDir)) {
      await rm(join(imagesDir, file));
    }
    admin = await signIn('admin@example.com', Role.ADMIN);
    customer = await signIn('customer@example.com', Role.CUSTOMER);
  });

  afterAll(async () => {
    if (server && server.exitCode === null) {
      server.kill();
      await once(server, 'exit');
    }
    await prisma.$disconnect();
    if (imagesDir) await rm(imagesDir, { recursive: true, force: true });
  });

  test('Should store both sizes without EXIF and serve them publicly', async () => {
    const { id } = await createProduct();

    const image = await addImage(id);

    expect(await storedFiles()).toEqual(filesOf(image));
    for (const [path, width, height] of [
      [image.thumb, 400, 800],
      [image.full, 800, 1600],
    ] as const) {
      const response = await http()
        .get(path)
        .expect(200)
        .expect('Content-Type', 'image/webp')
        .expect('Cache-Control', 'public, max-age=31536000, immutable')
        .expect('X-Content-Type-Options', 'nosniff');
      const metadata = await sharp(response.body as Buffer).metadata();

      expect(metadata).toMatchObject({ format: 'webp', width, height });
      expect(metadata.exif).toBeUndefined();
      expect(metadata.xmp).toBeUndefined();
      expect(metadata.orientation).toBeUndefined();
    }
  });

  test('Should show the images in order and the first as the cart cover', async () => {
    const { id } = await createProduct();
    const first = await addImage(id);
    const second = await addImage(id);
    await http()
      .put(`/cart/items/${id}`)
      .set(customer)
      .send({ quantity: 1 })
      .expect(200);
    const coverOfCart = async () =>
      ((await http().get('/cart').set(customer).expect(200)).body as Cart)
        .items[0].image;

    const detail = await http().get(`/products/${id}`).expect(200);
    const page = await http().get('/products').expect(200);

    expect((detail.body as Product).images).toEqual([first, second]);
    expect((page.body as ProductPage).items[0].images).toEqual([first, second]);
    expect(await coverOfCart()).toEqual(first);

    const reordered = await http()
      .put(`/products/${id}/images/order`)
      .set(admin)
      .send({ imageIds: [second.id, first.id] })
      .expect(200);

    expect(reordered.body).toEqual([second, first]);
    expect(await imagesOf(id)).toEqual([second, first]);
    expect(await coverOfCart()).toEqual(second);
  });

  test('Should answer 409 to an order that does not list every image once', async () => {
    const { id } = await createProduct();
    const first = await addImage(id);
    const second = await addImage(id);

    for (const imageIds of [
      [first.id],
      [first.id, first.id],
      [first.id, second.id, 999],
    ]) {
      await http()
        .put(`/products/${id}/images/order`)
        .set(admin)
        .send({ imageIds })
        .expect(409);
    }
    expect(await imagesOf(id)).toEqual([first, second]);
  });

  test('Should keep at most 5 images with simultaneous uploads', async () => {
    const { id } = await createProduct();

    const responses = await Promise.all(
      Array.from({ length: 8 }, () => upload(id)),
    );

    expect(responses.map(({ status }) => status).sort()).toEqual([
      201, 201, 201, 201, 201, 409, 409, 409,
    ]);
    const images = await imagesOf(id);
    expect(images).toHaveLength(5);
    expect(await storedFiles()).toEqual(filesOf(...images));
  });

  test('Should reject invalid uploads leaving no files', async () => {
    const { id } = await createProduct();

    const fake = await upload(id, Buffer.from('not an image')).expect(400);
    expect(fake.body).toMatchObject({
      error: 'ValidationError',
      errors: ['file: File must be a valid JPEG, PNG or WebP image'],
    });
    await http().post(`/products/${id}/images`).set(admin).expect(400);
    await upload(id, Buffer.alloc(MAX_BYTES + 1)).expect(413);
    await upload(999).expect(404);

    expect(await storedFiles()).toEqual([]);
    expect(await prisma.productImage.count()).toBe(0);
  });

  test('Should accept images for an inactive product', async () => {
    const { id } = await createProduct();
    await prisma.product.update({ where: { id }, data: { status: false } });

    await upload(id).expect(201);
  });

  test('Should allow only admins to change images', async () => {
    const { id } = await createProduct();
    const image = await addImage(id);
    const path = `/products/${id}/images`;

    await http().post(path).attach('file', photo, 'a.jpg').expect(401);
    await http()
      .post(path)
      .set(customer)
      .attach('file', photo, 'a.jpg')
      .expect(403);
    await http()
      .put(`${path}/order`)
      .send({ imageIds: [image.id] })
      .expect(401);
    await http()
      .put(`${path}/order`)
      .set(customer)
      .send({ imageIds: [image.id] })
      .expect(403);
    await http().delete(`${path}/${image.id}`).expect(401);
    await http().delete(`${path}/${image.id}`).set(customer).expect(403);

    expect(await storedFiles()).toEqual(filesOf(image));
  });

  test('Should delete an image and its files', async () => {
    const { id } = await createProduct();
    const other = await createProduct();
    const removed = await addImage(id);
    const kept = await addImage(id);

    await http()
      .delete(`/products/${other.id}/images/${removed.id}`)
      .set(admin)
      .expect(404);
    await http()
      .delete(`/products/${id}/images/${removed.id}`)
      .set(admin)
      .expect(204);
    await http()
      .delete(`/products/${id}/images/${removed.id}`)
      .set(admin)
      .expect(404);

    expect(await imagesOf(id)).toEqual([kept]);
    expect(await storedFiles()).toEqual(filesOf(kept));
    await http().get(removed.thumb).expect(404);
  });

  test('Should delete the files together with the product', async () => {
    const { id } = await createProduct();
    const other = await createProduct();
    await addImage(id);
    await addImage(id);
    const kept = await addImage(other.id);

    await http().delete(`/products/${id}`).set(admin).expect(204);

    expect(await storedFiles()).toEqual(filesOf(kept));
    await http().delete(`/products/${id}`).set(admin).expect(404);
  });
});
