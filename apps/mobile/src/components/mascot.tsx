import { memo } from 'react';
import { PixelRatio, View, type ViewStyle } from 'react-native';
import { MASCOT_PALETTE, MASCOT_PIXELS } from './mascot-pixels';

export type MascotMood = keyof typeof MASCOT_PIXELS;
// 픽셀 크기를 고르게 유지하도록 16의 배수로만 그린다
export type MascotSize = 16 | 32 | 48 | 64 | 80 | 96 | 192;

const GRID = 16;

// 같은 색이 이어진 가로 픽셀은 한 칸으로 합쳐 그릴 View 수를 줄인다
const runsByMood = Object.fromEntries(
  Object.entries(MASCOT_PIXELS).map(([mood, rows]) => [
    mood,
    rows.flatMap((row, y) => {
      const runs: { x: number; y: number; length: number; color: string }[] = [];
      for (let x = 0; x < row.length; ) {
        const key = row[x];
        let end = x + 1;
        while (end < row.length && row[end] === key) end++;
        if (key !== '.') runs.push({ x, y, length: end - x, color: MASCOT_PALETTE[key] });
        x = end;
      }
      return runs;
    }),
  ]),
) as Record<MascotMood, { x: number; y: number; length: number; color: string }[]>;

export const Mascot = memo(function Mascot({
  mood = 'base',
  size,
  style,
}: {
  mood?: MascotMood;
  size: MascotSize;
  style?: ViewStyle;
}) {
  // 기기 픽셀 경계에 맞추지 않으면 칸 사이에 얇은 틈이 보인다
  const edge = (n: number) => PixelRatio.roundToNearestPixel((n * size) / GRID);
  return (
    <View style={[{ width: size, height: size }, style]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {runsByMood[mood].map((run) => (
        <View
          key={`${run.x}-${run.y}`}
          style={{
            position: 'absolute',
            left: edge(run.x),
            top: edge(run.y),
            width: edge(run.x + run.length) - edge(run.x),
            height: edge(run.y + 1) - edge(run.y),
            backgroundColor: run.color,
          }}
        />
      ))}
    </View>
  );
});
