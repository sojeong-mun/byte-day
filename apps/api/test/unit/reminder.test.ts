import { describe, expect, it } from 'vitest';
import { reminderDueDate, reminderMessage } from '../../src/notification/reminder';

const seoul = { reminderTime: '21:00', timezone: 'Asia/Seoul', lastRemindedOn: null };
const at = (iso: string) => new Date(iso);

describe('reminderDueDate', () => {
  it('설정 시각부터 30분 안에만 보낼 차례다', () => {
    expect(reminderDueDate(seoul, at('2026-10-29T11:59:00Z'))).toBeNull();
    expect(reminderDueDate(seoul, at('2026-10-29T12:00:00Z'))).toEqual(at('2026-10-29T00:00:00Z'));
    expect(reminderDueDate(seoul, at('2026-10-29T12:29:59Z'))).toEqual(at('2026-10-29T00:00:00Z'));
    expect(reminderDueDate(seoul, at('2026-10-29T12:30:00Z'))).toBeNull();
  });

  it('사용자 타임존 기준 날짜를 돌려준다', () => {
    const newYork = { reminderTime: '23:50', timezone: 'America/New_York', lastRemindedOn: null };
    expect(reminderDueDate(newYork, at('2026-10-30T03:55:00Z'))).toEqual(at('2026-10-29T00:00:00Z'));
  });

  it('자정 직후 시각도 계산한다', () => {
    const midnight = { reminderTime: '00:00', timezone: 'Asia/Seoul', lastRemindedOn: null };
    expect(reminderDueDate(midnight, at('2026-10-28T15:10:00Z'))).toEqual(at('2026-10-29T00:00:00Z'));
  });

  it('오늘 이미 보냈으면 다시 보내지 않는다', () => {
    const sent = { ...seoul, lastRemindedOn: at('2026-10-29T00:00:00Z') };
    expect(reminderDueDate(sent, at('2026-10-29T12:05:00Z'))).toBeNull();
    const sentYesterday = { ...seoul, lastRemindedOn: at('2026-10-28T00:00:00Z') };
    expect(reminderDueDate(sentYesterday, at('2026-10-29T12:05:00Z'))).not.toBeNull();
  });
});

describe('reminderMessage', () => {
  it('업타임이 있으면 이어가자고 한다', () => {
    expect(reminderMessage(0)).toEqual({ title: '오늘의 1 Byte가 도착했어요', body: '5분이면 충분해요.' });
    expect(reminderMessage(12).body).toBe('업타임 12일째를 이어가 볼까요? 5분이면 충분해요.');
  });
});
