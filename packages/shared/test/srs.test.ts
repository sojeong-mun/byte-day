import { describe, expect, it } from 'vitest';
import { getByteTier, INITIAL_SRS_STATE, nextSrsState, PATCH_REPETITIONS } from '../src';

describe('nextSrsState', () => {
  it('정답이면 1일 → 3일 → ease 배수로 간격이 늘고, 3회 연속이면 패치', () => {
    const first = nextSrsState(INITIAL_SRS_STATE, true);
    const second = nextSrsState(first, true);
    const third = nextSrsState(second, true);
    expect([first.intervalDays, second.intervalDays, third.intervalDays]).toEqual([1, 3, 8]);
    expect([first.patched, second.patched, third.patched]).toEqual([false, false, true]);
    expect(third.repetitions).toBe(PATCH_REPETITIONS);
  });

  it('오답이면 연속 기록을 초기화하고 ease를 낮춘다', () => {
    const state = nextSrsState(nextSrsState(INITIAL_SRS_STATE, true), false);
    expect(state).toMatchObject({ intervalDays: 1, repetitions: 0, lapses: 1, ease: 2.3, patched: false });
  });

  it('ease는 1.3 아래로 내려가지 않는다', () => {
    let state = { ...INITIAL_SRS_STATE, ease: 1.4 };
    state = nextSrsState(state, false);
    state = nextSrsState(state, false);
    expect(state.ease).toBe(1.3);
  });
});

describe('getByteTier', () => {
  it.each([
    [0, 'Bit'],
    [1, 'Byte'],
    [29, 'Byte'],
    [30, 'KB'],
    [100, 'MB'],
    [365, 'GB'],
    [1000, 'TB'],
  ] as const)('%d Byte → %s', (bytes, tier) => {
    expect(getByteTier(bytes)).toBe(tier);
  });
});
