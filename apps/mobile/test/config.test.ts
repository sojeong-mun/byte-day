import { describe, expect, it } from 'vitest';
import { resolveApiUrl } from '../src/lib/config';
import { assertId } from '../src/lib/api';

describe('resolveApiUrl', () => {
  it('https 주소는 항상 허용하고 끝의 /를 정리한다', () => {
    expect(resolveApiUrl('https://api.byteday.app/v1/', false)).toBe('https://api.byteday.app/v1');
  });

  it('개발 중에는 로컬·사설망 http만 허용한다', () => {
    expect(resolveApiUrl('http://10.0.2.2:3000/v1', true)).toBe('http://10.0.2.2:3000/v1');
    expect(resolveApiUrl('http://192.168.0.12:3000/v1', true)).toBe('http://192.168.0.12:3000/v1');
    expect(() => resolveApiUrl('http://api.byteday.app/v1', true)).toThrow(/https/);
  });

  it('운영 빌드에서는 http를 막는다', () => {
    expect(() => resolveApiUrl('http://10.0.2.2:3000/v1', false)).toThrow(/https/);
  });

  it('비어 있거나 형식이 틀리거나 계정 정보가 있으면 막는다', () => {
    expect(() => resolveApiUrl(undefined, true)).toThrow();
    expect(() => resolveApiUrl('not a url', true)).toThrow();
    expect(() => resolveApiUrl('https://user:pass@api.byteday.app', false)).toThrow(/계정/);
    expect(() => resolveApiUrl('javascript:alert(1)', true)).toThrow();
  });
});

describe('assertId', () => {
  it('UUID만 경로에 쓸 수 있다', () => {
    expect(assertId('0b8c7a5e-1f2d-4c3b-9a8e-7d6c5b4a3f21')).toBe('0b8c7a5e-1f2d-4c3b-9a8e-7d6c5b4a3f21');
    expect(() => assertId('../auth/logout')).toThrow();
    expect(() => assertId(['a'])).toThrow();
    expect(() => assertId(undefined)).toThrow();
  });
});
