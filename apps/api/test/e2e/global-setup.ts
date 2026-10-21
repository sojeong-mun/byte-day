import 'dotenv/config';
import { execSync } from 'node:child_process';
import { Client } from 'pg';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
  export interface ProvidedContext {
    databaseUrl: string;
  }
}

// 개발 DB를 건드리지 않도록 같은 서버의 <DB명>_test 데이터베이스에 마이그레이션·시드를 적용해 쓴다
export default async function setup(project: TestProject) {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL이 없어요. apps/api/.env를 확인해 주세요.');
  const url = new URL(process.env.DATABASE_URL);
  const testDb = `${url.pathname.slice(1)}_test`;
  if (!/^[a-z0-9_]+_test$/.test(testDb)) throw new Error(`테스트 DB 이름이 올바르지 않아요: ${testDb}`);

  const adminUrl = new URL(url);
  adminUrl.pathname = '/postgres';
  const admin = new Client({ connectionString: adminUrl.toString() });
  await admin.connect();
  const { rowCount } = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [testDb]);
  if (!rowCount) await admin.query(`CREATE DATABASE "${testDb}"`);
  await admin.end();

  url.pathname = `/${testDb}`;
  const env = { ...process.env, NODE_ENV: 'test', DATABASE_URL: url.toString(), CONTENT_DIR: 'test/fixtures/content', CONTENT_PREVIEW: 'false' };
  execSync('npx --no-install prisma migrate deploy', { env, stdio: 'inherit' });
  execSync('npx --no-install prisma db seed', { env, stdio: 'inherit' });

  project.provide('databaseUrl', url.toString());
}
