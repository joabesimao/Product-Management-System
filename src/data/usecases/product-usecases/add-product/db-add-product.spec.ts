import { DbAddProduct } from './db-add-product';
import { InvalidPriceError } from '../../../../shared/errors';
import { AddProductRepository } from '../../../protocols/db/product/add-product';
import {
  Product,
  ProductModel,
} from '../../../../domain/models/product/product';

interface SutTypes {
  sut: DbAddProduct;
  addProductRepositoryStub: AddProductRepository;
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
});

const makeProductRepository = (): AddProductRepository => {
  class ProductRepositoryStub implements AddProductRepository {
    async add(): Promise<Product> {
      return new Promise((resolve) => resolve(makeProduct()));
    }
  }
  return new ProductRepositoryStub();
};

const makeSut = (): SutTypes => {
  const addProductRepositoryStub = makeProductRepository();
  const sut = new DbAddProduct(addProductRepositoryStub);
  return {
    sut,
    addProductRepositoryStub,
  };
};

describe('DbAddProduct Usecase', () => {
  test('Should call AddProductRepository with correct values', async () => {
    const { sut, addProductRepositoryStub } = makeSut();
    const addSpy = jest.spyOn(addProductRepositoryStub, 'add');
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
    const { sut, addProductRepositoryStub } = makeSut();
    const addSpy = jest.spyOn(addProductRepositoryStub, 'add');
    const product = { ...makeAddProduct(), stock: 0 };

    await sut.add(product);

    expect(addSpy).toHaveBeenCalledWith(product);
  });

  test.each([0, -1])(
    'Should reject price %p without calling the repository',
    async (price) => {
      const { sut, addProductRepositoryStub } = makeSut();
      const addSpy = jest.spyOn(addProductRepositoryStub, 'add');

      await expect(sut.add({ ...makeAddProduct(), price })).rejects.toThrow(
        InvalidPriceError,
      );
      expect(addSpy).not.toHaveBeenCalled();
    },
  );

  test('Should throw if AddProductRepository throws', async () => {
    const { sut, addProductRepositoryStub } = makeSut();
    jest
      .spyOn(addProductRepositoryStub, 'add')
      .mockReturnValueOnce(
        new Promise((resolve, reject) => reject(new Error(''))),
      );

    const promise = sut.add(makeAddProduct());
    await expect(promise).rejects.toThrow();
  });
});
