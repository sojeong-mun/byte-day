import { LEVEL_LABELS, LEVELS, type Level, type PlacementResult, type PublicQuestion } from '@byteday/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GradedFeedback } from '../../components/graded-feedback';
import { Mascot } from '../../components/mascot';
import { QUESTION_TYPE_LABELS, QuestionView } from '../../components/question-view';
import { QuizHeader } from '../../components/quiz-header';
import { Body, Button, Caption, Card, Chip, ErrorState, Loading, Notice, Screen, Title } from '../../components/ui';
import { isAnswerComplete } from '../../features/quiz/answer';
import { assertId } from '../../lib/api';
import { errorMessage, queryKeys } from '../../lib/query';
import { useApi } from '../../lib/session';
import { colors, font, fonts, radius, spacing } from '../../theme';

const SELF_REPORT_HINTS: Record<Level, string> = {
  BEGINNER: '처음 배워요',
  ELEMENTARY: '기본 용어는 알아요',
  INTERMEDIATE: '실무에서 써 봤어요',
  ADVANCED: '깊게 다뤄 봤어요',
};

export default function PlacementScreen() {
  const params = useLocalSearchParams<{ categoryId: string }>();
  let categoryId: string;
  try {
    categoryId = assertId(params.categoryId);
  } catch {
    return <ErrorState message="잘못된 경로예요." />;
  }
  return <Placement categoryId={categoryId} />;
}

function Placement({ categoryId }: { categoryId: string }) {
  const api = useApi();
  const router = useRouter();
  const queryClient = useQueryClient();
  const placement = useQuery({ queryKey: queryKeys.placement(categoryId), queryFn: () => api.placement(categoryId) });
  const [level, setLevel] = useState<Level | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});

  const submit = useMutation({
    mutationFn: () =>
      api.submitPlacement(categoryId, {
        selfReportedLevel: level!,
        answers: placement.data!.questions.map((q) => ({ questionId: q.id, answer: answers[q.id] })),
      }),
    onSuccess: () =>
      Promise.all(
        [queryKeys.today, queryKeys.enrollments, queryKeys.categories].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  });

  if (placement.isPending) return <Loading />;
  if (placement.isError) return <ErrorState message={errorMessage(placement.error)} onRetry={() => placement.refetch()} />;
  if (submit.data) return <PlacementDone result={submit.data} questions={placement.data.questions} onDone={() => router.dismissTo('/')} />;

  const { questions } = placement.data;

  if (!level) {
    return (
      <>
        <QuizHeader current={0} total={questions.length} label="시스템 진단 진행" closeLabel="진단 닫기" />
        <Screen edges={['bottom', 'left', 'right']}>
          <View style={styles.intro}>
            <Mascot mood="curious" size={64} />
            <View style={styles.introText}>
              <Title>지금 어느 정도 알고 있나요?</Title>
              <Caption>고른 뒤 짧은 문제로 수준을 확인해요.</Caption>
            </View>
          </View>
          <View style={styles.levels} accessibilityRole="radiogroup">
            {LEVELS.map((item) => (
              <Pressable
                key={item}
                accessibilityRole="radio"
                accessibilityState={{ selected: false }}
                accessibilityLabel={`${LEVEL_LABELS[item]}, ${SELF_REPORT_HINTS[item]}`}
                onPress={() => setLevel(item)}
                style={({ pressed }) => [styles.level, pressed && styles.levelPressed]}
              >
                <Text style={styles.levelName}>{LEVEL_LABELS[item]}</Text>
                <Text style={font.caption}>{SELF_REPORT_HINTS[item]}</Text>
              </Pressable>
            ))}
          </View>
        </Screen>
      </>
    );
  }

  const question = questions[index];
  const isLast = index >= questions.length - 1;
  const answered = question ? isAnswerComplete(question, answers[question.id]) : true;

  return (
    <>
      <QuizHeader current={question ? index + 1 : 0} total={questions.length} label="시스템 진단 진행" closeLabel="진단 닫기" />
      <Screen
        edges={['bottom', 'left', 'right']}
        footer={
          <>
            {submit.isError && <Notice tone="danger">{errorMessage(submit.error)}</Notice>}
            {question && !isLast ? (
              <Button label={answered ? '다음' : '보기를 골라 주세요'} onPress={() => setIndex(index + 1)} disabled={!answered} />
            ) : (
              <Button
                label={answered ? '진단 완료' : '보기를 골라 주세요'}
                onPress={() => submit.mutate()}
                loading={submit.isPending}
                disabled={!answered}
              />
            )}
          </>
        }
      >
      {question ? (
        <>
          <View style={styles.questionHead}>
            <Chip>{QUESTION_TYPE_LABELS[question.type] ?? '문제'}</Chip>
            <Text style={font.question} accessibilityRole="header">
              {question.prompt}
            </Text>
          </View>
          <QuestionView
            question={question}
            answer={answers[question.id]}
            onChange={(answer) => setAnswers((prev) => ({ ...prev, [question.id]: answer }))}
            disabled={submit.isPending}
          />
        </>
      ) : (
        <Body>이 채널은 진단 문제 없이 고른 수준으로 시작해요.</Body>
      )}
      </Screen>
    </>
  );
}

function PlacementDone({
  result,
  questions,
  onDone,
}: {
  result: PlacementResult;
  questions: PublicQuestion[];
  onDone: () => void;
}) {
  return (
    <Screen edges={['top', 'bottom', 'left', 'right']} footer={<Button label="홈으로" onPress={onDone} />}>
      <View style={styles.doneHero}>
        <Mascot mood="happy" size={96} />
        <Title>{`${LEVEL_LABELS[result.placedLevel]} 트랙으로 시작해요`}</Title>
        <Caption>{`진단 문제 ${result.total}개 중 ${result.score}개를 맞혔어요.`}</Caption>
      </View>
      {result.results.map((item) => {
        const question = questions.find((q) => q.id === item.questionId);
        return question ? (
          <Card key={item.questionId}>
            <Text style={styles.prompt}>{question.prompt}</Text>
            <GradedFeedback
              question={question}
              correct={item.correct}
              correctAnswer={item.correctAnswer}
              explanation={item.explanation}
              wrongTitle="이 부분은 레슨에서 함께 볼게요"
            />
          </Card>
        ) : null;
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  introText: { flex: 1, gap: spacing.xs },
  levels: { gap: 10 },
  level: {
    minHeight: 64,
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.option,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  levelPressed: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  levelName: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 24, color: colors.ink },
  questionHead: { gap: spacing.sm },
  doneHero: { alignItems: 'center', gap: spacing.sm, paddingTop: spacing.lg },
  prompt: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24, color: colors.ink },
});
