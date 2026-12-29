import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../infra/db/prisma/prisma-service';
import { TRANSACTION_OPTIONS } from '../../../infra/db/prisma/transaction-options';
import { ImageLimitError } from '../../../shared/errors/image-limit-error';
import { InvalidImageOrderError } from '../../../shared/errors/invalid-image-order-error';
import { NotFoundError } from '../../../shared/errors/not-found-error';
import { MAX_PRODUCT_IMAGES, StoredImage } from '../domain/product-image';
import { ProductImageRepository } from '../domain/product-image.repository';
import { STORED_IMAGES } from '../../../infra/db/prisma/stored-images';

const isRecordNotFound = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === 'P2025';

const lockProduct = async (
  tx: Prisma.TransactionClient,
  productId: number,
): Promise<void> => {
  const rows = await tx.$queryRaw<
    { id: number }[]
  >`SELECT "id" FROM "Product" WHERE "id" = ${productId} FOR NO KEY UPDATE`;
  if (!rows.length) throw new NotFoundError('Product');
};

const isSameSet = (images: StoredImage[], imageIds: number[]): boolean => {
  const requested = new Set(imageIds);
  return (
    requested.size === imageIds.length &&
    requested.size === images.length &&
    images.every(({ id }) => requested.has(id))
  );
};

@Injectable()
export class PrismaProductImageRepository implements ProductImageRepository {
  constructor(private readonly prisma: PrismaService) {}

  add(productId: number, fileKey: string): Promise<StoredImage> {
    return this.prisma.$transaction(async (tx) => {
      await lockProduct(tx, productId);
      const { _count, _max } = await tx.productImage.aggregate({
        where: { productId },
        _count: true,
        _max: { position: true },
      });
      if (_count >= MAX_PRODUCT_IMAGES) throw new ImageLimitError();
      return tx.productImage.create({
        data: { productId, fileKey, position: (_max.position ?? -1) + 1 },
        select: STORED_IMAGES.select,
      });
    }, TRANSACTION_OPTIONS);
  }

  reorder(productId: number, imageIds: number[]): Promise<StoredImage[]> {
    return this.prisma.$transaction(async (tx) => {
      await lockProduct(tx, productId);
      const images = await tx.productImage.findMany({
        where: { productId },
        ...STORED_IMAGES,
      });
      if (!isSameSet(images, imageIds)) throw new InvalidImageOrderError();
      for (const [position, id] of imageIds.entries()) {
        await tx.productImage.update({
          where: { id, productId },
          data: { position },
          select: { id: true },
        });
      }
      const byId = new Map(images.map((image) => [image.id, image]));
      return imageIds.map((id) => byId.get(id)!);
    }, TRANSACTION_OPTIONS);
  }

  async remove(
    productId: number,
    imageId: number,
  ): Promise<StoredImage | null> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        await lockProduct(tx, productId);
        return tx.productImage.delete({
          where: { id: imageId, productId },
          select: STORED_IMAGES.select,
        });
      }, TRANSACTION_OPTIONS);
    } catch (error) {
      if (error instanceof NotFoundError || isRecordNotFound(error)) {
        return null;
      }
      throw error;
    }
  }
}
