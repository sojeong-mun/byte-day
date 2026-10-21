import type { PublicQuestion } from '@byteday/shared';
import { StyleSheet, Text, View } from 'react-native';
import { describeAnswer } from '../features/quiz/answer';
import { colors, font, radius, spacing } from '../theme';
import { Caption } from './ui';

export function GradedFeedback({
  question,
  correct,
  correctAnswer,
  explanation,
  wrongTitle = '버그 발견! 디버그 노트에 담아둘게요',
}: {
  question: PublicQuestion;
  correct: boolean;
  correctAnswer: unknown;
  explanation: string | null;
  wrongTitle?: string;
}) {
  const answerText = describeAnswer(question, correctAnswer);
  return (
    <View style={[styles.box, correct ? styles.correct : styles.wrong]} accessibilityLiveRegion="polite">
      <Text style={[font.body, styles.title, { color: correct ? colors.success : colors.danger }]}>
        {correct ? '정확해요!' : wrongTitle}
      </Text>
      {!correct && answerText && <Text style={font.body}>{`정답: ${answerText}`}</Text>}
      {explanation && <Caption>{explanation}</Caption>}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.md, padding: spacing.md, gap: spacing.xs },
  correct: { backgroundColor: colors.successSoft },
  wrong: { backgroundColor: colors.dangerSoft },
  title: { fontWeight: '700' },
});
