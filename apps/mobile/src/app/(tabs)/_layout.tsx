import { Tabs } from 'expo-router';
import { Icon, type IconName } from '../../components/ui';
import { colors, fonts } from '../../theme';

// 탭바가 넘겨주는 색은 위에서 정한 tint 문자열이다
function tabIcon(name: IconName) {
  return function TabIcon({ color }: { color: unknown }) {
    return <Icon name={name} size={24} color={color as string} />;
  };
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 12 },
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: '오늘', tabBarIcon: tabIcon('home-outline') }} />
      <Tabs.Screen name="debug-note" options={{ title: '디버그 노트', tabBarIcon: tabIcon('bug-outline') }} />
      <Tabs.Screen name="channels" options={{ title: '채널', tabBarIcon: tabIcon('grid-outline') }} />
      <Tabs.Screen name="me" options={{ title: '내 정보', tabBarIcon: tabIcon('person-outline') }} />
    </Tabs>
  );
}
