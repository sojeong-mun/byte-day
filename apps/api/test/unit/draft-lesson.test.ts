import type Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it, vi } from 'vitest';
import { DRAFT_MODEL, DraftError, generateLessonDraft, type DraftOutput } from '../../src/content/draft-lesson';

const request = {
  channelName: '개발',
  level: 'BEGINNER' as const,
  unitTitle: '웹은 어떻게 동작할까',
  slug: 'dns-basics',
  topic: 'DNS가 하는 일',
  existingLessonTitles: ['클라이언트와 서버'],
};

const choices = [
  { id: 'a', text: 'IP 주소' },
  { id: 'b', text: '도메인' },
];

const validDraft: DraftOutput = {
  title: 'DNS는 인터넷의 전화번호부',
  explanation: '**DNS**는 도메인을 IP 주소로 바꿔 줘요.',
  keywords: [{ term: 'DNS', definition: '도메인 이름을 IP 주소로 바꾸는 시스템' }],
  questions: [
    { type: 'OX', prompt: 'DNS는 도메인을 IP 주소로 바꾼다.', explanation: '맞아요.', answer: true },
    { type: 'MULTIPLE_CHOICE', prompt: 'DNS가 돌려주는 것은?', explanation: 'IP 주소예요.', choices, answerChoiceId: 'a' },
    {
      type: 'FILL_BLANK_CHOICE',
      prompt: '빈칸을 채워 주세요.',
      explanation: '도메인으로 IP를 찾아요.',
      template: '{{b1}}으로 {{b2}}를 찾는다',
      blanks: [
        { id: 'b1', choices, answerChoiceId: 'b' },
        { id: 'b2', choices, answerChoiceId: 'a' },
      ],
    },
    {
      type: 'MATCHING',
      prompt: '연결해 주세요.',
      explanation: '짝을 맞춰요.',
      left: choices,
      right: [
        { id: 'x', text: '숫자 주소' },
        { id: 'y', text: '사람이 읽는 이름' },
      ],
      pairs: [
        { leftId: 'a', rightId: 'x' },
        { leftId: 'b', rightId: 'y' },
      ],
    },
  ],
};

function message(overrides: Partial<Anthropic.Beta.BetaMessage>, text?: string): Anthropic.Beta.BetaMessage {
  return {
    id: 'msg_test',
    type: 'message',
    role: 'assistant',
    model: DRAFT_MODEL,
    stop_reason: 'end_turn',
    content: text === undefined ? [] : [{ type: 'text', text, citations: null }],
    ...overrides,
  } as Anthropic.Beta.BetaMessage;
}

describe('generateLessonDraft', () => {
  it('구조화 출력·대체 모델 설정으로 요청하고, 응답을 초안(DRAFT) 레슨 파일로 바꾼다', async () => {
    const create = vi.fn(async () => message({}, JSON.stringify(validDraft)));
    const lesson = await generateLessonDraft(request, create);

    const [params] = create.mock.calls[0] as unknown as [Anthropic.Beta.MessageCreateParamsNonStreaming];
    expect(params).toMatchObject({
      model: 'claude-opus-5-5',
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'high', format: { type: 'json_schema' } },
    });
    expect(JSON.stringify(params.output_config?.format)).not.toContain('oneOf');
    expect(params.messages[0].content).toContain('DNS가 하는 일');

    expect(lesson).toMatchObject({ slug: 'dns-basics', status: 'DRAFT', source: 'llm', generatedBy: DRAFT_MODEL });
    expect(lesson.questions.map((q) => q.key)).toEqual(['q1', 'q2', 'q3', 'q4']);
    expect(lesson.questions[2]).toMatchObject({ answer: { blanks: { b1: 'b', b2: 'a' } } });
    expect(lesson.questions[3]).toMatchObject({ answer: { pairs: { a: 'x', b: 'y' } } });
  });

  it('거절·길이 초과·JSON 아님은 사용자용 오류로 알린다', async () => {
    await expect(generateLessonDraft(request, async () => message({ stop_reason: 'refusal' }))).rejects.toThrow(/거절/);
    await expect(generateLessonDraft(request, async () => message({ stop_reason: 'max_tokens' }, '{'))).rejects.toThrow(/잘렸어요/);
    await expect(generateLessonDraft(request, async () => message({}, 'not json'))).rejects.toBeInstanceOf(DraftError);
  });

  it('정답이 보기에 없거나 설명에 링크가 있으면 저장하지 않는다', async () => {
    const wrongAnswer = { ...validDraft, questions: [{ ...validDraft.questions[1], answerChoiceId: 'z' }] };
    await expect(generateLessonDraft(request, async () => message({}, JSON.stringify(wrongAnswer)))).rejects.toThrow(/정답이 보기에 없어요/);

    const withLink = { ...validDraft, explanation: '[자세히](https://example.com)' };
    await expect(generateLessonDraft(request, async () => message({}, JSON.stringify(withLink)))).rejects.toThrow(/링크/);
  });
});
