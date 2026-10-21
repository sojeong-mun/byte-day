import { Level, LEVELS } from '@byteday/shared';

// 낮은 레벨부터 그 레벨 문제를 모두 맞힌 동안만 올라간다. 진단 문제가 없으면 자가 진단 레벨을 쓴다 (기획값)
export function placeLevel(results: { level: Level; correct: boolean }[], selfReported: Level): Level {
  if (results.length === 0) return selfReported;

  let placed: Level = 'BEGINNER';
  for (const level of LEVELS) {
    const atLevel = results.filter((result) => result.level === level);
    if (atLevel.length === 0) continue;
    if (!atLevel.every((result) => result.correct)) break;
    placed = level;
  }
  return placed;
}
