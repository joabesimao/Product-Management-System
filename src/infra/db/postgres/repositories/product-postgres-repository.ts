import { PrismaService } from '../../../db/prisma/prisma-service';

import {
  AddProductRepository,
  DeleteProductRepository,
  LoadAllProductRepository,
  LoadOneProductRepository,
  UpdateProductRepository,
} from '../../../../data/protocols/db/product';
import { Product } from '../../../../domain/models/product/product';
import { AddProductModel } from '../../../../domain/usecases/product/add-product/add-product';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

const isRecordNotFound = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === 'P2025';

@Injectable()
export class ProductPostgresRepository
  implements
    AddProductRepository,
    DeleteProductRepository,
    LoadAllProductRepository,
    LoadOneProductRepository,
    UpdateProductRepository
{
  constructor(private readonly prisma: PrismaService) {}

  async add(product: AddProductModel): Promise<Product> {
    const newProduct = await this.prisma.product.create({
      data: {
        name: product.name,
        description: product.description,
        price: product.price,
        stock: product.stock,
        category: product.category,
        status: product.status,
      },
    });
    return newProduct as unknown as Product;
  }
  async delete(id: number): Promise<boolean> {
    try {
      await this.prisma.product.delete({ where: { id } });
      return true;
    } catch (error) {
      if (isRecordNotFound(error)) return false;
      throw error;
    }
  }
  async loadAll(): Promise<Product[]> {
    const products = await this.prisma.product.findMany();
    return products as unknown as Product[];
  }
  async loadOne(id: number): Promise<Product | null> {
    const product = await this.prisma.product.findUnique({
      where: { id },
    });
    return product as unknown as Product | null;
  }
  async update(id: number, info: Partial<Product>): Promise<Product | null> {
    try {
      const updatedProduct = await this.prisma.product.update({
        where: { id },
        data: info,
      });
      return updatedProduct as unknown as Product;
    } catch (error) {
      if (isRecordNotFound(error)) return null;
      throw error;
    }
  }
}
