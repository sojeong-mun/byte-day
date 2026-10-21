import type { TokenPair } from '@byteday/shared';
import * as SecureStore from 'expo-secure-store';
import type { TokenStore } from './api-client';

const KEY = 'byteday.session';
const OPTIONS: SecureStore.SecureStoreOptions = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

// 토큰은 AsyncStorage가 아니라 OS 보안 저장소(Android Keystore 암호화)에만 둔다
export const secureTokenStore: TokenStore = {
  async load() {
    const raw = await SecureStore.getItemAsync(KEY, OPTIONS);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as Partial<TokenPair>;
      if (typeof parsed.accessToken === 'string' && typeof parsed.refreshToken === 'string') return parsed as TokenPair;
    } catch {
      // 손상된 값은 아래에서 지우고 다시 로그인하게 한다
    }
    await SecureStore.deleteItemAsync(KEY, OPTIONS);
    return null;
  },
  save: (tokens) => SecureStore.setItemAsync(KEY, JSON.stringify(tokens), OPTIONS),
  clear: () => SecureStore.deleteItemAsync(KEY, OPTIONS),
};
