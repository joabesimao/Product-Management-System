import { AccountModel } from '../../../../domain/models/account/account';
import { AddAccountModel } from '../../../../domain/usecases/signup/add-account';
import { AddAccountRepository } from '../../../protocols/account-usecases/add-account-repository';
import { Hasher } from '../../../protocols/criptography/hasher';
import { BcryptHasher } from '../../../../infra/bcrypt-adapter/bcrypt';
import { AccountPostgresRepository } from '../../../../infra/db/postgres/repositories/account-postgres-repository';
import { DbAddAccount } from './db-add-account';

const makeFakeAccountData = (): AddAccountModel => ({
  name: 'any_name',
  email: 'any_email@email.com',
  password: 'any_password',
});

const makeFakeAccount = (): AccountModel => ({
  id: 1,
  name: 'any_name',
  email: 'any_email@email.com',
  password: 'hashed_password',
});

const makeHasher = (): Hasher => ({
  hash: () => Promise.resolve('hashed_password'),
});

const makeAddAccountRepository = (): AddAccountRepository => ({
  add: () => Promise.resolve(makeFakeAccount()),
});

interface SutTypes {
  sut: DbAddAccount;
  hasherStub: Hasher;
  addAccountRepositoryStub: AddAccountRepository;
}

const makeSut = (): SutTypes => {
  const hasherStub = makeHasher();
  const addAccountRepositoryStub = makeAddAccountRepository();
  const sut = new DbAddAccount(
    hasherStub as BcryptHasher,
    addAccountRepositoryStub as AccountPostgresRepository,
  );
  return { sut, hasherStub, addAccountRepositoryStub };
};

describe('DbAddAccount UseCase', () => {
  test('Should save the account with the hashed password', async () => {
    const { sut, addAccountRepositoryStub } = makeSut();
    const addSpy = jest.spyOn(addAccountRepositoryStub, 'add');
    await sut.add(makeFakeAccountData());
    expect(addSpy).toHaveBeenCalledWith({
      name: 'any_name',
      email: 'any_email@email.com',
      password: 'hashed_password',
    });
  });

  test('Should not return the password', async () => {
    const { sut } = makeSut();
    const account = await sut.add(makeFakeAccountData());
    expect(account).toEqual({
      id: 1,
      name: 'any_name',
      email: 'any_email@email.com',
    });
  });

  test('Should throw if Hasher throws', async () => {
    const { sut, hasherStub } = makeSut();
    jest.spyOn(hasherStub, 'hash').mockRejectedValueOnce(new Error());
    await expect(sut.add(makeFakeAccountData())).rejects.toThrow();
  });

  test('Should throw if AddAccountRepository throws', async () => {
    const { sut, addAccountRepositoryStub } = makeSut();
    jest
      .spyOn(addAccountRepositoryStub, 'add')
      .mockRejectedValueOnce(new Error());
    await expect(sut.add(makeFakeAccountData())).rejects.toThrow();
  });
});
