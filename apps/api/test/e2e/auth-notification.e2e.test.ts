import { INestApplication, UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';
import { GoogleIdentity, GoogleTokenVerifier } from '../../src/auth/google-token-verifier';
import { configureApp } from '../../src/bootstrap';
import { Clock } from '../../src/common/clock';
import { ExpoPushClient, ExpoPushMessage, ExpoPushTicket } from '../../src/notification/expo-push.client';
import { ReminderService } from '../../src/notification/reminder.service';
import { PrismaService } from '../../src/prisma/prisma.service';

const run = Date.now();
const googleEmail = `google-${run}@byteday.test`;
const linkedEmail = `linked-${run}@byteday.test`;

class FakeGoogleVerifier {
  enabled = true;
  identities = new Map<string, GoogleIdentity>();
  async verify(idToken: string) {
    const identity = this.identities.get(idToken);
    if (!identity) throw new UnauthorizedException();
    return identity;
  }
}

class FakeClock extends Clock {
  current = new Date('2026-10-29T12:05:00Z');
  now() {
    return this.current;
  }
}

class FakeExpoPush {
  sent: ExpoPushMessage[] = [];
  unregistered = new Set<string>();
  async send(messages: ExpoPushMessage[]): Promise<ExpoPushTicket[]> {
    this.sent.push(...messages);
    return messages.map((message) =>
      this.unregistered.has(message.to)
        ? { status: 'error', message: 'not registered', details: { error: 'DeviceNotRegistered' } }
        : { status: 'ok', id: 'ticket' },
    );
  }
}

describe('구글 로그인·학습 알림', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const google = new FakeGoogleVerifier();
  const clock = new FakeClock();
  const push = new FakeExpoPush();

  const api = () => request(app.getHttpServer());

  beforeAll(async () => {
    process.env.DATABASE_URL = inject('databaseUrl');
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET ??= 'e2e-only-secret-not-for-real-use-0123456789';
    process.env.AUTH_DEV_LOGIN_ENABLED = 'true';
    process.env.AUTH_RATE_LIMIT_PER_MINUTE = '30';

    const { AppModule } = await import('../../src/app.module');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(GoogleTokenVerifier)
      .useValue(google)
      .overrideProvider(Clock)
      .useValue(clock)
      .overrideProvider(ExpoPushClient)
      .useValue(push)
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma?.user.deleteMany({ where: { email: { in: [googleEmail, linkedEmail] } } });
    await app?.close();
  });

  describe('구글 로그인', () => {
    it('처음 로그인하면 계정을 만들고, 다시 로그인하면 같은 계정이다', async () => {
      google.identities.set('token-new', { sub: `sub-${run}`, email: googleEmail, name: '구글 사용자' });

      const first = await api().post('/v1/auth/google').send({ idToken: 'token-new', timezone: 'Asia/Seoul' }).expect(200);
      const me = await api().get('/v1/me').set('Authorization', `Bearer ${first.body.accessToken}`).expect(200);
      expect(me.body).toMatchObject({ email: googleEmail, displayName: '구글 사용자', timezone: 'Asia/Seoul' });

      const second = await api().post('/v1/auth/google').send({ idToken: 'token-new' }).expect(200);
      const again = await api().get('/v1/me').set('Authorization', `Bearer ${second.body.accessToken}`).expect(200);
      expect(again.body.id).toBe(me.body.id);
    });

    it('같은 이메일 계정이 있으면 연결하고, 다른 구글 계정은 막는다', async () => {
      const dev = await api().post('/v1/auth/dev-login').send({ email: linkedEmail }).expect(200);
      const devMe = await api().get('/v1/me').set('Authorization', `Bearer ${dev.body.accessToken}`).expect(200);

      google.identities.set('token-link', { sub: `link-${run}`, email: linkedEmail });
      const linked = await api().post('/v1/auth/google').send({ idToken: 'token-link' }).expect(200);
      const linkedMe = await api().get('/v1/me').set('Authorization', `Bearer ${linked.body.accessToken}`).expect(200);
      expect(linkedMe.body.id).toBe(devMe.body.id);

      google.identities.set('token-other', { sub: `other-${run}`, email: linkedEmail });
      await api().post('/v1/auth/google').send({ idToken: 'token-other' }).expect(409);
    });

    it('검증 실패·잘못된 요청은 거부한다', async () => {
      await api().post('/v1/auth/google').send({ idToken: 'forged' }).expect(401);
      await api().post('/v1/auth/google').send({}).expect(400);
    });
  });

  describe('푸시 토큰·학습 알림', () => {
    let accessToken = '';
    let userId = '';
    const token = `ExponentPushToken[e2e-${run}]`;
    const staleToken = `ExponentPushToken[stale-${run}]`;
    const auth = (req: request.Test) => req.set('Authorization', `Bearer ${accessToken}`);

    beforeAll(async () => {
      const login = await api().post('/v1/auth/google').send({ idToken: 'token-new' }).expect(200);
      accessToken = login.body.accessToken;
      userId = (await auth(api().get('/v1/me')).expect(200)).body.id;
      await prisma.user.update({ where: { id: userId }, data: { lastRemindedOn: null } });
    });

    it('토큰 등록은 로그인이 필요하고 형식을 검사한다', async () => {
      await api().put('/v1/push-tokens').send({ token, platform: 'ANDROID' }).expect(401);
      await auth(api().put('/v1/push-tokens')).send({ token: 'not-a-token', platform: 'ANDROID' }).expect(400);
      await auth(api().put('/v1/push-tokens')).send({ token, platform: 'ANDROID' }).expect(204);
      await auth(api().put('/v1/push-tokens')).send({ token: staleToken, platform: 'ANDROID' }).expect(204);
      expect(await prisma.pushToken.count({ where: { userId } })).toBe(2);
    });

    it('알림 시각이 없으면 보내지 않는다', async () => {
      expect(await app.get(ReminderService).sendDueReminders()).toBe(0);
    });

    it('알림 시각이 되면 한 번만 보내고, 등록이 풀린 기기 토큰은 지운다', async () => {
      await auth(api().patch('/v1/me')).send({ reminderTime: '21:00' }).expect(200);
      push.unregistered.add(staleToken);

      const reminders = app.get(ReminderService);
      expect(await reminders.sendDueReminders()).toBe(1);
      const mine = push.sent.filter((message) => message.to === token);
      expect(mine).toEqual([
        { to: token, title: '오늘의 1 Byte가 도착했어요', body: '5분이면 충분해요.', channelId: 'reminders', sound: 'default' },
      ]);
      expect(await prisma.pushToken.findUnique({ where: { token: staleToken } })).toBeNull();

      expect(await reminders.sendDueReminders()).toBe(0);
    });

    it('오늘 레슨을 끝냈으면 보내지 않는다', async () => {
      await prisma.user.update({ where: { id: userId }, data: { lastRemindedOn: null } });
      const localDate = new Date('2026-10-29T00:00:00Z');
      await prisma.dailyActivity.create({ data: { userId, localDate, lessonDone: true } });

      expect(await app.get(ReminderService).sendDueReminders()).toBe(0);
    });

    it('로그아웃하며 토큰을 지우면 내 토큰만 지워진다', async () => {
      await auth(api().delete('/v1/push-tokens')).send({ token }).expect(204);
      expect(await prisma.pushToken.findUnique({ where: { token } })).toBeNull();
    });
  });
});
