# 바이트데이 (ByteDay)

하루 한 번, 5분 안에 IT 지식(개발·데이터·AI·보안·인프라·클라우드)을 학습하는 앱.

## 구조

| 경로 | 내용 |
|---|---|
| `apps/mobile` | Expo (React Native) 앱 |
| `apps/api` | NestJS API + Prisma (PostgreSQL) |
| `packages/shared` | 앱·서버 공용 상수, 문제 유형별 zod 스키마, 채점, SRS 계산, API·콘텐츠 파일 타입 |
| `content` | 채널·레슨·진단 문제 원본(YAML). 작성·검수 방법은 [content/README.md](content/README.md) |

## 요구 사항

- Node.js 22 이상 (npm 10, Node에 포함)
- Docker Desktop (로컬 PostgreSQL)

## 시작하기

```bash
npm install
cp apps/api/.env.example apps/api/.env   # JWT_SECRET에 32자 이상 임의 문자열 입력
npm run db:up
npm run db:migrate -w @byteday/api
npm run build -w @byteday/shared
npm run prisma:generate -w @byteday/api
npm run db:seed -w @byteday/api
npx turbo run dev --filter=@byteday/api
```

- API: `http://localhost:3000/v1/health`
- API 문서(Swagger, 운영 환경 제외): `http://localhost:3000/docs`
- 앱: 개발 빌드(expo-dev-client)로 실행한다. 구글 로그인·푸시 알림이 네이티브 모듈이라 Expo Go에서는 동작하지 않는다
  1. `cp apps/mobile/.env.example apps/mobile/.env.local` (에뮬레이터 접속 주소는 `.env.example` 주석 참고)
  2. `npm run android -w @byteday/mobile`: 네이티브 빌드 후 에뮬레이터에 설치하고 Metro 실행. 첫 빌드는 오래 걸리고 이후엔 바뀐 부분만 빌드 (Android Studio·JDK 17 이상 필요)
  3. 앱이 이미 설치돼 있고 JS만 바꿨다면 `npm run dev -w @byteday/mobile` (Metro만 실행)
- 구글 로그인·학습 알림 외부 설정은 [docs/external-setup.md](docs/external-setup.md)

## 자주 쓰는 명령

- 패키지는 npm workspaces로 관리. 특정 패키지에 의존성 추가는 `npm install <패키지> -w @byteday/api`, 앱은 `npx expo install <패키지>`(apps/mobile에서)
- API의 `build`·`dev`·`typecheck`는 Prisma 클라이언트 생성(`prisma:generate`)을 turbo 의존 태스크로 먼저 실행한다. 패키지 스크립트를 직접 실행할 때는 `npm run prisma:generate -w @byteday/api`를 먼저 실행

| 명령 | 설명 |
|---|---|
| `npm run typecheck` | 전체 타입 검사 (테스트 코드 포함) |
| `npm test` | 단위 테스트 (shared·api·mobile, DB 불필요) |
| `npm run lint -w @byteday/mobile` | 앱 lint (eslint-config-expo) |
| `npm run test:e2e -w @byteday/api` | API 통합 테스트. 로컬 DB 서버에 `byteday_test` DB를 만들어 마이그레이션·시드 후 실행 (개발 DB는 건드리지 않음) |
| `npm run build` | 전체 빌드 |
| `npm run db:studio -w @byteday/api` | DB 데이터 확인(Prisma Studio) |
| `npm run db:seed -w @byteday/api` | `content/`를 개발 DB에 반영. 검수 대기(REVIEW) 레슨도 미리 보기로 공개. 다시 실행해도 결과 동일, 운영 환경에서는 실행 차단 |
| `npm run content -w @byteday/api -- validate` | 콘텐츠 파일 검증 (DB 불필요) |
| `npm run content -w @byteday/api -- import` | 콘텐츠를 DB에 반영. 공개(PUBLISHED)만 노출, `--preview`는 개발 DB 전용 |
| `npm run content -w @byteday/api -- publish <채널>/<레벨>/<slug> --by <검수자>` | 검수 끝난 레슨을 공개로 변경 |
| `npm run content:draft -w @byteday/api -- ...` | Claude로 레슨 초안(DRAFT) 생성. `ANTHROPIC_API_KEY` 또는 `ant auth login` 필요 |
| `npm run db:verify -w @byteday/api` | DB 제약·관계 점검 (테스트 데이터는 끝나고 삭제) |
| `npm run db:down` | 로컬 DB 중지 |

## API

모든 경로는 `/v1` 접두사. `health`, `auth/*`를 제외하면 `Authorization: Bearer <accessToken>` 필요.

| 메서드·경로 | 설명 |
|---|---|
| `POST /auth/google` | 구글 ID 토큰 검증 후 로그인. 계정이 없으면 생성, 같은 이메일 계정이 있으면 연결. `GOOGLE_CLIENT_IDS`가 비어 있으면 404 |
| `POST /auth/dev-login` | 개발용 로그인. 이메일이 없으면 계정 생성. 운영 환경에서는 404 |
| `POST /auth/refresh` | 토큰 재발급. 사용한 리프레시 토큰은 폐기, 폐기된 토큰을 다시 쓰면 해당 사용자 토큰 전체 폐기 |
| `POST /auth/logout` | 리프레시 토큰 폐기 |
| `GET /categories` | 채널·레벨별 트랙·공개 레슨 수 |
| `GET·POST /categories/:id/placement` | 시스템 진단 문제 조회(정답 제외)·제출 → 레벨 결정·수강 등록 |
| `GET /enrollments`, `PUT /enrollments/:id/primary` | 수강 채널 목록, 대표 채널 변경 |
| `GET /today` | 대표 채널의 다음 레슨, 복습 대상 수, 통계 |
| `GET /lessons/:id`, `POST /lessons/:id/complete` | 레슨(정답 제외) 조회, 답안 제출 → 채점·Byte·업타임·디버그 노트 |
| `GET /reviews/due`, `GET /reviews`, `POST /reviews/:id/answer` | 오늘 복습(최대 5개), 디버그 노트 목록(커서 페이지네이션, 기본 20·최대 50), 복습 제출 |
| `GET·PATCH /me` | 내 정보·통계, 이름·타임존·알림 시각 수정 |
| `PUT·DELETE /push-tokens` | 이 기기의 Expo 푸시 토큰 등록(다른 계정에 있던 토큰이면 옮김)·삭제(로그아웃 시) |

## 보안 기준

| 영역 | 적용 내용 |
|---|---|
| 인증 | 액세스 토큰 15분, 리프레시 토큰 교체·재사용 탐지, DB에는 해시만 저장 |
| 개발용 로그인 | `AUTH_DEV_LOGIN_ENABLED=true`일 때만 열림. 운영 환경에서 켜면 서버 시작 차단. 앱은 개발 빌드에서만 화면 노출 |
| 요청 제한 | IP당 분당 전체 120회·인증 API 10회(`@nestjs/throttler`, 메모리 저장소라 서버 1대 기준). 프록시 뒤에 배포하면 `trust proxy` 설정 필요 |
| 응답 | `helmet` 보안 헤더, 5xx 내부 정보 미노출, 답안 최대 50개 |
| 앱 토큰 저장 | `expo-secure-store`(Android Keystore 암호화)에만 저장. AsyncStorage·로그 기록 금지 |
| 앱 통신 | 운영 빌드는 https만 허용, http는 개발 중 로컬·사설망 주소만. 요청 15초 제한 |
| 앱 화면 | 딥링크 ID는 UUID만 통과, 레슨 설명은 링크·HTML을 해석하지 않는 자체 마크다운 렌더러, 로그아웃·세션 만료 시 캐시 삭제, Android 백업 끔 |
| 환경 변수 | `EXPO_PUBLIC_` 값은 앱에 평문 포함되므로 비밀 값 금지. 운영 비밀 값은 저장소에 커밋하지 않음 |

## 설계 결정

- 여러 채널(분야)을 동시에 학습할 수 있지만, 오늘의 학습은 대표 채널(`users.primary_enrollment_id`) 1개에서만 출제
- 업타임(연속 학습)은 레슨 1개 이상 완료한 날만 인정
- 구글 로그인은 구글이 인증한 이메일(`email_verified`)만 받는다. 같은 이메일 계정이 있으면 연결하고, 그 계정에 이미 다른 구글 계정이 연결돼 있으면 409
- 학습 알림: `PUSH_REMINDERS_ENABLED=true`인 서버가 1분마다 확인해, 사용자 타임존 기준 알림 시각부터 30분 안에 하루 한 번(`users.last_reminded_on`) Expo 푸시로 보낸다. 그날 레슨을 끝냈으면 보내지 않음. 메모리 타이머라 서버 1대에서만 켠다
- 채점은 서버에서만 한다. 문제 조회 응답에는 정답·해설을 넣지 않고 제출 결과에만 포함
- 진단 레벨: 낮은 레벨부터 그 레벨 문제를 모두 맞힌 동안만 올라가되, 자가 진단보다 한 단계 위까지만 올림(문제 수가 적어 찍어서 맞힌 경우 대비). 진단 문제가 없는 채널은 자가 진단 레벨 사용
- Byte: 레슨을 처음 완료할 때만 1 Byte. 이미 완료한 레슨을 다시 완료하면 Byte는 없지만 학습한 날로 인정해 업타임은 이어짐
- 다음 레슨은 트랙 순서상 아직 완료하지 않은 첫 공개 레슨. 레슨 추가·보관이 바로 반영됨
- 틀린 문제는 다음 날 복습 대상으로 디버그 노트에 등록. 이미 있던 문제(패치 완료 포함)를 다시 틀리면 처음부터 복습
- 모든 날짜 계산은 서버 시간이 아니라 `users.timezone` 기준 `local_date`
- 문제 유형별 보기·정답은 `questions.payload`/`answer`(jsonb)에 저장하고 `@byteday/shared`의 `questionSchema`로 검증
- 콘텐츠는 `content/` YAML이 원본. 레슨·문제는 slug·key로 DB와 이어지고, 파일에서 빠지면 지우지 않고 보관(ARCHIVED·archived_at)해 학습 기록을 지킴. 내용이 바뀌면 레슨 version 증가
- 공개는 사람 검수(review 검수자·검수일)를 거친 레슨만. LLM 초안도 같은 규칙
- 테스트 러너는 vitest. NestJS DI용 데코레이터 메타데이터는 Vite 내장 oxc 변환으로 출력 (swc는 Windows 샌드박스에서 네이티브 바인딩 캐시 권한 오류로 미사용)
- 루트 `overrides`로 React를 19.3.0 하나로 고정. Prisma Studio가 끌어오는 19.3.1과 앱의 19.3.0이 함께 설치되면 런타임에 React가 2개 로드됨
- Prisma CLI와 `@prisma/client`는 같은 버전(7.10.1)으로 맞춘다. npm `latest` 태그가 8.0 RC를 가리키고 있어 버전 없이 설치하면 불일치가 생김
