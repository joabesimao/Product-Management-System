import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import type { Product } from '../domain/product';
import { DbAddProduct } from '../application/db-add-product';
import { DbDeleteProduct } from '../application/db-delete-product';
import { DbLoadAllProduct } from '../application/db-load-all-product';
import { DbLoadOneProduct } from '../application/db-load-one-product';
import { DbUpdateProduct } from '../application/db-update-product';
import {
  createProductSchema,
  updateProductSchema,
  type CreateProductInput,
  type UpdateProductInput,
} from './product.schema';
import { Role } from '../../../shared/constants/role';
import { Public } from '../../../shared/decorators/public.decorator';
import { Roles } from '../../../shared/decorators/roles.decorator';
import { ParseIdPipe } from '../../../shared/pipes/parse-id.pipe';
import { ZodValidationPipe } from '../../../shared/pipes/zod-validation.pipe';

@Controller('products')
export class ProductsController {
  constructor(
    private readonly addProduct: DbAddProduct,
    private readonly loadAllProduct: DbLoadAllProduct,
    private readonly loadOneProduct: DbLoadOneProduct,
    private readonly updateProduct: DbUpdateProduct,
    private readonly deleteProduct: DbDeleteProduct,
  ) {}

  @Roles([Role.ADMIN])
  @Post()
  create(
    @Body(new ZodValidationPipe(createProductSchema)) body: CreateProductInput,
  ): Promise<Product> {
    return this.addProduct.add(body);
  }

  @Public()
  @Get()
  findAll(): Promise<Product[]> {
    return this.loadAllProduct.load();
  }

  @Public()
  @Get(':id')
  findOne(@Param('id', ParseIdPipe) id: number): Promise<Product> {
    return this.loadOneProduct.loadOne(id);
  }

  @Roles([Role.ADMIN])
  @Put(':id')
  update(
    @Param('id', ParseIdPipe) id: number,
    @Body(new ZodValidationPipe(updateProductSchema)) body: UpdateProductInput,
  ): Promise<Product> {
    return this.updateProduct.update(id, body);
  }

  @Roles([Role.ADMIN])
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIdPipe) id: number): Promise<void> {
    return this.deleteProduct.delete(id);
  }
}
