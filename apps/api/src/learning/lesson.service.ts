import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { getByteTier, INITIAL_SRS_STATE, nextSrsState } from '@byteday/shared';
import type { LessonCompleteResult, LessonView } from '@byteday/shared';
import { gradeAll } from '../common/answers';
import { toJsonInput } from '../common/json';
import { addDays } from '../common/local-date';
import { CurriculumService, toPublicQuestion } from '../curriculum/curriculum.service';
import { PrismaService } from '../prisma/prisma.service';
import { LessonCompleteDto } from './learning.dto';
import { buildStatsView, recordActiveDay } from './uptime';
import { UserContextService } from './user-context.service';

@Injectable()
export class LessonService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly curriculum: CurriculumService,
    private readonly userContext: UserContextService,
  ) {}

  async getLesson(lessonId: string): Promise<LessonView> {
    const lesson = await this.prisma.lesson.findFirst({
      where: { id: lessonId, status: 'PUBLISHED' },
      include: {
        unit: { select: { title: true, track: { select: { level: true, category: { select: { id: true, name: true } } } } } },
        keywords: { orderBy: { sortOrder: 'asc' }, select: { term: true, definition: true } },
        questions: { where: { archivedAt: null }, orderBy: { sortOrder: 'asc' } },
      },
    });
    if (!lesson) throw new NotFoundException('레슨을 찾을 수 없어요.');

    return {
      id: lesson.id,
      title: lesson.title,
      explanation: lesson.explanation,
      unitTitle: lesson.unit.title,
      level: lesson.unit.track.level,
      category: lesson.unit.track.category,
      keywords: lesson.keywords,
      questions: lesson.questions.map(toPublicQuestion),
    };
  }

  async complete(userId: string, lessonId: string, dto: LessonCompleteDto): Promise<LessonCompleteResult> {
    const { now, today } = await this.userContext.today(userId);
    const lesson = await this.prisma.lesson.findFirst({
      where: { id: lessonId, status: 'PUBLISHED' },
      include: { questions: { where: { archivedAt: null }, orderBy: { sortOrder: 'asc' } }, unit: { select: { track: true } } },
    });
    if (!lesson) throw new NotFoundException('레슨을 찾을 수 없어요.');

    const enrollment = await this.prisma.enrollment.findUnique({
      where: { userId_categoryId: { userId, categoryId: lesson.unit.track.categoryId } },
    });
    if (!enrollment) throw new ForbiddenException('이 채널을 먼저 시작해 주세요.');

    const graded = gradeAll(lesson.questions, dto.answers);
    const score = graded.filter((item) => item.correct).length;
    const tomorrow = addDays(today, 1);

    return this.prisma.$transaction(async (tx) => {
      await tx.questionAttempt.createMany({
        data: graded.map(({ question, answer, correct }) => ({
          userId,
          questionId: question.id,
          context: 'LESSON' as const,
          answer: toJsonInput(answer),
          isCorrect: correct,
        })),
      });

      // 틀린 문제는 디버그 노트로. 이미 있던 문제(패치 완료 포함)면 다시 처음부터 복습한다
      for (const { question } of graded.filter((item) => !item.correct)) {
        const existing = await tx.reviewItem.findUnique({ where: { userId_questionId: { userId, questionId: question.id } } });
        const { patched: _patched, ...srs } = existing ? nextSrsState(existing, false) : { ...INITIAL_SRS_STATE, intervalDays: 1, patched: false };
        await tx.reviewItem.upsert({
          where: { userId_questionId: { userId, questionId: question.id } },
          update: { ...srs, status: 'ACTIVE', dueDate: tomorrow },
          create: { ...srs, userId, questionId: question.id, dueDate: tomorrow },
        });
      }

      await tx.userStats.upsert({ where: { userId }, update: {}, create: { userId } });
      await tx.$queryRaw`SELECT user_id FROM user_stats WHERE user_id = ${userId}::uuid FOR UPDATE`;
      const before = await tx.userStats.findUniqueOrThrow({ where: { userId } });
      let stats = before;

      // Byte는 레슨을 처음 완료할 때만. 다시 완료해도 학습한 날로는 인정해 업타임은 이어진다
      const completedBefore = await tx.lessonCompletion.findFirst({ where: { userId, lessonId }, select: { id: true } });
      const { count: firstToday } = await tx.lessonCompletion.createMany({
        data: [{ userId, lessonId, lessonVersion: lesson.version, localDate: today, score, completedAt: now }],
        skipDuplicates: true,
      });
      const bytesEarned = firstToday > 0 && !completedBefore ? 1 : 0;

      if (firstToday > 0) {
        await tx.dailyActivity.upsert({
          where: { userId_localDate: { userId, localDate: today } },
          update: { bytesEarned: { increment: bytesEarned }, lessonDone: true },
          create: { userId, localDate: today, bytesEarned, lessonDone: true },
        });
        stats = await tx.userStats.update({
          where: { userId },
          data: { ...recordActiveDay(before, today), totalBytes: { increment: bytesEarned } },
        });
      }

      const { lesson: nextLesson } = await this.curriculum.resolveNextLesson(userId, enrollment.trackId, tx);
      await tx.enrollment.update({ where: { id: enrollment.id }, data: { currentLessonId: nextLesson?.id ?? null } });

      return {
        score,
        total: graded.length,
        results: graded.map(({ question, correct }) => ({
          questionId: question.id,
          correct,
          correctAnswer: question.answer,
          explanation: question.explanation,
        })),
        bytesEarned,
        tierUp: getByteTier(stats.totalBytes) !== getByteTier(before.totalBytes),
        stats: buildStatsView(stats, today, true),
        nextLesson: nextLesson && { id: nextLesson.id, title: nextLesson.title },
      };
    });
  }
}
