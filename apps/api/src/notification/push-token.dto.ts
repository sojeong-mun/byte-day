import { z } from 'zod';

const expoPushToken = z.string().regex(/^Expo(nent)?PushToken\[[^\]\s]{1,200}\]$/, 'Expo 푸시 토큰 형식이 아니에요.');

export const registerPushTokenSchema = z.object({
  token: expoPushToken,
  platform: z.enum(['ANDROID', 'IOS']),
});
export type RegisterPushTokenDto = z.infer<typeof registerPushTokenSchema>;

export const deletePushTokenSchema = z.object({ token: expoPushToken });
export type DeletePushTokenDto = z.infer<typeof deletePushTokenSchema>;
