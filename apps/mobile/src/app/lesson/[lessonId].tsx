import type { LessonCompleteResult, LessonView } from '@byteday/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GradedFeedback } from '../../components/graded-feedback';
import { MarkdownText } from '../../components/markdown-text';
import { Mascot } from '../../components/mascot';
import { QUESTION_TYPE_LABELS, QuestionView } from '../../components/question-view';
import { QuizHeader } from '../../components/quiz-header';
import { ByteBadge, Button, Card, Chip, ErrorState, Loading, Notice, Screen, Title } from '../../components/ui';
import { isAnswerComplete } from '../../features/quiz/answer';
import { assertId } from '../../lib/api';
import { errorMessage, queryKeys } from '../../lib/query';
import { useApi } from '../../lib/session';
import { colors, font, fonts, spacing } from '../../theme';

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
  // 설명·키워드도 한 칸씩 차지해 레슨 전체 진행을 보여 준다
  const totalSteps = data.questions.length + 2;
  const currentStep = step === 'explain' ? 1 : step === 'keywords' ? 2 : index + 3;
  const header = <QuizHeader current={currentStep} total={totalSteps} label="레슨 진행" closeLabel="레슨 닫기" />;

  if (step === 'explain') {
    return (
      <>
        {header}
        <Screen edges={['bottom', 'left', 'right']} footer={<Button label="핵심 키워드 보기" onPress={() => setStep('keywords')} />}>
          <Chip>{`${data.category.name} · ${data.unitTitle}`}</Chip>
          <Title>{data.title}</Title>
          <MarkdownText source={data.explanation} />
        </Screen>
      </>
    );
  }

  if (step === 'keywords') {
    const hasQuiz = data.questions.length > 0;
    return (
      <>
        {header}
        <Screen
          edges={['bottom', 'left', 'right']}
          footer={
            <>
              <Button
                label={hasQuiz ? '퀴즈 풀기' : '완료하기'}
                onPress={() => (hasQuiz ? setStep('quiz') : complete.mutate())}
                loading={complete.isPending}
              />
              <Button label="설명 다시 보기" variant="ghost" icon="book-outline" onPress={() => setStep('explain')} />
            </>
          }
        >
          <Title>핵심 키워드</Title>
          {data.keywords.map((keyword) => (
            <Card key={keyword.term}>
              <Text style={styles.term}>{keyword.term}</Text>
              <Text style={font.body}>{keyword.definition}</Text>
            </Card>
          ))}
        </Screen>
      </>
    );
  }

  const question = data.questions[index];
  const isLast = index === data.questions.length - 1;
  const answered = isAnswerComplete(question, answers[question.id]);

  return (
    <>
      {header}
      <Screen
        edges={['bottom', 'left', 'right']}
        footer={
          <>
            {complete.isError && <Notice tone="danger">{errorMessage(complete.error)}</Notice>}
            <Button
              label={!answered ? '보기를 골라 주세요' : isLast ? '제출하기' : '다음'}
              onPress={() => (isLast ? complete.mutate() : setIndex(index + 1))}
              disabled={!answered}
              loading={complete.isPending}
            />
          </>
        }
      >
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
          disabled={complete.isPending}
        />
        <View style={styles.links}>
          {index > 0 && (
            <Button label="이전 문제" variant="ghost" onPress={() => setIndex(index - 1)} disabled={complete.isPending} />
          )}
          <Button label="개념 다시 보기" variant="ghost" icon="book-outline" onPress={() => setStep('explain')} />
        </View>
      </Screen>
    </>
  );
}

function LessonResult({ lesson, result }: { lesson: LessonView; result: LessonCompleteResult }) {
  const router = useRouter();
  const { stats } = result;
  const wrongCount = result.total - result.score;
  const earned = result.bytesEarned > 0;

  return (
    <Screen
      edges={['top', 'bottom', 'left', 'right']}
      footer={
        <>
          {result.nextLesson && (
            <Button
              label="다음 레슨 하기"
              onPress={() => router.replace({ pathname: '/lesson/[lessonId]', params: { lessonId: result.nextLesson!.id } })}
            />
          )}
          <Button label="홈으로" variant={result.nextLesson ? 'secondary' : 'primary'} onPress={() => router.dismissTo('/')} />
        </>
      }
    >
      <View style={styles.resultHero}>
        <Mascot mood={result.tierUp ? 'surprised' : wrongCount === 0 ? 'happy' : 'base'} size={96} />
        <Title>{earned ? '1 Byte 저장 완료' : '복습 완료'}</Title>
        <Text style={font.body}>{`${result.total}문제 중 ${result.score}문제를 맞혔어요.`}</Text>
        {earned && (
          <View style={styles.earned}>
            <ByteBadge bytes={result.bytesEarned} />
            <Text style={styles.earnedText}>지식 용량에 저장했어요</Text>
          </View>
        )}
      </View>
      {result.tierUp && <Notice tone="success">{`축하해요! ${stats.tier} 달성 — 지식 용량이 늘었어요`}</Notice>}
      {!earned && <Notice tone="info">이미 완료한 레슨이라 Byte는 쌓이지 않아요. 업타임은 이어져요.</Notice>}
      <Card>
        <Text style={font.bodyStrong}>{`업타임 ${stats.currentUptime}일 · 누적 ${stats.totalBytes} Byte`}</Text>
        {wrongCount > 0 && <Text style={font.caption}>{`틀린 ${wrongCount}문제는 내일 디버그 노트에서 다시 만나요.`}</Text>}
      </Card>
      {result.results.map((item, i) => {
        const question = lesson.questions.find((q) => q.id === item.questionId);
        return question ? (
          <Card key={item.questionId}>
            <Text style={font.small}>{`문제 ${i + 1}`}</Text>
            <Text style={styles.prompt}>{question.prompt}</Text>
            <GradedFeedback question={question} correct={item.correct} correctAnswer={item.correctAnswer} explanation={item.explanation} />
          </Card>
        ) : null;
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  term: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 24, color: colors.primary },
  questionHead: { gap: spacing.sm },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  resultHero: { alignItems: 'center', gap: spacing.sm, paddingTop: spacing.lg },
  earned: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  earnedText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.primary },
  prompt: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24, color: colors.ink },
});
