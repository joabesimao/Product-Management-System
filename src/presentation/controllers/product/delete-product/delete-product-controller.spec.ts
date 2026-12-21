import { DeleteteProductController } from './delete-product-controller';
import { HttpRequestWithBody } from '../../../protocols/http/http';
import { ok, serverError } from '../../../helpers/http/http-helper';
import { NotFoundError } from '../../../../shared/errors';
import { DeleteProductById } from '../../../../domain/usecases/product/delete-product/delete-product';

const makeFakeRequest = (): HttpRequestWithBody<{ id: number }> => ({
  body: { id: 7 },
});

interface SutTypes {
  sut: DeleteteProductController;
  deleteProductStub: DeleteProductById;
}
const makeDeleteProductStub = (): DeleteProductById => {
  class DeleteProductStub implements DeleteProductById {
    async delete(): Promise<string> {
      return new Promise((resolve) => resolve('Deletado com Sucesso!'));
    }
  }
  return new DeleteProductStub();
};

const makeSut = (): SutTypes => {
  const deleteProductStub = makeDeleteProductStub();
  const sut = new DeleteteProductController(deleteProductStub);
  return {
    sut,
    deleteProductStub,
  };
};

describe('DeleteProduct Controller', () => {
  test('Should call DeleteProduct with correct values', async () => {
    const { sut, deleteProductStub } = makeSut();
    const deleteProductSpy = jest.spyOn(deleteProductStub, 'delete');
    const fakeRequest = makeFakeRequest();
    await sut.handle(fakeRequest);
    expect(deleteProductSpy).toHaveBeenCalledWith(7);
  });

  test('Should return 500 if DeleteProduct throws', async () => {
    const { sut, deleteProductStub } = makeSut();
    jest.spyOn(deleteProductStub, 'delete').mockRejectedValueOnce(new Error());
    const httpResponse = await sut.handle(makeFakeRequest());
    expect(httpResponse).toEqual(serverError(new Error()));
  });

  test('Should delete one Product and return 200 on sucess', async () => {
    const { sut } = makeSut();
    const httpResponse = await sut.handle(makeFakeRequest());
    expect(httpResponse).toEqual(ok('Deletado com Sucesso!'));
  });

  test('Should rethrow domain errors', async () => {
    const { sut, deleteProductStub } = makeSut();
    jest
      .spyOn(deleteProductStub, 'delete')
      .mockRejectedValueOnce(new NotFoundError('Product'));

    await expect(sut.handle(makeFakeRequest())).rejects.toThrow(NotFoundError);
  });
});
