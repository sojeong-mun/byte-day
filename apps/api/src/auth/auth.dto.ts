import { z } from 'zod';
import { isValidTimezone } from '../common/local-date';

export const timezoneSchema = z.string().refine(isValidTimezone, '지원하지 않는 타임존이에요.');

export const devLoginSchema = z.object({
  email: z.email(),
  displayName: z.string().trim().min(1).max(30).optional(),
  timezone: timezoneSchema.optional(),
});
export type DevLoginDto = z.infer<typeof devLoginSchema>;

export const googleLoginSchema = z.object({
  idToken: z.string().min(1).max(4096),
  timezone: timezoneSchema.optional(),
});
export type GoogleLoginDto = z.infer<typeof googleLoginSchema>;

export const refreshTokenSchema = z.object({ refreshToken: z.string().min(1) });
export type RefreshTokenDto = z.infer<typeof refreshTokenSchema>;
