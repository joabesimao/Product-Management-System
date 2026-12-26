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

  it('rejects an invalid email', () => {
    expect(loginSchema.safeParse({ ...credentials, email: 'x' }).success).toBe(
      false,
    );
  });
});
