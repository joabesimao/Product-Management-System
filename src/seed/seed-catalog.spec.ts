import { createProductSchema } from '../modules/products/http/product.schema';
import { MAX_PRODUCT_IMAGES } from '../modules/products/domain/product-image';
import { catalog, type SeedProduct } from './catalog';
import { photoUrls, seedCatalog } from './seed-catalog';

const makeProduct = (name: string): SeedProduct => ({
  name,
  description: 'any_description',
  price: 10,
  stock: 1,
  category: 'any_category',
  photos: { folder: `any/${name}`, count: 2 },
});

const makeTarget = (existing: string[] = []) => ({
  existingNames: jest.fn().mockResolvedValue(new Set(existing)),
  addProduct: jest.fn().mockResolvedValue({ id: 7 }),
  addPhoto: jest.fn().mockResolvedValue(undefined),
  deleteProduct: jest.fn().mockResolvedValue(undefined),
});

const download = jest.fn((url: string) => Promise.resolve(Buffer.from(url)));

describe('seedCatalog', () => {
  beforeEach(() => download.mockClear());

  it('adds each missing product with its photos in order', async () => {
    const target = makeTarget();
    const product = makeProduct('one');

    const result = await seedCatalog([product], target, download);

    expect(result).toEqual({ added: 1, skipped: 0 });
    expect(target.addProduct).toHaveBeenCalledWith({
      name: 'one',
      description: 'any_description',
      price: 10,
      stock: 1,
      category: 'any_category',
      status: true,
    });
    expect(target.addPhoto.mock.calls).toEqual(
      photoUrls(product).map((url) => [7, Buffer.from(url)]),
    );
  });

  it('skips products that already exist', async () => {
    const target = makeTarget(['one']);

    const result = await seedCatalog(
      [makeProduct('one'), makeProduct('two')],
      target,
      download,
    );

    expect(result).toEqual({ added: 1, skipped: 1 });
    expect(target.addProduct).toHaveBeenCalledTimes(1);
    expect(download).toHaveBeenCalledTimes(2);
  });

  it('does not add the product when a download fails', async () => {
    const target = makeTarget();
    download.mockRejectedValueOnce(new Error('offline'));

    await expect(
      seedCatalog([makeProduct('one')], target, download),
    ).rejects.toThrow('offline');
    expect(target.addProduct).not.toHaveBeenCalled();
  });

  it('removes the product when a photo cannot be saved', async () => {
    const target = makeTarget();
    target.addPhoto.mockRejectedValue(new Error('disk full'));

    await expect(
      seedCatalog([makeProduct('one')], target, download),
    ).rejects.toThrow('disk full');
    expect(target.deleteProduct).toHaveBeenCalledWith(7);
  });
});

describe('catalog', () => {
  it('has unique names', () => {
    expect(new Set(catalog.map(({ name }) => name)).size).toBe(catalog.length);
  });

  it.each(catalog)('$name follows the api rules', ({ photos, ...product }) => {
    expect(
      createProductSchema.safeParse({ ...product, status: true }).success,
    ).toBe(true);
    expect(photos.count).toBeGreaterThan(0);
    expect(photos.count).toBeLessThanOrEqual(MAX_PRODUCT_IMAGES);
  });
});
