import { validateEnv } from './env';

const env = {
  DATABASE_URL: 'postgresql://any_user:any_password@localhost:5432/any_db',
  JWT_SECRET: 'a'.repeat(32),
};

describe('validateEnv', () => {
  it('trusts no proxy by default', () => {
    expect(validateEnv(env).TRUST_PROXY).toBe(0);
  });

  it('stores the images in ./uploads by default', () => {
    expect(validateEnv(env).IMAGES_DIR).toBe('./uploads');
  });

  it('reads the number of proxies', () => {
    expect(validateEnv({ ...env, TRUST_PROXY: '2' }).TRUST_PROXY).toBe(2);
  });

  it.each(['-1', '1.5', 'true'])('rejects %s as TRUST_PROXY', (value) => {
    expect(() => validateEnv({ ...env, TRUST_PROXY: value })).toThrow(
      'TRUST_PROXY',
    );
  });
});
