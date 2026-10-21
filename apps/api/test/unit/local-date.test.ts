import { describe, expect, it } from 'vitest';
import { addDays, diffDays, formatDate, isValidTimezone, toLocalDate } from '../../src/common/local-date';

describe('toLocalDate', () => {
  it('UTC로는 전날이어도 사용자 타임존 기준 날짜를 쓴다', () => {
    const instant = new Date('2026-10-21T15:30:00Z');
    expect(formatDate(toLocalDate(instant, 'Asia/Seoul'))).toBe('2026-10-22');
    expect(formatDate(toLocalDate(instant, 'UTC'))).toBe('2026-10-21');
    expect(formatDate(toLocalDate(instant, 'America/Los_Angeles'))).toBe('2026-10-21');
  });

  it('날짜 계산 결과는 UTC 자정 Date다', () => {
    expect(toLocalDate(new Date('2026-10-21T03:00:00Z'), 'Asia/Seoul').toISOString()).toBe('2026-10-21T00:00:00.000Z');
  });
});

describe('addDays / diffDays', () => {
  it('월 경계를 넘어 계산한다', () => {
    const date = new Date('2026-10-31T00:00:00Z');
    expect(formatDate(addDays(date, 1))).toBe('2026-11-01');
    expect(diffDays(addDays(date, 3), date)).toBe(3);
  });
});

describe('isValidTimezone', () => {
  it('IANA 타임존만 허용한다', () => {
    expect(isValidTimezone('Asia/Seoul')).toBe(true);
    expect(isValidTimezone('Mars/Olympus')).toBe(false);
  });
});
