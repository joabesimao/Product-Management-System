import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule, ThrottlerStorage } from '@nestjs/throttler';
import type { Env } from '../../infra/config/env';
import { PrismaModule } from '../../infra/nest/modules/prisma-module';
import { ApiThrottlerGuard } from '../../shared/throttling/api-throttler.guard';
import { DbAddAccount } from './application/db-add-account';
import { DbAuthentication } from './application/db-authentication';
import { DbLogout } from './application/db-logout';
import { AccountRepository } from './domain/account.repository';
import { PasswordHasher } from './domain/password-hasher';
import { RevokedTokenRepository } from './domain/revoked-token.repository';
import { TokenSigner } from './domain/token-signer';
import { authThrottlers } from './http/auth-throttler.guard';
import { AuthController } from './http/auth.controller';
import { JwtAuthGuard } from './http/jwt-auth.guard';
import { LogoutController } from './http/logout.controller';
import { RolesGuard } from './http/roles.guard';
import { BcryptPasswordHasher } from './infra/bcrypt-password-hasher';
import { JwtTokenSigner } from './infra/jwt-token-signer';
import { PrismaAccountRepository } from './infra/prisma-account.repository';
import { PrismaRevokedTokenRepository } from './infra/prisma-revoked-token.repository';

@Module({
  imports: [
    PrismaModule,
    ThrottlerModule.forRoot(authThrottlers),
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        secret: config.get('JWT_SECRET', { infer: true }),
        signOptions: { expiresIn: '1h' },
      }),
    }),
  ],
  controllers: [AuthController, LogoutController],
  providers: [
    DbAddAccount,
    DbAuthentication,
    DbLogout,
    { provide: AccountRepository, useClass: PrismaAccountRepository },
    { provide: PasswordHasher, useClass: BcryptPasswordHasher },
    {
      provide: RevokedTokenRepository,
      useClass: PrismaRevokedTokenRepository,
    },
    { provide: TokenSigner, useClass: JwtTokenSigner },
    {
      provide: APP_GUARD,
      inject: [ConfigService, ThrottlerStorage, Reflector],
      useFactory: (
        config: ConfigService<Env, true>,
        storage: ThrottlerStorage,
        reflector: Reflector,
      ) =>
        new ApiThrottlerGuard(
          config.get('RATE_LIMIT_PER_MINUTE', { infer: true }),
          storage,
          reflector,
        ),
    },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AuthModule {}
