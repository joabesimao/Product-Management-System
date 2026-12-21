import { ProductModel } from '../../../../domain/models/product/product';
import { UpdateProduct } from '../../../../domain/usecases/product/update-product/update-product';
import { DomainError } from '../../../../shared/errors';
import { ok, serverError } from '../../../helpers/http/http-helper';
import { Controller } from '../../../protocols/controller/controller';
import {
  HttpRequestWithBody,
  HttpResponse,
} from '../../../protocols/http/http';

export class UpdateProductController implements Controller {
  constructor(private readonly updateProduct: UpdateProduct) {}
  async handle(
    httpRequest: HttpRequestWithBody<Partial<ProductModel> & { id: number }>,
  ): Promise<HttpResponse> {
    try {
      const updateProduct = await this.updateProduct.update(
        httpRequest.body.id,
        httpRequest.body,
      );
      return ok(updateProduct);
    } catch (error) {
      if (error instanceof DomainError) throw error;
      return serverError(error);
    }
  }
}
