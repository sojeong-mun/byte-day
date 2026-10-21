import { z } from 'zod';
import { CONTENT_STATUSES, LEVELS } from './constants';
import { questionSchema, type QuestionContent } from './question';

export const CONTENT_SOURCES = ['human', 'llm'] as const;

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, '영문 소문자·숫자·하이픈만 쓸 수 있어요.');
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD 형식이어야 해요.');

const questionBase = z.object({
  key: slug,
  prompt: z.string().trim().min(1).max(300),
  explanation: z.string().trim().min(1).max(400),
});

export const questionFileSchema = z.intersection(questionBase, questionSchema);
export type QuestionFile = z.infer<typeof questionFileSchema>;

// 공개(PUBLISHED)는 사람 검수를 거친 콘텐츠만. LLM 초안도 같은 규칙을 따른다
const reviewFields = {
  status: z.enum(CONTENT_STATUSES),
  source: z.enum(CONTENT_SOURCES),
  generatedBy: z.string().optional(),
  review: z.object({ reviewedBy: z.string().trim().min(1), reviewedAt: isoDate }).optional(),
};

function requireReviewWhenPublished(file: { status: string; review?: unknown }, ctx: z.RefinementCtx) {
  if (file.status === 'PUBLISHED' && !file.review) {
    ctx.addIssue({ code: 'custom', path: ['review'], message: '공개(PUBLISHED)하려면 검수자와 검수일(review)이 필요해요.' });
  }
}

export const lessonFileSchema = z
  .object({
    slug,
    title: z.string().trim().min(1).max(60),
    ...reviewFields,
    // 요금·버전처럼 시간이 지나면 바뀌는 내용의 재검수 기한
    expiresAt: isoDate.optional(),
    explanation: z.string().trim().min(1).max(2000),
    keywords: z
      .array(z.object({ term: z.string().trim().min(1).max(40), definition: z.string().trim().min(1).max(200) }))
      .min(1)
      .max(8),
    questions: z.array(questionFileSchema).min(1).max(10),
  })
  .superRefine(requireReviewWhenPublished);
export type LessonFile = z.infer<typeof lessonFileSchema>;

export const placementFileSchema = z
  .object({
    ...reviewFields,
    questions: z.array(z.intersection(questionFileSchema, z.object({ level: z.enum(LEVELS) }))).min(1),
  })
  .superRefine(requireReviewWhenPublished);
export type PlacementFile = z.infer<typeof placementFileSchema>;

export const trackFileSchema = z.object({
  units: z
    .array(z.object({ slug, title: z.string().trim().min(1).max(60), lessons: z.array(slug) }))
    .min(1),
});
export type TrackFile = z.infer<typeof trackFileSchema>;

export const channelsFileSchema = z.object({
  channels: z
    .array(
      z.object({
        slug,
        name: z.string().trim().min(1).max(20),
        color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
        tracks: z.record(z.enum(LEVELS), z.string().trim().min(1).max(40)),
      }),
    )
    .min(1),
});
export type ChannelsFile = z.infer<typeof channelsFileSchema>;

function duplicates(values: string[]): string[] {
  return [...new Set(values.filter((value, i) => values.indexOf(value) !== i))];
}

// 스키마는 모양만 본다. 정답이 실제 보기를 가리키는지처럼 채점이 가능한지는 여기서 확인한다
export function checkQuestion(question: QuestionContent): string[] {
  const errors: string[] = [];
  const ids = (options: { id: string }[]) => options.map((option) => option.id);
  const noDuplicateIds = (label: string, options: { id: string }[]) => {
    const dup = duplicates(ids(options));
    if (dup.length) errors.push(`${label} id 중복: ${dup.join(', ')}`);
  };

  switch (question.type) {
    case 'OX':
      break;
    case 'MULTIPLE_CHOICE':
    case 'CODE_OUTPUT':
      noDuplicateIds('보기', question.payload.choices);
      if (!ids(question.payload.choices).includes(question.answer.choiceId)) errors.push('정답이 보기에 없어요.');
      break;
    case 'FILL_BLANK_CHOICE': {
      const blankIds = question.payload.blanks.map((blank) => blank.id);
      const inTemplate = [...question.payload.template.matchAll(/\{\{([A-Za-z0-9_-]+)\}\}/g)].map((m) => m[1]);
      if (duplicates(blankIds).length) errors.push('빈칸 id가 중복돼요.');
      if (inTemplate.length !== blankIds.length || !blankIds.every((id) => inTemplate.includes(id))) {
        errors.push('template의 {{빈칸}}과 blanks가 하나씩 맞아야 해요.');
      }
      for (const blank of question.payload.blanks) {
        noDuplicateIds(`빈칸 ${blank.id} 보기`, blank.choices);
        if (!ids(blank.choices).includes(question.answer.blanks[blank.id])) errors.push(`빈칸 ${blank.id}의 정답이 보기에 없어요.`);
      }
      if (Object.keys(question.answer.blanks).length !== blankIds.length) errors.push('정답 빈칸 수가 blanks와 달라요.');
      break;
    }
    case 'MATCHING': {
      const { left, right } = question.payload;
      noDuplicateIds('왼쪽', left);
      noDuplicateIds('오른쪽', right);
      const pairs = question.answer.pairs;
      if (Object.keys(pairs).length !== left.length || !ids(left).every((id) => id in pairs)) {
        errors.push('정답이 왼쪽 항목을 모두 한 번씩 연결해야 해요.');
      }
      if (!Object.values(pairs).every((id) => ids(right).includes(id))) errors.push('정답에 오른쪽에 없는 항목이 있어요.');
      if (duplicates(Object.values(pairs)).length) errors.push('오른쪽 항목이 두 번 연결됐어요.');
      break;
    }
    case 'ORDERING': {
      noDuplicateIds('항목', question.payload.items);
      const order = question.answer.order;
      const itemIds = ids(question.payload.items);
      if (order.length !== itemIds.length || duplicates(order).length || !itemIds.every((id) => order.includes(id))) {
        errors.push('정답 순서는 모든 항목을 한 번씩 포함해야 해요.');
      }
      break;
    }
  }
  return errors;
}

export function checkQuestions(questions: QuestionFile[]): string[] {
  const keys = questions.map((question) => question.key);
  const errors = duplicates(keys).map((key) => `문제 key 중복: ${key}`);
  for (const question of questions) {
    errors.push(...checkQuestion(question).map((message) => `문제 ${question.key}: ${message}`));
  }
  return errors;
}

export function checkLesson(lesson: LessonFile): string[] {
  const errors = checkQuestions(lesson.questions);
  // 레슨 설명은 링크·HTML을 해석하지 않으므로, 넣어도 글자 그대로 보인다
  if (/<[a-z][^>]*>|\]\(https?:/i.test(lesson.explanation)) errors.push('설명에 HTML 태그나 링크를 넣을 수 없어요.');
  return errors;
}
