import {
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
} from '@nestjs/common';
import { DeleteteProductController } from '../../../presentation/controllers/product/delete-product/delete-product-controller';
import { ParseIdPipe } from '../../../shared/pipes/parse-id.pipe';
import { NestRouteAdapter } from '../adapters/nest-route-adapter';

@Controller('products')
export class DeleteProductNestController {
  constructor(
    private readonly deleteProductController: DeleteteProductController,
  ) {}

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteProduct(@Param('id', ParseIdPipe) id: number) {
    return NestRouteAdapter.adapt(this.deleteProductController, {
      body: { id },
    });
  }
}
