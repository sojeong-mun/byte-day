import { checkLesson, lessonFileSchema } from '@byteday/shared';
import { readFileSync, writeFileSync } from 'node:fs';
import { parseDocument } from 'yaml';

// 검수를 마친 레슨 파일을 공개 상태로 바꾼다. 주석·서식은 그대로 두고 status와 review만 고친다
export function publishLessonFile(path: string, reviewedBy: string, reviewedAt: string): void {
  const doc = parseDocument(readFileSync(path, 'utf8'));
  const current = lessonFileSchema.safeParse(doc.toJS());
  if (!current.success) throw new Error(`레슨 형식 오류: ${current.error.issues.map((issue) => issue.message).join(', ')}`);
  const problems = checkLesson(current.data);
  if (problems.length) throw new Error(`검증 오류가 있어 공개할 수 없어요: ${problems.join(' / ')}`);
  if (current.data.status === 'DRAFT') throw new Error('초안(DRAFT)은 먼저 REVIEW로 바꿔 검수를 받아야 해요.');

  doc.set('status', 'PUBLISHED');
  doc.set('review', doc.createNode({ reviewedBy, reviewedAt }));
  writeFileSync(path, doc.toString({ lineWidth: 0 }));
}
