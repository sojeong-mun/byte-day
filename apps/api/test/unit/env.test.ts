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

  it('구글 클라이언트 ID는 쉼표로 나눠 읽고, 운영 환경에서는 필수다', () => {
    expect(validateEnv(base).GOOGLE_CLIENT_IDS).toEqual([]);
    expect(validateEnv({ ...base, GOOGLE_CLIENT_IDS: ' a.apps.googleusercontent.com, ,b ' }).GOOGLE_CLIENT_IDS).toEqual([
      'a.apps.googleusercontent.com',
      'b',
    ]);
    expect(() => validateEnv({ ...base, NODE_ENV: 'production' })).toThrow(/GOOGLE_CLIENT_IDS/);
    expect(validateEnv({ ...base, NODE_ENV: 'production', GOOGLE_CLIENT_IDS: 'a' }).NODE_ENV).toBe('production');
  });

  it('JWT_SECRET이 짧으면 시작을 막는다', () => {
    expect(() => validateEnv({ ...base, JWT_SECRET: 'short' })).toThrow(/JWT_SECRET/);
  });
});
