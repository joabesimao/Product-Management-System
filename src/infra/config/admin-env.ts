import { z } from 'zod';

const adminEnvSchema = z.object({
  ADMIN_NAME: z.string().min(3).default('Administrator'),
  ADMIN_EMAIL: z.email().toLowerCase(),
  ADMIN_PASSWORD: z.string().min(12),
});

export const parseAdminEnv = (env: Record<string, unknown>) => {
  const result = adminEnvSchema.safeParse(env);

  if (!result.success) {
    throw new Error(
      `Invalid admin environment variables:\n${z.prettifyError(result.error)}`,
    );
  }

  return {
    name: result.data.ADMIN_NAME,
    email: result.data.ADMIN_EMAIL,
    password: result.data.ADMIN_PASSWORD,
  };
};
