import { DbUpdateProduct } from './db-update-product';
import { InvalidPriceError, NotFoundError } from '../../../shared/errors';
import { Product } from '../domain/product';
import { ProductRepository } from '../domain/product.repository';

interface SutTypes {
  sut: DbUpdateProduct;
  productRepositoryStub: ProductRepository;
}

const makeOneProduct = (): Product => ({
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
  add: jest.fn(),
  loadCategories: jest.fn(),
  loadAll: jest.fn(),
  loadOne: jest.fn(),
  delete: jest.fn(),
  update: jest.fn().mockResolvedValue(makeOneProduct()),
});

const makeSut = (): SutTypes => {
  const productRepositoryStub = makeProductRepository();
  const sut = new DbUpdateProduct(productRepositoryStub);
  return {
    sut,
    productRepositoryStub,
  };
};

describe('DbUpdateProduct Usecase', () => {
  const id = 7;

  test('Should call ProductRepository with correct values', async () => {
    const { sut, productRepositoryStub } = makeSut();
    const updateSpy = jest.spyOn(productRepositoryStub, 'update');
    await sut.update(id, makeOneProduct(), 9);
    expect(updateSpy).toHaveBeenCalledWith(
      7,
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
      9,
    );
  });

  test('Should update one product on success', async () => {
    const { sut } = makeSut();
    const product = await sut.update(id, makeOneProduct());
    expect(product).toEqual(makeOneProduct());
  });

  test.each([0, -1])(
    'Should reject price %p without calling the repository',
    async (price) => {
      const { sut, productRepositoryStub } = makeSut();
      const updateSpy = jest.spyOn(productRepositoryStub, 'update');

      await expect(sut.update(id, { price })).rejects.toThrow(
        InvalidPriceError,
      );
      expect(updateSpy).not.toHaveBeenCalled();
    },
  );

  test('Should update other fields when the price is not provided', async () => {
    const { sut, productRepositoryStub } = makeSut();
    const updateSpy = jest.spyOn(productRepositoryStub, 'update');

    await sut.update(id, { name: 'other_name' });

    expect(updateSpy).toHaveBeenCalledWith(
      id,
      { name: 'other_name' },
      undefined,
    );
  });

  test('Should throw NotFoundError if the product does not exist', async () => {
    const { sut, productRepositoryStub } = makeSut();
    jest.spyOn(productRepositoryStub, 'update').mockResolvedValueOnce(null);

    await expect(sut.update(id, makeOneProduct())).rejects.toThrow(
      NotFoundError,
    );
  });

  test('Should throw if ProductRepository throws', async () => {
    const { sut, productRepositoryStub } = makeSut();
    jest
      .spyOn(productRepositoryStub, 'update')
      .mockReturnValueOnce(
        new Promise((resolve, reject) => reject(new Error(''))),
      );

    const promise = sut.update(id, makeOneProduct());
    await expect(promise).rejects.toThrow();
  });
});
