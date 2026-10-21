import { Injectable, NotFoundException } from '@nestjs/common';
import type { EnrollmentView } from '@byteday/shared';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class EnrollmentService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string): Promise<EnrollmentView[]> {
    const [user, enrollments] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { primaryEnrollmentId: true } }),
      this.prisma.enrollment.findMany({
        where: { userId },
        orderBy: { startedAt: 'asc' },
        include: {
          category: { select: { id: true, slug: true, name: true, color: true } },
          track: { select: { id: true, level: true, title: true } },
        },
      }),
    ]);

    return enrollments.map((enrollment) => ({
      id: enrollment.id,
      category: enrollment.category,
      track: enrollment.track,
      selfReportedLevel: enrollment.selfReportedLevel,
      placedLevel: enrollment.placedLevel,
      isPrimary: enrollment.id === user.primaryEnrollmentId,
      startedAt: enrollment.startedAt.toISOString(),
    }));
  }

  async setPrimary(userId: string, enrollmentId: string) {
    const enrollment = await this.prisma.enrollment.findFirst({ where: { id: enrollmentId, userId } });
    if (!enrollment) throw new NotFoundException('수강 중인 채널을 찾을 수 없어요.');
    await this.prisma.user.update({ where: { id: userId }, data: { primaryEnrollmentId: enrollment.id } });
  }
}
