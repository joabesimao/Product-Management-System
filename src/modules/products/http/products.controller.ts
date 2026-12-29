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
  Query,
} from '@nestjs/common';
import type { CategorySummary, Product, ProductPage } from '../domain/product';
import { DbAddProduct } from '../application/db-add-product';
import { DbDeleteProduct } from '../application/db-delete-product';
import { DbLoadAllProduct } from '../application/db-load-all-product';
import { DbLoadCategories } from '../application/db-load-categories';
import { DbLoadOneProduct } from '../application/db-load-one-product';
import { DbUpdateProduct } from '../application/db-update-product';
import {
  createProductSchema,
  listCategoriesSchema,
  listProductsSchema,
  updateProductSchema,
  type CreateProductInput,
  type ListCategoriesQuery,
  type ListProductsQuery,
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
    private readonly loadCategories: DbLoadCategories,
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
  findAll(
    @Query(new ZodValidationPipe(listProductsSchema)) query: ListProductsQuery,
  ): Promise<ProductPage> {
    return this.loadAllProduct.load(query);
  }

  @Public()
  @Get('categories')
  findCategories(
    @Query(new ZodValidationPipe(listCategoriesSchema))
    query: ListCategoriesQuery,
  ): Promise<CategorySummary[]> {
    return this.loadCategories.load(query);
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
    @Body(new ZodValidationPipe(updateProductSchema))
    { expectedStock, ...info }: UpdateProductInput,
  ): Promise<Product> {
    return this.updateProduct.update(id, info, expectedStock);
  }

  @Roles([Role.ADMIN])
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIdPipe) id: number): Promise<void> {
    return this.deleteProduct.delete(id);
  }
}
