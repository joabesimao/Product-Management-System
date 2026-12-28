import { Logger } from '@nestjs/common';
import { NotFoundError } from '../../../shared/errors';
import { DbRemoveProductImage } from './db-remove-product-image';

const makeSut = () => {
  const repository = {
    add: jest.fn(),
    reorder: jest.fn(),
    remove: jest.fn().mockResolvedValue({ id: 3, fileKey: 'any_key' }),
  };
  const storage = {
    save: jest.fn(),
    read: jest.fn(),
    delete: jest.fn().mockResolvedValue(undefined),
  };
  const sut = new DbRemoveProductImage(repository, storage);
  return { sut, repository, storage };
};

describe('DbRemoveProductImage', () => {
  afterEach(() => jest.restoreAllMocks());

  it('removes the record before the files', async () => {
    const { sut, repository, storage } = makeSut();

    await sut.remove(7, 3);

    expect(repository.remove).toHaveBeenCalledWith(7, 3);
    expect(storage.delete).toHaveBeenCalledWith(['any_key']);
    expect(repository.remove.mock.invocationCallOrder[0]).toBeLessThan(
      storage.delete.mock.invocationCallOrder[0],
    );
  });

  it('rejects an image that does not belong to the product', async () => {
    const { sut, repository, storage } = makeSut();
    repository.remove.mockResolvedValue(null);

    await expect(sut.remove(7, 3)).rejects.toThrow(NotFoundError);
    expect(storage.delete).not.toHaveBeenCalled();
  });

  it('only logs a file that cannot be deleted', async () => {
    const { sut, storage } = makeSut();
    const log = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    storage.delete.mockRejectedValue(new Error('denied'));

    await expect(sut.remove(7, 3)).resolves.toBeUndefined();
    expect(log).toHaveBeenCalled();
  });
});
