import type { DueReviews } from '@byteday/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { GradedFeedback } from '../components/graded-feedback';
import { QuestionView } from '../components/question-view';
import { Body, Button, Caption, ErrorState, Heading, Loading, Notice, Screen, Title } from '../components/ui';
import { isAnswerComplete } from '../features/quiz/answer';
import { errorMessage, queryKeys } from '../lib/query';
import { useApi } from '../lib/session';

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

  if (items.length === 0) {
    return (
      <Screen>
        <Title>오늘 복습할 문제가 없어요</Title>
        <Body>틀린 문제는 다음 날부터 여기에서 다시 만나요.</Body>
        <Button label="홈으로" onPress={() => void finish()} />
      </Screen>
    );
  }

  const item = items[index];
  if (!item) {
    return (
      <Screen>
        <Title>오늘 복습 끝!</Title>
        <Body>{patchedCount > 0 ? `버그 ${patchedCount}개 패치 완료. 이제 확실히 알게 됐네요` : '꾸준히 보면 곧 패치 완료돼요.'}</Body>
        <Button label="홈으로" onPress={() => void finish()} />
      </Screen>
    );
  }

  const next = () => {
    submit.reset();
    setAnswer(undefined);
    setIndex(index + 1);
  };

  return (
    <Screen>
      <Caption>{`${index + 1} / ${items.length}`}</Caption>
      <Heading>{item.question.prompt}</Heading>
      <QuestionView question={item.question} answer={answer} onChange={setAnswer} disabled={submit.isPending || !!submit.data} />
      {submit.data && (
        <>
          {submit.data.patched && <Notice tone="success">버그 패치 완료. 이제 확실히 알게 됐네요</Notice>}
          <GradedFeedback
            question={item.question}
            correct={submit.data.correct}
            correctAnswer={submit.data.correctAnswer}
            explanation={submit.data.explanation}
            wrongTitle="아직 버그가 남았어요. 내일 다시 볼게요"
          />
        </>
      )}
      {submit.isError && <Notice tone="danger">{errorMessage(submit.error)}</Notice>}
      {submit.data || submit.isError ? (
        <Button label={index === items.length - 1 ? '복습 마치기' : '다음 문제'} onPress={next} />
      ) : (
        <Button
          label="확인"
          onPress={() => submit.mutate(item.id)}
          disabled={!isAnswerComplete(item.question, answer)}
          loading={submit.isPending}
        />
      )}
    </Screen>
  );
}
