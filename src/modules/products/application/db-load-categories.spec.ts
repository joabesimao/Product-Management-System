import { DbLoadCategories } from './db-load-categories';
import { CategorySummary } from '../domain/product';
import { ProductRepository } from '../domain/product.repository';

interface SutTypes {
  sut: DbLoadCategories;
  productRepositoryStub: jest.Mocked<ProductRepository>;
}

const makeCategory = (name: string): CategorySummary => ({
  name,
  total: 1,
  minPrice: 10,
});

const makeProductRepository = (): jest.Mocked<ProductRepository> => ({
  add: jest.fn(),
  loadOne: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  loadAll: jest.fn(),
  loadCategories: jest
    .fn()
    .mockResolvedValue(['Zinco', 'eletrônicos', 'Áudio'].map(makeCategory)),
});

const makeSut = (): SutTypes => {
  const productRepositoryStub = makeProductRepository();
  const sut = new DbLoadCategories(productRepositoryStub);
  return {
    sut,
    productRepositoryStub,
  };
};

describe('DbLoadCategories Usecase', () => {
  test('Should call ProductRepository with correct values', async () => {
    const { sut, productRepositoryStub } = makeSut();
    const loadCategoriesSpy = jest.spyOn(
      productRepositoryStub,
      'loadCategories',
    );
    const query = { search: 'any', minPrice: 1, maxPrice: 2, inStock: true };
    await sut.load(query);
    expect(loadCategoriesSpy).toHaveBeenCalledWith(query);
  });

  test('Should return the categories sorted by name in pt-BR', async () => {
    const { sut } = makeSut();
    const categories = await sut.load({});
    expect(categories).toEqual(
      ['Áudio', 'eletrônicos', 'Zinco'].map(makeCategory),
    );
  });

  test('Should throw if ProductRepository throws', async () => {
    const { sut, productRepositoryStub } = makeSut();
    jest
      .spyOn(productRepositoryStub, 'loadCategories')
      .mockRejectedValueOnce(new Error(''));

    const promise = sut.load({});
    await expect(promise).rejects.toThrow();
  });
});
