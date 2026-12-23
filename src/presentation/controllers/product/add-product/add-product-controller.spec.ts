import { AddProductController } from './add-product-controller';
import { HttpRequestWithBody } from '../../../protocols/http/http';
import { ok, serverError } from '../../../helpers/http/http-helper';
import { InvalidPriceError } from '../../../../shared/errors';

import {
  Product,
  ProductModel,
} from '../../../../domain/models/product/product';
import {
  AddProduct,
  AddProductModel,
} from '../../../../domain/usecases/product/add-product/add-product';

const makeFakeRequest = (): HttpRequestWithBody<AddProductModel> => ({
  body: makeFakeProductModel(),
});

const makeFakeProduct = (): Product => ({
  id: 1,
  name: 'any_name',
  description: 'any_description',
  price: 1,
  stock: 10,
  category: 'any_category',
  status: true,
});

const makeFakeProductModel = (): ProductModel => ({
  name: 'any_name',
  description: 'any_description',
  price: 1,
  stock: 10,
  category: 'any_category',
  status: true,
});

interface SutTypes {
  sut: AddProductController;
  addProductStub: AddProduct;
}
const makeAddProductStub = (): AddProduct => {
  class AddProductStub implements AddProduct {
    async add(): Promise<Product> {
      return new Promise((resolve) => resolve(makeFakeProduct()));
    }
  }
  return new AddProductStub();
};

const makeSut = (): SutTypes => {
  const addProductStub = makeAddProductStub();
  const sut = new AddProductController(addProductStub);
  return {
    sut,
    addProductStub,
  };
};

describe('AddProduct Controller', () => {
  test('Should call AddProduct with correct values', async () => {
    const { sut, addProductStub } = makeSut();
    const addProductSpy = jest.spyOn(addProductStub, 'add');
    const fakeRequest = makeFakeRequest();
    await sut.handle(fakeRequest);
    expect(addProductSpy).toHaveBeenCalledWith(makeFakeProductModel());
  });

  test('Should return 500 if AddProduct throws', async () => {
    const { sut, addProductStub } = makeSut();
    jest.spyOn(addProductStub, 'add').mockRejectedValueOnce(new Error());
    const fakeRequest = makeFakeRequest();
    const httpResponse = await sut.handle(fakeRequest);
    expect(httpResponse).toEqual(serverError(new Error()));
  });

  test('Should add a Product and return 200 on sucess', async () => {
    const { sut } = makeSut();
    const httpResponse = await sut.handle(makeFakeRequest());
    expect(httpResponse).toEqual(ok(makeFakeProduct()));
  });

  test('Should rethrow domain errors', async () => {
    const { sut, addProductStub } = makeSut();
    jest
      .spyOn(addProductStub, 'add')
      .mockRejectedValueOnce(new InvalidPriceError());

    await expect(sut.handle(makeFakeRequest())).rejects.toThrow(
      InvalidPriceError,
    );
  });
});
