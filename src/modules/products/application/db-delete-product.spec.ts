import { Logger } from '@nestjs/common';
import { DbDeleteProduct } from './db-delete-product';
import { NotFoundError } from '../../../shared/errors';
import { ImageStorage } from '../domain/image-storage';
import { ProductRepository } from '../domain/product.repository';

interface SutTypes {
  sut: DbDeleteProduct;
  productRepositoryStub: ProductRepository;
  imageStorageStub: ReturnType<typeof makeImageStorage>;
}

const makeProductRepository = (): jest.Mocked<ProductRepository> => ({
  add: jest.fn(),
  loadCategories: jest.fn(),
  loadAll: jest.fn(),
  loadOne: jest.fn(),
  update: jest.fn(),
  delete: jest.fn().mockResolvedValue(['any_key']),
});

const makeImageStorage = () =>
  ({
    save: jest.fn(),
    read: jest.fn(),
    delete: jest.fn().mockResolvedValue(undefined),
  }) satisfies ImageStorage;

const makeSut = (): SutTypes => {
  const productRepositoryStub = makeProductRepository();
  const imageStorageStub = makeImageStorage();
  const sut = new DbDeleteProduct(productRepositoryStub, imageStorageStub);
  return {
    sut,
    productRepositoryStub,
    imageStorageStub,
  };
};

describe('DbDeleteProduct Usecase', () => {
  const id = 7;

  test('Should call ProductRepository with correct values', async () => {
    const { sut, productRepositoryStub } = makeSut();
    const deleteOneSpy = jest.spyOn(productRepositoryStub, 'delete');
    await sut.delete(id);
    expect(deleteOneSpy).toHaveBeenCalledWith(7);
  });

  test('Should delete one product on success', async () => {
    const { sut } = makeSut();
    await expect(sut.delete(id)).resolves.toBeUndefined();
  });

  test('Should delete the image files of the product', async () => {
    const { sut, imageStorageStub } = makeSut();
    await sut.delete(id);
    expect(imageStorageStub.delete).toHaveBeenCalledWith(['any_key']);
  });

  test('Should succeed even if the image files cannot be deleted', async () => {
    const { sut, imageStorageStub } = makeSut();
    const log = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    imageStorageStub.delete.mockRejectedValueOnce(new Error('denied'));

    await expect(sut.delete(id)).resolves.toBeUndefined();
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });

  test('Should throw NotFoundError if the product does not exist', async () => {
    const { sut, productRepositoryStub, imageStorageStub } = makeSut();
    jest.spyOn(productRepositoryStub, 'delete').mockResolvedValueOnce(null);

    await expect(sut.delete(id)).rejects.toThrow(NotFoundError);
    expect(imageStorageStub.delete).not.toHaveBeenCalled();
  });

  test('Should throw if ProductRepository throws', async () => {
    const { sut, productRepositoryStub } = makeSut();
    jest
      .spyOn(productRepositoryStub, 'delete')
      .mockReturnValueOnce(
        new Promise((resolve, reject) => reject(new Error(''))),
      );

    const promise = sut.delete(id);
    await expect(promise).rejects.toThrow();
  });
});
