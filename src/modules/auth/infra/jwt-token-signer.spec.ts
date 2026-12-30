import { JwtService } from '@nestjs/jwt';
import { Role } from '../../../shared/constants/role';
import { JwtTokenSigner } from './jwt-token-signer';

describe('JwtTokenSigner', () => {
  it('signs only the account id, the role and a token id', () => {
    const jwtService = new JwtService({ secret: 'any_secret' });
    const account = { id: 1, role: Role.ADMIN, password: 'hashed_password' };

    const token = new JwtTokenSigner(jwtService).sign(account);

    expect(jwtService.verify<object>(token)).toEqual({
      sub: 1,
      role: Role.ADMIN,
      jti: expect.any(String) as string,
      iat: expect.any(Number) as number,
    });
  });

  it('gives each token its own id', () => {
    const jwtService = new JwtService({ secret: 'any_secret' });
    const sut = new JwtTokenSigner(jwtService);
    const account = { id: 1, role: Role.CUSTOMER };
    const idOf = (token: string) =>
      jwtService.verify<{ jti: string }>(token).jti;

    expect(idOf(sut.sign(account))).not.toBe(idOf(sut.sign(account)));
  });
});
