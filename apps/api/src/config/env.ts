import { z } from 'zod';

const booleanFlag = z
  .enum(['true', 'false'])
  .default('false')
  .transform((value) => value === 'true');

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    DATABASE_URL: z.url(),
    JWT_SECRET: z.string().min(32),
    JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().positive().default(900),
    REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),
    // NODE_ENV 설정 누락만으로 개발용 로그인이 열리지 않도록 명시적으로 켜야 한다
    AUTH_DEV_LOGIN_ENABLED: booleanFlag,
    RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(120),
    AUTH_RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(10),
    // 구글 ID 토큰의 aud로 허용할 OAuth 클라이언트 ID. 쉼표로 구분
    GOOGLE_CLIENT_IDS: z
      .string()
      .default('')
      .transform((value) =>
        value
          .split(',')
          .map((id) => id.trim())
          .filter(Boolean),
      ),
    PUSH_REMINDERS_ENABLED: booleanFlag,
    EXPO_ACCESS_TOKEN: z.string().min(1).optional(),
  })
  .refine((env) => !(env.NODE_ENV === 'production' && env.AUTH_DEV_LOGIN_ENABLED), {
    message: '운영 환경에서는 AUTH_DEV_LOGIN_ENABLED를 켤 수 없어요.',
    path: ['AUTH_DEV_LOGIN_ENABLED'],
  })
  .refine((env) => !(env.NODE_ENV === 'production' && env.GOOGLE_CLIENT_IDS.length === 0), {
    message: '운영 환경에서는 GOOGLE_CLIENT_IDS가 필요해요.',
    path: ['GOOGLE_CLIENT_IDS'],
  });

export type Env = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    throw new Error(`환경 변수 설정 오류\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
