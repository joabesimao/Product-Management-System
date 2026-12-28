import { Injectable } from '@nestjs/common';
import { Prisma, Product as ProductRecord } from '@prisma/client';
import { PrismaService } from '../../../infra/db/prisma/prisma-service';
import {
  CategoryQuery,
  CategorySummary,
  Product,
  ProductFilters,
  ProductList,
  ProductModel,
  ProductQuery,
  ProductSort,
  ProductVisibility,
} from '../domain/product';
import { ProductRepository } from '../domain/product.repository';
import { normalizeSearchText } from './normalize-search-text';

const isRecordNotFound = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === 'P2025';

const toProduct = (record: ProductRecord): Product => ({
  ...record,
  price: record.price.toNumber(),
});

const escapeLike = (text: string): string => text.replace(/[\\%_]/g, '\\$&');

const ORDER_BY: Record<ProductSort, Prisma.ProductOrderByWithRelationInput[]> =
  {
    newest: [{ createdAt: 'desc' }, { id: 'desc' }],
    price_asc: [{ price: 'asc' }, { id: 'asc' }],
    price_desc: [{ price: 'desc' }, { id: 'desc' }],
    name_asc: [{ searchText: 'asc' }, { id: 'asc' }],
  };

const toSearchFilters = (search: string): Prisma.ProductWhereInput[] =>
  normalizeSearchText(search)
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => ({ searchText: { contains: escapeLike(word) } }));

const buildWhere = ({
  category,
  search,
  minPrice,
  maxPrice,
  inStock,
  includeInactive = false,
}: ProductFilters & ProductVisibility): Prisma.ProductWhereInput => {
  const where: Prisma.ProductWhereInput = {
    category,
    status: includeInactive ? undefined : true,
  };
  const searchFilters = search ? toSearchFilters(search) : [];
  if (searchFilters.length) {
    where.AND = searchFilters;
  }
  if (minPrice !== undefined || maxPrice !== undefined) {
    where.price = { gte: minPrice, lte: maxPrice };
  }
  if (inStock) {
    where.stock = { gt: 0 };
  }
  return where;
};

@Injectable()
export class PrismaProductRepository implements ProductRepository {
  constructor(private readonly prisma: PrismaService) {}

  async add(product: ProductModel): Promise<Product> {
    const record = await this.prisma.product.create({
      data: {
        name: product.name,
        description: product.description,
        price: product.price,
        stock: product.stock,
        category: product.category,
        status: product.status,
      },
    });
    return toProduct(record);
  }

  async loadAll(query: ProductQuery): Promise<ProductList> {
    const { page, limit, sort } = query;
    const where = buildWhere(query);
    const [records, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        orderBy: sort ? ORDER_BY[sort] : { id: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.product.count({ where }),
    ]);
    return { items: records.map(toProduct), total };
  }

  async loadCategories(query: CategoryQuery): Promise<CategorySummary[]> {
    const groups = await this.prisma.product.groupBy({
      by: ['category'],
      where: buildWhere(query),
      _count: true,
      _min: { price: true },
    });
    return groups.map(({ category, _count, _min }) => ({
      name: category,
      total: _count,
      minPrice: _min.price!.toNumber(),
    }));
  }

  async loadOne(id: number): Promise<Product | null> {
    const record = await this.prisma.product.findUnique({ where: { id } });
    return record && toProduct(record);
  }

  async update(
    id: number,
    info: Partial<ProductModel>,
  ): Promise<Product | null> {
    try {
      const record = await this.prisma.product.update({
        where: { id },
        data: info,
      });
      return toProduct(record);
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
