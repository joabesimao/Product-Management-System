import { LoadOneProductController } from './load-one-product-controller';
import { HttpRequestWithParams } from '../../../protocols/http/http';
import { ok, serverError } from '../../../helpers/http/http-helper';
import { NotFoundError } from '../../../../shared/errors';
import { Product } from '../../../../domain/models/product/product';
import { LoadProductById } from '../../../../domain/usecases/product/load-one-product/load-one-product';

const makeFakeRequest = (): HttpRequestWithParams<{ id: number }> => ({
  body: makeFakeProduct(),
  params: {
    id: 7,
  },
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
  sut: LoadOneProductController;
  loadOneProductStub: LoadProductById;
}
const makeLoadOneProductStub = (): LoadProductById => {
  class LoadOneProductStub implements LoadProductById {
    async loadOne(): Promise<Product> {
      return new Promise((resolve) => resolve(makeFakeProduct()));
    }
  }
  return new LoadOneProductStub();
};

const makeSut = (): SutTypes => {
  const loadOneProductStub = makeLoadOneProductStub();
  const sut = new LoadOneProductController(loadOneProductStub);
  return {
    sut,
    loadOneProductStub,
  };
};

describe('LoadOneProduct Controller', () => {
  test('Should call LoadOneProduct with correct values', async () => {
    const { sut, loadOneProductStub } = makeSut();
    const loadOneProductSpy = jest.spyOn(loadOneProductStub, 'loadOne');
    const fakeRequest = makeFakeRequest();
    await sut.handle(fakeRequest);
    expect(loadOneProductSpy).toHaveBeenCalledWith(7);
  });

  test('Should return 500 if LoadOneProduct throws', async () => {
    const { sut, loadOneProductStub } = makeSut();
    jest
      .spyOn(loadOneProductStub, 'loadOne')
      .mockRejectedValueOnce(new Error());

    const httpResponse = await sut.handle(makeFakeRequest());
    expect(httpResponse).toEqual(serverError(new Error()));
  });

  test('Should load one Product and return 200 on sucess', async () => {
    const { sut } = makeSut();
    const httpResponse = await sut.handle(makeFakeRequest());
    expect(httpResponse).toEqual(ok(makeFakeProduct()));
  });

  test('Should rethrow domain errors', async () => {
    const { sut, loadOneProductStub } = makeSut();
    jest
      .spyOn(loadOneProductStub, 'loadOne')
      .mockRejectedValueOnce(new NotFoundError('Product'));

    await expect(sut.handle(makeFakeRequest())).rejects.toThrow(NotFoundError);
  });
});
