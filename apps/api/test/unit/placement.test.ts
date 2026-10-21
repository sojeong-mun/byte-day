import { describe, expect, it } from 'vitest';
import { placeLevel } from '../../src/catalog/placement';

const allCorrect = [
  { level: 'BEGINNER' as const, correct: true },
  { level: 'ELEMENTARY' as const, correct: true },
  { level: 'INTERMEDIATE' as const, correct: true },
  { level: 'ADVANCED' as const, correct: true },
];

describe('placeLevel', () => {
  it('낮은 레벨부터 연속으로 맞힌 최고 레벨', () => {
    const results = [
      { level: 'BEGINNER' as const, correct: true },
      { level: 'ELEMENTARY' as const, correct: true },
      { level: 'INTERMEDIATE' as const, correct: false },
      { level: 'ADVANCED' as const, correct: true },
    ];
    expect(placeLevel(results, 'ADVANCED')).toBe('ELEMENTARY');
  });

  it('입문 문제를 틀리면 자가 진단과 관계없이 입문', () => {
    expect(placeLevel([{ level: 'BEGINNER', correct: false }], 'INTERMEDIATE')).toBe('BEGINNER');
  });

  it('모두 맞혀도 자가 진단보다 한 단계 위까지만 올린다', () => {
    expect(placeLevel(allCorrect, 'BEGINNER')).toBe('ELEMENTARY');
    expect(placeLevel(allCorrect, 'ELEMENTARY')).toBe('INTERMEDIATE');
    expect(placeLevel(allCorrect, 'ADVANCED')).toBe('ADVANCED');
  });

  it('문제가 없는 레벨은 건너뛴다', () => {
    const results = [
      { level: 'BEGINNER' as const, correct: true },
      { level: 'ADVANCED' as const, correct: true },
    ];
    expect(placeLevel(results, 'INTERMEDIATE')).toBe('ADVANCED');
  });

  it('진단 문제가 없으면 자가 진단 레벨', () => {
    expect(placeLevel([], 'INTERMEDIATE')).toBe('INTERMEDIATE');
  });
});
