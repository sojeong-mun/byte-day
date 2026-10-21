import type { LessonCompleteResult, LessonView } from '@byteday/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GradedFeedback } from '../../components/graded-feedback';
import { MarkdownText } from '../../components/markdown-text';
import { QuestionView } from '../../components/question-view';
import { Body, Button, Caption, Card, ErrorState, Heading, Loading, Notice, Screen, Title } from '../../components/ui';
import { isAnswerComplete } from '../../features/quiz/answer';
import { assertId } from '../../lib/api';
import { errorMessage, queryKeys } from '../../lib/query';
import { useApi } from '../../lib/session';
import { spacing } from '../../theme';

type Step = 'explain' | 'keywords' | 'quiz';

export default function LessonScreen() {
  const params = useLocalSearchParams<{ lessonId: string }>();
  let lessonId: string;
  try {
    lessonId = assertId(params.lessonId);
  } catch {
    return <ErrorState message="잘못된 경로예요." />;
  }
  return <Lesson lessonId={lessonId} />;
}

function Lesson({ lessonId }: { lessonId: string }) {
  const api = useApi();
  const queryClient = useQueryClient();
  const lesson = useQuery({ queryKey: queryKeys.lesson(lessonId), queryFn: () => api.lesson(lessonId) });
  const [step, setStep] = useState<Step>('explain');
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});

  const complete = useMutation({
    mutationFn: () =>
      api.completeLesson(
        lessonId,
        lesson.data!.questions.map((q) => ({ questionId: q.id, answer: answers[q.id] })),
      ),
    onSuccess: () =>
      Promise.all(
        [queryKeys.today, queryKeys.me, queryKeys.dueReviews, ['reviews']].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  });

  if (lesson.isPending) return <Loading />;
  if (lesson.isError) return <ErrorState message={errorMessage(lesson.error)} onRetry={() => lesson.refetch()} />;
  if (complete.data) return <LessonResult lesson={lesson.data} result={complete.data} />;

  const { data } = lesson;

  if (step === 'explain') {
    return (
      <Screen>
        <Caption>{`${data.category.name} · ${data.unitTitle}`}</Caption>
        <Title>{data.title}</Title>
        <MarkdownText source={data.explanation} />
        <Button label="핵심 키워드 보기" onPress={() => setStep('keywords')} />
      </Screen>
    );
  }

  if (step === 'keywords') {
    return (
      <Screen>
        <Title>핵심 키워드</Title>
        {data.keywords.map((keyword) => (
          <Card key={keyword.term}>
            <Heading>{keyword.term}</Heading>
            <Body>{keyword.definition}</Body>
          </Card>
        ))}
        <Button label={data.questions.length ? '퀴즈 풀기' : '완료하기'} onPress={() => (data.questions.length ? setStep('quiz') : complete.mutate())} loading={complete.isPending} />
        <Button label="설명 다시 보기" variant="ghost" onPress={() => setStep('explain')} />
      </Screen>
    );
  }

  const question = data.questions[index];
  const isLast = index === data.questions.length - 1;
  const answered = isAnswerComplete(question, answers[question.id]);

  return (
    <Screen>
      <Caption>{`퀴즈 ${index + 1} / ${data.questions.length}`}</Caption>
      <Heading>{question.prompt}</Heading>
      <QuestionView
        question={question}
        answer={answers[question.id]}
        onChange={(answer) => setAnswers((prev) => ({ ...prev, [question.id]: answer }))}
        disabled={complete.isPending}
      />
      {complete.isError && <Notice tone="danger">{errorMessage(complete.error)}</Notice>}
      <View style={styles.actions}>
        {isLast ? (
          <Button label="제출하기" onPress={() => complete.mutate()} disabled={!answered} loading={complete.isPending} />
        ) : (
          <Button label="다음" onPress={() => setIndex(index + 1)} disabled={!answered} />
        )}
        {index > 0 && <Button label="이전 문제" variant="ghost" onPress={() => setIndex(index - 1)} disabled={complete.isPending} />}
      </View>
    </Screen>
  );
}

function LessonResult({ lesson, result }: { lesson: LessonView; result: LessonCompleteResult }) {
  const router = useRouter();
  const { stats } = result;
  const wrongCount = result.total - result.score;

  return (
    <Screen>
      <Title>{result.bytesEarned > 0 ? '1 Byte 저장 완료' : '복습 완료'}</Title>
      <Body>{`${result.total}문제 중 ${result.score}문제를 맞혔어요.`}</Body>
      {result.tierUp && <Notice tone="success">{`축하해요! ${stats.tier} 달성 — 지식 용량이 늘었어요`}</Notice>}
      {result.bytesEarned === 0 && <Caption>이미 완료한 레슨이라 Byte는 쌓이지 않아요. 업타임은 이어져요.</Caption>}
      <Card>
        <Body>{`업타임 ${stats.currentUptime}일 · 누적 ${stats.totalBytes} Byte`}</Body>
        {wrongCount > 0 && <Caption>{`틀린 ${wrongCount}문제는 내일 디버그 노트에서 다시 만나요.`}</Caption>}
      </Card>
      {result.results.map((item) => {
        const question = lesson.questions.find((q) => q.id === item.questionId);
        return question ? (
          <Card key={item.questionId}>
            <Body>{question.prompt}</Body>
            <GradedFeedback question={question} correct={item.correct} correctAnswer={item.correctAnswer} explanation={item.explanation} />
          </Card>
        ) : null;
      })}
      {result.nextLesson && (
        <Button
          label="다음 레슨 하기"
          variant="secondary"
          onPress={() => router.replace({ pathname: '/lesson/[lessonId]', params: { lessonId: result.nextLesson!.id } })}
        />
      )}
      <Button label="홈으로" onPress={() => router.dismissTo('/')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { gap: spacing.sm },
});
