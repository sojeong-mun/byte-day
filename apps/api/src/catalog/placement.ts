import { Level, LEVELS } from '@byteday/shared';

// 낮은 레벨부터 그 레벨 문제를 모두 맞힌 동안만 올라가되, 문제 수가 적어 찍어서 맞힌 경우를 감안해
// 자가 진단보다 한 단계 위까지만 올린다. 진단 문제가 없으면 자가 진단 레벨을 쓴다
export function placeLevel(results: { level: Level; correct: boolean }[], selfReported: Level): Level {
  if (results.length === 0) return selfReported;

  let quizLevel: Level = 'BEGINNER';
  for (const level of LEVELS) {
    const atLevel = results.filter((result) => result.level === level);
    if (atLevel.length === 0) continue;
    if (!atLevel.every((result) => result.correct)) break;
    quizLevel = level;
  }

  const ceiling = Math.min(LEVELS.indexOf(selfReported) + 1, LEVELS.length - 1);
  return LEVELS[Math.min(LEVELS.indexOf(quizLevel), ceiling)];
}
