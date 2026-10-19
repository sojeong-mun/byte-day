import 'dotenv/config';
import { gradeAnswer, LEVELS, questionSchema } from '@byteday/shared';
import { PrismaPg } from '@prisma/adapter-pg';
import { Prisma, PrismaClient } from '../src/generated/prisma/client';

// 시드 이후 DB 제약·관계가 설계대로 동작하는지 확인하는 개발용 점검 스크립트. 만든 테스트 데이터는 마지막에 삭제한다
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const TEST_EMAIL = 'verify@byteday.local';
const results: { name: string; ok: boolean; detail?: string }[] = [];

async function check(name: string, fn: () => Promise<string | void>) {
  try {
    results.push({ name, ok: true, detail: (await fn()) ?? undefined });
  } catch (error) {
    results.push({ name, ok: false, detail: error instanceof Error ? error.message.split('\n').at(-1) : String(error) });
  }
}

async function expectPrismaError(code: string, fn: () => Promise<unknown>) {
  try {
    await fn();
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === code) return `${code} 발생`;
    throw error;
  }
  throw new Error(`${code} 오류가 발생해야 하는데 성공함`);
}

async function main() {
  await prisma.user.deleteMany({ where: { email: TEST_EMAIL } });

  const dev = await prisma.category.findUniqueOrThrow({ where: { slug: 'dev' } });
  const beginner = await prisma.track.findUniqueOrThrow({
    where: { categoryId_level: { categoryId: dev.id, level: 'BEGINNER' } },
  });

  await check('저장된 문제가 모두 공용 스키마를 통과하고 정답으로 채점됨', async () => {
    const questions = await prisma.question.findMany();
    for (const q of questions) {
      const content = questionSchema.parse({ type: q.type, payload: q.payload, answer: q.answer });
      if (!gradeAnswer(content, q.answer)) throw new Error(`정답 채점 실패: ${q.prompt}`);
    }
    return `${questions.length}문항`;
  });

  await check('진단 문제가 레벨마다 1개 이상 있음', async () => {
    const placement = await prisma.question.groupBy({
      by: ['level'],
      where: { categoryId: dev.id, isPlacement: true },
      _count: true,
    });
    const missing = LEVELS.filter((level) => !placement.some((p) => p.level === level));
    if (missing.length) throw new Error(`누락 레벨: ${missing.join(', ')}`);
  });

  const firstLesson = await prisma.lesson.findFirstOrThrow({
    where: { status: 'PUBLISHED', unit: { trackId: beginner.id } },
    orderBy: [{ unit: { sortOrder: 'asc' } }, { sortOrder: 'asc' }],
    include: { keywords: true, questions: { orderBy: { sortOrder: 'asc' } } },
  });

  await check('입문 트랙 첫 레슨 조회 (오늘의 학습 쿼리)', async () => {
    if (firstLesson.title !== '클라이언트와 서버') throw new Error(`예상과 다른 레슨: ${firstLesson.title}`);
    return `${firstLesson.title} / 키워드 ${firstLesson.keywords.length} / 문제 ${firstLesson.questions.length}`;
  });

  const user = await prisma.user.create({
    data: { email: TEST_EMAIL, stats: { create: {} } },
  });
  const enrollment = await prisma.enrollment.create({
    data: {
      userId: user.id,
      categoryId: dev.id,
      trackId: beginner.id,
      selfReportedLevel: 'BEGINNER',
      placedLevel: 'BEGINNER',
      currentLessonId: firstLesson.id,
    },
  });
  await prisma.user.update({ where: { id: user.id }, data: { primaryEnrollmentId: enrollment.id } });

  await check('대표 채널 연결', async () => {
    const loaded = await prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      include: { primaryEnrollment: { include: { currentLesson: true } } },
    });
    if (loaded.primaryEnrollment?.currentLesson?.id !== firstLesson.id) throw new Error('대표 채널의 현재 레슨 불일치');
  });

  await check('같은 채널 중복 등록 차단', () =>
    expectPrismaError('P2002', () =>
      prisma.enrollment.create({
        data: {
          userId: user.id,
          categoryId: dev.id,
          trackId: beginner.id,
          selfReportedLevel: 'BEGINNER',
          placedLevel: 'BEGINNER',
        },
      }),
    ),
  );

  const today = new Date('2026-10-19');
  const completion = {
    userId: user.id,
    lessonId: firstLesson.id,
    lessonVersion: firstLesson.version,
    localDate: today,
    score: 3,
  };
  await prisma.lessonCompletion.create({ data: completion });

  await check('같은 날 같은 레슨 중복 완료 차단 (Byte 중복 적립 방지)', () =>
    expectPrismaError('P2002', () => prisma.lessonCompletion.create({ data: completion })),
  );

  await prisma.dailyActivity.create({
    data: { userId: user.id, localDate: today, bytesEarned: 1, lessonDone: true },
  });
  await check('같은 날 활동 기록 중복 차단', () =>
    expectPrismaError('P2002', () =>
      prisma.dailyActivity.create({ data: { userId: user.id, localDate: today } }),
    ),
  );

  const wrongQuestion = firstLesson.questions[0];
  await prisma.reviewItem.create({
    data: { userId: user.id, questionId: wrongQuestion.id, dueDate: today, intervalDays: 1, lapses: 1 },
  });
  await check('복습 대상 조회 (due_date <= 오늘, ACTIVE)', async () => {
    const due = await prisma.reviewItem.findMany({
      where: { userId: user.id, status: 'ACTIVE', dueDate: { lte: today } },
    });
    if (due.length !== 1) throw new Error(`복습 대상 ${due.length}개`);
  });

  await check('콘텐츠가 있는 채널 삭제 차단 (onDelete: Restrict)', () =>
    expectPrismaError('P2003', () => prisma.category.delete({ where: { id: dev.id } })),
  );

  await prisma.user.delete({ where: { id: user.id } });
  await check('회원 삭제 시 학습 기록 연쇄 삭제, 콘텐츠는 유지', async () => {
    const [enrollments, completions, reviews, activities, stats, lesson] = await Promise.all([
      prisma.enrollment.count({ where: { userId: user.id } }),
      prisma.lessonCompletion.count({ where: { userId: user.id } }),
      prisma.reviewItem.count({ where: { userId: user.id } }),
      prisma.dailyActivity.count({ where: { userId: user.id } }),
      prisma.userStats.count({ where: { userId: user.id } }),
      prisma.lesson.findUnique({ where: { id: firstLesson.id } }),
    ]);
    if (enrollments + completions + reviews + activities + stats > 0) throw new Error('남은 사용자 데이터 있음');
    if (!lesson) throw new Error('레슨이 함께 삭제됨');
  });

  for (const { name, ok, detail } of results) {
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  }
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} 통과`);
  if (failed) process.exitCode = 1;
}

main()
  .catch(async (error) => {
    console.error(error);
    await prisma.user.deleteMany({ where: { email: TEST_EMAIL } });
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
