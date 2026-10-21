import { Injectable } from '@nestjs/common';
import { Clock } from '../common/clock';
import { toLocalDate } from '../common/local-date';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UserContextService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {}

  // 모든 날짜 계산은 서버 시간이 아니라 사용자 타임존 기준
  async today(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { timezone: true } });
    const now = this.clock.now();
    return { now, today: toLocalDate(now, user.timezone) };
  }
}
