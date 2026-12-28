import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../infra/db/prisma/prisma-service';
import { ImageLimitError } from '../../../shared/errors/image-limit-error';
import { InvalidImageOrderError } from '../../../shared/errors/invalid-image-order-error';
import { NotFoundError } from '../../../shared/errors/not-found-error';
import { PrismaProductImageRepository } from './prisma-product-image.repository';

const images = [
  { id: 1, fileKey: 'first_key' },
  { id: 2, fileKey: 'second_key' },
];

const makeSut = () => {
  const tx = {
    $queryRaw: jest.fn().mockResolvedValue([{ id: 1 }]),
    productImage: {
      aggregate: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn().mockResolvedValue(images),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };
  const prisma = {
    $transaction: jest.fn((run: (client: typeof tx) => unknown) => run(tx)),
  };
  const sut = new PrismaProductImageRepository(
    prisma as unknown as PrismaService,
  );
  return { sut, tx };
};

describe('PrismaProductImageRepository', () => {
  describe('add', () => {
    it.each([
      [0, null, 0],
      [4, 9, 10],
    ])(
      'appends after %d images (last position %s)',
      async (count, last, position) => {
        const { sut, tx } = makeSut();
        tx.productImage.aggregate.mockResolvedValueOnce({
          _count: count,
          _max: { position: last },
        });
        tx.productImage.create.mockResolvedValueOnce(images[0]);

        await expect(sut.add(1, 'first_key')).resolves.toEqual(images[0]);
        expect(tx.productImage.create).toHaveBeenCalledWith({
          data: { productId: 1, fileKey: 'first_key', position },
          select: { id: true, fileKey: true },
        });
      },
    );

    it('rejects an image above the limit', async () => {
      const { sut, tx } = makeSut();
      tx.productImage.aggregate.mockResolvedValueOnce({
        _count: 5,
        _max: { position: 4 },
      });

      await expect(sut.add(1, 'any_key')).rejects.toThrow(ImageLimitError);
      expect(tx.productImage.create).not.toHaveBeenCalled();
    });

    it('rejects a product that does not exist', async () => {
      const { sut, tx } = makeSut();
      tx.$queryRaw.mockResolvedValueOnce([]);

      await expect(sut.add(1, 'any_key')).rejects.toThrow(NotFoundError);
      expect(tx.productImage.create).not.toHaveBeenCalled();
    });
  });

  describe('reorder', () => {
    it('saves the positions and returns the images in the new order', async () => {
      const { sut, tx } = makeSut();

      await expect(sut.reorder(1, [2, 1])).resolves.toEqual([
        images[1],
        images[0],
      ]);
      expect(tx.productImage.update.mock.calls).toEqual([
        [
          {
            where: { id: 2, productId: 1 },
            data: { position: 0 },
            select: { id: true },
          },
        ],
        [
          {
            where: { id: 1, productId: 1 },
            data: { position: 1 },
            select: { id: true },
          },
        ],
      ]);
    });

    it.each([[[1]], [[1, 1]], [[1, 3]], [[1, 2, 3]], [[1, 2, 2]]])(
      'rejects the order %j',
      async (imageIds) => {
        const { sut, tx } = makeSut();

        await expect(sut.reorder(1, imageIds)).rejects.toThrow(
          InvalidImageOrderError,
        );
        expect(tx.productImage.update).not.toHaveBeenCalled();
      },
    );

    it('rejects a product that does not exist', async () => {
      const { sut, tx } = makeSut();
      tx.$queryRaw.mockResolvedValueOnce([]);

      await expect(sut.reorder(1, [1, 2])).rejects.toThrow(NotFoundError);
    });
  });

  describe('remove', () => {
    it('removes the image only from its own product', async () => {
      const { sut, tx } = makeSut();
      tx.productImage.delete.mockResolvedValueOnce(images[1]);

      await expect(sut.remove(1, 2)).resolves.toEqual(images[1]);
      expect(tx.productImage.delete).toHaveBeenCalledWith({
        where: { id: 2, productId: 1 },
        select: { id: true, fileKey: true },
      });
    });

    it('returns null when the image does not belong to the product', async () => {
      const { sut, tx } = makeSut();
      tx.productImage.delete.mockRejectedValueOnce(
        new Prisma.PrismaClientKnownRequestError('Record not found', {
          code: 'P2025',
          clientVersion: 'test',
        }),
      );

      await expect(sut.remove(1, 2)).resolves.toBeNull();
    });

    it('returns null when the product does not exist', async () => {
      const { sut, tx } = makeSut();
      tx.$queryRaw.mockResolvedValueOnce([]);

      await expect(sut.remove(1, 2)).resolves.toBeNull();
    });

    it('rethrows other errors', async () => {
      const { sut, tx } = makeSut();
      tx.productImage.delete.mockRejectedValueOnce(new Error('db down'));

      await expect(sut.remove(1, 2)).rejects.toThrow('db down');
    });
  });
});
