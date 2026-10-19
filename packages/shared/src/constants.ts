export const LEVELS = ['BEGINNER', 'ELEMENTARY', 'INTERMEDIATE', 'ADVANCED'] as const;
export type Level = (typeof LEVELS)[number];

export const LEVEL_LABELS: Record<Level, string> = {
  BEGINNER: '입문',
  ELEMENTARY: '초급',
  INTERMEDIATE: '중급',
  ADVANCED: '고급',
};

export const QUESTION_TYPES = [
  'OX',
  'MULTIPLE_CHOICE',
  'FILL_BLANK_CHOICE',
  'MATCHING',
  'ORDERING',
  'CODE_OUTPUT',
] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const CONTENT_STATUSES = ['DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED'] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

export const ATTEMPT_CONTEXTS = ['LESSON', 'REVIEW', 'PLACEMENT'] as const;
export type AttemptContext = (typeof ATTEMPT_CONTEXTS)[number];

export const REVIEW_STATUSES = ['ACTIVE', 'PATCHED'] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export const DAILY_REVIEW_LIMIT = 5;

// 1 Byte = 레슨 1개 완료. 등급 기준값은 실제 단위(1024배)가 아니라 리텐션을 고려한 기획값이라 조정 가능
export const BYTE_TIERS = [
  { tier: 'Bit', minBytes: 0 },
  { tier: 'Byte', minBytes: 1 },
  { tier: 'KB', minBytes: 30 },
  { tier: 'MB', minBytes: 100 },
  { tier: 'GB', minBytes: 365 },
  { tier: 'TB', minBytes: 1000 },
] as const;
export type ByteTier = (typeof BYTE_TIERS)[number]['tier'];

export function getByteTier(totalBytes: number): ByteTier {
  let current: ByteTier = 'Bit';
  for (const { tier, minBytes } of BYTE_TIERS) {
    if (totalBytes >= minBytes) current = tier;
  }
  return current;
}
