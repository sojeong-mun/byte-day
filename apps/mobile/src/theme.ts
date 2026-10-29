import type { TextStyle } from 'react-native';

// 플로피 마스코트 색은 대비 검증 대상이 아니라서, 글자·버튼용 색은 흰 배경 대비 4.5:1 이상으로 따로 정한다
export const colors = {
  background: '#F5F8F6',
  surface: '#FFFFFF',
  ink: '#02201E',
  muted: '#4A5A58',
  border: '#D5E0DC',
  primary: '#1F6F69',
  primaryPress: '#155A55',
  primarySoft: '#E2F1EC',
  onPrimary: '#FFFFFF',
  success: '#1E6B35',
  successSoft: '#E4F4E8',
  danger: '#A3261A',
  dangerSoft: '#FBE9E7',
  warning: '#8A5300',
  warningSoft: '#FFF3DC',
  code: '#F0F3F2',
  byteGreen: '#9AD39B',
  scrim: 'rgba(2, 32, 30, 0.32)',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

export const radius = { badge: 8, md: 12, option: 14, lg: 16, sheet: 24, pill: 999 } as const;

// 지금 할 일(주요 버튼·카드)만 잉크 테두리와 아래로 떨어지는 하드 섀도를 쓴다
export const hardShadow = { boxShadow: `0px 4px 0px ${colors.ink}` } as const;

// Android는 fontWeight로 굵기를 고르지 못해 굵기별 폰트 파일 이름을 직접 쓴다
export const fonts = {
  regular: 'IBMPlexSansKR_400Regular',
  semibold: 'IBMPlexSansKR_600SemiBold',
  bold: 'IBMPlexSansKR_700Bold',
  // 숫자·영문 게임 용어 전용. 한글 글리프가 없다
  pixel: 'PixelifySans_700Bold',
  mono: 'JetBrainsMono_700Bold',
} as const;

const text = (fontFamily: string, fontSize: number, lineHeight: number, color: string = colors.ink): TextStyle => ({
  fontFamily,
  fontSize,
  lineHeight,
  color,
});

export const font = {
  display: text(fonts.bold, 24, 32),
  question: text(fonts.bold, 21, 31),
  title: text(fonts.bold, 20, 28),
  heading: text(fonts.bold, 16, 24),
  body: text(fonts.regular, 16, 26),
  bodyStrong: text(fonts.semibold, 15, 22),
  caption: text(fonts.regular, 14, 20, colors.muted),
  small: text(fonts.semibold, 13, 18, colors.muted),
  pixelNumber: text(fonts.pixel, 32, 36, colors.primary),
  code: text(fonts.mono, 18, 26),
};

export const MIN_TOUCH = 48;
export const PRIMARY_HEIGHT = 52;
