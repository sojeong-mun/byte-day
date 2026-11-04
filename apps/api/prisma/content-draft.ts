import 'dotenv/config';
import Anthropic from '@anthropic-ai/sdk';
import { LEVELS, type Level } from '@byteday/shared';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { parseDocument, stringify, type YAMLSeq } from 'yaml';
import { describeError } from '../src/common/describe-error';
import { DraftError, generateLessonDraft } from '../src/content/draft-lesson';
import { LEVEL_DIRS, loadContent } from '../src/content/load-content';

const USAGE = `사용법
  npm run content:draft -- --channel dev --level beginner --unit how-the-web-works --slug dns-basics --topic "DNS가 하는 일"
  새 단원이면 --unit-title "단원 이름"을 함께 넘긴다
  인증: ANTHROPIC_API_KEY 환경 변수 또는 ant auth login 프로필 (키는 저장소에 커밋하지 않는다)`;

const { values } = parseArgs({
  options: {
    channel: { type: 'string' },
    level: { type: 'string' },
    unit: { type: 'string' },
    'unit-title': { type: 'string' },
    slug: { type: 'string' },
    topic: { type: 'string' },
    dir: { type: 'string' },
  },
});

async function main() {
  const { channel, level: levelDir, unit, slug, topic } = values;
  if (!channel || !levelDir || !unit || !slug || !topic) throw new Error(USAGE);
  const level = LEVELS.find((item) => LEVEL_DIRS[item] === levelDir) as Level | undefined;
  if (!level) throw new Error(`레벨은 ${Object.values(LEVEL_DIRS).join(', ')} 중 하나예요.`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(unit)) {
    throw new Error('slug와 unit은 영문 소문자·숫자·하이픈만 쓸 수 있어요.');
  }

  const root = resolve(process.cwd(), values.dir ?? '../../content');
  const content = loadContent(root);
  if (content.errors.length) throw new Error(`기존 콘텐츠에 검증 오류가 있어요. 먼저 npm run content -- validate로 확인해 주세요.`);
  const channelInfo = content.channels.find((item) => item.slug === channel);
  if (!channelInfo) throw new Error(`channels.yaml에 없는 채널이에요: ${channel}`);
  const allLessons = content.tracks.flatMap((track) => track.units.flatMap((u) => u.lessons));
  if (allLessons.some((lesson) => lesson.file.slug === slug)) throw new Error(`이미 있는 레슨 slug예요: ${slug}`);

  const trackDir = join(root, channel, levelDir);
  const trackPath = join(trackDir, 'track.yaml');
  const track = content.tracks.find((item) => item.channel === channel && item.level === level);
  const existingUnit = track?.units.find((item) => item.slug === unit);
  const unitTitle = existingUnit?.title ?? values['unit-title'];
  if (!unitTitle) throw new Error(`새 단원(${unit})이면 --unit-title이 필요해요.`);

  console.log(`초안 생성 중: ${channelInfo.name} / ${levelDir} / ${unitTitle} / ${topic}`);
  const lesson = await generateLessonDraft(
    {
      channelName: channelInfo.name,
      level,
      unitTitle,
      slug,
      topic,
      existingLessonTitles: (track?.units ?? []).flatMap((u) => u.lessons.map((item) => item.file.title)),
    },
    (params) => new Anthropic().beta.messages.create(params),
  );

  const lessonPath = join(trackDir, `${slug}.yaml`);
  const header = '# LLM 초안. 사실·정답·해설을 확인해 고친 뒤 status를 REVIEW로 바꾸고, 검수가 끝나면 content publish로 공개한다\n';
  writeFileSync(lessonPath, header + stringify(lesson, { lineWidth: 0, blockQuote: 'literal' }));

  const doc = existsSync(trackPath) ? parseDocument(readFileSync(trackPath, 'utf8')) : parseDocument('units: []\n');
  const units = doc.get('units') as YAMLSeq;
  const unitNode = units.items.find((item) => (item as { get(key: string): unknown }).get('slug') === unit) as
    | { get(key: string): YAMLSeq }
    | undefined;
  if (unitNode) unitNode.get('lessons').add(slug);
  else units.add(doc.createNode({ slug: unit, title: unitTitle, lessons: [slug] }));
  writeFileSync(trackPath, doc.toString({ lineWidth: 0 }));

  console.log(`작성 완료: ${lessonPath}`);
  console.log('다음 단계: 내용 확인·수정 → status: REVIEW → npm run content -- validate');
}

main().catch((error) => {
  if (error instanceof DraftError) console.error(`초안 생성 실패: ${error.message}`);
  else if (error instanceof Anthropic.AuthenticationError) console.error('Anthropic 인증에 실패했어요. ANTHROPIC_API_KEY 또는 ant auth login을 확인해 주세요.');
  else if (error instanceof Anthropic.RateLimitError) console.error('요청 한도에 걸렸어요. 잠시 후 다시 시도해 주세요.');
  else if (error instanceof Anthropic.APIError) console.error(`Anthropic API 오류 ${error.status}: ${error.message}`);
  else console.error(describeError(error));
  process.exitCode = 1;
});
