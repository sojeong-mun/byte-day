import { Injectable } from '@nestjs/common';

// 날짜 경계(업타임·복습 기한) 테스트를 위해 현재 시각을 주입받는다
@Injectable()
export class Clock {
  now(): Date {
    return new Date();
  }
}
