import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OAuth2Client } from 'google-auth-library';
import { Env } from '../config/env';

export interface GoogleIdentity {
  sub: string;
  email: string;
  name?: string;
}

@Injectable()
export class GoogleTokenVerifier {
  private readonly client = new OAuth2Client();

  constructor(private readonly config: ConfigService<Env, true>) {}

  get enabled(): boolean {
    return this.config.get('GOOGLE_CLIENT_IDS', { infer: true }).length > 0;
  }

  // 서명·만료·발급자·aud 검증은 라이브러리가 하고, 이메일 인증 여부만 직접 확인한다
  async verify(idToken: string): Promise<GoogleIdentity> {
    let payload;
    try {
      const ticket = await this.client.verifyIdToken({
        idToken,
        audience: this.config.get('GOOGLE_CLIENT_IDS', { infer: true }),
      });
      payload = ticket.getPayload();
    } catch {
      throw new UnauthorizedException('구글 로그인을 확인하지 못했어요. 다시 시도해 주세요.');
    }
    if (!payload?.email || payload.email_verified !== true) {
      throw new UnauthorizedException('이메일 인증이 끝난 구글 계정으로 로그인해 주세요.');
    }
    return { sub: payload.sub, email: payload.email.toLowerCase(), name: payload.name };
  }
}
