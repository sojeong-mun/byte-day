import { LEVELS, type ContentStatus, type LessonFile, type QuestionFile } from '@byteday/shared';
import { createHash } from 'node:crypto';
import type { PrismaClient } from '../generated/prisma/client';
import type { LoadedContent } from './load-content';

export interface ImportOptions {
  // 개발 DB에서 검수 대기(REVIEW) 콘텐츠를 미리 보려고 공개 상태로 넣는다. 운영에서는 쓰지 않는다
  preview: boolean;
}

export interface ImportSummary {
  lessons: number;
  published: number;
  archivedLessons: number;
  archivedQuestions: number;
}

function toDbStatus(status: ContentStatus, preview: boolean): ContentStatus {
  return preview && status === 'REVIEW' ? 'PUBLISHED' : status;
}

function hashLesson(lesson: LessonFile): string {
  const { title, explanation, keywords, questions } = lesson;
  return createHash('sha256').update(JSON.stringify({ title, explanation, keywords, questions })).digest('hex');
}

const questionData = (question: QuestionFile, sortOrder: number) => ({
  type: question.type,
  prompt: question.prompt,
  payload: question.payload,
  answer: question.answer,
  explanation: question.explanation,
  sortOrder,
  archivedAt: null,
});

// 파일에 없는 레슨·문제는 지우지 않고 보관해 사용자의 학습 기록과 디버그 노트를 지킨다
export async function importContent(prisma: PrismaClient, content: LoadedContent, { preview }: ImportOptions): Promise<ImportSummary> {
  if (content.errors.length) throw new Error(`콘텐츠 검증 오류 ${content.errors.length}건이 있어 가져오지 않았어요.`);
  const summary: ImportSummary = { lessons: 0, published: 0, archivedLessons: 0, archivedQuestions: 0 };
  const now = new Date();

  await prisma.$transaction(
    async (tx) => {
      const categoryIds = new Map<string, string>();
      for (const [index, channel] of content.channels.entries()) {
        const category = await tx.category.upsert({
          where: { slug: channel.slug },
          update: { name: channel.name, color: channel.color, sortOrder: index },
          create: { slug: channel.slug, name: channel.name, color: channel.color, sortOrder: index },
        });
        categoryIds.set(channel.slug, category.id);
        for (const level of LEVELS) {
          const title = channel.tracks[level];
          if (!title) continue;
          await tx.track.upsert({
            where: { categoryId_level: { categoryId: category.id, level } },
            update: { title },
            create: { categoryId: category.id, level, title },
          });
        }
      }

      const keptLessonSlugs: string[] = [];
      for (const track of content.tracks) {
        const categoryId = categoryIds.get(track.channel)!;
        const dbTrack = await tx.track.findUniqueOrThrow({ where: { categoryId_level: { categoryId, level: track.level } } });

        for (const [unitIndex, unit] of track.units.entries()) {
          const dbUnit = await tx.unit.upsert({
            where: { trackId_slug: { trackId: dbTrack.id, slug: unit.slug } },
            update: { title: unit.title, sortOrder: unitIndex },
            create: { trackId: dbTrack.id, slug: unit.slug, title: unit.title, sortOrder: unitIndex },
          });

          for (const [lessonIndex, { file }] of unit.lessons.entries()) {
            const status = toDbStatus(file.status, preview);
            const contentHash = hashLesson(file);
            const existing = await tx.lesson.findUnique({ where: { slug: file.slug } });
            const data = {
              unitId: dbUnit.id,
              sortOrder: lessonIndex,
              title: file.title,
              explanation: file.explanation,
              status,
              contentHash,
              reviewedAt: file.review ? new Date(`${file.review.reviewedAt}T00:00:00.000Z`) : null,
              expiresAt: file.expiresAt ? new Date(`${file.expiresAt}T00:00:00.000Z`) : null,
            };
            const lesson = existing
              ? await tx.lesson.update({
                  where: { id: existing.id },
                  data: { ...data, version: existing.contentHash && existing.contentHash !== contentHash ? { increment: 1 } : undefined },
                })
              : await tx.lesson.create({ data: { ...data, slug: file.slug } });

            await tx.keyword.deleteMany({ where: { lessonId: lesson.id } });
            await tx.keyword.createMany({
              data: file.keywords.map((keyword, i) => ({ ...keyword, lessonId: lesson.id, sortOrder: i })),
            });

            const keys = file.questions.map((question) => `lesson:${file.slug}:${question.key}`);
            for (const [i, question] of file.questions.entries()) {
              await tx.question.upsert({
                where: { key: keys[i] },
                update: { ...questionData(question, i), lessonId: lesson.id, categoryId },
                create: { ...questionData(question, i), key: keys[i], lessonId: lesson.id, categoryId },
              });
            }
            const { count } = await tx.question.updateMany({
              where: { lessonId: lesson.id, key: { notIn: keys }, archivedAt: null },
              data: { archivedAt: now },
            });
            summary.archivedQuestions += count;
            keptLessonSlugs.push(file.slug);
            summary.lessons += 1;
            if (status === 'PUBLISHED') summary.published += 1;
          }
        }
      }

      const archived = await tx.lesson.updateMany({
        where: { slug: { notIn: keptLessonSlugs }, status: { not: 'ARCHIVED' } },
        data: { status: 'ARCHIVED' },
      });
      summary.archivedLessons = archived.count;

      for (const [slug, categoryId] of categoryIds) {
        const placement = content.placements.find((item) => item.channel === slug);
        const active = placement && toDbStatus(placement.file.status, preview) === 'PUBLISHED';
        const keys = active ? placement.file.questions.map((question) => `placement:${slug}:${question.key}`) : [];
        if (active) {
          for (const [i, question] of placement.file.questions.entries()) {
            const data = { ...questionData(question, i), categoryId, isPlacement: true, level: question.level };
            await tx.question.upsert({ where: { key: keys[i] }, update: data, create: { ...data, key: keys[i] } });
          }
        }
        const { count } = await tx.question.updateMany({
          where: { categoryId, isPlacement: true, key: { notIn: keys }, archivedAt: null },
          data: { archivedAt: now },
        });
        summary.archivedQuestions += count;
      }
    },
    { timeout: 120_000 },
  );

  return summary;
}
