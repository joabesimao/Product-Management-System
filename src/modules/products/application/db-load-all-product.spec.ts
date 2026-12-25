import { DbLoadAllProduct } from './db-load-all-product';
import { Product } from '../domain/product';

import { ProductRepository } from '../domain/product.repository';

interface SutTypes {
  sut: DbLoadAllProduct;
  productRepositoryStub: ProductRepository;
}

const makeProductList = (): Product[] => [
  {
    id: 1,
    name: 'any_name',
    description: 'any_description',
    price: 1,
    stock: 10,
    category: 'any_category',
    status: true,
  },
  {
    id: 2,
    name: 'other_name',
    description: 'other_description',
    price: 1,
    stock: 10,
    category: 'other_category',
    status: true,
  },
];

const makeProductRepository = (): jest.Mocked<ProductRepository> => ({
  add: jest.fn(),
  loadOne: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  loadAll: jest.fn().mockResolvedValue(makeProductList()),
});

const makeSut = (): SutTypes => {
  const productRepositoryStub = makeProductRepository();
  const sut = new DbLoadAllProduct(productRepositoryStub);
  return {
    sut,
    productRepositoryStub,
  };
};

describe('DbLoadAllProduct Usecase', () => {
  test('Should call ProductRepository with correct values', async () => {
    const { sut, productRepositoryStub } = makeSut();
    const loadAllSpy = jest.spyOn(productRepositoryStub, 'loadAll');
    await sut.load();
    expect(loadAllSpy).toHaveBeenCalled();
  });

  test('Should load all product on success', async () => {
    const { sut } = makeSut();
    const productList = await sut.load();
    expect(productList).toEqual(makeProductList());
  });

  test('Should throw if ProductRepository throws', async () => {
    const { sut, productRepositoryStub } = makeSut();
    jest
      .spyOn(productRepositoryStub, 'loadAll')
      .mockReturnValueOnce(
        new Promise((resolve, reject) => reject(new Error(''))),
      );

    const promise = sut.load();
    await expect(promise).rejects.toThrow();
  });
});
