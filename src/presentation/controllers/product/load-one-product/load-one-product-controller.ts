import { LoadProductById } from '../../../../domain/usecases/product/load-one-product/load-one-product';
import { DomainError } from '../../../../shared/errors';
import { ok, serverError } from '../../../helpers/http/http-helper';
import { Controller } from '../../../protocols/controller/controller';
import {
  HttpRequestWithParams,
  HttpResponse,
} from '../../../protocols/http/http';

export class LoadOneProductController implements Controller {
  constructor(private readonly loadOneProduct: LoadProductById) {}
  async handle(
    httpRequest: HttpRequestWithParams<{ id: number }>,
  ): Promise<HttpResponse> {
    try {
      const loadOneProduct = await this.loadOneProduct.loadOne(
        httpRequest.params.id,
      );
      return ok(loadOneProduct);
    } catch (error) {
      if (error instanceof DomainError) throw error;
      return serverError(error);
    }
  }
}
