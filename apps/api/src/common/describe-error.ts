type SystemError = Error & { code?: unknown; address?: unknown; port?: unknown };

function target(error: unknown): string | undefined {
  const { address, port } = (error ?? {}) as SystemError;
  return typeof address === 'string' ? `${address}${port ? `:${port}` : ''}` : undefined;
}

// 명령줄 스크립트용. DB 연결 거부 같은 일부 에러는 message가 비어 있어 원인을 직접 찾아 보여 준다
export function describeError(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  const inner = error instanceof AggregateError ? error.errors : [];

  if ((error as SystemError).code === 'ECONNREFUSED') {
    const where = target(error) ?? inner.map(target).find(Boolean);
    return `연결이 거부됐어요${where ? ` (${where})` : ''}. 로컬 DB라면 npm run db:up으로 켜 주세요.`;
  }
  if (error.message.trim()) return error.message.trim();
  if (inner.length) return inner.map(describeError).join('\n');
  return [error.name, (error as SystemError).code].filter(Boolean).join(' ');
}
