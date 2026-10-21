import { REVIEW_STATUSES } from '@byteday/shared';
import { z } from 'zod';
import { timezoneSchema } from '../auth/auth.dto';
import { answersSchema } from '../common/answers';

export const lessonCompleteSchema = z.object({ answers: answersSchema });
export type LessonCompleteDto = z.infer<typeof lessonCompleteSchema>;

export const reviewAnswerSchema = z.object({ answer: z.unknown() });
export type ReviewAnswerDto = z.infer<typeof reviewAnswerSchema>;

export const reviewListQuerySchema = z.object({
  status: z.enum(REVIEW_STATUSES).default('ACTIVE'),
  cursor: z.uuid().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type ReviewListQuery = z.infer<typeof reviewListQuerySchema>;

export const updateMeSchema = z
  .object({
    displayName: z.string().trim().min(1).max(30),
    timezone: timezoneSchema,
    reminderTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'HH:mm 형식으로 입력해 주세요.')
      .nullable(),
  })
  .partial();
export type UpdateMeDto = z.infer<typeof updateMeSchema>;
