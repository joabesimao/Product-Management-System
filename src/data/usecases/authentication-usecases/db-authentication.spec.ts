import { JwtService } from '@nestjs/jwt';
import { AuthenticationModel } from '../../../domain/usecases/authentication/authentication';
import { AccountModel } from '../../../domain/models/account/account';
import { LoadAccountByEmailRepository } from '../../protocols/authentication/load-account-by-email';
import { HashComparer } from '../../protocols/criptography/hash-comparer';
import { AccountPostgresRepository } from '../../../infra/db/postgres/repositories/account-postgres-repository';
import { BcryptComparer } from '../../../infra/bcrypt-adapter/bcrypt';
import { DbAuthentication } from './db-authentication';

const makeFakeAccount = (): AccountModel => ({
  id: 1,
  name: 'any_name',
  email: 'any_email@email.com',
  password: 'hashed_password',
});

const makeFakeAuthentication = (): AuthenticationModel => ({
  email: 'any_email@email.com',
  password: 'any_password',
});

const makeLoadAccountByEmailRepository = (): LoadAccountByEmailRepository => ({
  loadAccountByEmail: () => Promise.resolve(makeFakeAccount()),
});

const makeHashComparer = (): HashComparer => ({
  compare: () => Promise.resolve(true),
});

interface SutTypes {
  sut: DbAuthentication;
  loadAccountByEmailRepositoryStub: LoadAccountByEmailRepository;
  hashComparerStub: HashComparer;
  jwtService: JwtService;
}

const makeSut = (): SutTypes => {
  const loadAccountByEmailRepositoryStub = makeLoadAccountByEmailRepository();
  const hashComparerStub = makeHashComparer();
  const jwtService = new JwtService({ secret: 'any_secret' });
  jest.spyOn(jwtService, 'sign').mockReturnValue('any_token');
  const sut = new DbAuthentication(
    loadAccountByEmailRepositoryStub as AccountPostgresRepository,
    hashComparerStub as BcryptComparer,
    jwtService,
  );
  return {
    sut,
    loadAccountByEmailRepositoryStub,
    hashComparerStub,
    jwtService,
  };
};

describe('DbAuthentication UseCase', () => {
  test('Should call LoadAccountByEmailRepository with correct email', async () => {
    const { sut, loadAccountByEmailRepositoryStub } = makeSut();
    const loadSpy = jest.spyOn(
      loadAccountByEmailRepositoryStub,
      'loadAccountByEmail',
    );
    await sut.auth(makeFakeAuthentication());
    expect(loadSpy).toHaveBeenCalledWith('any_email@email.com');
  });

  test('Should return null if LoadAccountByEmailRepository returns null', async () => {
    const { sut, loadAccountByEmailRepositoryStub } = makeSut();
    jest
      .spyOn(loadAccountByEmailRepositoryStub, 'loadAccountByEmail')
      .mockResolvedValueOnce(null);
    const accessToken = await sut.auth(makeFakeAuthentication());
    expect(accessToken).toBeNull();
  });

  test('Should throw if LoadAccountByEmailRepository throws', async () => {
    const { sut, loadAccountByEmailRepositoryStub } = makeSut();
    jest
      .spyOn(loadAccountByEmailRepositoryStub, 'loadAccountByEmail')
      .mockRejectedValueOnce(new Error());
    await expect(sut.auth(makeFakeAuthentication())).rejects.toThrow();
  });

  test('Should call HashComparer with correct values', async () => {
    const { sut, hashComparerStub } = makeSut();
    const compareSpy = jest.spyOn(hashComparerStub, 'compare');
    await sut.auth(makeFakeAuthentication());
    expect(compareSpy).toHaveBeenCalledWith('any_password', 'hashed_password');
  });

  test('Should return null if HashComparer returns false', async () => {
    const { sut, hashComparerStub } = makeSut();
    jest.spyOn(hashComparerStub, 'compare').mockResolvedValueOnce(false);
    const accessToken = await sut.auth(makeFakeAuthentication());
    expect(accessToken).toBeNull();
  });

  test('Should throw if HashComparer throws', async () => {
    const { sut, hashComparerStub } = makeSut();
    jest.spyOn(hashComparerStub, 'compare').mockRejectedValueOnce(new Error());
    await expect(sut.auth(makeFakeAuthentication())).rejects.toThrow();
  });

  test('Should sign the token with the account id', async () => {
    const { sut, jwtService } = makeSut();
    const signSpy = jest.spyOn(jwtService, 'sign');
    await sut.auth(makeFakeAuthentication());
    expect(signSpy).toHaveBeenCalledWith({ sub: 1 });
  });

  test('Should throw if JwtService throws', async () => {
    const { sut, jwtService } = makeSut();
    jest.spyOn(jwtService, 'sign').mockImplementationOnce(() => {
      throw new Error();
    });
    await expect(sut.auth(makeFakeAuthentication())).rejects.toThrow();
  });

  test('Should return an access token on success', async () => {
    const { sut } = makeSut();
    const accessToken = await sut.auth(makeFakeAuthentication());
    expect(accessToken).toBe('any_token');
  });
});
