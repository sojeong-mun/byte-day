import { resolveApiUrl } from './config';

export function loadApiUrl(): { url: string; error: null } | { url: null; error: string } {
  try {
    return { url: resolveApiUrl(process.env.EXPO_PUBLIC_API_URL, __DEV__), error: null };
  } catch (error) {
    return { url: null, error: error instanceof Error ? error.message : 'API 주소 설정 오류' };
  }
}

// 운영 빌드에서는 환경 변수와 관계없이 개발용 로그인을 노출하지 않는다
export const DEV_LOGIN_ENABLED = __DEV__ && process.env.EXPO_PUBLIC_DEV_LOGIN === 'true';

export const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() || null;
