import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Env } from '../config/env';

const SEND_URL = 'https://exp.host/--/api/v2/push/send';
const MAX_PER_REQUEST = 100;

export interface ExpoPushMessage {
  to: string;
  title: string;
  body: string;
  channelId?: string;
  sound?: 'default';
}

export type ExpoPushTicket =
  | { status: 'ok'; id: string }
  | { status: 'error'; message: string; details?: { error?: string } };

@Injectable()
export class ExpoPushClient {
  constructor(private readonly config: ConfigService<Env, true>) {}

  // 응답 티켓은 보낸 메시지와 같은 순서로 돌려준다
  async send(messages: ExpoPushMessage[]): Promise<ExpoPushTicket[]> {
    const tickets: ExpoPushTicket[] = [];
    for (let i = 0; i < messages.length; i += MAX_PER_REQUEST) {
      tickets.push(...(await this.sendChunk(messages.slice(i, i + MAX_PER_REQUEST))));
    }
    return tickets;
  }

  private async sendChunk(messages: ExpoPushMessage[]): Promise<ExpoPushTicket[]> {
    const accessToken = this.config.get('EXPO_ACCESS_TOKEN', { infer: true });
    const response = await fetch(SEND_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
      },
      body: JSON.stringify(messages),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error(`Expo 푸시 발송 실패: HTTP ${response.status}`);
    const { data } = (await response.json()) as { data: ExpoPushTicket[] };
    return data;
  }
}
