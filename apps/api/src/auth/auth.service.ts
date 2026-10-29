import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import type { TokenPair } from '@byteday/shared';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes } from 'node:crypto';
import { Clock } from '../common/clock';
import { addDays } from '../common/local-date';
import { Env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import { DevLoginDto, GoogleLoginDto } from './auth.dto';
import { GoogleIdentity, GoogleTokenVerifier } from './google-token-verifier';

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<Env, true>,
    private readonly clock: Clock,
    private readonly google: GoogleTokenVerifier,
  ) {}

  async devLogin(dto: DevLoginDto): Promise<TokenPair> {
    const user = await this.prisma.user.upsert({
      where: { email: dto.email },
      update: {},
      create: {
        email: dto.email,
        displayName: dto.displayName,
        timezone: dto.timezone,
        stats: { create: {} },
      },
    });
    if (user.deletedAt) throw new UnauthorizedException('탈퇴 처리 중인 계정이에요.');
    return this.issueTokens(user.id);
  }

  async googleLogin(dto: GoogleLoginDto): Promise<TokenPair> {
    const identity = await this.google.verify(dto.idToken);
    const account = await this.prisma.authAccount.findUnique({
      where: { provider_providerUserId: { provider: 'GOOGLE', providerUserId: identity.sub } },
      include: { user: { select: { id: true, deletedAt: true } } },
    });
    const user = account?.user ?? (await this.linkGoogleAccount(identity, dto.timezone));
    if (user.deletedAt) throw new UnauthorizedException('탈퇴 처리 중인 계정이에요.');
    return this.issueTokens(user.id);
  }

  // 구글이 인증한 이메일이 같으면 기존 계정에 연결한다. 이미 다른 구글 계정이 연결돼 있으면 막는다
  private async linkGoogleAccount(identity: GoogleIdentity, timezone?: string) {
    const existing = await this.prisma.user.findUnique({
      where: { email: identity.email },
      select: { id: true, deletedAt: true, authAccounts: { where: { provider: 'GOOGLE' }, select: { id: true } } },
    });
    if (existing) {
      if (existing.authAccounts.length > 0) throw new ConflictException('이미 다른 구글 계정과 연결된 이메일이에요.');
      await this.prisma.authAccount.create({
        data: { userId: existing.id, provider: 'GOOGLE', providerUserId: identity.sub },
      });
      return existing;
    }
    return this.prisma.user.create({
      data: {
        email: identity.email,
        displayName: identity.name?.trim().slice(0, 30) || undefined,
        timezone,
        stats: { create: {} },
        authAccounts: { create: { provider: 'GOOGLE', providerUserId: identity.sub } },
      },
      select: { id: true, deletedAt: true },
    });
  }

  async refresh(refreshToken: string): Promise<TokenPair> {
    const now = this.clock.now();
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: hashToken(refreshToken) },
      include: { user: { select: { deletedAt: true } } },
    });
    if (!stored) throw new UnauthorizedException('다시 로그인해 주세요.');

    // 이미 교체된 토큰이 다시 오면 탈취로 보고 해당 사용자의 토큰을 모두 폐기한다
    const { count } = await this.prisma.refreshToken.updateMany({
      where: { id: stored.id, revokedAt: null },
      data: { revokedAt: now },
    });
    if (count === 0) {
      await this.revokeAll(stored.userId);
      throw new UnauthorizedException('다시 로그인해 주세요.');
    }
    if (stored.expiresAt <= now || stored.user.deletedAt) {
      throw new UnauthorizedException('다시 로그인해 주세요.');
    }
    return this.issueTokens(stored.userId);
  }

  async logout(refreshToken: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: hashToken(refreshToken), revokedAt: null },
      data: { revokedAt: this.clock.now() },
    });
  }

  private async revokeAll(userId: string) {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: this.clock.now() },
    });
  }

  private async issueTokens(userId: string): Promise<TokenPair> {
    const expiresIn = this.config.get('JWT_ACCESS_TTL_SECONDS', { infer: true });
    const refreshToken = randomBytes(32).toString('base64url');
    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash: hashToken(refreshToken),
        expiresAt: addDays(this.clock.now(), this.config.get('REFRESH_TOKEN_TTL_DAYS', { infer: true })),
      },
    });
    const accessToken = await this.jwt.signAsync({ sub: userId }, { expiresIn });
    return { accessToken, refreshToken, expiresIn };
  }
}
