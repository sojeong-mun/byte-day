import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { describeError } from '../src/common/describe-error';
import { importContent } from '../src/content/import-content';
import { LEVEL_DIRS, loadContent } from '../src/content/load-content';
import { publishLessonFile } from '../src/content/publish-lesson';
import { PrismaClient } from '../src/generated/prisma/client';

const USAGE = `사용법
  npm run content -- validate
  npm run content -- import [--preview]
  npm run content -- publish <채널>/<레벨>/<레슨 slug> --by <검수자>
옵션
  --dir <경로>   콘텐츠 디렉터리 (기본: 저장소 루트의 content)`;

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { dir: { type: 'string' }, preview: { type: 'boolean', default: false }, by: { type: 'string' } },
});
const [command, target] = positionals;
const root = resolve(process.cwd(), values.dir ?? '../../content');

function validate() {
  const content = loadContent(root);
  for (const error of content.errors) console.error(`- ${error}`);
  const lessons = content.tracks.flatMap((track) => track.units.flatMap((unit) => unit.lessons));
  const byStatus = lessons.reduce<Record<string, number>>((acc, { file }) => ({ ...acc, [file.status]: (acc[file.status] ?? 0) + 1 }), {});
  console.log(`레슨 ${lessons.length}개 ${JSON.stringify(byStatus)}, 오류 ${content.errors.length}건`);
  return content;
}

async function run() {
  if (command === 'validate') {
    if (validate().errors.length) process.exitCode = 1;
    return;
  }

  if (command === 'import') {
    if (values.preview && process.env.NODE_ENV === 'production') throw new Error('운영 환경에서는 --preview를 쓸 수 없어요.');
    const content = validate();
    if (content.errors.length) throw new Error('검증 오류가 있어 가져오지 않았어요.');
    const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
    try {
      const summary = await importContent(prisma, content, { preview: values.preview });
      console.log(`가져오기 완료: ${JSON.stringify(summary)}`);
    } finally {
      await prisma.$disconnect();
    }
    return;
  }

  if (command === 'publish') {
    const [channel, level, slug] = target?.split('/') ?? [];
    if (!channel || !level || !slug || !values.by) throw new Error(USAGE);
    if (!Object.values(LEVEL_DIRS).includes(level)) throw new Error(`레벨은 ${Object.values(LEVEL_DIRS).join(', ')} 중 하나예요.`);
    const path = join(root, channel, level, `${slug}.yaml`);
    if (!existsSync(path)) throw new Error(`파일이 없어요: ${path}`);
    publishLessonFile(path, values.by, new Date().toISOString().slice(0, 10));
    console.log(`공개로 변경: ${path} (검수자 ${values.by})`);
    return;
  }

  throw new Error(USAGE);
}

run().catch((error) => {
  console.error(describeError(error));
  process.exitCode = 1;
});
