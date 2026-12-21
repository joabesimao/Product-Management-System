import { Body, Controller, Param, Put } from '@nestjs/common';
import { UpdateProductController } from '../../../presentation/controllers/product/update-product/update-product-controller';
import { ParseIdPipe } from '../../../shared/pipes/parse-id.pipe';
import { ZodValidationPipe } from '../../../shared/pipes/zod-validation.pipe';
import { NestRouteAdapter } from '../adapters/nest-route-adapter';
import {
  updateProductSchema,
  type UpdateProductInput,
} from '../schemas/product.schema';

@Controller('products')
export class UpdateProductNestController {
  constructor(
    private readonly updateProductController: UpdateProductController,
  ) {}

  @Put(':id')
  updateProduct(
    @Param('id', ParseIdPipe) id: number,
    @Body(new ZodValidationPipe(updateProductSchema)) body: UpdateProductInput,
  ) {
    return NestRouteAdapter.adapt(this.updateProductController, {
      body: { ...body, id },
    });
  }
}
