import { Role } from '../../../shared/constants/role';
import { DbAddAccount } from './db-add-account';

const data = {
  name: 'any_name',
  email: 'any_email@mail.com',
  password: 'any_password',
};
const account = {
  id: 1,
  ...data,
  password: 'hashed_password',
  role: Role.CUSTOMER,
};

const makeSut = () => {
  const passwordHasher = {
    hash: jest.fn().mockResolvedValue('hashed_password'),
    compare: jest.fn(),
  };
  const accountRepository = {
    add: jest.fn().mockResolvedValue(account),
    loadByEmail: jest.fn(),
  };
  const sut = new DbAddAccount(passwordHasher, accountRepository);
  return { sut, passwordHasher, accountRepository };
};

describe('DbAddAccount', () => {
  it('saves a customer account with the hashed password', async () => {
    const { sut, passwordHasher, accountRepository } = makeSut();

    await sut.add(data);

    expect(passwordHasher.hash).toHaveBeenCalledWith('any_password');
    expect(accountRepository.add).toHaveBeenCalledWith({
      ...data,
      password: 'hashed_password',
      role: Role.CUSTOMER,
    });
  });

  it('saves the account with the given role', async () => {
    const { sut, accountRepository } = makeSut();

    await sut.add(data, Role.ADMIN);

    expect(accountRepository.add).toHaveBeenCalledWith(
      expect.objectContaining({ role: Role.ADMIN }),
    );
  });

  it('ignores a role sent with the account data', async () => {
    const { sut, accountRepository } = makeSut();
    const input = { ...data, role: Role.ADMIN };

    await sut.add(input);

    expect(accountRepository.add).toHaveBeenCalledWith(
      expect.objectContaining({ role: Role.CUSTOMER }),
    );
  });

  it('returns only the public fields', async () => {
    const { sut } = makeSut();

    await expect(sut.add(data)).resolves.toEqual({
      id: 1,
      name: data.name,
      email: data.email,
    });
  });

  it('throws when the hasher throws', async () => {
    const { sut, passwordHasher } = makeSut();
    passwordHasher.hash.mockRejectedValueOnce(new Error('hash failed'));

    await expect(sut.add(data)).rejects.toThrow('hash failed');
  });

  it('throws when the repository throws', async () => {
    const { sut, accountRepository } = makeSut();
    accountRepository.add.mockRejectedValueOnce(new Error('db down'));

    await expect(sut.add(data)).rejects.toThrow('db down');
  });
});
