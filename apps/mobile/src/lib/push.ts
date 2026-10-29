import Constants from 'expo-constants';
import {
  AndroidImportance,
  getExpoPushTokenAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
} from 'expo-notifications';
import { Platform } from 'react-native';

// 서버가 학습 알림을 보낼 때 쓰는 채널 ID와 같아야 한다
const REMINDER_CHANNEL_ID = 'reminders';

export type PushSetupResult =
  | { status: 'granted'; token: string; platform: 'ANDROID' | 'IOS' }
  | { status: 'denied' }
  | { status: 'unavailable'; message: string };

const projectId = (): string | undefined => Constants.expoConfig?.extra?.eas?.projectId;

export async function enablePushNotifications(): Promise<PushSetupResult> {
  // Android 13 이상은 채널이 있어야 권한 요청 창이 뜬다
  if (Platform.OS === 'android') {
    await setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
      name: '학습 알림',
      importance: AndroidImportance.DEFAULT,
    });
  }

  let permission = await getPermissionsAsync();
  if (!permission.granted && permission.canAskAgain) permission = await requestPermissionsAsync();
  if (!permission.granted) return { status: 'denied' };

  const id = projectId();
  if (!id) return { status: 'unavailable', message: '알림 설정이 아직 끝나지 않았어요. (EAS_PROJECT_ID 없음)' };
  try {
    const { data } = await getExpoPushTokenAsync({ projectId: id });
    return { status: 'granted', token: data, platform: Platform.OS === 'ios' ? 'IOS' : 'ANDROID' };
  } catch {
    return { status: 'unavailable', message: '알림 서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.' };
  }
}

// 로그아웃 때 서버에서 지울 이 기기의 토큰. 권한이 없거나 설정 전이면 null
export async function currentPushToken(): Promise<string | null> {
  const id = projectId();
  if (!id || !(await getPermissionsAsync()).granted) return null;
  try {
    return (await getExpoPushTokenAsync({ projectId: id })).data;
  } catch {
    return null;
  }
}
