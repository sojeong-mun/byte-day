import { describe, expect, it } from 'vitest';
import { validateEnv } from '../../src/config/env';

const base = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
  JWT_SECRET: 'x'.repeat(32),
};

describe('validateEnv', () => {
  it('개발용 로그인은 명시적으로 켜지 않으면 꺼져 있다', () => {
    expect(validateEnv(base).AUTH_DEV_LOGIN_ENABLED).toBe(false);
    expect(validateEnv({ ...base, AUTH_DEV_LOGIN_ENABLED: 'true' }).AUTH_DEV_LOGIN_ENABLED).toBe(true);
  });

  it('운영 환경에서 개발용 로그인을 켜면 시작을 막는다', () => {
    expect(() => validateEnv({ ...base, NODE_ENV: 'production', AUTH_DEV_LOGIN_ENABLED: 'true' })).toThrow(
      /AUTH_DEV_LOGIN_ENABLED/,
    );
  });

  it('JWT_SECRET이 짧으면 시작을 막는다', () => {
    expect(() => validateEnv({ ...base, JWT_SECRET: 'short' })).toThrow(/JWT_SECRET/);
  });
});
