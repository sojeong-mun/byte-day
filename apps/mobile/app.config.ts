import type { ConfigContext, ExpoConfig } from 'expo/config';

// FCM 설정 파일(google-services.json)은 Firebase 콘솔에서 받아 두고 경로만 환경 변수로 넘긴다(커밋하지 않음)
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: config.name ?? '바이트데이',
  slug: config.slug ?? 'byteday',
  android: {
    ...config.android,
    ...(process.env.GOOGLE_SERVICES_JSON && { googleServicesFile: process.env.GOOGLE_SERVICES_JSON }),
  },
  extra: {
    ...config.extra,
    eas: { ...config.extra?.eas, projectId: process.env.EAS_PROJECT_ID || undefined },
  },
});
