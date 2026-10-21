import { BadRequestException } from '@nestjs/common';
import { gradeAnswer, QuestionContent } from '@byteday/shared';
import { z } from 'zod';

export const answerSchema = z.object({ questionId: z.uuid(), answer: z.unknown() });
export const answersSchema = z.array(answerSchema).max(50);

interface GradableQuestion {
  id: string;
  type: string;
  payload: unknown;
  answer: unknown;
}

// 출제된 문제마다 답이 정확히 하나씩 있어야 채점한다
export function gradeAll<Q extends GradableQuestion>(questions: Q[], answers: z.infer<typeof answersSchema>) {
  const answerById = new Map(answers.map((item) => [item.questionId, item.answer]));
  const coversAll =
    answerById.size === answers.length &&
    answers.length === questions.length &&
    questions.every((question) => answerById.has(question.id));
  if (!coversAll) throw new BadRequestException('모든 문제에 한 번씩 답해 주세요.');

  return questions.map((question) => ({
    question,
    answer: answerById.get(question.id),
    correct: gradeAnswer(question as unknown as QuestionContent, answerById.get(question.id)),
  }));
}
