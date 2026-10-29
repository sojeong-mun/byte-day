// 플로피 마스코트 색은 대비 검증 대상이 아니라서, 글자·버튼용 색은 흰 배경 대비 4.5:1 이상으로 따로 정한다
export const colors = {
  background: '#F5F8F6',
  surface: '#FFFFFF',
  ink: '#02201E',
  muted: '#4A5A58',
  border: '#D5E0DC',
  primary: '#1F6F69',
  primarySoft: '#E2F1EC',
  onPrimary: '#FFFFFF',
  success: '#1E6B35',
  successSoft: '#E4F4E8',
  danger: '#A3261A',
  dangerSoft: '#FBE9E7',
  warning: '#8A5300',
  warningSoft: '#FFF3DC',
  code: '#F0F3F2',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { md: 12, lg: 16, pill: 999 } as const;

export const font = {
  title: { fontSize: 24, fontWeight: '700' as const, color: colors.ink },
  heading: { fontSize: 18, fontWeight: '700' as const, color: colors.ink },
  body: { fontSize: 16, lineHeight: 24, color: colors.ink },
  caption: { fontSize: 14, lineHeight: 20, color: colors.muted },
};

export const MIN_TOUCH = 48;
