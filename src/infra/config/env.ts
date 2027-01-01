import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  TRUST_PROXY: z.coerce.number().int().nonnegative().default(0),
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(300),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  ORDER_EXPIRATION_HOURS: z.coerce.number().positive().max(8760).default(24),
  IMAGE_STORAGE: z.enum(['local', 'database']).default('local'),
  IMAGES_DIR: z.string().min(1).default('./uploads'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must have at least 32 characters'),
});

export type Env = z.infer<typeof envSchema>;

export const validateEnv = (config: Record<string, unknown>): Env => {
  const result = envSchema.safeParse(config);

  if (!result.success) {
    throw new Error(
      `Invalid environment variables:\n${z.prettifyError(result.error)}`,
    );
  }

  return result.data;
};
