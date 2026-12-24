import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import type { Product } from '../../../domain/models/product/product';
import {
  AddProductToken,
  type AddProduct,
} from '../../../domain/usecases/product/add-product/add-product';
import {
  DeleteProductToken,
  type DeleteProductById,
} from '../../../domain/usecases/product/delete-product/delete-product';
import {
  LoadAllProductToken,
  type LoadAllProduct,
} from '../../../domain/usecases/product/load-all-product/load-all-product';
import {
  LoadOneProductToken,
  type LoadProductById,
} from '../../../domain/usecases/product/load-one-product/load-one-product';
import {
  UpdateProductToken,
  type UpdateProduct,
} from '../../../domain/usecases/product/update-product/update-product';
import {
  createProductSchema,
  updateProductSchema,
  type CreateProductInput,
  type UpdateProductInput,
} from '../../../infra/nest/schemas/product.schema';
import { ParseIdPipe } from '../../../shared/pipes/parse-id.pipe';
import { ZodValidationPipe } from '../../../shared/pipes/zod-validation.pipe';

@Controller('products')
export class ProductsController {
  constructor(
    @Inject(AddProductToken)
    private readonly addProduct: AddProduct,
    @Inject(LoadAllProductToken)
    private readonly loadAllProduct: LoadAllProduct,
    @Inject(LoadOneProductToken)
    private readonly loadOneProduct: LoadProductById,
    @Inject(UpdateProductToken)
    private readonly updateProduct: UpdateProduct,
    @Inject(DeleteProductToken)
    private readonly deleteProduct: DeleteProductById,
  ) {}

  @Post()
  create(
    @Body(new ZodValidationPipe(createProductSchema)) body: CreateProductInput,
  ): Promise<Product> {
    return this.addProduct.add(body);
  }

  @Get()
  findAll(): Promise<Product[]> {
    return this.loadAllProduct.load();
  }

  @Get(':id')
  findOne(@Param('id', ParseIdPipe) id: number): Promise<Product> {
    return this.loadOneProduct.loadOne(id);
  }

  @Put(':id')
  update(
    @Param('id', ParseIdPipe) id: number,
    @Body(new ZodValidationPipe(updateProductSchema)) body: UpdateProductInput,
  ): Promise<Product> {
    return this.updateProduct.update(id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIdPipe) id: number): Promise<void> {
    return this.deleteProduct.delete(id);
  }
}
