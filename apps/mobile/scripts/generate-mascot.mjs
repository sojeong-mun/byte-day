// design-guide/floppy-*.svg(16×16 픽셀 아트)를 앱에서 그릴 수 있는 문자열 격자로 바꾼다
// 실행: node apps/mobile/scripts/generate-mascot.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const MOODS = ['base', 'happy', 'curious', 'surprised', 'sad', 'sleepy'];
const SIZE = 16;
const RECT = /<rect x="(\d+)" y="(\d+)" width="1" height="1" fill="(#[0-9A-Fa-f]{6})"\/>/g;

const palette = new Map();
const keyOf = (color) => {
  if (!palette.has(color)) palette.set(color, String.fromCharCode(97 + palette.size));
  return palette.get(color);
};

const moods = Object.fromEntries(
  MOODS.map((mood) => {
    const svg = readFileSync(join(root, `design-guide/floppy-${mood}.svg`), 'utf8');
    const grid = Array.from({ length: SIZE }, () => Array(SIZE).fill('.'));
    for (const [, x, y, fill] of svg.matchAll(RECT)) grid[Number(y)][Number(x)] = keyOf(fill.toUpperCase());
    return [mood, grid.map((row) => row.join(''))];
  }),
);

const lines = [
  '// 자동 생성 파일. scripts/generate-mascot.mjs로 다시 만든다',
  `export const MASCOT_PALETTE: Record<string, string> = ${JSON.stringify(Object.fromEntries([...palette].map(([c, k]) => [k, c])), null, 2)};`,
  '',
  `export const MASCOT_PIXELS = ${JSON.stringify(moods, null, 2)} as const;`,
  '',
];
writeFileSync(join(root, 'apps/mobile/src/components/mascot-pixels.ts'), lines.join('\n'));
