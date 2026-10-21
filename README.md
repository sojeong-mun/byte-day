# 바이트데이 (ByteDay)

하루 한 번, 5분 안에 IT 지식(개발·데이터·AI·보안·인프라·클라우드)을 학습하는 앱.

## 구조

| 경로 | 내용 |
|---|---|
| `apps/mobile` | Expo (React Native) 앱 |
| `apps/api` | NestJS API + Prisma (PostgreSQL) |
| `packages/shared` | 앱·서버 공용 상수, 문제 유형별 zod 스키마, 채점, SRS 계산 |

## 요구 사항

- Node.js 22 이상, pnpm 10
- Docker Desktop (로컬 PostgreSQL)

## 시작하기

```bash
pnpm install
cp apps/api/.env.example apps/api/.env   # JWT_SECRET에 32자 이상 임의 문자열 입력
pnpm db:up
pnpm --filter @byteday/api db:migrate
pnpm --filter @byteday/shared build
pnpm --filter @byteday/api db:seed
pnpm --filter @byteday/api dev
```

- API: `http://localhost:3000/v1/health`
- API 문서(Swagger, 운영 환경 제외): `http://localhost:3000/docs`
- 앱: `pnpm --filter @byteday/mobile android`

## 자주 쓰는 명령

| 명령 | 설명 |
|---|---|
| `pnpm typecheck` | 전체 타입 검사 (테스트 코드 포함) |
| `pnpm test` | 단위 테스트 (shared·api, DB 불필요) |
| `pnpm --filter @byteday/api test:e2e` | API 통합 테스트. 로컬 DB 서버에 `byteday_test` DB를 만들어 마이그레이션·시드 후 실행 (개발 DB는 건드리지 않음) |
| `pnpm build` | 전체 빌드 |
| `pnpm --filter @byteday/api db:studio` | DB 데이터 확인(Prisma Studio) |
| `pnpm --filter @byteday/api db:seed` | 개발용 시드 (채널·트랙·샘플 레슨·진단 문제). 다시 실행해도 결과 동일, 운영 환경에서는 실행 차단 |
| `pnpm --filter @byteday/api db:verify` | DB 제약·관계 점검 (테스트 데이터는 끝나고 삭제) |
| `pnpm db:down` | 로컬 DB 중지 |

## API

모든 경로는 `/v1` 접두사. `health`, `auth/*`를 제외하면 `Authorization: Bearer <accessToken>` 필요.

| 메서드·경로 | 설명 |
|---|---|
| `POST /auth/dev-login` | 개발용 로그인. 이메일이 없으면 계정 생성. 운영 환경에서는 404 |
| `POST /auth/refresh` | 토큰 재발급. 사용한 리프레시 토큰은 폐기, 폐기된 토큰을 다시 쓰면 해당 사용자 토큰 전체 폐기 |
| `POST /auth/logout` | 리프레시 토큰 폐기 |
| `GET /categories` | 채널·레벨별 트랙·공개 레슨 수 |
| `GET·POST /categories/:id/placement` | 시스템 진단 문제 조회(정답 제외)·제출 → 레벨 결정·수강 등록 |
| `GET /enrollments`, `PUT /enrollments/:id/primary` | 수강 채널 목록, 대표 채널 변경 |
| `GET /today` | 대표 채널의 다음 레슨, 복습 대상 수, 통계 |
| `GET /lessons/:id`, `POST /lessons/:id/complete` | 레슨(정답 제외) 조회, 답안 제출 → 채점·Byte·업타임·디버그 노트 |
| `GET /reviews/due`, `GET /reviews`, `POST /reviews/:id/answer` | 오늘 복습(최대 5개), 디버그 노트 목록, 복습 제출 |
| `GET·PATCH /me` | 내 정보·통계, 이름·타임존·알림 시각 수정 |

## 설계 결정

- 여러 채널(분야)을 동시에 학습할 수 있지만, 오늘의 학습은 대표 채널(`users.primary_enrollment_id`) 1개에서만 출제
- 업타임(연속 학습)은 레슨 1개 이상 완료한 날만 인정
- 채점은 서버에서만 한다. 문제 조회 응답에는 정답·해설을 넣지 않고 제출 결과에만 포함
- 진단 레벨: 낮은 레벨부터 그 레벨 문제를 모두 맞힌 동안만 올라감. 진단 문제가 없는 채널은 자가 진단 레벨 사용 (기획값)
- Byte: 레슨 완료 1회 = 1 Byte. 같은 레슨을 같은 날 다시 완료하면 적립하지 않음
- 다음 레슨은 트랙 순서상 아직 완료하지 않은 첫 공개 레슨. 레슨 추가·보관이 바로 반영됨
- 틀린 문제는 다음 날 복습 대상으로 디버그 노트에 등록. 이미 있던 문제(패치 완료 포함)를 다시 틀리면 처음부터 복습
- 모든 날짜 계산은 서버 시간이 아니라 `users.timezone` 기준 `local_date`
- 문제 유형별 보기·정답은 `questions.payload`/`answer`(jsonb)에 저장하고 `@byteday/shared`의 `questionSchema`로 검증
- 테스트 러너는 vitest. NestJS DI용 데코레이터 메타데이터는 Vite 내장 oxc 변환으로 출력 (swc는 Windows 샌드박스에서 네이티브 바인딩 캐시 권한 오류로 미사용)
- Prisma CLI와 `@prisma/client`는 같은 버전(7.10.1)으로 맞춘다. npm `latest` 태그가 8.0 RC를 가리키고 있어 버전 없이 설치하면 불일치가 생김
