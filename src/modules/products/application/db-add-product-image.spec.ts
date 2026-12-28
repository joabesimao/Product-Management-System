import {
  ImageLimitError,
  InvalidImageError,
  NotFoundError,
} from '../../../shared/errors';
import { ImageProcessor } from '../domain/image-processor';
import { ImageStorage } from '../domain/image-storage';
import { ProductImageRepository } from '../domain/product-image.repository';
import { DbAddProductImage } from './db-add-product-image';

const makeSut = () => {
  const processor = {
    process: jest.fn().mockResolvedValue([
      { width: 400, content: Buffer.from('thumb') },
      { width: 1200, content: Buffer.from('full') },
    ]),
  } satisfies ImageProcessor;
  const storage = {
    save: jest.fn().mockResolvedValue(undefined),
    read: jest.fn(),
    delete: jest.fn().mockResolvedValue(undefined),
  } satisfies ImageStorage;
  const repository = {
    add: jest.fn((_: number, fileKey: string) =>
      Promise.resolve({ id: 3, fileKey }),
    ),
    reorder: jest.fn(),
    remove: jest.fn(),
  } satisfies ProductImageRepository;
  const sut = new DbAddProductImage(processor, storage, repository);
  return { sut, processor, storage, repository };
};

describe('DbAddProductImage', () => {
  it('saves the files before the record and returns the paths', async () => {
    const { sut, storage, repository } = makeSut();

    const image = await sut.add(7, Buffer.from('upload'));

    const [productId, fileKey] = repository.add.mock.calls[0];
    expect(productId).toBe(7);
    expect(storage.save).toHaveBeenCalledWith([
      { name: `${fileKey}-400.webp`, content: Buffer.from('thumb') },
      { name: `${fileKey}-1200.webp`, content: Buffer.from('full') },
    ]);
    expect(storage.save.mock.invocationCallOrder[0]).toBeLessThan(
      repository.add.mock.invocationCallOrder[0],
    );
    expect(image).toEqual({
      id: 3,
      thumb: `/images/${fileKey}-400.webp`,
      full: `/images/${fileKey}-1200.webp`,
    });
    expect(storage.delete).not.toHaveBeenCalled();
  });

  it('does not save an invalid image', async () => {
    const { sut, processor, storage, repository } = makeSut();
    processor.process.mockRejectedValue(new InvalidImageError());

    await expect(sut.add(7, Buffer.from('x'))).rejects.toThrow(
      InvalidImageError,
    );
    expect(storage.save).not.toHaveBeenCalled();
    expect(repository.add).not.toHaveBeenCalled();
  });

  it.each([new ImageLimitError(), new NotFoundError('Product')])(
    'deletes the files when the repository throws $name',
    async (error) => {
      const { sut, storage, repository } = makeSut();
      repository.add.mockRejectedValue(error);

      await expect(sut.add(7, Buffer.from('x'))).rejects.toBe(error);

      const [, fileKey] = repository.add.mock.calls[0];
      expect(storage.delete).toHaveBeenCalledWith([fileKey]);
    },
  );

  it('deletes what was written when saving fails', async () => {
    const { sut, storage, repository } = makeSut();
    storage.save.mockRejectedValue(new Error('disk full'));

    await expect(sut.add(7, Buffer.from('x'))).rejects.toThrow('disk full');

    expect(storage.delete).toHaveBeenCalled();
    expect(repository.add).not.toHaveBeenCalled();
  });
});
