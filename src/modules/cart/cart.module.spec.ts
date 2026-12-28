import { Test } from '@nestjs/testing';
import { PrismaService } from '../../infra/db/prisma/prisma-service';
import { ImageStorage } from '../products/domain/image-storage';
import { CartModule } from './cart.module';
import { CartRepository } from './domain/cart.repository';
import { CartController } from './http/cart.controller';
import { PrismaCartRepository } from './infra/prisma-cart.repository';

jest.mock('@nestjs/config', () => ({ ConfigService: class ConfigService {} }));

describe('CartModule', () => {
  it('resolves the controller and the Prisma repository', async () => {
    const moduleRef = await Test.createTestingModule({ imports: [CartModule] })
      .overrideProvider(PrismaService)
      .useValue({})
      .overrideProvider(ImageStorage)
      .useValue({})
      .compile();

    expect(moduleRef.get(CartController)).toBeInstanceOf(CartController);
    expect(moduleRef.get(CartRepository)).toBeInstanceOf(PrismaCartRepository);
  });
});
