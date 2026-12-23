import { SELF_DECLARED_DEPS_METADATA } from '@nestjs/common/constants';
import { DbUpdateProduct } from './db-update-product';
import { InvalidPriceError, NotFoundError } from '../../../../shared/errors';
import { Product } from '../../../../domain/models/product/product';
import {
  UpdateProductRepository,
  UpdateProductRepositoryToken,
} from '../../../protocols/db/product/update-product';

interface SutTypes {
  sut: DbUpdateProduct;
  updateProductRepositoryStub: UpdateProductRepository;
}

const makeOneProduct = (): Product => ({
  id: 1,
  name: 'any_name',
  description: 'any_description',
  price: 1,
  stock: 10,
  category: 'any_category',
  status: true,
});

const makeUpdateProductRepository = (): UpdateProductRepository => {
  class UpdateProductRepositoryStub implements UpdateProductRepository {
    async update(): Promise<Product> {
      return new Promise((resolve) => resolve(makeOneProduct()));
    }
  }
  return new UpdateProductRepositoryStub();
};

const makeSut = (): SutTypes => {
  const updateProductRepositoryStub = makeUpdateProductRepository();
  const sut = new DbUpdateProduct(updateProductRepositoryStub);
  return {
    sut,
    updateProductRepositoryStub,
  };
};

describe('DbUpdateProduct Usecase', () => {
  const id = 7;

  test('Should call UpdateProductRepository with correct values', async () => {
    const { sut, updateProductRepositoryStub } = makeSut();
    const updateSpy = jest.spyOn(updateProductRepositoryStub, 'update');
    await sut.update(id, makeOneProduct());
    expect(updateSpy).toHaveBeenCalledWith(7, {
      id: 1,
      name: 'any_name',
      description: 'any_description',
      price: 1,
      stock: 10,
      category: 'any_category',
      status: true,
    });
  });

  test('Should update one product on success', async () => {
    const { sut } = makeSut();
    const product = await sut.update(id, makeOneProduct());
    expect(product).toEqual(makeOneProduct());
  });

  test('Should inject the UpdateProductRepository token', () => {
    const dependencies: unknown = Reflect.getMetadata(
      SELF_DECLARED_DEPS_METADATA,
      DbUpdateProduct,
    );
    expect(dependencies).toEqual([
      { index: 0, param: UpdateProductRepositoryToken },
    ]);
  });

  test.each([0, -1])(
    'Should reject price %p without calling the repository',
    async (price) => {
      const { sut, updateProductRepositoryStub } = makeSut();
      const updateSpy = jest.spyOn(updateProductRepositoryStub, 'update');

      await expect(sut.update(id, { price })).rejects.toThrow(
        InvalidPriceError,
      );
      expect(updateSpy).not.toHaveBeenCalled();
    },
  );

  test('Should update other fields when the price is not provided', async () => {
    const { sut, updateProductRepositoryStub } = makeSut();
    const updateSpy = jest.spyOn(updateProductRepositoryStub, 'update');

    await sut.update(id, { name: 'other_name' });

    expect(updateSpy).toHaveBeenCalledWith(id, { name: 'other_name' });
  });

  test('Should throw NotFoundError if the product does not exist', async () => {
    const { sut, updateProductRepositoryStub } = makeSut();
    jest
      .spyOn(updateProductRepositoryStub, 'update')
      .mockResolvedValueOnce(null);

    await expect(sut.update(id, makeOneProduct())).rejects.toThrow(
      NotFoundError,
    );
  });

  test('Should throw if UpdateProductRepository throws', async () => {
    const { sut, updateProductRepositoryStub } = makeSut();
    jest
      .spyOn(updateProductRepositoryStub, 'update')
      .mockReturnValueOnce(
        new Promise((resolve, reject) => reject(new Error(''))),
      );

    const promise = sut.update(id, makeOneProduct());
    await expect(promise).rejects.toThrow();
  });
});
