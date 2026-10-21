import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { loadContent } from '../../src/content/load-content';
import { publishLessonFile } from '../../src/content/publish-lesson';

const FIXTURES = resolve(__dirname, '../fixtures/content');
const REPO_CONTENT = resolve(__dirname, '../../../../content');
const temps: string[] = [];

function copyFixtures() {
  const dir = mkdtempSync(join(tmpdir(), 'byteday-content-'));
  temps.push(dir);
  cpSync(FIXTURES, dir, { recursive: true });
  return dir;
}

afterEach(() => {
  for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('loadContent', () => {
  it('저장소의 실제 콘텐츠는 검증 오류가 없다', () => {
    expect(loadContent(REPO_CONTENT).errors).toEqual([]);
  });

  it('픽스처를 트랙·단원 순서대로 읽는다', () => {
    const content = loadContent(FIXTURES);
    expect(content.errors).toEqual([]);
    const [track] = content.tracks;
    expect(track).toMatchObject({ channel: 'dev', level: 'BEGINNER' });
    expect(track.units.flatMap((unit) => unit.lessons.map((lesson) => lesson.file.slug))).toEqual([
      'client-server',
      'http-status-codes',
      'variables-and-types',
    ]);
    expect(content.placements[0].file.questions).toHaveLength(4);
  });

  it('없는 파일, track에 없는 파일, slug 불일치를 찾아낸다', () => {
    const dir = copyFixtures();
    const lessonDir = join(dir, 'dev', 'beginner');
    rmSync(join(lessonDir, 'client-server.yaml'));
    writeFileSync(join(lessonDir, 'orphan.yaml'), readFileSync(join(lessonDir, 'http-status-codes.yaml')));
    const http = readFileSync(join(lessonDir, 'http-status-codes.yaml'), 'utf8').replace('slug: http-status-codes', 'slug: http-codes');
    writeFileSync(join(lessonDir, 'http-status-codes.yaml'), http);

    const { errors } = loadContent(dir);
    expect(errors).toEqual(
      expect.arrayContaining([
        'dev/beginner/track.yaml: client-server.yaml 파일이 없어요.',
        'dev/beginner/orphan.yaml: track.yaml에 없는 레슨 파일이에요.',
        'dev/beginner/http-status-codes.yaml: slug(http-codes)가 파일 이름과 달라요.',
      ]),
    );
  });

  it('정답이 보기에 없는 문제와 깨진 YAML을 찾아낸다', () => {
    const dir = copyFixtures();
    const path = join(dir, 'dev', 'beginner', 'client-server.yaml');
    writeFileSync(path, readFileSync(path, 'utf8').replace('choiceId: a', 'choiceId: z'));
    writeFileSync(join(dir, 'dev', 'placement.yaml'), 'questions: [\n');

    const { errors } = loadContent(dir);
    expect(errors).toContain('dev/beginner/client-server.yaml: 문제 q2: 정답이 보기에 없어요.');
    expect(errors.some((error) => error.startsWith('dev/placement.yaml: YAML을 읽을 수 없어요'))).toBe(true);
  });
});

describe('publishLessonFile', () => {
  it('검수 대기 레슨을 공개로 바꾸고 주석은 유지한다', () => {
    const dir = copyFixtures();
    const path = join(dir, 'dev', 'beginner', 'client-server.yaml');
    const original = readFileSync(path, 'utf8').replace('status: PUBLISHED', 'status: REVIEW').replace(/review:\n(  .*\n)+/, '');
    writeFileSync(path, `# 검수 메모\n${original}`);

    publishLessonFile(path, '검수자', '2026-10-21');
    const text = readFileSync(path, 'utf8');
    expect(text.startsWith('# 검수 메모')).toBe(true);
    expect(parse(text)).toMatchObject({ status: 'PUBLISHED', review: { reviewedBy: '검수자', reviewedAt: '2026-10-21' } });
  });

  it('초안(DRAFT)은 바로 공개할 수 없다', () => {
    const dir = copyFixtures();
    const path = join(dir, 'dev', 'beginner', 'client-server.yaml');
    writeFileSync(path, readFileSync(path, 'utf8').replace('status: PUBLISHED', 'status: DRAFT'));
    expect(() => publishLessonFile(path, '검수자', '2026-10-21')).toThrow(/DRAFT/);
  });
});
