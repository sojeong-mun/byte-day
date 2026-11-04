import { describe, expect, it } from 'vitest';
import { describeError } from '../../src/common/describe-error';

function refused(address: string) {
  return Object.assign(new Error(`connect ECONNREFUSED ${address}:5432`), { code: 'ECONNREFUSED', address, port: 5432 });
}

describe('describeError', () => {
  it('message가 빈 DB 연결 거부 에러에 원인과 해결 방법을 보여 준다', () => {
    const error = Object.assign(new AggregateError([refused('::1'), refused('127.0.0.1')], ''), { code: 'ECONNREFUSED' });
    expect(describeError(error)).toBe('연결이 거부됐어요 (::1:5432). 로컬 DB라면 npm run db:up으로 켜 주세요.');
  });

  it('message가 있으면 그대로 보여 준다', () => {
    expect(describeError(new Error('콘텐츠 검증에 실패했어요.'))).toBe('콘텐츠 검증에 실패했어요.');
  });

  it('message가 비면 하위 에러나 이름으로 대신한다', () => {
    expect(describeError(new AggregateError([new Error('첫 번째'), new Error('두 번째')], ''))).toBe('첫 번째\n두 번째');
    expect(describeError(Object.assign(new Error(''), { code: 'EPIPE' }))).toBe('Error EPIPE');
  });

  it('Error가 아닌 값은 문자열로 바꾼다', () => {
    expect(describeError('실패')).toBe('실패');
  });
});
