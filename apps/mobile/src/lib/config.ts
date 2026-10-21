const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '10.0.2.2']);
const PRIVATE_NETWORK = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/;

// 토큰이 평문으로 오가지 않도록 개발 중 로컬·사설망 주소가 아니면 https만 허용한다
export function resolveApiUrl(raw: string | undefined, isDev: boolean): string {
  if (!raw) throw new Error('EXPO_PUBLIC_API_URL이 설정되지 않았어요. apps/mobile/.env.local을 확인해 주세요.');

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error('EXPO_PUBLIC_API_URL 형식이 올바르지 않아요.');
  }

  const isLocal = LOCAL_HOSTS.has(url.hostname) || PRIVATE_NETWORK.test(url.hostname);
  const allowed = url.protocol === 'https:' || (isDev && url.protocol === 'http:' && isLocal);
  if (!allowed) throw new Error('API 주소는 https여야 해요. (개발 중 로컬·사설망 주소만 http 허용)');
  if (url.username || url.password) throw new Error('API 주소에 계정 정보를 넣을 수 없어요.');

  return url.origin + url.pathname.replace(/\/+$/, '');
}
