import type { PublicQuestion } from '@byteday/shared';
import { describe, expect, it } from 'vitest';
import { parseMarkdown } from '../src/features/lesson/markdown';
import { describeAnswer, isAnswerComplete, parseTemplate } from '../src/features/quiz/answer';

const choices = [
  { id: 'a', text: '클라이언트' },
  { id: 'b', text: '서버' },
];

const q = {
  ox: { id: '1', type: 'OX', prompt: '', payload: {} },
  mc: { id: '2', type: 'MULTIPLE_CHOICE', prompt: '', payload: { choices } },
  fill: {
    id: '3',
    type: 'FILL_BLANK_CHOICE',
    prompt: '',
    payload: { template: '{{x}}가 {{y}}에 요청해요', blanks: [{ id: 'x', choices }, { id: 'y', choices }] },
  },
  match: { id: '4', type: 'MATCHING', prompt: '', payload: { left: choices, right: choices } },
  order: { id: '5', type: 'ORDERING', prompt: '', payload: { items: choices } },
} satisfies Record<string, PublicQuestion>;

describe('parseTemplate', () => {
  it('빈칸 자리를 나눈다', () => {
    expect(parseTemplate('{{x}}가 {{y}}에 요청해요')).toEqual([
      { kind: 'blank', id: 'x' },
      { kind: 'text', text: '가 ' },
      { kind: 'blank', id: 'y' },
      { kind: 'text', text: '에 요청해요' },
    ]);
  });
});

describe('isAnswerComplete', () => {
  it('유형별로 모든 칸을 채워야 완료', () => {
    expect(isAnswerComplete(q.ox, { value: false })).toBe(true);
    expect(isAnswerComplete(q.ox, {})).toBe(false);
    expect(isAnswerComplete(q.mc, { choiceId: 'a' })).toBe(true);
    expect(isAnswerComplete(q.fill, { blanks: { x: 'a' } })).toBe(false);
    expect(isAnswerComplete(q.fill, { blanks: { x: 'a', y: 'b' } })).toBe(true);
    expect(isAnswerComplete(q.match, { pairs: { a: 'b' } })).toBe(false);
    expect(isAnswerComplete(q.order, { order: ['b', 'a'] })).toBe(true);
    expect(isAnswerComplete(q.order, undefined)).toBe(false);
  });
});

describe('describeAnswer', () => {
  it('정답을 읽을 수 있는 문장으로 바꾼다', () => {
    expect(describeAnswer(q.ox, { value: true })).toBe('O');
    expect(describeAnswer(q.mc, { choiceId: 'b' })).toBe('서버');
    expect(describeAnswer(q.fill, { blanks: { x: 'a', y: 'b' } })).toBe('클라이언트, 서버');
    expect(describeAnswer(q.match, { pairs: { a: 'b', b: 'a' } })).toBe('클라이언트 → 서버\n서버 → 클라이언트');
    expect(describeAnswer(q.order, { order: ['b', 'a'] })).toBe('서버 → 클라이언트');
  });

  it('형식이 맞지 않으면 null', () => {
    expect(describeAnswer(q.mc, { choiceId: 'z' })).toBeNull();
    expect(describeAnswer(q.order, 'b,a')).toBeNull();
  });
});

describe('parseMarkdown', () => {
  it('문단·목록·굵게·코드를 나눈다', () => {
    const blocks = parseMarkdown('웹은 **클라이언트**와 서버가\n대화해요.\n\n- 요청: `GET`\n\n```\nconsole.log(1)\n```');
    expect(blocks).toEqual([
      { kind: 'paragraph', spans: [{ text: '웹은 ' }, { text: '클라이언트', bold: true }, { text: '와 서버가 대화해요.' }] },
      { kind: 'bullet', spans: [{ text: '요청: ' }, { text: 'GET', code: true }] },
      { kind: 'code', text: 'console.log(1)' },
    ]);
  });

  it('링크·HTML은 해석하지 않고 글자 그대로 둔다', () => {
    const [block] = parseMarkdown('[누르기](javascript:alert(1)) <script>x</script>');
    expect(block).toEqual({ kind: 'paragraph', spans: [{ text: '[누르기](javascript:alert(1)) <script>x</script>' }] });
  });
});
