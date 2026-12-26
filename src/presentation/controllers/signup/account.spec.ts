import { DbAddAccount } from '../../../data/usecases/account-usescases/add-account/db-add-account';
import { EmailInUseError } from '../../../shared/errors';
import { ok, serverError } from '../../helpers/http/http-helper';
import { SignupController } from './account';

const body = {
  name: 'any_name',
  email: 'any_email@mail.com',
  password: 'any_password',
};
const account = { id: 1, name: body.name, email: body.email };

const makeSut = () => {
  const addAccount = { add: jest.fn().mockResolvedValue(account) };
  const sut = new SignupController(addAccount as unknown as DbAddAccount);
  return { sut, addAccount };
};

describe('SignupController', () => {
  it('returns the created account', async () => {
    const { sut } = makeSut();

    await expect(sut.handle({ body })).resolves.toEqual(ok(account));
  });

  it('rethrows domain errors', async () => {
    const { sut, addAccount } = makeSut();
    addAccount.add.mockRejectedValueOnce(new EmailInUseError());

    await expect(sut.handle({ body })).rejects.toThrow(EmailInUseError);
  });

  it('returns 500 for unexpected errors', async () => {
    const { sut, addAccount } = makeSut();
    const error = new Error('db down');
    addAccount.add.mockRejectedValueOnce(error);

    await expect(sut.handle({ body })).resolves.toEqual(serverError(error));
  });
});
