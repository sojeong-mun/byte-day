import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { Body, Button, Caption, ErrorState, Loading, Notice, Screen } from '../components/ui';
import { enablePushNotifications } from '../lib/push';
import { errorMessage, queryKeys } from '../lib/query';
import { useApi } from '../lib/session';
import { spacing } from '../theme';

const TIMES = ['07:00', '08:00', '12:00', '18:00', '21:00', '22:00'] as const;

type Problem = { kind: 'denied' } | { kind: 'unavailable'; message: string } | null;

export default function ReminderScreen() {
  const api = useApi();
  const queryClient = useQueryClient();
  const me = useQuery({ queryKey: queryKeys.me, queryFn: api.me });
  const [problem, setProblem] = useState<Problem>(null);

  const save = useMutation({
    mutationFn: async (reminderTime: string | null) => {
      setProblem(null);
      if (reminderTime) {
        const push = await enablePushNotifications();
        if (push.status === 'denied') return setProblem({ kind: 'denied' });
        if (push.status === 'unavailable') return setProblem({ kind: 'unavailable', message: push.message });
        await api.registerPushToken({ token: push.token, platform: push.platform });
      }
      queryClient.setQueryData(queryKeys.me, await api.updateMe({ reminderTime }));
    },
  });

  if (me.isPending) return <Loading />;
  if (me.isError) return <ErrorState message={errorMessage(me.error)} onRetry={() => void me.refetch()} />;

  const current = me.data.reminderTime;
  return (
    <Screen>
      <View style={styles.section}>
        <Body>{current ? `매일 ${current}에 알려 드려요.` : '알림이 꺼져 있어요.'}</Body>
        <Caption>그날 레슨을 끝냈다면 알림을 보내지 않아요.</Caption>
      </View>

      {problem?.kind === 'denied' && (
        <View style={styles.section}>
          <Notice tone="warning">알림 권한이 꺼져 있어요. 설정에서 알림을 허용해 주세요.</Notice>
          <Button label="설정 열기" variant="secondary" onPress={() => void Linking.openSettings()} />
        </View>
      )}
      {problem?.kind === 'unavailable' && <Notice tone="danger">{problem.message}</Notice>}
      {save.isError && <Notice tone="danger">{errorMessage(save.error)}</Notice>}

      <View style={styles.times}>
        {TIMES.map((time) => (
          <View key={time} style={styles.time}>
            <Button
              label={time}
              variant={time === current ? 'primary' : 'secondary'}
              selected={time === current}
              disabled={save.isPending}
              onPress={() => save.mutate(time)}
            />
          </View>
        ))}
      </View>
      {current && (
        <Button label="알림 끄기" variant="ghost" loading={save.isPending} onPress={() => save.mutate(null)} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  time: { flexBasis: '30%', flexGrow: 1 },
});
