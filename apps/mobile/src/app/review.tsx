import type { DueReviews } from '@byteday/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FeedbackSheet } from '../components/graded-feedback';
import { Mascot } from '../components/mascot';
import { QUESTION_TYPE_LABELS, QuestionView } from '../components/question-view';
import { QuizHeader } from '../components/quiz-header';
import { Button, Chip, ErrorState, Loading, Notice, Screen, Title } from '../components/ui';
import { isAnswerComplete } from '../features/quiz/answer';
import { errorMessage, queryKeys } from '../lib/query';
import { useApi } from '../lib/session';
import { colors, font, spacing } from '../theme';

export default function ReviewScreen() {
  const api = useApi();
  // 풀이 도중 목록이 다시 받아져 순서가 바뀌지 않도록 화면을 연 시점의 목록으로 진행한다
  const due = useQuery({ queryKey: queryKeys.dueReviews, queryFn: api.dueReviews, staleTime: Infinity, gcTime: 0, refetchOnWindowFocus: false });

  if (due.isPending) return <Loading />;
  if (due.isError) return <ErrorState message={errorMessage(due.error)} onRetry={() => due.refetch()} />;
  return <ReviewSession items={due.data.items} />;
}

function ReviewSession({ items }: { items: DueReviews['items'] }) {
  const api = useApi();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<unknown>(undefined);
  const [patchedCount, setPatchedCount] = useState(0);

  const submit = useMutation({
    mutationFn: (reviewItemId: string) => api.answerReview(reviewItemId, answer),
    onSuccess: (result) => {
      if (result.patched) setPatchedCount((count) => count + 1);
    },
  });

  const finish = async () => {
    await Promise.all(
      [queryKeys.today, queryKeys.me, ['reviews']].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    );
    router.dismissTo('/');
  };

  const item = items[index];
  if (!item) {
    const empty = items.length === 0;
    return (
      <Screen edges={['top', 'bottom', 'left', 'right']} footer={<Button label="홈으로" onPress={() => void finish()} />}>
        <View style={styles.done}>
          <Mascot mood={patchedCount > 0 ? 'happy' : 'base'} size={96} />
          <Title>{empty ? '오늘 복습할 문제가 없어요' : '오늘 복습 끝!'}</Title>
          <Text style={[font.body, styles.center]}>
            {empty
              ? '틀린 문제는 다음 날부터 여기에서 다시 만나요.'
              : patchedCount > 0
                ? `버그 ${patchedCount}개 패치 완료. 이제 확실히 알게 됐네요`
                : '꾸준히 보면 곧 패치 완료돼요.'}
          </Text>
        </View>
      </Screen>
    );
  }

  const next = () => {
    submit.reset();
    setAnswer(undefined);
    setIndex(index + 1);
  };
  const answered = isAnswerComplete(item.question, answer);
  const isLast = index === items.length - 1;

  return (
    <View style={styles.flex}>
      <QuizHeader current={index + 1} total={items.length} label="복습 진행" closeLabel="복습 닫기" />
      <Screen
        edges={['bottom', 'left', 'right']}
        footer={
          <>
            {submit.isError && <Notice tone="danger">{errorMessage(submit.error)}</Notice>}
            {submit.isError ? (
              <Button label={isLast ? '복습 마치기' : '다음 문제'} onPress={next} />
            ) : (
              <Button
                label={answered ? '확인' : '보기를 골라 주세요'}
                onPress={() => submit.mutate(item.id)}
                disabled={!answered}
                loading={submit.isPending}
              />
            )}
          </>
        }
      >
        <View style={styles.questionHead}>
          <Chip>{QUESTION_TYPE_LABELS[item.question.type] ?? '문제'}</Chip>
          <Text style={font.question} accessibilityRole="header">
            {item.question.prompt}
          </Text>
        </View>
        <QuestionView question={item.question} answer={answer} onChange={setAnswer} disabled={submit.isPending || !!submit.data} />
      </Screen>
      {submit.data && (
        <FeedbackSheet
          question={item.question}
          correct={submit.data.correct}
          correctAnswer={submit.data.correctAnswer}
          explanation={submit.data.explanation}
          title={
            submit.data.patched
              ? '버그 패치 완료. 이제 확실히 알게 됐네요'
              : submit.data.correct
                ? '정확해요!'
                : '아직 버그가 남았어요. 내일 다시 볼게요'
          }
          action={<Button label={isLast ? '복습 마치기' : '다음 문제'} onPress={next} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  done: { alignItems: 'center', gap: spacing.md, paddingTop: spacing.xxxl },
  center: { textAlign: 'center' },
  questionHead: { gap: spacing.sm },
});
