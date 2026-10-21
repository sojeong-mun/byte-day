import { defineConfig } from 'vitest/config';

export default defineConfig({
  // NestJS DI가 생성자 타입 메타데이터에 의존하므로 레거시 데코레이터 + 메타데이터 출력을 켠다
  oxc: { decorator: { legacy: true, emitDecoratorMetadata: true } },
  test: {
    include: ['test/unit/**/*.test.ts'],
  },
});
