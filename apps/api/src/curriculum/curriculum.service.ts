import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

type Db = PrismaService | Prisma.TransactionClient;

export interface PublicQuestion {
  id: string;
  type: string;
  prompt: string;
  payload: unknown;
}

// 정답·해설은 채점 후에만 내려보낸다
export function toPublicQuestion(question: { id: string; type: string; prompt: string; payload: unknown }): PublicQuestion {
  return { id: question.id, type: question.type, prompt: question.prompt, payload: question.payload };
}

@Injectable()
export class CurriculumService {
  constructor(private readonly prisma: PrismaService) {}

  publishedLessonsOf(trackId: string, db: Db = this.prisma) {
    return db.lesson.findMany({
      where: { status: 'PUBLISHED', unit: { trackId } },
      orderBy: [{ unit: { sortOrder: 'asc' } }, { sortOrder: 'asc' }],
      select: { id: true, title: true, unit: { select: { title: true } } },
    });
  }

  // 트랙 순서대로 아직 완료하지 않은 첫 레슨. 중간에 추가·보관된 레슨도 반영된다
  async resolveNextLesson(userId: string, trackId: string, db: Db = this.prisma) {
    const lessons = await this.publishedLessonsOf(trackId, db);
    if (lessons.length === 0) return { lesson: null, hasContent: false };

    const completed = await db.lessonCompletion.findMany({
      where: { userId, lessonId: { in: lessons.map((lesson) => lesson.id) } },
      select: { lessonId: true },
      distinct: ['lessonId'],
    });
    const completedIds = new Set(completed.map((completion) => completion.lessonId));
    return { lesson: lessons.find((lesson) => !completedIds.has(lesson.id)) ?? null, hasContent: true };
  }
}
