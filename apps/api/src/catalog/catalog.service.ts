import { Injectable, NotFoundException } from '@nestjs/common';
import type { CategoryView, Level, PlacementQuestions, PlacementResult } from '@byteday/shared';
import { gradeAll } from '../common/answers';
import { toJsonInput } from '../common/json';
import { Prisma } from '../generated/prisma/client';
import { CurriculumService, toPublicQuestion } from '../curriculum/curriculum.service';
import { PrismaService } from '../prisma/prisma.service';
import { PlacementSubmitDto } from './catalog.dto';
import { placeLevel } from './placement';

@Injectable()
export class CatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly curriculum: CurriculumService,
  ) {}

  async listCategories(): Promise<CategoryView[]> {
    const categories = await this.prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      include: {
        tracks: {
          select: {
            id: true,
            level: true,
            title: true,
            units: { select: { _count: { select: { lessons: { where: { status: 'PUBLISHED' } } } } } },
          },
        },
      },
    });

    return categories.map(({ tracks, isActive: _isActive, sortOrder: _sortOrder, ...category }) => ({
      ...category,
      tracks: tracks.map(({ units, ...track }) => ({
        ...track,
        lessonCount: units.reduce((sum, unit) => sum + unit._count.lessons, 0),
      })),
    }));
  }

  async getPlacementQuestions(categoryId: string): Promise<PlacementQuestions> {
    await this.findActiveCategory(categoryId);
    const questions = await this.placementQuestionsOf(categoryId);
    return { questions: questions.map(toPublicQuestion) };
  }

  async submitPlacement(userId: string, categoryId: string, dto: PlacementSubmitDto): Promise<PlacementResult> {
    await this.findActiveCategory(categoryId);
    const questions = await this.placementQuestionsOf(categoryId);
    const graded = gradeAll(questions, dto.answers);
    const placedLevel = placeLevel(
      graded.map(({ question, correct }) => ({ level: question.level as Level, correct })),
      dto.selfReportedLevel,
    );

    const track = await this.prisma.track.findUnique({
      where: { categoryId_level: { categoryId, level: placedLevel } },
    });
    if (!track) throw new NotFoundException('이 채널에는 아직 해당 레벨 트랙이 없어요.');

    return this.prisma.$transaction(async (tx) => {
      await tx.placementAttempt.create({
        data: {
          userId,
          categoryId,
          answers: dto.answers.map(({ questionId, answer }) => ({ questionId, answer: answer ?? null })) as Prisma.InputJsonValue,
          score: graded.filter((item) => item.correct).length,
          resultLevel: placedLevel,
        },
      });
      await tx.questionAttempt.createMany({
        data: graded.map(({ question, answer, correct }) => ({
          userId,
          questionId: question.id,
          context: 'PLACEMENT' as const,
          answer: toJsonInput(answer),
          isCorrect: correct,
        })),
      });

      const { lesson } = await this.curriculum.resolveNextLesson(userId, track.id, tx);
      const enrollmentData = {
        trackId: track.id,
        selfReportedLevel: dto.selfReportedLevel,
        placedLevel,
        currentLessonId: lesson?.id ?? null,
      };
      // 같은 채널을 다시 진단하면 새 레벨 트랙으로 옮긴다
      const enrollment = await tx.enrollment.upsert({
        where: { userId_categoryId: { userId, categoryId } },
        update: enrollmentData,
        create: { ...enrollmentData, userId, categoryId },
      });
      await tx.user.updateMany({
        where: { id: userId, primaryEnrollmentId: null },
        data: { primaryEnrollmentId: enrollment.id },
      });

      return {
        placedLevel,
        score: graded.filter((item) => item.correct).length,
        total: graded.length,
        results: graded.map(({ question, correct }) => ({
          questionId: question.id,
          correct,
          correctAnswer: question.answer,
          explanation: question.explanation,
        })),
        enrollmentId: enrollment.id,
      };
    });
  }

  private placementQuestionsOf(categoryId: string) {
    return this.prisma.question.findMany({
      where: { categoryId, isPlacement: true, archivedAt: null },
      orderBy: [{ level: 'asc' }, { sortOrder: 'asc' }],
    });
  }

  private async findActiveCategory(categoryId: string) {
    const category = await this.prisma.category.findFirst({ where: { id: categoryId, isActive: true } });
    if (!category) throw new NotFoundException('채널을 찾을 수 없어요.');
    return category;
  }
}
