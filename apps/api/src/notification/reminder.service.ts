import { Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Clock } from '../common/clock';
import { Env } from '../config/env';
import { effectiveUptime } from '../learning/uptime';
import { PrismaService } from '../prisma/prisma.service';
import { ExpoPushClient, ExpoPushMessage } from './expo-push.client';
import { reminderDueDate, reminderMessage } from './reminder';

const TICK_MS = 60_000;
export const REMINDER_CHANNEL_ID = 'reminders';

// 메모리 타이머라 서버 1대 기준. 여러 대로 늘리면 한 곳에서만 돌도록 잠금이 필요하다
@Injectable()
export class ReminderService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(ReminderService.name);
  private timer?: NodeJS.Timeout;
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly push: ExpoPushClient,
    private readonly clock: Clock,
    private readonly config: ConfigService<Env, true>,
  ) {}

  onApplicationBootstrap() {
    if (!this.config.get('PUSH_REMINDERS_ENABLED', { infer: true })) return;
    this.timer = setInterval(() => {
      this.sendDueReminders().catch((error: unknown) => this.logger.error('학습 알림 발송 실패', error));
    }, TICK_MS);
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  // 오늘 레슨을 끝낸 사용자는 건너뛴다. 보낸 사용자 수를 돌려준다
  async sendDueReminders(): Promise<number> {
    if (this.running) return 0;
    this.running = true;
    try {
      return await this.sendOnce();
    } finally {
      this.running = false;
    }
  }

  private async sendOnce(): Promise<number> {
    const now = this.clock.now();
    const users = await this.prisma.user.findMany({
      where: { reminderTime: { not: null }, deletedAt: null, pushTokens: { some: {} } },
      select: {
        id: true,
        timezone: true,
        reminderTime: true,
        lastRemindedOn: true,
        pushTokens: { select: { token: true } },
        stats: { select: { currentUptime: true, longestUptime: true, lastActiveDate: true } },
      },
    });
    const due = users.flatMap((user) => {
      const today = reminderDueDate({ ...user, reminderTime: user.reminderTime! }, now);
      return today ? [{ user, today }] : [];
    });
    if (due.length === 0) return 0;

    const studied = await this.prisma.dailyActivity.findMany({
      where: { lessonDone: true, OR: due.map(({ user, today }) => ({ userId: user.id, localDate: today })) },
      select: { userId: true },
    });
    const studiedIds = new Set(studied.map(({ userId }) => userId));
    const targets = due.filter(({ user }) => !studiedIds.has(user.id));
    if (targets.length === 0) return 0;

    // 발송이 실패해도 같은 날 반복해서 보내지 않도록 먼저 기록한다
    await this.prisma.$transaction(
      targets.map(({ user, today }) =>
        this.prisma.user.update({ where: { id: user.id }, data: { lastRemindedOn: today } }),
      ),
    );

    const messages: ExpoPushMessage[] = targets.flatMap(({ user, today }) => {
      const uptime = user.stats ? effectiveUptime(user.stats, today) : 0;
      return user.pushTokens.map(({ token }) => ({
        to: token,
        ...reminderMessage(uptime),
        channelId: REMINDER_CHANNEL_ID,
        sound: 'default' as const,
      }));
    });
    const tickets = await this.push.send(messages);
    const unregistered = tickets.flatMap((ticket, i) =>
      ticket.status === 'error' && ticket.details?.error === 'DeviceNotRegistered' ? [messages[i].to] : [],
    );
    if (unregistered.length > 0) await this.prisma.pushToken.deleteMany({ where: { token: { in: unregistered } } });

    return targets.length;
  }
}
