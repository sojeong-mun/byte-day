import { describe, expect, it } from 'vitest';
import { checkLesson, checkQuestion, lessonFileSchema, type QuestionContent } from '../src';

const choices = [
  { id: 'a', text: 'A' },
  { id: 'b', text: 'B' },
];

describe('checkQuestion', () => {
  it('올바른 문제는 오류가 없다', () => {
    const questions: QuestionContent[] = [
      { type: 'MULTIPLE_CHOICE', payload: { choices }, answer: { choiceId: 'a' } },
      {
        type: 'FILL_BLANK_CHOICE',
        payload: { template: '{{x}}와 {{y}}', blanks: [{ id: 'x', choices }, { id: 'y', choices }] },
        answer: { blanks: { x: 'a', y: 'b' } },
      },
      { type: 'MATCHING', payload: { left: choices, right: choices }, answer: { pairs: { a: 'b', b: 'a' } } },
      { type: 'ORDERING', payload: { items: choices }, answer: { order: ['b', 'a'] } },
    ];
    for (const question of questions) expect(checkQuestion(question)).toEqual([]);
  });

  it('정답이 보기에 없거나 보기 id가 중복되면 오류', () => {
    expect(checkQuestion({ type: 'MULTIPLE_CHOICE', payload: { choices }, answer: { choiceId: 'z' } })).toContain('정답이 보기에 없어요.');
    expect(
      checkQuestion({ type: 'CODE_OUTPUT', payload: { language: 'js', code: 'x', choices: [choices[0], choices[0]] }, answer: { choiceId: 'a' } }),
    ).toContain('보기 id 중복: a');
  });

  it('빈칸 템플릿과 blanks가 맞지 않으면 오류', () => {
    const errors = checkQuestion({
      type: 'FILL_BLANK_CHOICE',
      payload: { template: '{{x}}만 있음', blanks: [{ id: 'x', choices }, { id: 'y', choices }] },
      answer: { blanks: { x: 'a', y: 'b' } },
    });
    expect(errors).toContain('template의 {{빈칸}}과 blanks가 하나씩 맞아야 해요.');
  });

  it('연결하기·순서 맞추기 정답이 불완전하면 오류', () => {
    expect(checkQuestion({ type: 'MATCHING', payload: { left: choices, right: choices }, answer: { pairs: { a: 'b', b: 'b' } } })).toContain(
      '오른쪽 항목이 두 번 연결됐어요.',
    );
    expect(checkQuestion({ type: 'ORDERING', payload: { items: choices }, answer: { order: ['a', 'a'] } })).toContain(
      '정답 순서는 모든 항목을 한 번씩 포함해야 해요.',
    );
  });
});

describe('lessonFileSchema / checkLesson', () => {
  const lesson = {
    slug: 'sample-lesson',
    title: '샘플',
    status: 'REVIEW',
    source: 'llm',
    explanation: '설명',
    keywords: [{ term: '용어', definition: '정의' }],
    questions: [{ key: 'q1', type: 'OX', prompt: '문제', payload: {}, answer: { value: true }, explanation: '해설' }],
  };

  it('공개하려면 검수 정보가 필요하다', () => {
    expect(lessonFileSchema.safeParse({ ...lesson, status: 'PUBLISHED' }).success).toBe(false);
    expect(
      lessonFileSchema.safeParse({ ...lesson, status: 'PUBLISHED', review: { reviewedBy: '검수자', reviewedAt: '2026-10-21' } }).success,
    ).toBe(true);
  });

  it('slug는 영문 소문자·숫자·하이픈만', () => {
    expect(lessonFileSchema.safeParse({ ...lesson, slug: '../escape' }).success).toBe(false);
  });

  it('설명에 HTML·링크, 문제 key 중복이 있으면 오류', () => {
    const parsed = lessonFileSchema.parse({
      ...lesson,
      explanation: '<script>x</script> [링크](https://example.com)',
      questions: [lesson.questions[0], lesson.questions[0]],
    });
    expect(checkLesson(parsed)).toEqual(expect.arrayContaining(['문제 key 중복: q1', '설명에 HTML 태그나 링크를 넣을 수 없어요.']));
  });
});
