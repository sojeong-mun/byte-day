import type { PublicQuestion } from '@byteday/shared';

export type TemplateSegment = { kind: 'text'; text: string } | { kind: 'blank'; id: string };

export function parseTemplate(template: string): TemplateSegment[] {
  const segments: TemplateSegment[] = [];
  const pattern = /\{\{([A-Za-z0-9_-]+)\}\}/g;
  let last = 0;
  for (const match of template.matchAll(pattern)) {
    if (match.index > last) segments.push({ kind: 'text', text: template.slice(last, match.index) });
    segments.push({ kind: 'blank', id: match[1] });
    last = match.index + match[0].length;
  }
  if (last < template.length) segments.push({ kind: 'text', text: template.slice(last) });
  return segments;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export function isAnswerComplete(question: PublicQuestion, answer: unknown): boolean {
  if (!isRecord(answer)) return false;
  switch (question.type) {
    case 'OX':
      return typeof answer.value === 'boolean';
    case 'MULTIPLE_CHOICE':
    case 'CODE_OUTPUT':
      return typeof answer.choiceId === 'string';
    case 'FILL_BLANK_CHOICE':
      return isRecord(answer.blanks) && question.payload.blanks.every(({ id }) => typeof (answer.blanks as Record<string, unknown>)[id] === 'string');
    case 'MATCHING':
      return isRecord(answer.pairs) && question.payload.left.every(({ id }) => typeof (answer.pairs as Record<string, unknown>)[id] === 'string');
    case 'ORDERING':
      return Array.isArray(answer.order) && answer.order.length === question.payload.items.length;
    default:
      return false;
  }
}

// 채점 결과의 정답을 사람이 읽을 수 있는 문장으로 바꾼다. 형식이 예상과 다르면 null
export function describeAnswer(question: PublicQuestion, answer: unknown): string | null {
  if (!isRecord(answer)) return null;
  const textOf = (options: { id: string; text: string }[], id: unknown) => options.find((option) => option.id === id)?.text;

  switch (question.type) {
    case 'OX':
      return typeof answer.value === 'boolean' ? (answer.value ? 'O' : 'X') : null;
    case 'MULTIPLE_CHOICE':
    case 'CODE_OUTPUT':
      return textOf(question.payload.choices, answer.choiceId) ?? null;
    case 'FILL_BLANK_CHOICE': {
      if (!isRecord(answer.blanks)) return null;
      const blanks = answer.blanks;
      const parts = question.payload.blanks.map(({ id, choices }) => textOf(choices, blanks[id]));
      return parts.every(Boolean) ? parts.join(', ') : null;
    }
    case 'MATCHING': {
      if (!isRecord(answer.pairs)) return null;
      const pairs = answer.pairs;
      const lines = question.payload.left.map(({ id, text }) => {
        const right = textOf(question.payload.right, pairs[id]);
        return right ? `${text} → ${right}` : null;
      });
      return lines.every(Boolean) ? lines.join('\n') : null;
    }
    case 'ORDERING': {
      if (!Array.isArray(answer.order)) return null;
      const items = answer.order.map((id) => textOf(question.payload.items, id));
      return items.every(Boolean) ? items.join(' → ') : null;
    }
    default:
      return null;
  }
}
