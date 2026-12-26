import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../infra/db/prisma/prisma-service';
import { AuthModule } from './auth.module';
import { AccountRepository } from './domain/account.repository';
import { PasswordHasher } from './domain/password-hasher';
import { AuthController } from './http/auth.controller';
import { BcryptPasswordHasher } from './infra/bcrypt-password-hasher';
import { PrismaAccountRepository } from './infra/prisma-account.repository';

jest.mock('@nestjs/config', () => ({ ConfigService: class ConfigService {} }));

@Global()
@Module({
  providers: [
    { provide: ConfigService, useValue: { get: () => 'any_secret' } },
  ],
  exports: [ConfigService],
})
class FakeConfigModule {}

describe('AuthModule', () => {
  let moduleRef: TestingModule;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [FakeConfigModule, AuthModule],
    })
      .overrideProvider(PrismaService)
      .useValue({})
      .compile();
  });

  it('resolves the controller with its use cases', () => {
    expect(moduleRef.get(AuthController)).toBeInstanceOf(AuthController);
  });

  it('binds the contracts to their implementations', () => {
    expect(moduleRef.get(AccountRepository)).toBeInstanceOf(
      PrismaAccountRepository,
    );
    expect(moduleRef.get(PasswordHasher)).toBeInstanceOf(BcryptPasswordHasher);
  });
});
