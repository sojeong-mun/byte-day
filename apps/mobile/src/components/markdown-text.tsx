import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { parseMarkdown, type Span } from '../features/lesson/markdown';
import { colors, font, fonts, radius, spacing } from '../theme';

function Spans({ spans }: { spans: Span[] }) {
  return spans.map((span, i) => (
    <Text key={i} style={[span.bold && styles.bold, span.code && styles.inlineCode]}>
      {span.text}
    </Text>
  ));
}

export function MarkdownText({ source }: { source: string }) {
  const blocks = useMemo(() => parseMarkdown(source), [source]);
  return (
    <View style={styles.container}>
      {blocks.map((block, i) => {
        if (block.kind === 'code') {
          return (
            <Text key={i} style={styles.codeBlock} selectable>
              {block.text}
            </Text>
          );
        }
        if (block.kind === 'bullet') {
          return (
            <View key={i} style={styles.bulletRow}>
              <Text style={font.body} accessibilityElementsHidden importantForAccessibility="no">
                •
              </Text>
              <Text style={[font.body, styles.flex]}>
                <Spans spans={block.spans} />
              </Text>
            </View>
          );
        }
        return (
          <Text key={i} style={font.body}>
            <Spans spans={block.spans} />
          </Text>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  bold: { fontFamily: fonts.bold },
  inlineCode: { fontFamily: fonts.mono, fontSize: 15, backgroundColor: colors.code },
  codeBlock: {
    fontFamily: fonts.mono,
    fontSize: 14,
    lineHeight: 21,
    color: colors.ink,
    backgroundColor: colors.code,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  bulletRow: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
});
