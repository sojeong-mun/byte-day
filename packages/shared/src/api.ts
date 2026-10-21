import type { ByteTier, Level, QuestionType, ReviewStatus } from './constants';
import type { QuestionContent } from './question';

type ContentOf<T extends QuestionType> = Extract<QuestionContent, { type: T }>;
export type AnswerOf<T extends QuestionType> = ContentOf<T>['answer'];

export type PublicQuestion = {
  [T in QuestionType]: { id: string; type: T; prompt: string; payload: ContentOf<T>['payload'] };
}[QuestionType];

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface CategorySummary {
  id: string;
  slug: string;
  name: string;
  color: string;
}

export interface TrackSummary {
  id: string;
  level: Level;
  title: string;
}

export interface CategoryView extends CategorySummary {
  tracks: (TrackSummary & { lessonCount: number })[];
}

export interface GradedResult {
  questionId: string;
  correct: boolean;
  correctAnswer: unknown;
  explanation: string | null;
}

export interface PlacementQuestions {
  questions: PublicQuestion[];
}

export interface PlacementResult {
  placedLevel: Level;
  score: number;
  total: number;
  results: GradedResult[];
  enrollmentId: string;
}

export interface EnrollmentView {
  id: string;
  category: CategorySummary;
  track: TrackSummary;
  selfReportedLevel: Level;
  placedLevel: Level;
  isPrimary: boolean;
  startedAt: string;
}

export interface StatsView {
  totalBytes: number;
  tier: ByteTier;
  nextTier: { tier: ByteTier; bytesToGo: number } | null;
  currentUptime: number;
  longestUptime: number;
  lessonDoneToday: boolean;
  uptimeAtRisk: boolean;
}

export type TodayStatus = 'READY' | 'TRACK_COMPLETED' | 'NO_CONTENT' | 'NO_ENROLLMENT';

export interface TodayView {
  localDate: string;
  status: TodayStatus;
  stats: StatsView;
  reviews: { dueCount: number; todayCount: number };
  enrollment: { id: string; category: CategorySummary; track: TrackSummary } | null;
  lesson: { id: string; title: string; unitTitle: string } | null;
}

export interface LessonView {
  id: string;
  title: string;
  explanation: string;
  unitTitle: string;
  level: Level;
  category: { id: string; name: string };
  keywords: { term: string; definition: string }[];
  questions: PublicQuestion[];
}

export interface LessonCompleteResult {
  score: number;
  total: number;
  results: GradedResult[];
  bytesEarned: number;
  tierUp: boolean;
  stats: StatsView;
  nextLesson: { id: string; title: string } | null;
}

export interface DueReviews {
  dueCount: number;
  items: { id: string; dueDate: string; question: PublicQuestion }[];
}

export interface ReviewListItem {
  id: string;
  status: ReviewStatus;
  dueDate: string;
  lapses: number;
  prompt: string;
  lesson: { id: string; title: string } | null;
}

export interface ReviewListPage {
  items: ReviewListItem[];
  nextCursor: string | null;
}

export interface ReviewAnswerResult {
  correct: boolean;
  patched: boolean;
  correctAnswer: unknown;
  explanation: string | null;
  nextDueDate: string | null;
}

export interface MeView {
  id: string;
  email: string;
  displayName: string | null;
  timezone: string;
  reminderTime: string | null;
  stats: StatsView;
  activeReviewCount: number;
}

export interface SubmittedAnswer {
  questionId: string;
  answer: unknown;
}
