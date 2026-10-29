import { GoogleSignin, isErrorWithCode, isSuccessResponse, statusCodes } from '@react-native-google-signin/google-signin';
import { ApiError } from './api-client';
import { GOOGLE_WEB_CLIENT_ID } from './env';

let configured = false;

function configure() {
  if (configured || !GOOGLE_WEB_CLIENT_ID) return;
  // 서버가 aud로 검증하는 ID 토큰은 웹 클라이언트 ID로 발급받아야 한다
  GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID });
  configured = true;
}

// 사용자가 취소하면 null
export async function requestGoogleIdToken(): Promise<string | null> {
  configure();
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) return null;
    if (!response.data.idToken) throw new ApiError(0, '구글 계정 정보를 받지 못했어요. 다시 시도해 주세요.');
    return response.data.idToken;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (isErrorWithCode(error)) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED || error.code === statusCodes.IN_PROGRESS) return null;
      if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        throw new ApiError(0, 'Google Play 서비스를 업데이트한 뒤 다시 시도해 주세요.');
      }
    }
    throw new ApiError(0, '구글 로그인에 실패했어요. 잠시 후 다시 시도해 주세요.');
  }
}

// 다음 로그인 때 계정을 다시 고를 수 있도록 기기의 구글 로그인 상태도 지운다
export async function signOutGoogle(): Promise<void> {
  if (!GOOGLE_WEB_CLIENT_ID) return;
  configure();
  await GoogleSignin.signOut().catch(() => undefined);
}
