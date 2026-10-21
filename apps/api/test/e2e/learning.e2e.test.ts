import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';
import { configureApp } from '../../src/bootstrap';
import { Clock } from '../../src/common/clock';
import { PrismaService } from '../../src/prisma/prisma.service';

class FakeClock extends Clock {
  current = new Date('2026-10-21T01:00:00Z');
  now() {
    return this.current;
  }
  advanceDays(days: number) {
    this.current = new Date(this.current.getTime() + days * 24 * 60 * 60 * 1000);
  }
}

const email = `e2e-${Date.now()}@byteday.test`;
const AUTH_RATE_LIMIT = 30;

describe('학습 코어 API', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const clock = new FakeClock();
  let accessToken = '';
  let refreshToken = '';

  const api = () => request(app.getHttpServer());
  const auth = (req: request.Test) => req.set('Authorization', `Bearer ${accessToken}`);
  const correctAnswersOf = async (questionIds: string[]) => {
    const questions = await prisma.question.findMany({ where: { id: { in: questionIds } } });
    return questionIds.map((id) => ({ questionId: id, answer: questions.find((q) => q.id === id)!.answer }));
  };

  beforeAll(async () => {
    process.env.DATABASE_URL = inject('databaseUrl');
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET ??= 'e2e-only-secret-not-for-real-use-0123456789';
    process.env.AUTH_DEV_LOGIN_ENABLED = 'true';
    process.env.AUTH_RATE_LIMIT_PER_MINUTE = String(AUTH_RATE_LIMIT);

    const { AppModule } = await import('../../src/app.module');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Clock)
      .useValue(clock)
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma?.user.deleteMany({ where: { email } });
    await app?.close();
  });

  describe('인증', () => {
    it('헬스체크는 공개, 나머지는 토큰 필요', async () => {
      await api().get('/v1/health').expect(200);
      await api().get('/v1/me').expect(401);
      await api().get('/v1/me').set('Authorization', 'Bearer invalid').expect(401);
    });

    it('개발용 로그인으로 계정을 만들고 토큰을 받는다', async () => {
      const res = await api().post('/v1/auth/dev-login').send({ email, displayName: '테스터', timezone: 'Asia/Seoul' }).expect(200);
      expect(res.body).toMatchObject({ accessToken: expect.any(String), refreshToken: expect.any(String), expiresIn: 900 });
      ({ accessToken, refreshToken } = res.body);

      const me = await auth(api().get('/v1/me')).expect(200);
      expect(me.body).toMatchObject({ email, displayName: '테스터', timezone: 'Asia/Seoul', stats: { totalBytes: 0, tier: 'Bit' } });
    });

    it('잘못된 요청 값은 400', async () => {
      await api().post('/v1/auth/dev-login').send({ email: 'not-email' }).expect(400);
      await api().post('/v1/auth/dev-login').send({ email, timezone: 'Mars/Olympus' }).expect(400);
    });

    it('리프레시 토큰은 한 번만 쓸 수 있고, 재사용하면 모든 토큰을 폐기한다', async () => {
      const rotated = await api().post('/v1/auth/refresh').send({ refreshToken }).expect(200);
      await api().post('/v1/auth/refresh').send({ refreshToken }).expect(401);
      await api().post('/v1/auth/refresh').send({ refreshToken: rotated.body.refreshToken }).expect(401);

      const login = await api().post('/v1/auth/dev-login').send({ email }).expect(200);
      ({ accessToken, refreshToken } = login.body);
      await api().post('/v1/auth/logout').send({ refreshToken }).expect(204);
      await api().post('/v1/auth/refresh').send({ refreshToken }).expect(401);
    });
  });

  describe('학습 흐름', () => {
    let devCategoryId = '';
    let lessonIds: string[] = [];
    let firstLessonQuestionIds: string[] = [];

    it('채널 목록에 트랙별 공개 레슨 수가 있다', async () => {
      const res = await auth(api().get('/v1/categories')).expect(200);
      const dev = res.body.find((category: { slug: string }) => category.slug === 'dev');
      expect(dev.tracks.find((track: { level: string }) => track.level === 'BEGINNER').lessonCount).toBe(3);
      devCategoryId = dev.id;

      const lessons = await prisma.lesson.findMany({
        where: { status: 'PUBLISHED', unit: { track: { categoryId: devCategoryId, level: 'BEGINNER' } } },
        orderBy: [{ unit: { sortOrder: 'asc' } }, { sortOrder: 'asc' }],
      });
      lessonIds = lessons.map((lesson) => lesson.id);
    });

    it('수강 전에는 오늘의 학습이 없다', async () => {
      const res = await auth(api().get('/v1/today')).expect(200);
      expect(res.body).toMatchObject({ status: 'NO_ENROLLMENT', lesson: null });
    });

    it('진단 문제에는 정답이 없고, 진단 결과로 수강 등록·대표 채널 지정', async () => {
      const placement = await auth(api().get(`/v1/categories/${devCategoryId}/placement`)).expect(200);
      expect(placement.body.questions.length).toBeGreaterThan(0);
      for (const question of placement.body.questions) {
        expect(question).not.toHaveProperty('answer');
        expect(question).not.toHaveProperty('explanation');
      }

      const ids: string[] = placement.body.questions.map((q: { id: string }) => q.id);
      await auth(api().post(`/v1/categories/${devCategoryId}/placement`))
        .send({ selfReportedLevel: 'BEGINNER', answers: [{ questionId: ids[0], answer: {} }] })
        .expect(400);

      const answers = ids.map((questionId) => ({ questionId, answer: {} }));
      const res = await auth(api().post(`/v1/categories/${devCategoryId}/placement`))
        .send({ selfReportedLevel: 'ELEMENTARY', answers })
        .expect(200);
      expect(res.body).toMatchObject({ placedLevel: 'BEGINNER', score: 0, total: ids.length });
      expect(res.body.results[0]).toHaveProperty('correctAnswer');

      const enrollments = await auth(api().get('/v1/enrollments')).expect(200);
      expect(enrollments.body).toHaveLength(1);
      expect(enrollments.body[0]).toMatchObject({ isPrimary: true, placedLevel: 'BEGINNER', selfReportedLevel: 'ELEMENTARY' });
    });

    it('오늘의 학습은 트랙 첫 레슨, 레슨 조회에 정답이 없다', async () => {
      const today = await auth(api().get('/v1/today')).expect(200);
      expect(today.body).toMatchObject({ status: 'READY', localDate: '2026-10-21', lesson: { id: lessonIds[0] } });

      const lesson = await auth(api().get(`/v1/lessons/${lessonIds[0]}`)).expect(200);
      expect(lesson.body.keywords.length).toBeGreaterThan(0);
      for (const question of lesson.body.questions) expect(question).not.toHaveProperty('answer');
      firstLessonQuestionIds = lesson.body.questions.map((q: { id: string }) => q.id);
    });

    it('레슨 완료: 1 Byte 적립, 업타임 1일, 틀린 문제는 내일 복습 대상', async () => {
      const answers = await correctAnswersOf(firstLessonQuestionIds);
      answers[0] = { questionId: answers[0].questionId, answer: {} };

      const res = await auth(api().post(`/v1/lessons/${lessonIds[0]}/complete`)).send({ answers }).expect(200);
      expect(res.body).toMatchObject({
        score: answers.length - 1,
        bytesEarned: 1,
        tierUp: true,
        stats: { totalBytes: 1, tier: 'Byte', currentUptime: 1, lessonDoneToday: true },
        nextLesson: { id: lessonIds[1] },
      });
      expect(res.body.results[0]).toMatchObject({ correct: false, correctAnswer: expect.anything() });

      const review = await prisma.reviewItem.findFirstOrThrow({ where: { user: { email }, questionId: answers[0].questionId } });
      expect(review.dueDate.toISOString().slice(0, 10)).toBe('2026-10-22');

      const due = await auth(api().get('/v1/reviews/due')).expect(200);
      expect(due.body.dueCount).toBe(0);
    });

    it('같은 레슨을 같은 날 다시 완료하면 Byte를 주지 않는다', async () => {
      const answers = await correctAnswersOf(firstLessonQuestionIds);
      const res = await auth(api().post(`/v1/lessons/${lessonIds[0]}/complete`)).send({ answers }).expect(200);
      expect(res.body).toMatchObject({ bytesEarned: 0, stats: { totalBytes: 1 } });
    });

    it('기한 전인 복습은 제출할 수 없다', async () => {
      const [item] = (await auth(api().get('/v1/reviews?status=ACTIVE')).expect(200)).body.items;
      await auth(api().post(`/v1/reviews/${item.id}/answer`)).send({ answer: {} }).expect(409);
    });

    it('다음 날: 복습 정답 처리, 두 번째 레슨으로 업타임 2일', async () => {
      clock.advanceDays(1);
      const due = await auth(api().get('/v1/reviews/due')).expect(200);
      expect(due.body.dueCount).toBe(1);
      expect(due.body.items[0].question).not.toHaveProperty('answer');

      const [{ answer }] = await correctAnswersOf([due.body.items[0].question.id]);
      const reviewed = await auth(api().post(`/v1/reviews/${due.body.items[0].id}/answer`)).send({ answer }).expect(200);
      expect(reviewed.body).toMatchObject({ correct: true, patched: false, nextDueDate: '2026-10-23' });
      await auth(api().post(`/v1/reviews/${due.body.items[0].id}/answer`)).send({ answer }).expect(409);

      const today = await auth(api().get('/v1/today')).expect(200);
      expect(today.body).toMatchObject({ lesson: { id: lessonIds[1] }, stats: { currentUptime: 1, uptimeAtRisk: true } });

      const redo = await auth(api().post(`/v1/lessons/${lessonIds[0]}/complete`))
        .send({ answers: await correctAnswersOf(firstLessonQuestionIds) })
        .expect(200);
      expect(redo.body).toMatchObject({ bytesEarned: 0, stats: { totalBytes: 1, currentUptime: 2 } });

      const lesson = await auth(api().get(`/v1/lessons/${lessonIds[1]}`)).expect(200);
      const answers = await correctAnswersOf(lesson.body.questions.map((q: { id: string }) => q.id));
      const res = await auth(api().post(`/v1/lessons/${lessonIds[1]}/complete`)).send({ answers }).expect(200);
      expect(res.body).toMatchObject({ bytesEarned: 1, stats: { totalBytes: 2, currentUptime: 2, longestUptime: 2 } });
    });

    it('복습 3회 연속 정답이면 패치 완료', async () => {
      const item = await prisma.reviewItem.findFirstOrThrow({ where: { user: { email } } });
      const [{ answer }] = await correctAnswersOf([item.questionId]);

      clock.advanceDays(1);
      const second = await auth(api().post(`/v1/reviews/${item.id}/answer`)).send({ answer }).expect(200);
      expect(second.body).toMatchObject({ patched: false, nextDueDate: '2026-10-26' });

      clock.advanceDays(3);
      const third = await auth(api().post(`/v1/reviews/${item.id}/answer`)).send({ answer }).expect(200);
      expect(third.body).toMatchObject({ patched: true, nextDueDate: null });

      const patched = await auth(api().get('/v1/reviews?status=PATCHED')).expect(200);
      expect(patched.body).toMatchObject({ items: [{ id: item.id }], nextCursor: null });
    });

    it('학습을 거르면 업타임이 끊기고, 다시 1일부터 센다', async () => {
      const me = await auth(api().get('/v1/me')).expect(200);
      expect(me.body.stats).toMatchObject({ currentUptime: 0, longestUptime: 2, uptimeAtRisk: false });

      const lesson = await auth(api().get(`/v1/lessons/${lessonIds[2]}`)).expect(200);
      const answers = await correctAnswersOf(lesson.body.questions.map((q: { id: string }) => q.id));
      const res = await auth(api().post(`/v1/lessons/${lessonIds[2]}/complete`)).send({ answers }).expect(200);
      expect(res.body).toMatchObject({ nextLesson: null, stats: { totalBytes: 3, currentUptime: 1, longestUptime: 2 } });

      const today = await auth(api().get('/v1/today')).expect(200);
      expect(today.body).toMatchObject({ status: 'TRACK_COMPLETED', lesson: null });
    });

    it('수강하지 않은 채널의 레슨은 완료할 수 없다', async () => {
      const other = await prisma.user.create({ data: { email: `other-${email}` } });
      try {
        const login = await api().post('/v1/auth/dev-login').send({ email: other.email }).expect(200);
        await api()
          .post(`/v1/lessons/${lessonIds[0]}/complete`)
          .set('Authorization', `Bearer ${login.body.accessToken}`)
          .send({ answers: await correctAnswersOf(firstLessonQuestionIds) })
          .expect(403);
      } finally {
        await prisma.user.delete({ where: { id: other.id } });
      }
    });

    it('디버그 노트 목록은 커서로 나눠 받고, 다른 사용자 항목은 섞이지 않는다', async () => {
      const user = await prisma.user.findUniqueOrThrow({ where: { email } });
      const questions = await prisma.question.findMany({ where: { lessonId: { in: lessonIds } }, take: 5 });
      await prisma.reviewItem.createMany({
        data: questions.map((q) => ({ userId: user.id, questionId: q.id, dueDate: new Date('2026-10-30T00:00:00Z') })),
        skipDuplicates: true,
      });
      const total = await prisma.reviewItem.count({ where: { userId: user.id, status: 'ACTIVE' } });

      const seen: string[] = [];
      let cursor: string | null = null;
      do {
        const res: request.Response = await auth(api().get(`/v1/reviews?status=ACTIVE&limit=2${cursor ? `&cursor=${cursor}` : ''}`)).expect(200);
        expect(res.body.items.length).toBeLessThanOrEqual(2);
        seen.push(...res.body.items.map((item: { id: string }) => item.id));
        cursor = res.body.nextCursor;
      } while (cursor);
      expect(new Set(seen).size).toBe(total);

      await auth(api().get('/v1/reviews?limit=51')).expect(400);
      await auth(api().get('/v1/reviews?cursor=not-uuid')).expect(400);
    });

    it('내 정보 수정', async () => {
      const res = await auth(api().patch('/v1/me')).send({ reminderTime: '21:30' }).expect(200);
      expect(res.body.reminderTime).toBe('21:30');
      await auth(api().patch('/v1/me')).send({ reminderTime: '25:00' }).expect(400);
    });
  });

  describe('보안', () => {
    it('보안 헤더를 붙이고 서버 정보를 숨긴다', async () => {
      const res = await api().get('/v1/health').expect(200);
      expect(res.headers['x-powered-by']).toBeUndefined();
      expect(res.headers['x-content-type-options']).toBe('nosniff');
    });

    it('답안 개수가 너무 많으면 거부한다', async () => {
      const answers = Array.from({ length: 51 }, () => ({ questionId: '00000000-0000-4000-8000-000000000000', answer: {} }));
      const lessonId = (await prisma.lesson.findFirstOrThrow()).id;
      await auth(api().post(`/v1/lessons/${lessonId}/complete`)).send({ answers }).expect(400);
    });

    it('응답에 내부 오류 정보를 노출하지 않는다', async () => {
      const res = await auth(api().get('/v1/lessons/not-a-uuid')).expect(400);
      expect(JSON.stringify(res.body)).not.toMatch(/prisma|stack|at \w+ \(/i);
    });

    // 인증 요청 한도를 소진하므로 마지막에 둔다
    it('인증 요청은 분당 한도를 넘으면 429', async () => {
      let status = 0;
      for (let i = 0; i <= AUTH_RATE_LIMIT && status !== 429; i++) {
        status = (await api().post('/v1/auth/refresh').send({ refreshToken: 'invalid' })).status;
      }
      expect(status).toBe(429);
      await auth(api().get('/v1/me')).expect(200);
    });
  });
});
