import { DbAddAccount } from '../application/db-add-account';
import { DbAuthentication } from '../application/db-authentication';
import { AuthController } from './auth.controller';

const credentials = { email: 'any_email@mail.com', password: 'any_password' };
const account = { id: 1, name: 'any_name', email: credentials.email };

const makeSut = () => {
  const authentication = { auth: jest.fn().mockResolvedValue('any_token') };
  const addAccount = { add: jest.fn().mockResolvedValue(account) };
  const sut = new AuthController(
    authentication as unknown as DbAuthentication,
    addAccount as unknown as DbAddAccount,
  );
  return { sut, authentication, addAccount };
};

describe('AuthController', () => {
  it('returns the access token on login', async () => {
    const { sut, authentication } = makeSut();

    await expect(sut.login(credentials)).resolves.toEqual({
      accessToken: 'any_token',
    });
    expect(authentication.auth).toHaveBeenCalledWith(credentials);
  });

  it('returns the created account on signup', async () => {
    const { sut, addAccount } = makeSut();
    const body = { name: 'any_name', ...credentials };

    await expect(sut.signup(body)).resolves.toEqual(account);
    expect(addAccount.add).toHaveBeenCalledWith(body);
  });
});
