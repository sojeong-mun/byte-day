import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

export interface AuthUser {
  id: string;
}

export type AuthRequest = Request & { user?: AuthUser };

export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): AuthUser => {
  const user = ctx.switchToHttp().getRequest<AuthRequest>().user;
  if (!user) throw new Error('JwtAuthGuard가 적용되지 않은 라우트에서 CurrentUser를 사용했어요.');
  return user;
});
