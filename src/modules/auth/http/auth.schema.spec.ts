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

  it.each([
    ['name', 'a'.repeat(100), 'a'.repeat(101)],
    ['password', 'é'.repeat(36), 'é'.repeat(37)],
  ])('limits the size of the signup %s', (field, longest, tooLong) => {
    const input = { name: 'any_name', ...credentials };

    expect(signupSchema.safeParse({ ...input, [field]: longest }).success).toBe(
      true,
    );
    expect(signupSchema.safeParse({ ...input, [field]: tooLong }).success).toBe(
      false,
    );
  });

  it('rejects an email over 254 characters', () => {
    const domain = `${'a'.repeat(60)}.`.repeat(4);
    const email = `any@${domain}${'b'.repeat(10)}.com`;

    expect(email.length).toBeGreaterThan(254);
    expect(loginSchema.safeParse({ ...credentials, email }).success).toBe(
      false,
    );
  });

  it('accepts on login a password longer than the signup limit', () => {
    const login = (length: number) =>
      loginSchema.safeParse({ ...credentials, password: 'a'.repeat(length) })
        .success;

    expect(login(1000)).toBe(true);
    expect(login(1001)).toBe(false);
  });

  it('rejects a name with a null character', () => {
    expect(
      signupSchema.safeParse({ name: 'any\0name', ...credentials }).success,
    ).toBe(false);
  });
});
