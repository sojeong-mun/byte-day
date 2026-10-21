import Anthropic from '@anthropic-ai/sdk';
import { transformJSONSchema } from '@anthropic-ai/sdk/lib/transform-json-schema';
import { checkLesson, LEVEL_LABELS, lessonFileSchema, type Level, type LessonFile } from '@byteday/shared';
import { z } from 'zod';

export const DRAFT_MODEL = 'claude-opus-5-5';

const option = z.object({ id: z.string(), text: z.string() });

// 구조화 출력은 키가 자유로운 객체(record)를 다루기 어려워, 정답 매핑을 배열로 받은 뒤 저장 형식으로 바꾼다
const draftQuestionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('OX'), prompt: z.string(), explanation: z.string(), answer: z.boolean() }),
  z.object({
    type: z.literal('MULTIPLE_CHOICE'),
    prompt: z.string(),
    explanation: z.string(),
    choices: z.array(option),
    answerChoiceId: z.string(),
  }),
  z.object({
    type: z.literal('CODE_OUTPUT'),
    prompt: z.string(),
    explanation: z.string(),
    language: z.string(),
    code: z.string(),
    choices: z.array(option),
    answerChoiceId: z.string(),
  }),
  z.object({
    type: z.literal('FILL_BLANK_CHOICE'),
    prompt: z.string(),
    explanation: z.string(),
    template: z.string(),
    blanks: z.array(z.object({ id: z.string(), choices: z.array(option), answerChoiceId: z.string() })),
  }),
  z.object({
    type: z.literal('MATCHING'),
    prompt: z.string(),
    explanation: z.string(),
    left: z.array(option),
    right: z.array(option),
    pairs: z.array(z.object({ leftId: z.string(), rightId: z.string() })),
  }),
  z.object({
    type: z.literal('ORDERING'),
    prompt: z.string(),
    explanation: z.string(),
    items: z.array(option),
    answerOrder: z.array(z.string()),
  }),
]);

export const draftOutputSchema = z.object({
  title: z.string(),
  explanation: z.string(),
  keywords: z.array(z.object({ term: z.string(), definition: z.string() })),
  questions: z.array(draftQuestionSchema),
});
export type DraftOutput = z.infer<typeof draftOutputSchema>;

const { $schema: _dialect, ...draftJsonSchema } = z.toJSONSchema(draftOutputSchema) as Record<string, unknown>;
const DRAFT_JSON_SCHEMA = transformJSONSchema(draftJsonSchema);

export interface DraftRequest {
  channelName: string;
  level: Level;
  unitTitle: string;
  slug: string;
  topic: string;
  existingLessonTitles: string[];
}

const SYSTEM_PROMPT = `너는 IT 지식 학습 앱 "바이트데이"의 레슨 초안 작성자야. 초안은 사람 검수자가 사실을 확인한 뒤 공개된다.

레슨 형식
- 하루 5분 분량. 설명(explanation)은 900자 안팎, 최대 1500자
- 말투는 해요체, 친근한 선배 개발자 톤. 낯선 용어는 쉬운 말로 풀어 쓴다
- explanation에 쓸 수 있는 마크다운은 **굵게**, \`인라인 코드\`, "- " 목록, \`\`\` 코드 블록뿐이다. 제목(#), 링크, 이미지, HTML은 쓰지 않는다
- keywords는 3~5개. definition은 한 문장
- questions는 3~5개, 서로 다른 유형을 섞는다. 정답이 하나로 분명해야 하고 해설(explanation)은 왜 그런지 한두 문장으로 쓴다
- FILL_BLANK_CHOICE의 template에는 blanks의 id를 {{id}} 형태로 한 번씩 넣는다
- 보기 id는 문제 안에서 겹치지 않게 a, b, c… 처럼 짧게 쓴다

정확성과 저작권
- 확실하지 않은 사실, 특정 제품의 요금·버전처럼 자주 바뀌는 정보는 쓰지 않는다
- 외부 문서나 책의 문장을 옮기지 말고 직접 쓴다`;

export function buildUserPrompt(request: DraftRequest): string {
  const existing = request.existingLessonTitles.length ? request.existingLessonTitles.join(', ') : '(없음)';
  return [
    `채널: ${request.channelName}`,
    `레벨: ${LEVEL_LABELS[request.level]}`,
    `단원: ${request.unitTitle}`,
    `이 트랙의 기존 레슨: ${existing}`,
    `이번 레슨 주제: ${request.topic}`,
    '',
    '기존 레슨과 겹치지 않게, 이 주제로 레슨 초안을 작성해 줘.',
  ].join('\n');
}

export function toLessonFile(draft: DraftOutput, slug: string, model: string): LessonFile {
  const questions = draft.questions.map((question, i) => {
    const base = { key: `q${i + 1}`, prompt: question.prompt, explanation: question.explanation };
    switch (question.type) {
      case 'OX':
        return { ...base, type: question.type, payload: {}, answer: { value: question.answer } };
      case 'MULTIPLE_CHOICE':
        return { ...base, type: question.type, payload: { choices: question.choices }, answer: { choiceId: question.answerChoiceId } };
      case 'CODE_OUTPUT':
        return {
          ...base,
          type: question.type,
          payload: { language: question.language, code: question.code, choices: question.choices },
          answer: { choiceId: question.answerChoiceId },
        };
      case 'FILL_BLANK_CHOICE':
        return {
          ...base,
          type: question.type,
          payload: { template: question.template, blanks: question.blanks.map(({ id, choices }) => ({ id, choices })) },
          answer: { blanks: Object.fromEntries(question.blanks.map((blank) => [blank.id, blank.answerChoiceId])) },
        };
      case 'MATCHING':
        return {
          ...base,
          type: question.type,
          payload: { left: question.left, right: question.right },
          answer: { pairs: Object.fromEntries(question.pairs.map((pair) => [pair.leftId, pair.rightId])) },
        };
      case 'ORDERING':
        return { ...base, type: question.type, payload: { items: question.items }, answer: { order: question.answerOrder } };
    }
  });

  return lessonFileSchema.parse({
    slug,
    title: draft.title,
    status: 'DRAFT',
    source: 'llm',
    generatedBy: model,
    explanation: draft.explanation,
    keywords: draft.keywords,
    questions,
  });
}

type CreateMessage = (params: Anthropic.Beta.MessageCreateParamsNonStreaming) => Promise<Anthropic.Beta.BetaMessage>;

export class DraftError extends Error {}

export async function generateLessonDraft(request: DraftRequest, createMessage: CreateMessage): Promise<LessonFile> {
  const response = await createMessage({
    model: DRAFT_MODEL,
    max_tokens: 16000,
    // 안전 분류기가 거절하면 서버가 대체 모델로 다시 시도한다
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: {
      effort: 'high',
      format: { type: 'json_schema', schema: DRAFT_JSON_SCHEMA },
    },
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: buildUserPrompt(request) }],
  });

  if (response.stop_reason === 'refusal') throw new DraftError('모델이 이 주제의 초안 작성을 거절했어요. 주제를 바꿔 주세요.');
  if (response.stop_reason === 'max_tokens') throw new DraftError('응답이 길이 제한에 걸려 잘렸어요. 주제를 더 좁혀 주세요.');

  const text = response.content.find((block): block is Anthropic.Beta.BetaTextBlock => block.type === 'text')?.text;
  if (!text) throw new DraftError('모델 응답에 본문이 없어요.');

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new DraftError('모델 응답이 JSON 형식이 아니에요.');
  }
  const draft = draftOutputSchema.safeParse(json);
  if (!draft.success) throw new DraftError(`응답 형식이 예상과 달라요: ${draft.error.issues.map((issue) => issue.message).join(', ')}`);

  let lesson: LessonFile;
  try {
    lesson = toLessonFile(draft.data, request.slug, response.model);
  } catch (error) {
    throw new DraftError(`레슨 형식 검증에 실패했어요: ${error instanceof z.ZodError ? error.issues.map((issue) => `${issue.path.join('.')} ${issue.message}`).join(', ') : error}`);
  }
  const problems = checkLesson(lesson);
  if (problems.length) throw new DraftError(`채점할 수 없는 문제가 있어요: ${problems.join(' / ')}`);
  return lesson;
}
