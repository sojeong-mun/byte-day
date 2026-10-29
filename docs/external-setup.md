# 구글 로그인·학습 알림 외부 설정

코드에는 들어 있지만 외부 콘솔에서 값을 만들어 넣어야 동작한다. 아래 값은 모두 `.env`·`.env.local`에만 넣고 커밋하지 않는다.

| 기능 | 필요한 것 | 넣는 곳 |
|---|---|---|
| 구글 로그인 | 웹 OAuth 클라이언트 ID | `apps/api/.env`의 `GOOGLE_CLIENT_IDS`, `apps/mobile/.env.local`의 `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` (같은 값) |
| 구글 로그인 | Android OAuth 클라이언트 (패키지명·SHA-1 등록) | Google Cloud 콘솔에만 등록 |
| 학습 알림 | `google-services.json` (Firebase) | `apps/mobile/google-services.json`, `apps/mobile/.env.local`의 `GOOGLE_SERVICES_JSON=./google-services.json` |
| 학습 알림 | EAS 프로젝트 ID | `apps/mobile/.env.local`의 `EAS_PROJECT_ID` |
| 학습 알림 | FCM V1 서비스 계정 키 | expo.dev 프로젝트의 Credentials에 업로드 (저장소·`.env`에 두지 않음) |
| 학습 알림 | 발송 켜기 | `apps/api/.env`의 `PUSH_REMINDERS_ENABLED=true` |

## 1. 구글 로그인 (Google Cloud 콘솔)

1. https://console.cloud.google.com 에서 프로젝트를 만들거나 고른다. Firebase를 쓸 거라면 같은 프로젝트를 쓰면 편하다.
2. **Google 인증 플랫폼(OAuth 동의 화면)** 을 구성한다. 앱 이름 `바이트데이`, 사용자 유형 외부, 테스트 중에는 테스트 사용자에 본인 계정을 추가한다.
3. **클라이언트 만들기 → 웹 애플리케이션**: 이름만 넣고 만든다. 나온 클라이언트 ID(`….apps.googleusercontent.com`)를 위 표의 두 곳에 넣는다.
4. **클라이언트 만들기 → Android**: 패키지 이름 `com.byteday.app`, SHA-1은 개발 빌드 서명 키의 값을 넣는다.

   ```bash
   keytool -list -v -keystore apps/mobile/android/app/debug.keystore -alias androiddebugkey -storepass android -keypass android
   ```

   `apps/mobile/android`는 `npm run android -w @byteday/mobile`을 한 번 실행하면 생긴다. 운영 배포 때는 Play 앱 서명 키의 SHA-1로 Android 클라이언트를 하나 더 만든다.
5. API 서버와 앱(Metro)을 다시 시작한다. 로그인 화면에 "구글로 시작하기" 버튼이 보이면 설정이 읽힌 것이다.

## 2. 학습 알림

1. **Firebase**: https://console.firebase.google.com 에서 위 Google Cloud 프로젝트를 추가하고, Android 앱(`com.byteday.app`)을 등록한 뒤 `google-services.json`을 받아 `apps/mobile/google-services.json`에 둔다. `apps/mobile/.env.local`에 `GOOGLE_SERVICES_JSON=./google-services.json`을 넣는다.
2. **EAS 프로젝트**: expo.dev 계정으로 로그인한 뒤 `apps/mobile`에서 실행한다. 만들어진 프로젝트 ID를 `EAS_PROJECT_ID`에 넣는다(`app.config.ts`가 `extra.eas.projectId`로 넘긴다).

   ```bash
   npx eas-cli@latest init
   ```

3. **FCM 키 업로드**: Firebase 콘솔 → 프로젝트 설정 → 서비스 계정 → 새 비공개 키 생성(JSON). expo.dev → 프로젝트 → Credentials → Android → FCM V1 service account key에 업로드한다. 이 파일은 업로드 후 로컬에서 지운다.
4. `apps/api/.env`에 `PUSH_REMINDERS_ENABLED=true`를 넣고 API를 다시 시작한다.
5. 네이티브 설정이 바뀌었으므로 앱을 다시 빌드한다: `npm run android -w @byteday/mobile`.

## 확인 순서

1. 구글 로그인 → 홈 화면 진입
2. 홈 → 학습 알림 → 시간 선택 → 알림 권한 허용
3. `npm run db:studio -w @byteday/api`에서 `push_tokens`에 행이 생겼는지 확인
4. 알림 시각을 지금 시각 바로 뒤로 정하고, 그날 레슨을 끝내지 않은 상태에서 1~2분 기다려 알림 수신 확인
