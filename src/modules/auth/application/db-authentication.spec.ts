import { JwtService } from '@nestjs/jwt';
import { Role } from '../../../shared/constants/role';
import { UnauthorizedError } from '../../../shared/errors';
import { DbAuthentication } from './db-authentication';

const credentials = { email: 'any_email@mail.com', password: 'any_password' };
const account = {
  id: 1,
  name: 'any_name',
  email: credentials.email,
  password: 'hashed_password',
  role: Role.ADMIN,
};

const makeSut = () => {
  const accountRepository = {
    add: jest.fn(),
    loadByEmail: jest.fn().mockResolvedValue(account),
  };
  const passwordHasher = {
    hash: jest.fn(),
    compare: jest.fn().mockResolvedValue(true),
  };
  const jwtService = new JwtService({ secret: 'any_secret' });
  const sut = new DbAuthentication(
    accountRepository,
    passwordHasher,
    jwtService,
  );
  return { sut, accountRepository, passwordHasher, jwtService };
};

describe('DbAuthentication', () => {
  it('returns a token signed with the account id and role', async () => {
    const { sut, accountRepository, passwordHasher, jwtService } = makeSut();

    const token = await sut.auth(credentials);

    expect(jwtService.verify<object>(token)).toMatchObject({
      sub: 1,
      role: Role.ADMIN,
    });
    expect(accountRepository.loadByEmail).toHaveBeenCalledWith(
      credentials.email,
    );
    expect(passwordHasher.compare).toHaveBeenCalledWith(
      'any_password',
      'hashed_password',
    );
  });

  it('throws UnauthorizedError when the account does not exist', async () => {
    const { sut, accountRepository, passwordHasher } = makeSut();
    accountRepository.loadByEmail.mockResolvedValueOnce(null);

    await expect(sut.auth(credentials)).rejects.toThrow(UnauthorizedError);
    expect(passwordHasher.compare).toHaveBeenCalledWith('any_password', null);
  });

  it('throws UnauthorizedError when the password is wrong', async () => {
    const { sut, passwordHasher } = makeSut();
    passwordHasher.compare.mockResolvedValueOnce(false);

    await expect(sut.auth(credentials)).rejects.toThrow(UnauthorizedError);
  });

  it('throws when the repository throws', async () => {
    const { sut, accountRepository } = makeSut();
    accountRepository.loadByEmail.mockRejectedValueOnce(new Error('db down'));

    await expect(sut.auth(credentials)).rejects.toThrow('db down');
  });

  it('throws when the hasher throws', async () => {
    const { sut, passwordHasher } = makeSut();
    passwordHasher.compare.mockRejectedValueOnce(new Error('hash failed'));

    await expect(sut.auth(credentials)).rejects.toThrow('hash failed');
  });

  it('throws when the token cannot be signed', async () => {
    const { sut, jwtService } = makeSut();
    jest.spyOn(jwtService, 'sign').mockImplementationOnce(() => {
      throw new Error('sign failed');
    });

    await expect(sut.auth(credentials)).rejects.toThrow('sign failed');
  });
});
