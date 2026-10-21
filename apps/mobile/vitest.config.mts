import { defineConfig } from 'vitest/config';

// React Native에 의존하지 않는 순수 로직(src/lib, src/features)만 Node에서 테스트한다
export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
  },
});
