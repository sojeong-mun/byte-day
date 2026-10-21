import { PrismaPg } from '@prisma/adapter-pg';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';
import { importContent } from '../../src/content/import-content';
import { loadContent } from '../../src/content/load-content';
import { PrismaClient } from '../../src/generated/prisma/client';

const FIXTURES = resolve(__dirname, '../fixtures/content');

describe('콘텐츠 가져오기', () => {
  let prisma: PrismaClient;
  let dir: string;
  const lessonPath = () => join(dir, 'dev', 'beginner', 'client-server.yaml');
  const run = (preview = false) => importContent(prisma, loadContent(dir), { preview });

  beforeAll(async () => {
    prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: inject('databaseUrl') }) });
    dir = mkdtempSync(join(tmpdir(), 'byteday-import-'));
    cpSync(FIXTURES, dir, { recursive: true });
    await run();
  });

  afterAll(async () => {
    // 다른 통합 테스트가 같은 DB를 쓰므로 픽스처 상태로 되돌린다
    await importContent(prisma, loadContent(FIXTURES), { preview: false });
    await prisma.user.deleteMany({ where: { email: 'content-import@byteday.test' } });
    await prisma.$disconnect();
    rmSync(dir, { recursive: true, force: true });
  });

  it('같은 내용을 다시 가져오면 아무것도 바뀌지 않는다', async () => {
    const before = await prisma.lesson.findUniqueOrThrow({ where: { slug: 'client-server' } });
    const summary = await run();
    const after = await prisma.lesson.findUniqueOrThrow({ where: { slug: 'client-server' } });
    expect(summary).toMatchObject({ archivedLessons: 0, archivedQuestions: 0 });
    expect(after).toMatchObject({ id: before.id, version: before.version });
  });

  it('내용이 바뀌면 version이 오르고, 빠진 문제는 보관돼 디버그 노트가 유지된다', async () => {
    const lesson = await prisma.lesson.findUniqueOrThrow({ where: { slug: 'client-server' } });
    const removed = await prisma.question.findUniqueOrThrow({ where: { key: 'lesson:client-server:q1' } });
    const user = await prisma.user.create({ data: { email: 'content-import@byteday.test' } });
    await prisma.reviewItem.create({ data: { userId: user.id, questionId: removed.id, dueDate: new Date() } });

    const text = readFileSync(lessonPath(), 'utf8');
    const withoutQ1 = text.replace(/  - key: q1\n(    .*\n)+?(?=  - key: q2)/, '');
    writeFileSync(lessonPath(), withoutQ1.replace('대화하는 구조예요.', '대화하는 구조예요. (수정)'));
    const summary = await run();

    const updated = await prisma.lesson.findUniqueOrThrow({
      where: { slug: 'client-server' },
      include: { questions: { where: { archivedAt: null } } },
    });
    expect(summary.archivedQuestions).toBe(1);
    expect(updated.version).toBe(lesson.version + 1);
    expect(updated.questions.map((q) => q.key)).not.toContain('lesson:client-server:q1');
    expect(await prisma.reviewItem.count({ where: { userId: user.id, questionId: removed.id } })).toBe(1);
  });

  it('검수 대기(REVIEW) 레슨은 미리 보기 옵션일 때만 공개된다', async () => {
    writeFileSync(lessonPath(), readFileSync(lessonPath(), 'utf8').replace('status: PUBLISHED', 'status: REVIEW'));
    await run(false);
    expect((await prisma.lesson.findUniqueOrThrow({ where: { slug: 'client-server' } })).status).toBe('REVIEW');
    await run(true);
    expect((await prisma.lesson.findUniqueOrThrow({ where: { slug: 'client-server' } })).status).toBe('PUBLISHED');
  });

  it('콘텐츠에서 사라진 레슨은 지우지 않고 보관한다', async () => {
    const track = join(dir, 'dev', 'beginner', 'track.yaml');
    writeFileSync(track, readFileSync(track, 'utf8').replace(/  - slug: programming-basics\n(    .*\n|      .*\n)+/, ''));
    rmSync(join(dir, 'dev', 'beginner', 'variables-and-types.yaml'));
    expect(loadContent(dir).errors).toEqual([]);
    await run();
    expect((await prisma.lesson.findUniqueOrThrow({ where: { slug: 'variables-and-types' } })).status).toBe('ARCHIVED');
  });

  it('검증 오류가 있으면 아무것도 가져오지 않는다', async () => {
    writeFileSync(lessonPath(), readFileSync(lessonPath(), 'utf8').replace('choiceId: a', 'choiceId: z'));
    await expect(run()).rejects.toThrow(/검증 오류/);
  });
});
