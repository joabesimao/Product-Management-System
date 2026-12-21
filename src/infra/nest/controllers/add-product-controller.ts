import { Body, Controller, Post } from '@nestjs/common';
import { AddProductController } from '../../../presentation/controllers/product/add-product/add-product-controller';
import { ZodValidationPipe } from '../../../shared/pipes/zod-validation.pipe';
import { NestRouteAdapter } from '../adapters/nest-route-adapter';
import {
  createProductSchema,
  type CreateProductInput,
} from '../schemas/product.schema';

@Controller('products')
export class AddProductNestController {
  constructor(private readonly addProductController: AddProductController) {}

  @Post()
  addProduct(
    @Body(new ZodValidationPipe(createProductSchema)) body: CreateProductInput,
  ) {
    return NestRouteAdapter.adapt(this.addProductController, { body });
  }
}
