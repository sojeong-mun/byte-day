import type { PublicQuestion, QuestionType } from '@byteday/shared';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { parseTemplate } from '../features/quiz/answer';
import { colors, font, fonts, radius, spacing } from '../theme';
import { Caption } from './ui';

type Answer = Record<string, unknown>;

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  OX: 'OX',
  MULTIPLE_CHOICE: '객관식',
  FILL_BLANK_CHOICE: '빈칸 채우기',
  MATCHING: '짝 맞추기',
  ORDERING: '순서 맞추기',
  CODE_OUTPUT: '코드 결과',
};

interface Props {
  question: PublicQuestion;
  answer: unknown;
  onChange: (answer: Answer) => void;
  disabled?: boolean;
}

function Choice({
  label,
  selected,
  onPress,
  disabled,
  mono,
  center,
  badge,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
  mono?: boolean;
  center?: boolean;
  badge?: string;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled }}
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={[styles.choice, selected && styles.choiceSelected]}
    >
      {badge && <Text style={[styles.key, selected && styles.keySelected]}>{badge}</Text>}
      <Text style={[styles.choiceText, mono && styles.mono, center && styles.center]}>{label}</Text>
    </Pressable>
  );
}

const choiceKey = (index: number) => String.fromCharCode(65 + index);

const asRecord = (value: unknown): Answer => (typeof value === 'object' && value !== null ? (value as Answer) : {});

export function QuestionView({ question, answer, onChange, disabled }: Props) {
  const current = asRecord(answer);

  switch (question.type) {
    case 'OX':
      return (
        <View style={styles.row} accessibilityRole="radiogroup">
          {[true, false].map((value) => (
            <View key={String(value)} style={styles.flex}>
              <Choice label={value ? 'O' : 'X'} center selected={current.value === value} disabled={disabled} onPress={() => onChange({ value })} />
            </View>
          ))}
        </View>
      );

    case 'MULTIPLE_CHOICE':
    case 'CODE_OUTPUT':
      return (
        <View style={styles.list}>
          {question.type === 'CODE_OUTPUT' && (
            <Text style={styles.code} selectable accessibilityLabel={`${question.payload.language} 코드`}>
              {question.payload.code}
            </Text>
          )}
          <View style={styles.list} accessibilityRole="radiogroup">
            {question.payload.choices.map((choice, index) => (
              <Choice
                key={choice.id}
                badge={choiceKey(index)}
                label={choice.text}
                mono={question.type === 'CODE_OUTPUT'}
                selected={current.choiceId === choice.id}
                disabled={disabled}
                onPress={() => onChange({ choiceId: choice.id })}
              />
            ))}
          </View>
        </View>
      );

    case 'FILL_BLANK_CHOICE': {
      const blanks = asRecord(current.blanks);
      const label = (id: string) => {
        const blank = question.payload.blanks.find((b) => b.id === id);
        return blank?.choices.find((c) => c.id === blanks[id])?.text ?? '____';
      };
      return (
        <View style={styles.list}>
          <Text style={font.body}>
            {parseTemplate(question.payload.template).map((segment, i) =>
              segment.kind === 'text' ? (
                segment.text
              ) : (
                <Text key={i} style={styles.blank}>
                  {` ${label(segment.id)} `}
                </Text>
              ),
            )}
          </Text>
          {question.payload.blanks.map((blank, index) => (
            <View key={blank.id} style={styles.list} accessibilityRole="radiogroup">
              {question.payload.blanks.length > 1 && <Caption>{`빈칸 ${index + 1}`}</Caption>}
              <View style={styles.wrap}>
                {blank.choices.map((choice) => (
                  <Choice
                    key={choice.id}
                    label={choice.text}
                    selected={blanks[blank.id] === choice.id}
                    disabled={disabled}
                    onPress={() => onChange({ blanks: { ...blanks, [blank.id]: choice.id } })}
                  />
                ))}
              </View>
            </View>
          ))}
        </View>
      );
    }

    case 'MATCHING':
      return <MatchingView question={question} pairs={asRecord(current.pairs)} onChange={onChange} disabled={disabled} />;

    case 'ORDERING': {
      const order = Array.isArray(current.order) ? (current.order as string[]) : [];
      const toggle = (id: string) =>
        onChange({ order: order.includes(id) ? order.filter((item) => item !== id) : [...order, id] });
      return (
        <View style={styles.list}>
          <Caption>순서대로 눌러 주세요. 다시 누르면 취소돼요.</Caption>
          {question.payload.items.map((item) => {
            const position = order.indexOf(item.id);
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={position >= 0 ? `${position + 1}번째, ${item.text}` : item.text}
                accessibilityState={{ selected: position >= 0, disabled }}
                disabled={disabled}
                onPress={() => toggle(item.id)}
                style={[styles.choice, position >= 0 && styles.choiceSelected]}
              >
                <Text style={[styles.key, position >= 0 && styles.keySelected]}>{position >= 0 ? position + 1 : ''}</Text>
                <Text style={[styles.choiceText, styles.flex]}>{item.text}</Text>
              </Pressable>
            );
          })}
        </View>
      );
    }

    default:
      return <Caption>이 문제 유형은 앱을 업데이트해야 볼 수 있어요.</Caption>;
  }
}

function MatchingView({
  question,
  pairs,
  onChange,
  disabled,
}: {
  question: Extract<PublicQuestion, { type: 'MATCHING' }>;
  pairs: Answer;
  onChange: (answer: Answer) => void;
  disabled?: boolean;
}) {
  const [activeLeft, setActiveLeft] = useState<string | null>(null);
  const rightText = (id: unknown) => question.payload.right.find((r) => r.id === id)?.text;

  const pick = (rightId: string) => {
    if (!activeLeft) return;
    const next = Object.fromEntries(Object.entries(pairs).filter(([, value]) => value !== rightId));
    onChange({ pairs: { ...next, [activeLeft]: rightId } });
    setActiveLeft(null);
  };

  return (
    <View style={styles.list}>
      <Caption>왼쪽 항목을 누른 뒤 짝이 되는 오른쪽 항목을 눌러 주세요.</Caption>
      {question.payload.left.map((left) => (
        <Choice
          key={left.id}
          label={rightText(pairs[left.id]) ? `${left.text} → ${rightText(pairs[left.id])}` : left.text}
          selected={activeLeft === left.id}
          disabled={disabled}
          onPress={() => setActiveLeft(left.id)}
        />
      ))}
      <View style={styles.divider} />
      <View style={styles.wrap}>
        {question.payload.right.map((right) => (
          <Choice
            key={right.id}
            label={right.text}
            selected={Object.values(pairs).includes(right.id)}
            disabled={disabled || !activeLeft}
            onPress={() => pick(right.id)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  list: { gap: spacing.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  flex: { flex: 1 },
  choice: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.option,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  choiceSelected: { borderColor: colors.primary, borderWidth: 2, backgroundColor: colors.primarySoft },
  choiceText: { ...font.body, fontFamily: fonts.semibold, flexShrink: 1 },
  key: {
    width: 32,
    height: 32,
    borderRadius: radius.badge,
    overflow: 'hidden',
    textAlign: 'center',
    textAlignVertical: 'center',
    lineHeight: 32,
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.ink,
    backgroundColor: colors.code,
  },
  keySelected: { color: colors.onPrimary, backgroundColor: colors.primary },
  mono: { fontFamily: fonts.mono, fontSize: 18 },
  center: { flex: 1, textAlign: 'center', fontFamily: fonts.bold, fontSize: 22, lineHeight: 30 },
  code: {
    fontFamily: fonts.mono,
    fontSize: 14,
    lineHeight: 21,
    color: colors.ink,
    backgroundColor: colors.code,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  blank: { fontFamily: fonts.bold, color: colors.primary, textDecorationLine: 'underline' },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.xs },
});
