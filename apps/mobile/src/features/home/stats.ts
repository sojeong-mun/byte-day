import { BYTE_TIERS, type StatsView } from '@byteday/shared';

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const parseDate = (localDate: string) => new Date(`${localDate}T00:00:00Z`);

// 서버가 준 사용자 타임존 기준 날짜(YYYY-MM-DD)를 "10월 29일 목요일"로 바꾼다
export function formatLocalDate(localDate: string): string {
  const date = parseDate(localDate);
  return `${date.getUTCMonth() + 1}월 ${date.getUTCDate()}일 ${WEEKDAYS[date.getUTCDay()]}요일`;
}

export function daysUntil(localDate: string, dueDate: string): number {
  return Math.round((parseDate(dueDate).getTime() - parseDate(localDate).getTime()) / DAY_MS);
}

// 지금 등급 안에서 다음 등급까지 얼마나 찼는지 칸 수로 나타낸다
export function capacityFilled(stats: Pick<StatsView, 'totalBytes' | 'nextTier'>, cells = 10): number {
  if (!stats.nextTier) return cells;
  const next = BYTE_TIERS.find((tier) => tier.tier === stats.nextTier!.tier)!;
  const current = [...BYTE_TIERS].reverse().find((tier) => tier.minBytes <= stats.totalBytes) ?? BYTE_TIERS[0];
  const ratio = (stats.totalBytes - current.minBytes) / (next.minBytes - current.minBytes);
  return Math.max(0, Math.min(cells, Math.floor(ratio * cells)));
}

export type WeekDayState = 'done' | 'today' | 'empty';

// 이번 주(월~일) 칸. 업타임은 연속 학습일이라 오늘(또는 어제)부터 거꾸로 업타임만큼을 학습한 날로 본다
export function weekDays(
  localDate: string,
  stats: Pick<StatsView, 'currentUptime' | 'lessonDoneToday'>,
): { label: string; state: WeekDayState }[] {
  const today = parseDate(localDate);
  const monday = new Date(today.getTime() - ((today.getUTCDay() + 6) % 7) * DAY_MS);
  const streakEnd = stats.lessonDoneToday ? today.getTime() : today.getTime() - DAY_MS;
  const streakStart = streakEnd - (stats.currentUptime - 1) * DAY_MS;

  return Array.from({ length: 7 }, (_, i) => {
    const day = monday.getTime() + i * DAY_MS;
    const label = WEEKDAYS[(i + 1) % 7];
    if (stats.currentUptime > 0 && day >= streakStart && day <= streakEnd) return { label, state: 'done' };
    if (day === today.getTime()) return { label, state: 'today' };
    return { label, state: 'empty' };
  });
}
