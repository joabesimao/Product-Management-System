import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../infra/db/prisma/prisma-service';
import {
  Pagination,
  Product,
  ProductList,
  ProductModel,
} from '../domain/product';
import { ProductRepository } from '../domain/product.repository';

const isRecordNotFound = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === 'P2025';

@Injectable()
export class PrismaProductRepository implements ProductRepository {
  constructor(private readonly prisma: PrismaService) {}

  async add(product: ProductModel): Promise<Product> {
    return this.prisma.product.create({
      data: {
        name: product.name,
        description: product.description,
        price: product.price,
        stock: product.stock,
        category: product.category,
        status: product.status,
      },
    });
  }

  async loadAll({ page, limit }: Pagination): Promise<ProductList> {
    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        orderBy: { id: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.product.count(),
    ]);
    return { items, total };
  }

  async loadOne(id: number): Promise<Product | null> {
    return this.prisma.product.findUnique({ where: { id } });
  }

  async update(
    id: number,
    info: Partial<ProductModel>,
  ): Promise<Product | null> {
    try {
      return await this.prisma.product.update({ where: { id }, data: info });
    } catch (error) {
      if (isRecordNotFound(error)) return null;
      throw error;
    }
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
}
