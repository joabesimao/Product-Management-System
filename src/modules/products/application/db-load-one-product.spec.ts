import { DbLoadOneProduct } from './db-load-one-product';
import { NotFoundError } from '../../../shared/errors';
import { Product } from '../domain/product';
import { ProductRepository } from '../domain/product.repository';

interface SutTypes {
  sut: DbLoadOneProduct;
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
  update: jest.fn(),
  delete: jest.fn(),
  loadOne: jest.fn().mockResolvedValue(makeOneProduct()),
});

const makeSut = (): SutTypes => {
  const productRepositoryStub = makeProductRepository();
  const sut = new DbLoadOneProduct(productRepositoryStub);
  return {
    sut,
    productRepositoryStub,
  };
};

describe('DbLoadOneProduct Usecase', () => {
  const id = 7;

  test('Should call ProductRepository with correct values', async () => {
    const { sut, productRepositoryStub } = makeSut();
    const loadOneSpy = jest.spyOn(productRepositoryStub, 'loadOne');
    await sut.loadOne(id);
    expect(loadOneSpy).toHaveBeenCalledWith(7);
  });

  test('Should load one product on success', async () => {
    const { sut } = makeSut();
    const product = await sut.loadOne(id);
    expect(product).toEqual(makeOneProduct());
  });

  test('Should throw NotFoundError if the product does not exist', async () => {
    const { sut, productRepositoryStub } = makeSut();
    jest.spyOn(productRepositoryStub, 'loadOne').mockResolvedValueOnce(null);

    await expect(sut.loadOne(id)).rejects.toThrow(NotFoundError);
  });

  test('Should throw NotFoundError if the product is inactive', async () => {
    const { sut, productRepositoryStub } = makeSut();
    jest
      .spyOn(productRepositoryStub, 'loadOne')
      .mockResolvedValueOnce({ ...makeOneProduct(), status: false });

    await expect(sut.loadOne(id)).rejects.toThrow(NotFoundError);
  });

  test('Should load an inactive product when requested', async () => {
    const { sut, productRepositoryStub } = makeSut();
    const inactiveProduct = { ...makeOneProduct(), status: false };
    jest
      .spyOn(productRepositoryStub, 'loadOne')
      .mockResolvedValueOnce(inactiveProduct);

    await expect(sut.loadOne(id, { includeInactive: true })).resolves.toEqual(
      inactiveProduct,
    );
  });

  test('Should throw if ProductRepository throws', async () => {
    const { sut, productRepositoryStub } = makeSut();
    jest
      .spyOn(productRepositoryStub, 'loadOne')
      .mockReturnValueOnce(
        new Promise((resolve, reject) => reject(new Error(''))),
      );

    const promise = sut.loadOne(id);
    await expect(promise).rejects.toThrow();
  });
});
