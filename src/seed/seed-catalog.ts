import type { ProductModel } from '../modules/products/domain/product';
import type { SeedProduct } from './catalog';

const PHOTOS_URL = 'https://cdn.dummyjson.com/product-images';
const DOWNLOAD_TIMEOUT = 20_000;

export interface SeedTarget {
  existingNames(): Promise<Set<string>>;
  addProduct(product: ProductModel): Promise<{ id: number }>;
  addPhoto(productId: number, content: Buffer): Promise<unknown>;
  deleteProduct(id: number): Promise<unknown>;
}

export const photoUrls = ({ photos }: SeedProduct): string[] =>
  Array.from(
    { length: photos.count },
    (_, index) => `${PHOTOS_URL}/${photos.folder}/${index + 1}.webp`,
  );

export const downloadPhoto = async (url: string): Promise<Buffer> => {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT),
  }).catch((error: unknown) => {
    throw new Error(`Could not download ${url}`, { cause: error });
  });
  if (!response.ok) {
    throw new Error(`Could not download ${url}: HTTP ${response.status}`);
  }
  return Buffer.from(await response.arrayBuffer());
};

export const seedCatalog = async (
  products: SeedProduct[],
  target: SeedTarget,
  download = downloadPhoto,
): Promise<{ added: number; skipped: number }> => {
  const existing = await target.existingNames();
  const missing = products.filter(({ name }) => !existing.has(name));

  for (const product of missing) {
    // Downloading first keeps a network failure from leaving a product without
    // photos, which the next run would skip.
    const files = await Promise.all(photoUrls(product).map(download));
    const { name, description, price, stock, category } = product;
    const { id } = await target.addProduct({
      name,
      description,
      price,
      stock,
      category,
      status: true,
    });
    try {
      for (const file of files) {
        await target.addPhoto(id, file);
      }
    } catch (error) {
      await target.deleteProduct(id);
      throw error;
    }
  }

  return {
    added: missing.length,
    skipped: products.length - missing.length,
  };
};
