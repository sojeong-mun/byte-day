import { z } from 'zod';

const option = z.object({ id: z.string().min(1), text: z.string().min(1) });
const options = (min: number) => z.array(option).min(min);

export const questionSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('OX'),
    payload: z.object({}),
    answer: z.object({ value: z.boolean() }),
  }),
  z.object({
    type: z.literal('MULTIPLE_CHOICE'),
    payload: z.object({ choices: options(2) }),
    answer: z.object({ choiceId: z.string() }),
  }),
  z.object({
    type: z.literal('FILL_BLANK_CHOICE'),
    // template 안의 {{blankId}} 자리에 blanks[].choices 중 하나를 채운다
    payload: z.object({
      template: z.string().min(1),
      blanks: z.array(z.object({ id: z.string().min(1), choices: options(2) })).min(1),
    }),
    answer: z.object({ blanks: z.record(z.string(), z.string()) }),
  }),
  z.object({
    type: z.literal('MATCHING'),
    payload: z.object({ left: options(2), right: options(2) }),
    answer: z.object({ pairs: z.record(z.string(), z.string()) }),
  }),
  z.object({
    type: z.literal('ORDERING'),
    payload: z.object({ items: options(2) }),
    answer: z.object({ order: z.array(z.string()).min(2) }),
  }),
  z.object({
    type: z.literal('CODE_OUTPUT'),
    payload: z.object({ language: z.string().min(1), code: z.string().min(1), choices: options(2) }),
    answer: z.object({ choiceId: z.string() }),
  }),
]);

export type QuestionContent = z.infer<typeof questionSchema>;
export type QuestionAnswer = QuestionContent['answer'];
type AnswerOf<T extends QuestionContent['type']> = Extract<QuestionContent, { type: T }>['answer'];

function sameRecord(a: Record<string, string>, b: Record<string, string>): boolean {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key]);
}

export function gradeAnswer(question: QuestionContent, userAnswer: unknown): boolean {
  const parsed = questionSchema.safeParse({ ...question, answer: userAnswer });
  if (!parsed.success) return false;

  const given = parsed.data;
  const expected = <T extends QuestionContent['type']>(_type: T) => question.answer as AnswerOf<T>;

  switch (given.type) {
    case 'OX':
      return given.answer.value === expected('OX').value;
    case 'MULTIPLE_CHOICE':
    case 'CODE_OUTPUT':
      return given.answer.choiceId === expected(given.type).choiceId;
    case 'FILL_BLANK_CHOICE':
      return sameRecord(given.answer.blanks, expected('FILL_BLANK_CHOICE').blanks);
    case 'MATCHING':
      return sameRecord(given.answer.pairs, expected('MATCHING').pairs);
    case 'ORDERING': {
      const order = expected('ORDERING').order;
      return order.length === given.answer.order.length && order.every((id, i) => id === given.answer.order[i]);
    }
  }
}
