import { DbAddProduct } from './db-add-product';
import { InvalidPriceError } from '../../../shared/errors';
import { ProductRepository } from '../domain/product.repository';
import { Product, ProductModel } from '../domain/product';

interface SutTypes {
  sut: DbAddProduct;
  productRepositoryStub: ProductRepository;
}

const makeAddProduct = (): ProductModel => ({
  name: 'any_name',
  description: 'any_description',
  price: 1,
  stock: 10,
  category: 'any_category',
  status: true,
});

const makeProduct = (): Product => ({
  id: 1,
  name: 'any_name',
  description: 'any_description',
  price: 1,
  stock: 10,
  category: 'any_category',
  status: true,
  images: [],
});

const makeProductRepository = (): jest.Mocked<ProductRepository> => ({
  loadCategories: jest.fn(),
  loadAll: jest.fn(),
  loadOne: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  add: jest.fn().mockResolvedValue(makeProduct()),
});

const makeSut = (): SutTypes => {
  const productRepositoryStub = makeProductRepository();
  const sut = new DbAddProduct(productRepositoryStub);
  return {
    sut,
    productRepositoryStub,
  };
};

describe('DbAddProduct Usecase', () => {
  test('Should call ProductRepository with correct values', async () => {
    const { sut, productRepositoryStub } = makeSut();
    const addSpy = jest.spyOn(productRepositoryStub, 'add');
    await sut.add(makeAddProduct());
    expect(addSpy).toHaveBeenCalledWith({
      name: 'any_name',
      description: 'any_description',
      price: 1,
      stock: 10,
      category: 'any_category',
      status: true,
    });
  });

  test('Should add a product on success', async () => {
    const { sut } = makeSut();
    const product = await sut.add(makeAddProduct());
    expect(product).toEqual(makeProduct());
  });

  test('Should add an out of stock product', async () => {
    const { sut, productRepositoryStub } = makeSut();
    const addSpy = jest.spyOn(productRepositoryStub, 'add');
    const product = { ...makeAddProduct(), stock: 0 };

    await sut.add(product);

    expect(addSpy).toHaveBeenCalledWith(product);
  });

  test.each([0, -1])(
    'Should reject price %p without calling the repository',
    async (price) => {
      const { sut, productRepositoryStub } = makeSut();
      const addSpy = jest.spyOn(productRepositoryStub, 'add');

      await expect(sut.add({ ...makeAddProduct(), price })).rejects.toThrow(
        InvalidPriceError,
      );
      expect(addSpy).not.toHaveBeenCalled();
    },
  );

  test('Should throw if ProductRepository throws', async () => {
    const { sut, productRepositoryStub } = makeSut();
    jest
      .spyOn(productRepositoryStub, 'add')
      .mockReturnValueOnce(
        new Promise((resolve, reject) => reject(new Error(''))),
      );

    const promise = sut.add(makeAddProduct());
    await expect(promise).rejects.toThrow();
  });
});
