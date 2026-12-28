import { DbDeleteProduct } from './db-delete-product';
import { NotFoundError } from '../../../shared/errors';
import { ProductRepository } from '../domain/product.repository';

interface SutTypes {
  sut: DbDeleteProduct;
  productRepositoryStub: ProductRepository;
}

const makeProductRepository = (): jest.Mocked<ProductRepository> => ({
  add: jest.fn(),
  loadCategories: jest.fn(),
  loadAll: jest.fn(),
  loadOne: jest.fn(),
  update: jest.fn(),
  delete: jest.fn().mockResolvedValue(true),
});

const makeSut = (): SutTypes => {
  const productRepositoryStub = makeProductRepository();
  const sut = new DbDeleteProduct(productRepositoryStub);
  return {
    sut,
    productRepositoryStub,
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

  test('Should throw NotFoundError if the product does not exist', async () => {
    const { sut, productRepositoryStub } = makeSut();
    jest.spyOn(productRepositoryStub, 'delete').mockResolvedValueOnce(false);

    await expect(sut.delete(id)).rejects.toThrow(NotFoundError);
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
