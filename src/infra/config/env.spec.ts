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

  it('stores the images on disk by default', () => {
    expect(validateEnv(env).IMAGE_STORAGE).toBe('local');
  });

  it('rejects an unknown IMAGE_STORAGE', () => {
    expect(() => validateEnv({ ...env, IMAGE_STORAGE: 's3' })).toThrow(
      'IMAGE_STORAGE',
    );
  });

  it('allows 300 requests per minute by default', () => {
    expect(validateEnv(env).RATE_LIMIT_PER_MINUTE).toBe(300);
  });

  it.each(['0', '-1', '', '1.5', 'none'])(
    'rejects %j as RATE_LIMIT_PER_MINUTE',
    (value) => {
      expect(() =>
        validateEnv({ ...env, RATE_LIMIT_PER_MINUTE: value }),
      ).toThrow('RATE_LIMIT_PER_MINUTE');
    },
  );

  it('expires unpaid orders after 24 hours by default', () => {
    expect(validateEnv(env).ORDER_EXPIRATION_HOURS).toBe(24);
  });

  it('reads a fraction of an hour', () => {
    expect(
      validateEnv({ ...env, ORDER_EXPIRATION_HOURS: '0.5' })
        .ORDER_EXPIRATION_HOURS,
    ).toBe(0.5);
  });

  it.each(['0', '-1', '', '8761', 'never'])(
    'rejects %j as ORDER_EXPIRATION_HOURS',
    (value) => {
      expect(() =>
        validateEnv({ ...env, ORDER_EXPIRATION_HOURS: value }),
      ).toThrow('ORDER_EXPIRATION_HOURS');
    },
  );

  it('reads the number of proxies', () => {
    expect(validateEnv({ ...env, TRUST_PROXY: '2' }).TRUST_PROXY).toBe(2);
  });

  it.each(['-1', '1.5', 'true'])('rejects %s as TRUST_PROXY', (value) => {
    expect(() => validateEnv({ ...env, TRUST_PROXY: value })).toThrow(
      'TRUST_PROXY',
    );
  });
});
