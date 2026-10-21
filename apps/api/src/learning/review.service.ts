import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DAILY_REVIEW_LIMIT, gradeAnswer, nextSrsState, QuestionContent } from '@byteday/shared';
import type { DueReviews, ReviewAnswerResult, ReviewListPage } from '@byteday/shared';
import { toJsonInput } from '../common/json';
import { addDays, formatDate } from '../common/local-date';
import { toPublicQuestion } from '../curriculum/curriculum.service';
import { PrismaService } from '../prisma/prisma.service';
import { ReviewListQuery } from './learning.dto';
import { UserContextService } from './user-context.service';

@Injectable()
export class ReviewService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly userContext: UserContextService,
  ) {}

  async due(userId: string): Promise<DueReviews> {
    const { today } = await this.userContext.today(userId);
    const where = { userId, status: 'ACTIVE' as const, dueDate: { lte: today } };
    const [items, dueCount] = await Promise.all([
      this.prisma.reviewItem.findMany({
        where,
        orderBy: [{ dueDate: 'asc' }, { createdAt: 'asc' }],
        take: DAILY_REVIEW_LIMIT,
        include: { question: true },
      }),
      this.prisma.reviewItem.count({ where }),
    ]);
    return {
      dueCount,
      items: items.map((item) => ({ id: item.id, dueDate: formatDate(item.dueDate), question: toPublicQuestion(item.question) })),
    };
  }

  async list(userId: string, query: ReviewListQuery): Promise<ReviewListPage> {
    // 다른 사용자의 항목 ID를 커서로 넘겨도 where 조건에 걸려 결과에 섞이지 않는다
    const rows = await this.prisma.reviewItem.findMany({
      where: { userId, status: query.status },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: query.limit + 1,
      ...(query.cursor && { cursor: { id: query.cursor }, skip: 1 }),
      include: { question: { select: { prompt: true, lesson: { select: { id: true, title: true } } } } },
    });
    const items = rows.slice(0, query.limit);
    return {
      nextCursor: rows.length > query.limit ? items[items.length - 1].id : null,
      items: items.map((item) => ({
        id: item.id,
        status: item.status,
        dueDate: formatDate(item.dueDate),
        lapses: item.lapses,
        prompt: item.question.prompt,
        lesson: item.question.lesson,
      })),
    };
  }

  async answer(userId: string, reviewItemId: string, answer: unknown): Promise<ReviewAnswerResult> {
    const { now, today } = await this.userContext.today(userId);
    const item = await this.prisma.reviewItem.findFirst({
      where: { id: reviewItemId, userId },
      include: { question: true },
    });
    if (!item) throw new NotFoundException('디버그 노트에서 문제를 찾을 수 없어요.');

    const correct = gradeAnswer(item.question as unknown as QuestionContent, answer);
    const { patched, ...srs } = nextSrsState(item, correct);
    const dueDate = addDays(today, srs.intervalDays);

    await this.prisma.$transaction(async (tx) => {
      // 조건부 갱신으로 이미 패치됐거나 아직 기한 전인 문제, 동시에 들어온 중복 제출을 막는다
      const { count } = await tx.reviewItem.updateMany({
        where: { id: item.id, status: 'ACTIVE', dueDate: { lte: today }, lastReviewedAt: item.lastReviewedAt },
        data: { ...srs, dueDate, status: patched ? 'PATCHED' : 'ACTIVE', lastReviewedAt: now },
      });
      if (count === 0) throw new ConflictException('지금은 복습할 차례가 아니에요.');

      await tx.questionAttempt.create({
        data: { userId, questionId: item.questionId, context: 'REVIEW', answer: toJsonInput(answer), isCorrect: correct },
      });
      await tx.dailyActivity.upsert({
        where: { userId_localDate: { userId, localDate: today } },
        update: { reviewsDone: { increment: 1 } },
        create: { userId, localDate: today, reviewsDone: 1 },
      });
    });

    return {
      correct,
      patched,
      correctAnswer: item.question.answer,
      explanation: item.question.explanation,
      nextDueDate: patched ? null : formatDate(dueDate),
    };
  }
}
