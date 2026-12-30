import { Controller, Get, INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';
import { Role } from '../../../shared/constants/role';
import { Public } from '../../../shared/decorators/public.decorator';
import { Roles } from '../../../shared/decorators/roles.decorator';
import { RevokedTokenRepository } from '../domain/revoked-token.repository';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';

@Controller('any')
class AnyRoleController {
  @Get()
  find() {
    return { ok: true };
  }
}

@Roles([Role.ADMIN])
@Controller('admin')
class AdminController {
  @Get()
  find() {
    return { ok: true };
  }

  @Roles([Role.ADMIN, Role.CUSTOMER])
  @Get('shared')
  findShared() {
    return { ok: true };
  }

  @Public()
  @Get('misconfigured')
  findMisconfigured() {
    return { ok: true };
  }
}

const forbidden = {
  statusCode: 403,
  error: 'Forbidden',
  message: 'Insufficient permissions',
};

describe('RolesGuard', () => {
  let app: INestApplication<Server>;
  let jwtService: JwtService;

  const getAs = (role: Role, path: string) =>
    request(app.getHttpServer())
      .get(path)
      .set('Authorization', `Bearer ${jwtService.sign({ sub: 1, role })}`);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        JwtModule.register({
          secret: 'any_secret',
          signOptions: { expiresIn: '1h', jwtid: 'any_token_id' },
        }),
      ],
      controllers: [AnyRoleController, AdminController],
      providers: [
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        {
          provide: RevokedTokenRepository,
          useValue: { isRevoked: () => Promise.resolve(false) },
        },
        { provide: APP_GUARD, useClass: RolesGuard },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    jwtService = moduleRef.get(JwtService);
  });

  afterAll(() => app.close());

  it('allows any authenticated user when no role is required', async () => {
    await getAs(Role.CUSTOMER, '/any').expect(200, { ok: true });
  });

  it('allows a user with the required role', async () => {
    await getAs(Role.ADMIN, '/admin').expect(200, { ok: true });
  });

  it('responds 403 to a user without the required role', async () => {
    await getAs(Role.CUSTOMER, '/admin').expect(403, forbidden);
  });

  it('prefers the roles of the method over the class', async () => {
    await getAs(Role.CUSTOMER, '/admin/shared').expect(200, { ok: true });
  });

  it('responds 401 before checking the role when there is no token', async () => {
    await request(app.getHttpServer()).get('/admin').expect(401);
  });

  it('denies a public route that also requires a role', async () => {
    await request(app.getHttpServer())
      .get('/admin/misconfigured')
      .expect(403, forbidden);
  });
});
