import { BYTE_TIERS, getByteTier } from '@byteday/shared';
import type { StatsView } from '@byteday/shared';
import { diffDays } from '../common/local-date';

export interface UptimeState {
  currentUptime: number;
  longestUptime: number;
  lastActiveDate: Date | null;
}

// 레슨을 완료한 날에만 호출한다. 하루라도 비면 1일부터 다시 센다(재부팅)
export function recordActiveDay(state: UptimeState, today: Date): UptimeState {
  const gap = state.lastActiveDate ? diffDays(today, state.lastActiveDate) : null;
  if (gap === 0) return state;

  const currentUptime = gap === 1 ? state.currentUptime + 1 : 1;
  return {
    currentUptime,
    longestUptime: Math.max(state.longestUptime, currentUptime),
    lastActiveDate: today,
  };
}

// 저장된 값은 마지막 학습일 기준이라, 어제 이전에 멈췄으면 이미 끊긴 것으로 본다
export function effectiveUptime(state: UptimeState, today: Date): number {
  if (!state.lastActiveDate) return 0;
  return diffDays(today, state.lastActiveDate) <= 1 ? state.currentUptime : 0;
}

export function buildStatsView(state: UptimeState & { totalBytes: number }, today: Date, lessonDoneToday: boolean): StatsView {
  const currentUptime = effectiveUptime(state, today);
  const tier = getByteTier(state.totalBytes);
  const nextTier = BYTE_TIERS.find(({ minBytes }) => minBytes > state.totalBytes) ?? null;
  return {
    totalBytes: state.totalBytes,
    tier,
    nextTier: nextTier && { tier: nextTier.tier, bytesToGo: nextTier.minBytes - state.totalBytes },
    currentUptime,
    longestUptime: state.longestUptime,
    lessonDoneToday,
    uptimeAtRisk: !lessonDoneToday && currentUptime > 0,
  };
}
