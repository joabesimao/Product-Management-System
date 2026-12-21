import { Controller, Get, Param } from '@nestjs/common';
import { LoadOneProductController } from '../../../presentation/controllers/product/load-one-product/load-one-product-controller';
import { ParseIdPipe } from '../../../shared/pipes/parse-id.pipe';
import { NestRouteAdapter } from '../adapters/nest-route-adapter';

@Controller('products')
export class LoadOneProductNestController {
  constructor(
    private readonly loadOneProductController: LoadOneProductController,
  ) {}

  @Get(':id')
  loadOneProduct(@Param('id', ParseIdPipe) id: number) {
    return NestRouteAdapter.adapt(this.loadOneProductController, {
      params: { id },
    });
  }
}
