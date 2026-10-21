import { describe, expect, it } from 'vitest';
import { buildStatsView, effectiveUptime, recordActiveDay, UptimeState } from '../../src/learning/uptime';

const day = (ymd: string) => new Date(`${ymd}T00:00:00.000Z`);
const state = (currentUptime: number, longestUptime: number, lastActiveDate: string | null): UptimeState => ({
  currentUptime,
  longestUptime,
  lastActiveDate: lastActiveDate ? day(lastActiveDate) : null,
});

describe('recordActiveDay', () => {
  it('첫 학습이면 1일', () => {
    expect(recordActiveDay(state(0, 0, null), day('2026-10-21'))).toEqual(state(1, 1, '2026-10-21'));
  });

  it('어제 학습했으면 이어서 센다', () => {
    expect(recordActiveDay(state(4, 4, '2026-10-20'), day('2026-10-21'))).toEqual(state(5, 5, '2026-10-21'));
  });

  it('같은 날 두 번째 레슨은 업타임을 늘리지 않는다', () => {
    const current = state(5, 7, '2026-10-21');
    expect(recordActiveDay(current, day('2026-10-21'))).toBe(current);
  });

  it('하루라도 비면 1일부터 다시 세고 최장 기록은 유지한다', () => {
    expect(recordActiveDay(state(5, 5, '2026-10-19'), day('2026-10-21'))).toEqual(state(1, 5, '2026-10-21'));
  });
});

describe('effectiveUptime', () => {
  it('오늘·어제 학습했으면 저장값 그대로, 그 이전이면 0', () => {
    expect(effectiveUptime(state(3, 3, '2026-10-21'), day('2026-10-21'))).toBe(3);
    expect(effectiveUptime(state(3, 3, '2026-10-20'), day('2026-10-21'))).toBe(3);
    expect(effectiveUptime(state(3, 3, '2026-10-19'), day('2026-10-21'))).toBe(0);
    expect(effectiveUptime(state(0, 0, null), day('2026-10-21'))).toBe(0);
  });
});

describe('buildStatsView', () => {
  it('오늘 아직 학습하지 않았고 업타임이 있으면 위기 상태', () => {
    const view = buildStatsView({ ...state(12, 12, '2026-10-20'), totalBytes: 29 }, day('2026-10-21'), false);
    expect(view).toMatchObject({ currentUptime: 12, uptimeAtRisk: true, tier: 'Byte', nextTier: { tier: 'KB', bytesToGo: 1 } });
  });

  it('최고 등급이면 다음 등급이 없다', () => {
    const view = buildStatsView({ ...state(1, 1, '2026-10-21'), totalBytes: 1000 }, day('2026-10-21'), true);
    expect(view).toMatchObject({ tier: 'TB', nextTier: null, uptimeAtRisk: false });
  });
});
