import { describe, expect, it } from 'vitest';
import { gradeAnswer, QuestionContent, questionSchema } from '../src';

const choices = [
  { id: 'a', text: 'A' },
  { id: 'b', text: 'B' },
];

const questions: Record<QuestionContent['type'], QuestionContent> = {
  OX: { type: 'OX', payload: {}, answer: { value: false } },
  MULTIPLE_CHOICE: { type: 'MULTIPLE_CHOICE', payload: { choices }, answer: { choiceId: 'b' } },
  CODE_OUTPUT: { type: 'CODE_OUTPUT', payload: { language: 'js', code: 'console.log(1)', choices }, answer: { choiceId: 'a' } },
  FILL_BLANK_CHOICE: {
    type: 'FILL_BLANK_CHOICE',
    payload: { template: '{{x}}와 {{y}}', blanks: [{ id: 'x', choices }, { id: 'y', choices }] },
    answer: { blanks: { x: 'a', y: 'b' } },
  },
  MATCHING: { type: 'MATCHING', payload: { left: choices, right: choices }, answer: { pairs: { a: 'b', b: 'a' } } },
  ORDERING: { type: 'ORDERING', payload: { items: choices }, answer: { order: ['b', 'a'] } },
};

describe('gradeAnswer', () => {
  it.each([
    ['OX', { value: false }, { value: true }],
    ['MULTIPLE_CHOICE', { choiceId: 'b' }, { choiceId: 'a' }],
    ['CODE_OUTPUT', { choiceId: 'a' }, { choiceId: 'b' }],
    ['FILL_BLANK_CHOICE', { blanks: { y: 'b', x: 'a' } }, { blanks: { x: 'a' } }],
    ['MATCHING', { pairs: { b: 'a', a: 'b' } }, { pairs: { a: 'a', b: 'b' } }],
    ['ORDERING', { order: ['b', 'a'] }, { order: ['a', 'b'] }],
  ] as const)('%s: 정답은 true, 오답은 false', (type, correct, wrong) => {
    expect(gradeAnswer(questions[type], correct)).toBe(true);
    expect(gradeAnswer(questions[type], wrong)).toBe(false);
  });

  it('형식이 맞지 않는 답은 오답', () => {
    expect(gradeAnswer(questions.OX, 'O')).toBe(false);
    expect(gradeAnswer(questions.MULTIPLE_CHOICE, null)).toBe(false);
    expect(gradeAnswer(questions.MATCHING, { pairs: { a: 'b', b: 'a', c: 'c' } })).toBe(false);
  });
});

describe('questionSchema', () => {
  it('보기가 2개 미만이면 거부한다', () => {
    const result = questionSchema.safeParse({ type: 'MULTIPLE_CHOICE', payload: { choices: [choices[0]] }, answer: { choiceId: 'a' } });
    expect(result.success).toBe(false);
  });
});
