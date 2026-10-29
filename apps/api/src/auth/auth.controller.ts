import { Body, Controller, HttpCode, NotFoundException, Post } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiZodBody, ZodValidationPipe } from '../common/zod';
import { Env } from '../config/env';
import {
  DevLoginDto,
  devLoginSchema,
  GoogleLoginDto,
  googleLoginSchema,
  RefreshTokenDto,
  refreshTokenSchema,
} from './auth.dto';
import { AuthService } from './auth.service';
import { GoogleTokenVerifier } from './google-token-verifier';
import { Public } from './public.decorator';

@ApiTags('auth')
@Public()
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService<Env, true>,
    private readonly google: GoogleTokenVerifier,
  ) {}

  @Post('dev-login')
  @HttpCode(200)
  @ApiOperation({ summary: '개발용 로그인 (AUTH_DEV_LOGIN_ENABLED=true일 때만). 이메일이 없으면 계정 생성' })
  @ApiZodBody(devLoginSchema)
  devLogin(@Body(new ZodValidationPipe(devLoginSchema)) dto: DevLoginDto) {
    if (!this.config.get('AUTH_DEV_LOGIN_ENABLED', { infer: true })) throw new NotFoundException();
    return this.auth.devLogin(dto);
  }

  @Post('google')
  @HttpCode(200)
  @ApiOperation({ summary: '구글 로그인. ID 토큰 검증 후 계정이 없으면 생성, 같은 이메일 계정이 있으면 연결' })
  @ApiZodBody(googleLoginSchema)
  googleLogin(@Body(new ZodValidationPipe(googleLoginSchema)) dto: GoogleLoginDto) {
    if (!this.google.enabled) throw new NotFoundException();
    return this.auth.googleLogin(dto);
  }

  @Post('refresh')
  @HttpCode(200)
  @ApiOperation({ summary: '토큰 재발급. 사용한 리프레시 토큰은 폐기' })
  @ApiZodBody(refreshTokenSchema)
  refresh(@Body(new ZodValidationPipe(refreshTokenSchema)) dto: RefreshTokenDto) {
    return this.auth.refresh(dto.refreshToken);
  }

  @Post('logout')
  @HttpCode(204)
  @ApiZodBody(refreshTokenSchema)
  async logout(@Body(new ZodValidationPipe(refreshTokenSchema)) dto: RefreshTokenDto) {
    await this.auth.logout(dto.refreshToken);
  }
}
