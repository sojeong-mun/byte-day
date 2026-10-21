import { QueryClient } from '@tanstack/react-query';
import { ApiError } from './api-client';

export const queryKeys = {
  today: ['today'] as const,
  me: ['me'] as const,
  categories: ['categories'] as const,
  enrollments: ['enrollments'] as const,
  placement: (categoryId: string) => ['placement', categoryId] as const,
  lesson: (lessonId: string) => ['lesson', lessonId] as const,
  dueReviews: ['reviews', 'due'] as const,
  reviews: (status: string) => ['reviews', 'list', status] as const,
};

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // 4xx는 다시 보내도 결과가 같으므로 네트워크·서버 오류만 재시도한다
        retry: (count, error) => count < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
      },
      mutations: { retry: false },
    },
  });
}

export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : '잠시 후 다시 시도해 주세요.';
}
