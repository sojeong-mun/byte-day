import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { resolve } from 'node:path';
import { describeError } from '../src/common/describe-error';
import { importContent } from '../src/content/import-content';
import { loadContent } from '../src/content/load-content';
import { PrismaClient } from '../src/generated/prisma/client';

// 개발 DB용. 검수 대기(REVIEW) 콘텐츠도 공개 상태로 넣어 앱에서 미리 볼 수 있게 한다
if (process.env.NODE_ENV === 'production') {
  throw new Error('운영 환경에서는 시드를 실행할 수 없어요. npm run content:import를 사용해 주세요.');
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const root = resolve(process.cwd(), process.env.CONTENT_DIR ?? '../../content');

async function main() {
  const content = loadContent(root);
  if (content.errors.length) {
    for (const error of content.errors) console.error(`- ${error}`);
    throw new Error('콘텐츠 검증에 실패했어요.');
  }
  const summary = await importContent(prisma, content, { preview: process.env.CONTENT_PREVIEW !== 'false' });
  console.log(`시드 완료: 레슨 ${summary.lessons} (공개 ${summary.published}), 보관 레슨 ${summary.archivedLessons}, 보관 문제 ${summary.archivedQuestions}`);
}

main()
  .catch((error) => {
    console.error(describeError(error));
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
