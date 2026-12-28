import { loginSchema, signupSchema } from './auth.schema';

const credentials = { email: 'Any_Email@Mail.com', password: 'any_password' };

describe('auth schemas', () => {
  it('lowercases the signup email', () => {
    expect(signupSchema.parse({ name: 'any_name', ...credentials }).email).toBe(
      'any_email@mail.com',
    );
  });

  it('lowercases the login email', () => {
    expect(loginSchema.parse(credentials).email).toBe('any_email@mail.com');
  });

  it('drops a role sent on signup', () => {
    const input = { name: 'any_name', ...credentials, role: 'ADMIN' };

    expect(signupSchema.parse(input)).not.toHaveProperty('role');
  });

  it('rejects an invalid email', () => {
    expect(loginSchema.safeParse({ ...credentials, email: 'x' }).success).toBe(
      false,
    );
  });

  it('rejects a name with a null character', () => {
    expect(
      signupSchema.safeParse({ name: 'any\0name', ...credentials }).success,
    ).toBe(false);
  });
});
