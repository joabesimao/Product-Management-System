import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../infra/db/prisma/prisma-service';
import { TRANSACTION_OPTIONS } from '../../../infra/db/prisma/transaction-options';
import { StockChangedError } from '../../../shared/errors';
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
import { toProductImage } from '../domain/product-image';
import { ProductRepository } from '../domain/product.repository';
import { normalizeSearchText } from './normalize-search-text';
import { STORED_IMAGES } from '../../../infra/db/prisma/stored-images';

const INCLUDE_IMAGES = {
  images: STORED_IMAGES,
} satisfies Prisma.ProductInclude;

type ProductRecord = Prisma.ProductGetPayload<{
  include: typeof INCLUDE_IMAGES;
}>;

const toProduct = ({ images, ...record }: ProductRecord): Product => ({
  ...record,
  price: record.price.toNumber(),
  images: images.map(toProductImage),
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
      include: INCLUDE_IMAGES,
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
        include: INCLUDE_IMAGES,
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
    const record = await this.prisma.product.findUnique({
      where: { id },
      include: INCLUDE_IMAGES,
    });
    return record && toProduct(record);
  }

  update(
    id: number,
    info: Partial<ProductModel>,
    expectedStock?: number,
  ): Promise<Product | null> {
    return this.prisma.$transaction(async (tx) => {
      // The stock is compared by the same statement that writes it, so a sale
      // made in the meantime is never overwritten.
      const { count } = await tx.product.updateMany({
        where: { id, stock: expectedStock },
        data: info,
      });
      const record = await tx.product.findUnique({
        where: { id },
        include: INCLUDE_IMAGES,
      });
      if (!record) return null;
      if (!count) throw new StockChangedError();
      return toProduct(record);
    }, TRANSACTION_OPTIONS);
  }

  delete(id: number): Promise<string[] | null> {
    return this.prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<
        { id: number }[]
      >`SELECT "id" FROM "Product" WHERE "id" = ${id} FOR UPDATE`;
      if (!rows.length) return null;
      const images = await tx.productImage.findMany({
        where: { productId: id },
        select: STORED_IMAGES.select,
      });
      await tx.product.delete({ where: { id }, select: { id: true } });
      return images.map(({ fileKey }) => fileKey);
    }, TRANSACTION_OPTIONS);
  }
}
