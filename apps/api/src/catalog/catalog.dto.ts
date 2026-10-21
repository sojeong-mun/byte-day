import { LEVELS } from '@byteday/shared';
import { z } from 'zod';
import { answersSchema } from '../common/answers';

export const placementSubmitSchema = z.object({
  selfReportedLevel: z.enum(LEVELS),
  answers: answersSchema,
});
export type PlacementSubmitDto = z.infer<typeof placementSubmitSchema>;
