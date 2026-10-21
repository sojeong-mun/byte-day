import { Module } from '@nestjs/common';
import { CurriculumModule } from '../curriculum/curriculum.module';
import { CatalogController } from './catalog.controller';
import { CatalogService } from './catalog.service';
import { EnrollmentService } from './enrollment.service';

@Module({
  imports: [CurriculumModule],
  controllers: [CatalogController],
  providers: [CatalogService, EnrollmentService],
})
export class CatalogModule {}
