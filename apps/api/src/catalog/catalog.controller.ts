import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../auth/current-user.decorator';
import { ApiZodBody, ZodValidationPipe } from '../common/zod';
import { PlacementSubmitDto, placementSubmitSchema } from './catalog.dto';
import { CatalogService } from './catalog.service';
import { EnrollmentService } from './enrollment.service';

@ApiTags('catalog')
@ApiBearerAuth()
@Controller()
export class CatalogController {
  constructor(
    private readonly catalog: CatalogService,
    private readonly enrollments: EnrollmentService,
  ) {}

  @Get('categories')
  @ApiOperation({ summary: '채널 목록 (레벨별 트랙과 공개 레슨 수 포함)' })
  listCategories() {
    return this.catalog.listCategories();
  }

  @Get('categories/:categoryId/placement')
  @ApiOperation({ summary: '시스템 진단 문제 (정답 제외)' })
  getPlacement(@Param('categoryId', ParseUUIDPipe) categoryId: string) {
    return this.catalog.getPlacementQuestions(categoryId);
  }

  @Post('categories/:categoryId/placement')
  @HttpCode(200)
  @ApiOperation({ summary: '시스템 진단 제출 → 레벨 결정·수강 등록. 대표 채널이 없으면 대표로 지정' })
  @ApiZodBody(placementSubmitSchema)
  submitPlacement(
    @CurrentUser() user: AuthUser,
    @Param('categoryId', ParseUUIDPipe) categoryId: string,
    @Body(new ZodValidationPipe(placementSubmitSchema)) dto: PlacementSubmitDto,
  ) {
    return this.catalog.submitPlacement(user.id, categoryId, dto);
  }

  @Get('enrollments')
  @ApiOperation({ summary: '수강 중인 채널 목록' })
  listEnrollments(@CurrentUser() user: AuthUser) {
    return this.enrollments.list(user.id);
  }

  @Put('enrollments/:enrollmentId/primary')
  @HttpCode(204)
  @ApiOperation({ summary: '대표 채널 변경 (오늘의 학습 출제 채널)' })
  async setPrimary(@CurrentUser() user: AuthUser, @Param('enrollmentId', ParseUUIDPipe) enrollmentId: string) {
    await this.enrollments.setPrimary(user.id, enrollmentId);
  }
}
