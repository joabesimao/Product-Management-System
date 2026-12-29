import { z } from 'zod';
import {
  accountNameSchema,
  emailSchema,
  newPasswordSchema,
} from '../../shared/validation/account.schema';

const adminEnvSchema = z.object({
  ADMIN_NAME: accountNameSchema.default('Administrator'),
  ADMIN_EMAIL: emailSchema,
  ADMIN_PASSWORD: newPasswordSchema(12),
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
