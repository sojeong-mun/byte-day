export interface SrsState {
  intervalDays: number;
  ease: number;
  repetitions: number;
  lapses: number;
}

export const INITIAL_SRS_STATE: SrsState = { intervalDays: 0, ease: 2.5, repetitions: 0, lapses: 0 };

const MIN_EASE = 1.3;
// 복습에서 연속으로 이만큼 맞히면 디버그 노트에서 "패치 완료" 처리 (기획값)
export const PATCH_REPETITIONS = 3;

// SM-2를 정답/오답 2단계로 단순화한 버전. 품질 점수(0~5)를 받지 않으므로 정답 시 ease는 유지한다
export function nextSrsState(state: SrsState, correct: boolean): SrsState & { patched: boolean } {
  if (!correct) {
    return {
      intervalDays: 1,
      ease: Math.max(MIN_EASE, state.ease - 0.2),
      repetitions: 0,
      lapses: state.lapses + 1,
      patched: false,
    };
  }

  const repetitions = state.repetitions + 1;
  const intervalDays =
    repetitions === 1 ? 1 : repetitions === 2 ? 3 : Math.round(state.intervalDays * state.ease);

  return {
    intervalDays,
    ease: state.ease,
    repetitions,
    lapses: state.lapses,
    patched: repetitions >= PATCH_REPETITIONS,
  };
}
