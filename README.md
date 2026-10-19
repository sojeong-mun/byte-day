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
cp apps/api/.env.example apps/api/.env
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
| `pnpm typecheck` | 전체 타입 검사 |
| `pnpm build` | 전체 빌드 |
| `pnpm --filter @byteday/api db:studio` | DB 데이터 확인(Prisma Studio) |
| `pnpm --filter @byteday/api db:seed` | 개발용 시드 (채널·트랙·샘플 레슨·진단 문제). 다시 실행해도 결과 동일, 운영 환경에서는 실행 차단 |
| `pnpm --filter @byteday/api db:verify` | DB 제약·관계 점검 (테스트 데이터는 끝나고 삭제) |
| `pnpm db:down` | 로컬 DB 중지 |

## 설계 결정

- 여러 채널(분야)을 동시에 학습할 수 있지만, 오늘의 학습은 대표 채널(`users.primary_enrollment_id`) 1개에서만 출제
- 업타임(연속 학습)은 레슨 1개 이상 완료한 날만 인정
- 모든 날짜 계산은 서버 시간이 아니라 `users.timezone` 기준 `local_date`
- 문제 유형별 보기·정답은 `questions.payload`/`answer`(jsonb)에 저장하고 `@byteday/shared`의 `questionSchema`로 검증
- Prisma CLI와 `@prisma/client`는 같은 버전(7.10.1)으로 맞춘다. npm `latest` 태그가 8.0 RC를 가리키고 있어 버전 없이 설치하면 불일치가 생김
