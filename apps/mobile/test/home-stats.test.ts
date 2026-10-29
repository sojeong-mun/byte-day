import { describe, expect, it } from 'vitest';
import { capacityFilled, daysUntil, formatLocalDate, weekDays } from '../src/features/home/stats';

describe('formatLocalDate', () => {
  it('월·일·요일로 보여 준다', () => {
    expect(formatLocalDate('2026-10-29')).toBe('10월 29일 목요일');
    expect(formatLocalDate('2026-11-01')).toBe('11월 1일 일요일');
  });
});

describe('daysUntil', () => {
  it('복습일까지 남은 날 수, 지났으면 음수', () => {
    expect(daysUntil('2026-10-29', '2026-11-01')).toBe(3);
    expect(daysUntil('2026-10-29', '2026-10-29')).toBe(0);
    expect(daysUntil('2026-10-29', '2026-10-27')).toBe(-2);
  });
});

describe('capacityFilled', () => {
  it('지금 등급에서 다음 등급까지 찬 만큼 칸을 채운다', () => {
    expect(capacityFilled({ totalBytes: 0, nextTier: { tier: 'Byte', bytesToGo: 1 } })).toBe(0);
    expect(capacityFilled({ totalBytes: 65, nextTier: { tier: 'MB', bytesToGo: 35 } })).toBe(5);
    expect(capacityFilled({ totalBytes: 99, nextTier: { tier: 'MB', bytesToGo: 1 } })).toBe(9);
  });

  it('마지막 등급이면 모두 채운다', () => {
    expect(capacityFilled({ totalBytes: 2000, nextTier: null })).toBe(10);
  });
});

describe('weekDays', () => {
  const states = (localDate: string, currentUptime: number, lessonDoneToday: boolean) =>
    weekDays(localDate, { currentUptime, lessonDoneToday }).map((day) => day.state);

  it('월요일부터 일요일까지 7칸이다', () => {
    expect(weekDays('2026-10-29', { currentUptime: 0, lessonDoneToday: false }).map((d) => d.label)).toEqual([
      '월', '화', '수', '목', '금', '토', '일',
    ]);
  });

  it('오늘 아직 안 했으면 어제까지 업타임을 채우고 오늘 칸을 비워 둔다', () => {
    expect(states('2026-10-29', 3, false)).toEqual(['done', 'done', 'done', 'today', 'empty', 'empty', 'empty']);
  });

  it('오늘 했으면 오늘까지 채운다', () => {
    expect(states('2026-10-29', 2, true)).toEqual(['empty', 'empty', 'done', 'done', 'empty', 'empty', 'empty']);
  });

  it('지난주부터 이어진 업타임은 이번 주 칸만 채운다', () => {
    expect(states('2026-10-27', 12, false)).toEqual(['done', 'today', 'empty', 'empty', 'empty', 'empty', 'empty']);
  });

  it('업타임이 없으면 오늘만 표시한다', () => {
    expect(states('2026-11-01', 0, false)).toEqual(['empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'today']);
  });
});
