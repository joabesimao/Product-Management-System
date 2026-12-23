import { DeleteProductById } from '../../../../domain/usecases/product/delete-product/delete-product';
import { DomainError } from '../../../../shared/errors';
import { noContent, serverError } from '../../../helpers/http/http-helper';
import { Controller } from '../../../protocols/controller/controller';
import {
  HttpRequestWithBody,
  HttpResponse,
} from '../../../protocols/http/http';

export class DeleteteProductController implements Controller {
  constructor(private readonly deleteProduct: DeleteProductById) {}
  async handle(
    httpRequest: HttpRequestWithBody<{ id: number }>,
  ): Promise<HttpResponse> {
    try {
      await this.deleteProduct.delete(httpRequest.body.id);
      return noContent();
    } catch (error) {
      if (error instanceof DomainError) throw error;
      return serverError(error);
    }
  }
}
