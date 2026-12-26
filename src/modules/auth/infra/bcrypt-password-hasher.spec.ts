import * as bcrypt from 'bcrypt';
import { BcryptPasswordHasher } from './bcrypt-password-hasher';

jest.mock('bcrypt', () => ({
  __esModule: true,
  ...jest.requireActual<object>('bcrypt'),
}));

describe('BcryptPasswordHasher', () => {
  const sut = new BcryptPasswordHasher();

  it('hashes a password that only matches itself', async () => {
    const hash = await sut.hash('any_password');

    expect(hash).not.toBe('any_password');
    await expect(sut.compare('any_password', hash)).resolves.toBe(true);
    await expect(sut.compare('other_password', hash)).resolves.toBe(false);
  });

  it('does the same work and fails when there is no hash', async () => {
    const compare = jest.spyOn(bcrypt, 'compare');
    const hash = await sut.hash('any_password');

    await expect(sut.compare('any_password', null)).resolves.toBe(false);

    const usedHash = compare.mock.calls[0][1];
    expect(usedHash).toMatch(/^\$2b\$\d{2}\$[./A-Za-z0-9]{53}$/);
    expect(bcrypt.getRounds(usedHash)).toBe(bcrypt.getRounds(hash));
  });
});
