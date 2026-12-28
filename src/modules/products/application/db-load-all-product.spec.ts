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
    images: [],
  },
  {
    id: 2,
    name: 'other_name',
    description: 'other_description',
    price: 1,
    stock: 10,
    category: 'other_category',
    status: true,
    images: [],
  },
];

const makeProductRepository = (): jest.Mocked<ProductRepository> => ({
  add: jest.fn(),
  loadOne: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  loadCategories: jest.fn(),
  loadAll: jest.fn().mockResolvedValue({ items: makeProductList(), total: 12 }),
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
    const query = {
      page: 2,
      limit: 10,
      category: 'any_category',
      search: 'any',
      sort: 'newest' as const,
    };
    await sut.load(query);
    expect(loadAllSpy).toHaveBeenCalledWith(query);
  });

  test('Should return the page with its pagination data on success', async () => {
    const { sut } = makeSut();
    const productPage = await sut.load({ page: 2, limit: 10 });
    expect(productPage).toEqual({
      items: makeProductList(),
      total: 12,
      page: 2,
      limit: 10,
    });
  });

  test('Should throw if ProductRepository throws', async () => {
    const { sut, productRepositoryStub } = makeSut();
    jest
      .spyOn(productRepositoryStub, 'loadAll')
      .mockReturnValueOnce(
        new Promise((resolve, reject) => reject(new Error(''))),
      );

    const promise = sut.load({ page: 1, limit: 20 });
    await expect(promise).rejects.toThrow();
  });
});
