import { BcryptPasswordHasher } from './bcrypt-password-hasher';

describe('BcryptPasswordHasher', () => {
  const sut = new BcryptPasswordHasher();

  it('hashes a password that only matches itself', async () => {
    const hash = await sut.hash('any_password');

    expect(hash).not.toBe('any_password');
    await expect(sut.compare('any_password', hash)).resolves.toBe(true);
    await expect(sut.compare('other_password', hash)).resolves.toBe(false);
  });
});
