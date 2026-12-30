import {
  Controller,
  Get,
  Global,
  INestApplication,
  Module,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';
import { PrismaService } from '../../infra/db/prisma/prisma-service';
import { Role } from '../../shared/constants/role';
import { Roles } from '../../shared/decorators/roles.decorator';
import { AuthModule } from './auth.module';
import { AccountRepository } from './domain/account.repository';
import { PasswordHasher } from './domain/password-hasher';
import { RevokedTokenRepository } from './domain/revoked-token.repository';
import { TokenSigner } from './domain/token-signer';
import { AuthController } from './http/auth.controller';
import { BcryptPasswordHasher } from './infra/bcrypt-password-hasher';
import { JwtTokenSigner } from './infra/jwt-token-signer';
import { PrismaAccountRepository } from './infra/prisma-account.repository';
import { PrismaRevokedTokenRepository } from './infra/prisma-revoked-token.repository';

jest.mock('@nestjs/config', () => ({ ConfigService: class ConfigService {} }));

@Global()
@Module({
  providers: [
    {
      provide: ConfigService,
      useValue: {
        get: (key: string) =>
          key === 'RATE_LIMIT_PER_MINUTE' ? 100 : 'any_secret',
      },
    },
  ],
  exports: [ConfigService],
})
class FakeConfigModule {}

@Roles([Role.ADMIN])
@Controller('admin')
class AdminController {
  @Get()
  find() {
    return { ok: true };
  }
}

describe('AuthModule', () => {
  const revokedToken = {
    findUnique: jest.fn().mockResolvedValue(null),
    createMany: jest.fn(),
    deleteMany: jest.fn(),
  };
  let moduleRef: TestingModule;
  let app: INestApplication<Server>;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [FakeConfigModule, AuthModule],
      controllers: [AdminController],
    })
      .overrideProvider(PrismaService)
      .useValue({ revokedToken })
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(() => app.close());

  it('resolves the controller with its use cases', () => {
    expect(moduleRef.get(AuthController)).toBeInstanceOf(AuthController);
  });

  it('binds the contracts to their implementations', () => {
    expect(moduleRef.get(AccountRepository)).toBeInstanceOf(
      PrismaAccountRepository,
    );
    expect(moduleRef.get(PasswordHasher)).toBeInstanceOf(BcryptPasswordHasher);
    expect(moduleRef.get(RevokedTokenRepository)).toBeInstanceOf(
      PrismaRevokedTokenRepository,
    );
    expect(moduleRef.get(TokenSigner)).toBeInstanceOf(JwtTokenSigner);
  });

  it('requires a token in every module of the application', async () => {
    await request(app.getHttpServer()).get('/admin').expect(401);
  });

  it('closes the session of the token on logout', async () => {
    const expiresIn = 600;
    const token = moduleRef
      .get(JwtService, { strict: false })
      .sign({ sub: 1, role: Role.CUSTOMER }, { jwtid: 'closed_id', expiresIn });
    const { exp } = moduleRef
      .get(JwtService, { strict: false })
      .decode<{ exp: number }>(token);

    await request(app.getHttpServer())
      .post('/auth/logout')
      .set('Authorization', `Bearer ${token}`)
      .expect(204);
    await request(app.getHttpServer()).post('/auth/logout').expect(401);

    expect(revokedToken.createMany).toHaveBeenCalledTimes(1);
    expect(revokedToken.createMany).toHaveBeenCalledWith({
      data: [{ id: 'closed_id', expiresAt: new Date(exp * 1000) }],
      skipDuplicates: true,
    });
  });

  it.each([
    [Role.CUSTOMER, 403],
    [Role.ADMIN, 200],
  ])('checks the role after the token: %s gets %i', async (role, status) => {
    const token = moduleRef
      .get(JwtService, { strict: false })
      .sign({ sub: 1, role }, { jwtid: 'any_token_id' });

    await request(app.getHttpServer())
      .get('/admin')
      .set('Authorization', `Bearer ${token}`)
      .expect(status);
  });
});
