import { Module } from '@nestjs/common';
import { CurriculumModule } from '../curriculum/curriculum.module';
import { LearningController } from './learning.controller';
import { LessonService } from './lesson.service';
import { MeService } from './me.service';
import { ReviewService } from './review.service';
import { UserContextService } from './user-context.service';

@Module({
  imports: [CurriculumModule],
  controllers: [LearningController],
  providers: [LessonService, MeService, ReviewService, UserContextService],
})
export class LearningModule {}
