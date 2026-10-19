import 'dotenv/config';
import { LEVELS, questionSchema } from '@byteday/shared';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { categories, SeedQuestion } from './seed-data';

// 레슨·문제를 지우고 다시 만들기 때문에 연결된 풀이 기록도 함께 삭제된다. 운영 DB에서는 실행 금지
if (process.env.NODE_ENV === 'production') {
  throw new Error('운영 환경에서는 시드를 실행할 수 없어요.');
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

function toQuestionData(question: SeedQuestion, sortOrder: number) {
  const { type, payload, answer } = questionSchema.parse(question);
  return {
    type,
    prompt: question.prompt,
    payload,
    answer,
    explanation: question.explanation,
    sortOrder,
  };
}

async function main() {
  for (const [categoryIndex, seed] of categories.entries()) {
    const category = await prisma.category.upsert({
      where: { slug: seed.slug },
      update: { name: seed.name, color: seed.color, sortOrder: categoryIndex },
      create: { slug: seed.slug, name: seed.name, color: seed.color, sortOrder: categoryIndex },
    });

    for (const level of LEVELS) {
      const track = await prisma.track.upsert({
        where: { categoryId_level: { categoryId: category.id, level } },
        update: { title: seed.tracks[level] },
        create: { categoryId: category.id, level, title: seed.tracks[level] },
      });

      for (const [unitIndex, unitSeed] of (seed.units?.[level] ?? []).entries()) {
        const unit = await prisma.unit.upsert({
          where: { trackId_sortOrder: { trackId: track.id, sortOrder: unitIndex } },
          update: { title: unitSeed.title },
          create: { trackId: track.id, title: unitSeed.title, sortOrder: unitIndex },
        });

        for (const [lessonIndex, lessonSeed] of unitSeed.lessons.entries()) {
          const lessonData = {
            title: lessonSeed.title,
            explanation: lessonSeed.explanation,
            status: 'PUBLISHED' as const,
            reviewedAt: new Date(),
          };
          const existing = await prisma.lesson.findFirst({ where: { unitId: unit.id, sortOrder: lessonIndex } });
          const lesson = existing
            ? await prisma.lesson.update({ where: { id: existing.id }, data: lessonData })
            : await prisma.lesson.create({ data: { ...lessonData, unitId: unit.id, sortOrder: lessonIndex } });

          await prisma.$transaction([
            prisma.keyword.deleteMany({ where: { lessonId: lesson.id } }),
            prisma.question.deleteMany({ where: { lessonId: lesson.id } }),
            prisma.keyword.createMany({
              data: lessonSeed.keywords.map((keyword, i) => ({ ...keyword, lessonId: lesson.id, sortOrder: i })),
            }),
            prisma.question.createMany({
              data: lessonSeed.questions.map((question, i) => ({
                ...toQuestionData(question, i),
                lessonId: lesson.id,
                categoryId: category.id,
              })),
            }),
          ]);
        }
      }
    }

    if (seed.placement) {
      await prisma.$transaction([
        prisma.question.deleteMany({ where: { categoryId: category.id, isPlacement: true } }),
        prisma.question.createMany({
          data: seed.placement.map((question, i) => ({
            ...toQuestionData(question, i),
            categoryId: category.id,
            isPlacement: true,
            level: question.level,
          })),
        }),
      ]);
    }
  }

  const [categoryCount, trackCount, lessonCount, questionCount] = await Promise.all([
    prisma.category.count(),
    prisma.track.count(),
    prisma.lesson.count(),
    prisma.question.count(),
  ]);
  console.log(`시드 완료: 채널 ${categoryCount}, 트랙 ${trackCount}, 레슨 ${lessonCount}, 문제 ${questionCount}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
