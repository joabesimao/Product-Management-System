import { parseAdminEnv } from './admin-env';

const env = {
  ADMIN_NAME: 'Any Admin',
  ADMIN_EMAIL: 'Admin@Mail.com',
  ADMIN_PASSWORD: 'any_long_password',
};

describe('parseAdminEnv', () => {
  it('returns the account data with the email in lowercase', () => {
    expect(parseAdminEnv(env)).toEqual({
      name: 'Any Admin',
      email: 'admin@mail.com',
      password: 'any_long_password',
    });
  });

  it('uses a default name', () => {
    expect(parseAdminEnv({ ...env, ADMIN_NAME: undefined }).name).toBe(
      'Administrator',
    );
  });

  it.each([
    ['ADMIN_EMAIL', undefined],
    ['ADMIN_EMAIL', 'invalid'],
    ['ADMIN_PASSWORD', undefined],
    ['ADMIN_PASSWORD', 'short'],
    ['ADMIN_PASSWORD', 'a'.repeat(73)],
  ])('rejects %s as %s', (key, value) => {
    expect(() => parseAdminEnv({ ...env, [key]: value })).toThrow(key);
  });
});
