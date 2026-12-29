import { JwtService } from '@nestjs/jwt';
import { Role } from '../../../shared/constants/role';
import { JwtTokenSigner } from './jwt-token-signer';

describe('JwtTokenSigner', () => {
  it('signs only the account id and role', () => {
    const jwtService = new JwtService({ secret: 'any_secret' });
    const account = { id: 1, role: Role.ADMIN, password: 'hashed_password' };

    const token = new JwtTokenSigner(jwtService).sign(account);

    expect(jwtService.verify<object>(token)).toEqual({
      sub: 1,
      role: Role.ADMIN,
      iat: expect.any(Number) as number,
    });
  });
});
