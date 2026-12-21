import { UpdateProductController } from './update-product-controller';
import { HttpRequestWithBody } from '../../../protocols/http/http';
import { ok, serverError } from '../../../helpers/http/http-helper';
import { NotFoundError } from '../../../../shared/errors';
import { Product } from '../../../../domain/models/product/product';
import { UpdateProduct } from '../../../../domain/usecases/product/update-product/update-product';

const makeFakeRequest = (): HttpRequestWithBody<Product> => ({
  body: { ...makeFakeProduct(), id: 7 },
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

interface SutTypes {
  sut: UpdateProductController;
  updateProductStub: UpdateProduct;
}
const makeUpdateProductStub = (): UpdateProduct => {
  class UpdateProductStub implements UpdateProduct {
    async update(): Promise<Product> {
      return new Promise((resolve) => resolve(makeFakeProduct()));
    }
  }
  return new UpdateProductStub();
};

const makeSut = (): SutTypes => {
  const updateProductStub = makeUpdateProductStub();
  const sut = new UpdateProductController(updateProductStub);
  return {
    sut,
    updateProductStub,
  };
};

describe('UpdateProduct Controller', () => {
  test('Should call UpdateProduct with correct values', async () => {
    const { sut, updateProductStub } = makeSut();
    const updateProductSpy = jest.spyOn(updateProductStub, 'update');
    const fakeRequest = makeFakeRequest();
    await sut.handle(fakeRequest);
    expect(updateProductSpy).toHaveBeenCalledWith(7, {
      ...makeFakeProduct(),
      id: 7,
    });
  });

  test('Should return 500 if UpdateProduct throws', async () => {
    const { sut, updateProductStub } = makeSut();
    jest.spyOn(updateProductStub, 'update').mockRejectedValueOnce(new Error());
    const httpResponse = await sut.handle(makeFakeRequest());
    expect(httpResponse).toEqual(serverError(new Error()));
  });

  test('Should update one Product and return 200 on sucess', async () => {
    const { sut } = makeSut();
    const httpResponse = await sut.handle(makeFakeRequest());
    expect(httpResponse).toEqual(ok(makeFakeProduct()));
  });

  test('Should rethrow domain errors', async () => {
    const { sut, updateProductStub } = makeSut();
    jest
      .spyOn(updateProductStub, 'update')
      .mockRejectedValueOnce(new NotFoundError('Product'));

    await expect(sut.handle(makeFakeRequest())).rejects.toThrow(NotFoundError);
  });
});
