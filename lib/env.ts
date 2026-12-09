import { z } from "zod";

const emptyToUndefined = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((val) => (val === "" ? undefined : val), schema.optional());

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),

  // Database
  DATABASE_URL: emptyToUndefined(z.string().min(1)),
  DIRECT_URL: emptyToUndefined(z.string().min(1)),

  // Clerk Authentication
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: emptyToUndefined(z.string().min(1)),
  CLERK_SECRET_KEY: emptyToUndefined(z.string().min(1)),
  CLERK_WEBHOOK_SECRET: emptyToUndefined(z.string().min(1)),

  // AI
  GEMINI_API_KEY: emptyToUndefined(z.string().min(1)),
  GEMINI_MODEL: z.string().default("gemini-2.5-flash"),
  OPENAI_API_KEY: emptyToUndefined(z.string().min(1)),

  // Cloudflare R2 Storage
  R2_ACCOUNT_ID: emptyToUndefined(z.string().min(1)),
  R2_ACCESS_KEY_ID: emptyToUndefined(z.string().min(1)),
  R2_SECRET_ACCESS_KEY: emptyToUndefined(z.string().min(1)),
  R2_BUCKET_NAME: emptyToUndefined(z.string().min(1)),
  R2_PUBLIC_URL: emptyToUndefined(z.string().url()),

  // CamPay Payments
  CAMPAY_BASE_URL: z.string().url().default("https://demo.campay.net/api"),
  CAMPAY_APP_USERNAME: emptyToUndefined(z.string().min(1)),
  CAMPAY_APP_PASSWORD: emptyToUndefined(z.string().min(1)),
  CAMPAY_API_KEY: emptyToUndefined(z.string().min(1)),
  CAMPAY_WEBHOOK_SECRET: emptyToUndefined(z.string().min(1)),

  // Resend Email
  RESEND_API_KEY: emptyToUndefined(z.string().min(1)),
  EMAIL_FROM: z.string().default("GCE Success <noreply@gcesuccess.cm>"),

  // Upstash Redis
  UPSTASH_REDIS_REST_URL: emptyToUndefined(z.string().url()),
  UPSTASH_REDIS_REST_TOKEN: emptyToUndefined(z.string().min(1)),

  // Sentry & Cron
  SENTRY_DSN: emptyToUndefined(z.string().url()),
  CRON_SECRET: emptyToUndefined(z.string().min(1)),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cachedEnv) {
    return cachedEnv;
  }

  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${formatted}`);
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

/**
 * Runtime capability flags so optional services gracefully degrade in dev
 * and show clear unavailable states instead of crashing.
 */
export function getServiceStatus() {
  const env = getServerEnv();
  return {
    database: Boolean(env.DATABASE_URL),
    clerk: Boolean(env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && env.CLERK_SECRET_KEY),
    gemini: Boolean(env.GEMINI_API_KEY),
    r2: Boolean(
      env.R2_ACCOUNT_ID &&
        env.R2_ACCESS_KEY_ID &&
        env.R2_SECRET_ACCESS_KEY &&
        env.R2_BUCKET_NAME,
    ),
    campay: Boolean(
      env.CAMPAY_API_KEY || (env.CAMPAY_APP_USERNAME && env.CAMPAY_APP_PASSWORD),
    ),
    resend: Boolean(env.RESEND_API_KEY),
    redis: Boolean(env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN),
    sentry: Boolean(env.SENTRY_DSN),
  };
}

export function isClerkConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
      process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY.startsWith("pk_"),
  );
}
