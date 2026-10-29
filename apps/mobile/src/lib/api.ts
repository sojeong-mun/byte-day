import type {
  CategoryView,
  DueReviews,
  EnrollmentView,
  Level,
  LessonCompleteResult,
  LessonView,
  MeView,
  PlacementQuestions,
  PlacementResult,
  ReviewAnswerResult,
  ReviewListPage,
  ReviewStatus,
  SubmittedAnswer,
  TodayView,
  TokenPair,
} from '@byteday/shared';
import type { ApiClient } from './api-client';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// 딥링크 등 외부에서 들어온 파라미터가 API 경로를 조작하지 못하게 UUID만 통과시킨다
export function assertId(id: unknown): string {
  if (typeof id !== 'string' || !UUID.test(id)) throw new Error('잘못된 경로예요.');
  return id;
}

export function createApi(client: ApiClient) {
  const { request } = client;
  return {
    devLogin: (body: { email: string; displayName?: string; timezone?: string }) =>
      request<TokenPair>('/auth/dev-login', { method: 'POST', body, auth: false }),
    googleLogin: (body: { idToken: string; timezone?: string }) =>
      request<TokenPair>('/auth/google', { method: 'POST', body, auth: false }),
    me: () => request<MeView>('/me'),
    updateMe: (body: { reminderTime?: string | null; displayName?: string; timezone?: string }) =>
      request<MeView>('/me', { method: 'PATCH', body }),
    registerPushToken: (body: { token: string; platform: 'ANDROID' | 'IOS' }) =>
      request<void>('/push-tokens', { method: 'PUT', body }),
    deletePushToken: (token: string) => request<void>('/push-tokens', { method: 'DELETE', body: { token } }),
    today: () => request<TodayView>('/today'),
    categories: () => request<CategoryView[]>('/categories'),
    enrollments: () => request<EnrollmentView[]>('/enrollments'),
    setPrimary: (enrollmentId: string) =>
      request<void>(`/enrollments/${assertId(enrollmentId)}/primary`, { method: 'PUT' }),
    placement: (categoryId: string) => request<PlacementQuestions>(`/categories/${assertId(categoryId)}/placement`),
    submitPlacement: (categoryId: string, body: { selfReportedLevel: Level; answers: SubmittedAnswer[] }) =>
      request<PlacementResult>(`/categories/${assertId(categoryId)}/placement`, { method: 'POST', body }),
    lesson: (lessonId: string) => request<LessonView>(`/lessons/${assertId(lessonId)}`),
    completeLesson: (lessonId: string, answers: SubmittedAnswer[]) =>
      request<LessonCompleteResult>(`/lessons/${assertId(lessonId)}/complete`, { method: 'POST', body: { answers } }),
    dueReviews: () => request<DueReviews>('/reviews/due'),
    reviews: (status: ReviewStatus, cursor?: string) =>
      request<ReviewListPage>(`/reviews?status=${status}${cursor ? `&cursor=${assertId(cursor)}` : ''}`),
    answerReview: (reviewItemId: string, answer: unknown) =>
      request<ReviewAnswerResult>(`/reviews/${assertId(reviewItemId)}/answer`, { method: 'POST', body: { answer } }),
  };
}

export type Api = ReturnType<typeof createApi>;
