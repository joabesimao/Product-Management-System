import { Controller, Get, Param, Query } from '@nestjs/common';
import type { Product, ProductPage } from '../domain/product';
import { DbLoadAllProduct } from '../application/db-load-all-product';
import { DbLoadOneProduct } from '../application/db-load-one-product';
import { listProductsSchema, type ListProductsQuery } from './product.schema';
import { Role } from '../../../shared/constants/role';
import { Roles } from '../../../shared/decorators/roles.decorator';
import { ParseIdPipe } from '../../../shared/pipes/parse-id.pipe';
import { ZodValidationPipe } from '../../../shared/pipes/zod-validation.pipe';

@Roles([Role.ADMIN])
@Controller('admin/products')
export class AdminProductsController {
  constructor(
    private readonly loadAllProduct: DbLoadAllProduct,
    private readonly loadOneProduct: DbLoadOneProduct,
  ) {}

  @Get()
  findAll(
    @Query(new ZodValidationPipe(listProductsSchema)) query: ListProductsQuery,
  ): Promise<ProductPage> {
    return this.loadAllProduct.load({ ...query, includeInactive: true });
  }

  @Get(':id')
  findOne(@Param('id', ParseIdPipe) id: number): Promise<Product> {
    return this.loadOneProduct.loadOne(id, { includeInactive: true });
  }
}
