import { getByteTier } from '@byteday/shared';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

// TODO: Expo Router 도입 후 홈 화면으로 교체 (모노레포 연결 확인용 임시 화면)
export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>바이트데이</Text>
      <Text style={styles.body}>오늘의 1 Byte가 도착했어요. 5분이면 충분해요</Text>
      <Text style={styles.caption}>현재 등급: {getByteTier(0)}</Text>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#4F5BFF',
  },
  body: {
    fontSize: 16,
    color: '#0F1222',
    textAlign: 'center',
  },
  caption: {
    fontSize: 14,
    color: '#6B7085',
  },
});
