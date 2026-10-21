import type { PublicQuestion } from '@byteday/shared';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { parseTemplate } from '../features/quiz/answer';
import { colors, font, MIN_TOUCH, radius, spacing } from '../theme';
import { Caption } from './ui';

type Answer = Record<string, unknown>;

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
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
  mono?: boolean;
  center?: boolean;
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
      <Text style={[font.body, mono && styles.mono, center && styles.center, selected && styles.choiceTextSelected]}>{label}</Text>
    </Pressable>
  );
}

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
            {question.payload.choices.map((choice) => (
              <Choice
                key={choice.id}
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
                style={[styles.choice, styles.orderRow, position >= 0 && styles.choiceSelected]}
              >
                <Text style={[styles.badge, position < 0 && styles.badgeEmpty]}>{position >= 0 ? position + 1 : ''}</Text>
                <Text style={[font.body, styles.flex]}>{item.text}</Text>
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
    minHeight: MIN_TOUCH,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  choiceSelected: { borderColor: colors.primary, borderWidth: 2, backgroundColor: colors.primarySoft },
  choiceTextSelected: { color: colors.primary, fontWeight: '700' },
  mono: { fontFamily: 'monospace' },
  center: { textAlign: 'center', fontSize: 22, fontWeight: '700' },
  code: {
    fontFamily: 'monospace',
    fontSize: 14,
    color: colors.ink,
    backgroundColor: colors.code,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  blank: { fontWeight: '700', color: colors.primary, textDecorationLine: 'underline' },
  orderRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  badge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    textAlign: 'center',
    textAlignVertical: 'center',
    lineHeight: 28,
    color: colors.onPrimary,
    backgroundColor: colors.primary,
    fontWeight: '700',
    overflow: 'hidden',
  },
  badgeEmpty: { backgroundColor: colors.border },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.xs },
});
