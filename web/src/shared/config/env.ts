import { z } from 'zod';

const schema = z.object({
  VITE_API_BASE_URL: z.url().default('http://localhost:4000'),
  VITE_AUTH_CLIENT_ID: z.string().startsWith('client_'),
  /** Custom auth domain (e.g. auth.example.com). Required in production so the refresh token lives in an HTTP-only cookie. */
  VITE_AUTH_API_HOSTNAME: z
    .string()
    .optional()
    .transform((value) => value || undefined),
});

const parsed = schema.safeParse(import.meta.env);
if (!parsed.success) {
  console.error('Invalid environment variables:', z.treeifyError(parsed.error));
  throw new Error('Invalid environment variables');
}

export const env = parsed.data;
