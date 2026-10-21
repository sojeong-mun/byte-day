import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes } from 'node:crypto';
import { Clock } from '../common/clock';
import { addDays } from '../common/local-date';
import { Env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import { DevLoginDto } from './auth.dto';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<Env, true>,
    private readonly clock: Clock,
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
