import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { REVIEW_STATUSES } from '@byteday/shared';
import { AuthUser, CurrentUser } from '../auth/current-user.decorator';
import { ApiZodBody, ZodValidationPipe } from '../common/zod';
import {
  LessonCompleteDto,
  lessonCompleteSchema,
  ReviewAnswerDto,
  reviewAnswerSchema,
  ReviewListQuery,
  reviewListQuerySchema,
  UpdateMeDto,
  updateMeSchema,
} from './learning.dto';
import { LessonService } from './lesson.service';
import { MeService } from './me.service';
import { ReviewService } from './review.service';

@ApiTags('learning')
@ApiBearerAuth()
@Controller()
export class LearningController {
  constructor(
    private readonly me: MeService,
    private readonly lessons: LessonService,
    private readonly reviews: ReviewService,
  ) {}

  @Get('me')
  @ApiOperation({ summary: '내 정보와 Byte·업타임 통계' })
  getMe(@CurrentUser() user: AuthUser) {
    return this.me.me(user.id);
  }

  @Patch('me')
  @ApiZodBody(updateMeSchema)
  updateMe(@CurrentUser() user: AuthUser, @Body(new ZodValidationPipe(updateMeSchema)) dto: UpdateMeDto) {
    return this.me.update(user.id, dto);
  }

  @Get('today')
  @ApiOperation({ summary: '오늘의 학습: 대표 채널의 다음 레슨과 복습 대상 수' })
  getToday(@CurrentUser() user: AuthUser) {
    return this.me.today(user.id);
  }

  @Get('lessons/:lessonId')
  @ApiOperation({ summary: '레슨 설명·키워드·문제 (정답 제외)' })
  getLesson(@Param('lessonId', ParseUUIDPipe) lessonId: string) {
    return this.lessons.getLesson(lessonId);
  }

  @Post('lessons/:lessonId/complete')
  @HttpCode(200)
  @ApiOperation({ summary: '레슨 답안 제출 → 채점·Byte 적립·업타임 갱신. 틀린 문제는 디버그 노트로' })
  @ApiZodBody(lessonCompleteSchema)
  completeLesson(
    @CurrentUser() user: AuthUser,
    @Param('lessonId', ParseUUIDPipe) lessonId: string,
    @Body(new ZodValidationPipe(lessonCompleteSchema)) dto: LessonCompleteDto,
  ) {
    return this.lessons.complete(user.id, lessonId, dto);
  }

  @Get('reviews/due')
  @ApiOperation({ summary: '오늘 복습할 디버그 노트 문제 (하루 최대 5개)' })
  getDueReviews(@CurrentUser() user: AuthUser) {
    return this.reviews.due(user.id);
  }

  @Get('reviews')
  @ApiOperation({ summary: '디버그 노트 목록' })
  @ApiQuery({ name: 'status', enum: REVIEW_STATUSES, required: false })
  @ApiQuery({ name: 'cursor', required: false, description: '이전 응답의 nextCursor' })
  @ApiQuery({ name: 'limit', required: false, description: '1~50, 기본 20' })
  listReviews(@CurrentUser() user: AuthUser, @Query(new ZodValidationPipe(reviewListQuerySchema)) query: ReviewListQuery) {
    return this.reviews.list(user.id, query);
  }

  @Post('reviews/:reviewItemId/answer')
  @HttpCode(200)
  @ApiOperation({ summary: '복습 답안 제출 → 다음 복습일 계산. 연속 3회 정답이면 패치 완료' })
  @ApiZodBody(reviewAnswerSchema)
  answerReview(
    @CurrentUser() user: AuthUser,
    @Param('reviewItemId', ParseUUIDPipe) reviewItemId: string,
    @Body(new ZodValidationPipe(reviewAnswerSchema)) dto: ReviewAnswerDto,
  ) {
    return this.reviews.answer(user.id, reviewItemId, dto.answer);
  }
}
