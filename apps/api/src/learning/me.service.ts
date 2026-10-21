import { Injectable } from '@nestjs/common';
import { DAILY_REVIEW_LIMIT } from '@byteday/shared';
import type { MeView, TodayView } from '@byteday/shared';
import { formatDate } from '../common/local-date';
import { CurriculumService } from '../curriculum/curriculum.service';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateMeDto } from './learning.dto';
import { buildStatsView } from './uptime';
import { UserContextService } from './user-context.service';

@Injectable()
export class MeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly curriculum: CurriculumService,
    private readonly userContext: UserContextService,
  ) {}

  async me(userId: string): Promise<MeView> {
    const { today } = await this.userContext.today(userId);
    const [user, stats, activity, activeReviewCount] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: { id: true, email: true, displayName: true, timezone: true, reminderTime: true },
      }),
      this.findStats(userId),
      this.findActivity(userId, today),
      this.prisma.reviewItem.count({ where: { userId, status: 'ACTIVE' } }),
    ]);
    return { ...user, stats: buildStatsView(stats, today, activity?.lessonDone ?? false), activeReviewCount };
  }

  async update(userId: string, dto: UpdateMeDto): Promise<MeView> {
    await this.prisma.user.update({ where: { id: userId }, data: dto });
    return this.me(userId);
  }

  async today(userId: string): Promise<TodayView> {
    const { today } = await this.userContext.today(userId);
    const [user, stats, activity, dueReviewCount] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: {
          primaryEnrollment: {
            include: {
              category: { select: { id: true, slug: true, name: true, color: true } },
              track: { select: { id: true, level: true, title: true } },
            },
          },
        },
      }),
      this.findStats(userId),
      this.findActivity(userId, today),
      this.prisma.reviewItem.count({ where: { userId, status: 'ACTIVE', dueDate: { lte: today } } }),
    ]);

    const enrollment = user.primaryEnrollment;
    const base = {
      localDate: formatDate(today),
      stats: buildStatsView(stats, today, activity?.lessonDone ?? false),
      reviews: { dueCount: dueReviewCount, todayCount: Math.min(dueReviewCount, DAILY_REVIEW_LIMIT) },
    };
    if (!enrollment) return { ...base, status: 'NO_ENROLLMENT' as const, enrollment: null, lesson: null };

    const { lesson, hasContent } = await this.curriculum.resolveNextLesson(userId, enrollment.trackId);
    return {
      ...base,
      status: lesson ? ('READY' as const) : hasContent ? ('TRACK_COMPLETED' as const) : ('NO_CONTENT' as const),
      enrollment: { id: enrollment.id, category: enrollment.category, track: enrollment.track },
      lesson: lesson && { id: lesson.id, title: lesson.title, unitTitle: lesson.unit.title },
    };
  }

  private async findStats(userId: string) {
    return this.prisma.userStats.upsert({ where: { userId }, update: {}, create: { userId } });
  }

  private findActivity(userId: string, localDate: Date) {
    return this.prisma.dailyActivity.findUnique({ where: { userId_localDate: { userId, localDate } } });
  }
}
