import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { gradeAll } from '../../src/common/answers';

const q1 = { id: '00000000-0000-4000-8000-000000000001', type: 'OX', payload: {}, answer: { value: true } };
const q2 = {
  id: '00000000-0000-4000-8000-000000000002',
  type: 'MULTIPLE_CHOICE',
  payload: { choices: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }] },
  answer: { choiceId: 'b' },
};

describe('gradeAll', () => {
  it('문제별로 채점한다', () => {
    const graded = gradeAll([q1, q2], [
      { questionId: q1.id, answer: { value: true } },
      { questionId: q2.id, answer: { choiceId: 'a' } },
    ]);
    expect(graded.map((item) => item.correct)).toEqual([true, false]);
  });

  it('형식이 맞지 않는 답은 오답', () => {
    const [graded] = gradeAll([q1], [{ questionId: q1.id, answer: 'O' }]);
    expect(graded.correct).toBe(false);
  });

  it.each([
    ['빠진 문제', [{ questionId: q1.id, answer: { value: true } }]],
    [
      '중복 답',
      [
        { questionId: q1.id, answer: { value: true } },
        { questionId: q1.id, answer: { value: false } },
      ],
    ],
    [
      '출제되지 않은 문제',
      [
        { questionId: q1.id, answer: { value: true } },
        { questionId: '00000000-0000-4000-8000-000000000003', answer: {} },
      ],
    ],
  ])('%s가 있으면 거부한다', (_label, answers) => {
    expect(() => gradeAll([q1, q2], answers)).toThrow(BadRequestException);
  });
});
