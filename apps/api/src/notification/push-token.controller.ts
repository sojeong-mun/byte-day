import { Body, Controller, Delete, HttpCode, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../auth/current-user.decorator';
import { ApiZodBody, ZodValidationPipe } from '../common/zod';
import { PrismaService } from '../prisma/prisma.service';
import {
  DeletePushTokenDto,
  deletePushTokenSchema,
  RegisterPushTokenDto,
  registerPushTokenSchema,
} from './push-token.dto';

@ApiTags('notification')
@ApiBearerAuth()
@Controller('push-tokens')
export class PushTokenController {
  constructor(private readonly prisma: PrismaService) {}

  @Put()
  @HttpCode(204)
  @ApiOperation({ summary: '푸시 토큰 등록. 다른 계정에 등록돼 있던 기기면 현재 계정으로 옮김' })
  @ApiZodBody(registerPushTokenSchema)
  async register(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(registerPushTokenSchema)) dto: RegisterPushTokenDto,
  ) {
    await this.prisma.pushToken.upsert({
      where: { token: dto.token },
      update: { userId: user.id, platform: dto.platform },
      create: { userId: user.id, token: dto.token, platform: dto.platform },
    });
  }

  @Delete()
  @HttpCode(204)
  @ApiOperation({ summary: '푸시 토큰 삭제 (로그아웃 시)' })
  @ApiZodBody(deletePushTokenSchema)
  async remove(@CurrentUser() user: AuthUser, @Body(new ZodValidationPipe(deletePushTokenSchema)) dto: DeletePushTokenDto) {
    await this.prisma.pushToken.deleteMany({ where: { userId: user.id, token: dto.token } });
  }
}
