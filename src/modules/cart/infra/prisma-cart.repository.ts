import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../infra/db/prisma/prisma-service';
import { toProductImage } from '../../products/domain/product-image';
import { STORED_IMAGES } from '../../products/infra/prisma-product-image.args';
import { CartLine } from '../domain/cart';
import { CartRepository } from '../domain/cart.repository';

const isForeignKeyViolation = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === 'P2003';

@Injectable()
export class PrismaCartRepository implements CartRepository {
  constructor(private readonly prisma: PrismaService) {}

  async load(accountId: number): Promise<CartLine[]> {
    const records = await this.prisma.cartItem.findMany({
      where: { accountId },
      orderBy: [{ createdAt: 'asc' }, { productId: 'asc' }],
      select: {
        productId: true,
        quantity: true,
        product: {
          select: {
            name: true,
            price: true,
            stock: true,
            status: true,
            images: { ...STORED_IMAGES, take: 1 },
          },
        },
      },
    });
    return records.map(({ productId, quantity, product }) => ({
      productId,
      name: product.name,
      price: product.price.toNumber(),
      stock: product.stock,
      active: product.status,
      quantity,
      image: product.images[0] ? toProductImage(product.images[0]) : null,
    }));
  }

  async setItem(
    accountId: number,
    productId: number,
    quantity: number,
  ): Promise<boolean> {
    try {
      await this.prisma.cartItem.upsert({
        where: { accountId_productId: { accountId, productId } },
        create: { accountId, productId, quantity },
        update: { quantity },
      });
      return true;
    } catch (error) {
      if (isForeignKeyViolation(error)) return false;
      throw error;
    }
  }

  async removeItem(accountId: number, productId: number): Promise<boolean> {
    const { count } = await this.prisma.cartItem.deleteMany({
      where: { accountId, productId },
    });
    return count > 0;
  }
}
