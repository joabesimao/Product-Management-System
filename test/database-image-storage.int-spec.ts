import { PrismaService } from '../src/infra/db/prisma/prisma-service';
import { DatabaseImageStorage } from '../src/modules/products/infra/database-image-storage';

const prisma = new PrismaService();
const sut = new DatabaseImageStorage(prisma);

const files = (key: string) =>
  [400, 1200].map((width) => ({
    name: `${key}-${width}.webp`,
    content: Buffer.from(`${key}-${width}`),
  }));

describe('DatabaseImageStorage', () => {
  beforeEach(() => prisma.imageFile.deleteMany());

  afterAll(async () => {
    await prisma.imageFile.deleteMany();
    await prisma.$disconnect();
  });

  it('saves and reads the files', async () => {
    await sut.save(files('a'));

    await expect(sut.read('a-400.webp')).resolves.toEqual(Buffer.from('a-400'));
  });

  it('returns null for a missing file', async () => {
    await expect(sut.read('a-400.webp')).resolves.toBeNull();
  });

  it('does not overwrite an existing file', async () => {
    await sut.save(files('a'));

    await expect(sut.save(files('a'))).rejects.toMatchObject({ code: 'P2002' });
  });

  it('deletes both sizes of the keys, ignoring missing files', async () => {
    await sut.save([...files('a'), ...files('b')]);

    await sut.delete(['a', 'missing']);

    const names = await prisma.imageFile.findMany({
      select: { name: true },
      orderBy: { name: 'asc' },
    });
    expect(names).toEqual([{ name: 'b-1200.webp' }, { name: 'b-400.webp' }]);
  });
});
