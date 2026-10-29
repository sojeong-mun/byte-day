import { toLocalDate } from '../common/local-date';

// 서버가 잠시 멈춰도 놓치지 않도록 설정 시각부터 이 시간 안에는 늦게라도 보낸다
export const REMINDER_WINDOW_MINUTES = 30;

export interface ReminderTarget {
  reminderTime: string;
  timezone: string;
  lastRemindedOn: Date | null;
}

function localMinutes(instant: Date, timezone: string): number {
  const [hour, minute] = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
    .format(instant)
    .split(':')
    .map(Number);
  return hour * 60 + minute;
}

// 보낼 차례면 사용자 타임존 기준 오늘 날짜, 아니면 null
export function reminderDueDate(target: ReminderTarget, now: Date): Date | null {
  const [hour, minute] = target.reminderTime.split(':').map(Number);
  const elapsed = localMinutes(now, target.timezone) - (hour * 60 + minute);
  if (elapsed < 0 || elapsed >= REMINDER_WINDOW_MINUTES) return null;

  const today = toLocalDate(now, target.timezone);
  if (target.lastRemindedOn?.getTime() === today.getTime()) return null;
  return today;
}

export function reminderMessage(uptime: number): { title: string; body: string } {
  return {
    title: '오늘의 1 Byte가 도착했어요',
    body: uptime > 0 ? `업타임 ${uptime}일째를 이어가 볼까요? 5분이면 충분해요.` : '5분이면 충분해요.',
  };
}
