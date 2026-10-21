import { LEVEL_LABELS, LEVELS, type Level, type PlacementResult, type PublicQuestion } from '@byteday/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { GradedFeedback } from '../../components/graded-feedback';
import { QuestionView } from '../../components/question-view';
import { Body, Button, Caption, Card, ErrorState, Heading, Loading, Notice, Screen, Title } from '../../components/ui';
import { isAnswerComplete } from '../../features/quiz/answer';
import { assertId } from '../../lib/api';
import { errorMessage, queryKeys } from '../../lib/query';
import { useApi } from '../../lib/session';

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
      <Screen>
        <Title>지금 어느 정도 알고 있나요?</Title>
        <Caption>고른 뒤 짧은 문제로 수준을 확인해요.</Caption>
        {LEVELS.map((item) => (
          <Button key={item} label={`${LEVEL_LABELS[item]} · ${SELF_REPORT_HINTS[item]}`} variant="secondary" onPress={() => setLevel(item)} />
        ))}
      </Screen>
    );
  }

  const question = questions[index];
  const isLast = index >= questions.length - 1;

  return (
    <Screen>
      {question ? (
        <>
          <Caption>{`${index + 1} / ${questions.length}`}</Caption>
          <Heading>{question.prompt}</Heading>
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
      {submit.isError && <Notice tone="danger">{errorMessage(submit.error)}</Notice>}
      {question && !isLast ? (
        <Button label="다음" onPress={() => setIndex(index + 1)} disabled={!isAnswerComplete(question, answers[question.id])} />
      ) : (
        <Button
          label="진단 완료"
          onPress={() => submit.mutate()}
          loading={submit.isPending}
          disabled={question ? !isAnswerComplete(question, answers[question.id]) : false}
        />
      )}
    </Screen>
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
    <Screen>
      <Title>{`${LEVEL_LABELS[result.placedLevel]} 트랙으로 시작해요`}</Title>
      <Caption>{`진단 문제 ${result.total}개 중 ${result.score}개를 맞혔어요.`}</Caption>
      {result.results.map((item) => {
        const question = questions.find((q) => q.id === item.questionId);
        return question ? (
          <Card key={item.questionId}>
            <Body>{question.prompt}</Body>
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
      <Button label="홈으로" onPress={onDone} />
    </Screen>
  );
}
