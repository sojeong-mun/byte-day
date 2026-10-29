# 바이트데이 마스코트 — 플로피형 캐릭터·아이콘 제작 가이드

- 갱신일: 2026-10-29
- 앱: 바이트데이(byteday), IT 지식 학습 앱
- 마스코트: 플로피 디스크형 픽셀 캐릭터 (이름 미정)
- 목적: 후속 표정, 앱 아이콘, UI 적용 작업에서 같은 캐릭터와 픽셀 그리드를 유지하기 위한 단일 기준 문서
- 기준 파일: `design-guide/floppy-base.svg`
- 디자인 캔버스: https://claude.ai/artifact/5Ac3928zcjL97ZzRCqzn4m (비공개, '마스코트 시안' 페이지의 표정 시트 보드)

## 1. 적용 기준과 현재 산출물

2026-10-29 마스코트를 문어형에서 플로피형으로 교체했다. 이 문서는 플로피형만을 기준으로 한다. 이전 문어형 마스코트의 형태·비율·팔레트는 더 이상 적용하지 않는다.

| 항목 | 상태 |
| --- | --- |
| 콘셉트 | 시안 4종(모니터·플로피·로봇·쿠키) 중 B 플로피형 선택 |
| 기본형 | 16×16 논리 픽셀 SVG, 투명 배경 |
| 표정 6종 | 기본·기쁨·호기심·놀람·시무룩·졸림 SVG 완료 |
| UI 시안 적용 | 캔버스의 홈·레슨 피드백·디버그 노트·채널 선택·시작 화면·디자인 기초에 반영 |
| 이름 | 미정 |
| 다크 배경용 외곽선 버전 | 미제작 |
| 플랫폼별 앱 아이콘 | 미제작 |
| 앱 코드(`apps/mobile`) 반영 | 미진행 |

SVG는 픽셀마다 1×1 `rect`로 구성되고 `shape-rendering="crispEdges"`를 쓴다. 벡터라서 정수 배율로 확대하면 픽셀 경계가 선명하게 유지된다.

## 2. 캐릭터 핵심

**라벨에 얼굴이 있는 작은 플로피 디스크. 오늘 배운 1 Byte를 저장해 주는 친구.**

- 모두가 아는 '저장' 아이콘을 캐릭터로 만들었다. 앱 문구 "1 Byte 저장 완료"와 의미가 바로 이어진다.
- 각진 실루엣이라 16px 원본 크기에서도 형태가 읽힌다.
- 표정은 라벨 면 안에서만 표현한다.
- 셔터·몸통·발은 모든 표정에서 고정한다.

## 3. 반드시 유지할 형태

### 3.1 몸통

- 14×13 픽셀 사각 몸통(열 1–14, 행 1–14)과 잉크 외곽선.
- 오른쪽 위 모서리는 계단형으로 잘려 있다(행 1–2). 플로피의 쓰기 방지 모서리 역할이다.
- 왼쪽 위 2×2 하이라이트, 오른쪽 1열 음영으로 입체감을 준다.

### 3.2 셔터

- 위쪽 가운데 금속 셔터(열 4–10, 행 1–6)와 안쪽 2×2 구멍.
- 셔터 크기·위치는 바꾸지 않는다. 얼굴처럼 보이게 꾸미지 않는다.

### 3.3 라벨(얼굴 면)

- 아래쪽 크림색 라벨(열 3–12, 행 8–13).
- 눈·입·볼은 이 영역 안에만 둔다. 라벨 밖으로 표정 요소를 내지 않는다.
- 볼은 분홍 1픽셀씩, 좌우 대칭.

### 3.4 발

- 아래 좌우 2픽셀 발(행 15). 팔·손은 추가하지 않는다.

### 3.5 추가하지 않는 것

- 글자·숫자·이진수·로고를 라벨에 쓰지 않는다. 라벨은 얼굴 전용이다.
- 안테나, 날개, 촉수 등 이전 마스코트 요소를 섞지 않는다.
- 그림자·광채·그라데이션을 원본에 굽지 않는다.

## 4. 기준 픽셀 맵

범례: `.` 투명, `K` 잉크, `B` 몸통, `H` 하이라이트, `S` 음영, `M` 셔터, `L` 라벨, `P` 볼

### 기본

```text
................
.KKKKKKKKKKKK...
.KHHKMMMMMKBBK..
.KHBKMMKKMKBSSK.
.KBBKMMKKMKBBSK.
.KBBKMMMMMKBBSK.
.KBBKKKKKKKBBSK.
.KBBBBBBBBBBBSK.
.KBLLLLLLLLLLSK.
.KBLLKLLLLKLLSK.
.KBLLKLLLLKLLSK.
.KBLPLKLLKLPLSK.
.KBLLLLKKLLLLSK.
.KBLLLLLLLLLLSK.
.KKKKKKKKKKKKKK.
...KK......KK...
```

### 표정별 라벨 영역(행 8–13)

나머지 행은 기본과 같다.

```text
기쁨              호기심            놀람
.KBLLLLLLLLLLSK.  .KBLLLLLLLKKLSK.  .KBLLLLLLLLLLSK.
.KBLLKLLLLKLLSK.  .KBLLLKLLLLKLSK.  .KBLLKLLLLKLLSK.
.KBLKLKLLKLKLSK.  .KBLLLKLLLLKLSK.  .KBLLKLLLLKLLSK.
.KBLLLKKKKLLLSK.  .KBLPLLLLLLPLSK.  .KBLPLLKKLLPLSK.
.KBLPLLKKLLPLSK.  .KBLLLLLKKLLLSK.  .KBLLLLKKLLLLSK.
.KBLLLLLLLLLLSK.  .KBLLLLLLLLLLSK.  .KBLLLLLLLLLLSK.

시무룩            졸림
.KBLLLLLLLLLLSK.  .KBLLLLLLLLLLSK.
.KBLLLKLLKLLLSK.  .KBLLLLLLLLLLSK.
.KBLLKLLLLKLLSK.  .KBLKKLLLLKKLSK.
.KBLPLLKKLLPLSK.  .KBLPLLLLLLPLSK.
.KBLLLKLLKLLLSK.  .KBLLLLKKLLLLSK.
.KBLLLLLLLLLLSK.  .KBLLLLLLLLLLSK.
```

## 5. 픽셀아트 제작 규칙

- 논리 그리드는 16×16으로 고정한다. 세부를 늘리고 싶어도 그리드를 바꾸지 않는다. 바꿔야 하면 이 문서의 맵부터 함께 갱신한다.
- 화면 표시 크기는 16의 배수만 쓴다: 16·32·48·64·80·96·128·192px.
- 24px처럼 배수가 아닌 크기는 픽셀 폭이 고르지 않게 보이므로 쓰지 않는다.
- 안티앨리어싱·흐림·외곽 광채·그라데이션은 넣지 않는다. 단색 면만 쓴다.
- PNG로 내보낼 때는 SVG에서 정수 배율로 렌더링한다. 예: 16×64 = 1024px. 큰 PNG를 다시 축소해 쓰지 않는다.
- SVG 자동 추적·외곽선 단순화로 사각 픽셀을 둥글게 만들지 않는다.

## 6. 컬러

마스코트 전용 색이다. UI 텍스트·버튼 색으로 쓰지 않는다. UI 토큰은 `apps/mobile/src/theme.ts`가 기준이다.

| 토큰 | HEX | 용도 |
| --- | --- | --- |
| ink | `#02201E` | 외곽선, 셔터 구멍, 눈·입 |
| body | `#2E8B7E` | 몸통 |
| highlight | `#6CC2B2` | 몸통 왼쪽 위 하이라이트 |
| shade | `#22706A` | 몸통 오른쪽 음영 |
| shutter | `#C9D6D1` | 금속 셔터 |
| label | `#F6F8E6` | 라벨(얼굴 면) |
| cheek | `#F2A0A0` | 볼 |

- 표정별로 몸·외곽선 색을 바꾸지 않는다.
- ink 외곽선은 `#02201E` 같은 어두운 배경에서 묻힌다. 다크 모드용 밝은 외곽선 버전을 별도로 만들어야 한다(미제작).
- UI의 `+1 Byte` 배지에 쓰는 `#9AD39B`는 UI 강조색이다. 마스코트 팔레트가 아니다.

## 7. 표정과 쓰임

| 표정 | 파일 | 쓰는 곳 |
| --- | --- | --- |
| 기본 | `floppy-base.svg` | 홈, 시작 화면 |
| 기쁨 | `floppy-happy.svg` | 정답 피드백, 오늘의 1 Byte 완료 |
| 호기심 | `floppy-curious.svg` | 채널 선택, 시스템 진단, 디버그 노트 |
| 놀람 | `floppy-surprised.svg` | 등급 상승(KB → MB) |
| 시무룩 | `floppy-sad.svg` | 오답 피드백, 네트워크 오류 |
| 졸림 | `floppy-sleepy.svg` | 업타임 위기, 학습 알림 |

- 놀람에 눈썹을 넣으면 화난 표정으로 읽혀서 제외했다. 눈 + O자 입으로만 표현한다.
- 표정 추가 시 라벨 영역(열 3–12, 행 8–13) 안에서 눈·입·볼만 바꾼다.

## 8. UI 배치 규칙

| 용도 | 크기 |
| --- | --- |
| 시작·빈 상태 | 192px |
| 카드·바텀시트 | 64–96px |
| 인라인 | 48px |
| 원본 확인 | 16px |

- 카드 모서리에 걸쳐 배치하고, 글자 위에 겹치지 않게 한다.
- 한 화면에 한 번만 등장시킨다.
- 장식용이면 `alt`를 비운다. 의미를 전달할 때만 대체 텍스트를 단다.

## 9. 아이콘 디자인 규칙

### 공통 구성

- 기본 표정 마스코트 하나를 중심에 둔다.
- 앱 이름·글자·숫자는 넣지 않는다.
- 셔터·라벨 얼굴·잘린 모서리로 캐릭터를 알아볼 수 있어야 한다.
- 정수 배율을 지킨다. 1024px 작업판이면 16×48 = 768px 캐릭터 + 여백 128px씩 같은 식이다.
- 캐릭터 레이어(투명)와 배경 레이어를 분리한다.
- 배경 후보: `#1F6F69`(UI primary) 또는 `#E2F1EC`. 캔버스 시안에서 두 가지를 비교했고, 최종 결정은 아직이다.
- 단색(테마) 아이콘은 컬러 SVG를 그대로 검게 덮지 않는다. 라벨 얼굴과 셔터 구멍이 음각으로 남도록 별도로 설계한다.

### 작업용 크기 제안

| 용도 | 작업 기준 |
| --- | --- |
| 마스코트 마스터 | 16×16 논리 픽셀 SVG |
| 공통 앱 아이콘 작업판 | 1024×1024 |
| 가독성 비교 | 128·64·48·32·16px |

### Android 적응형 아이콘

- 전경과 배경을 분리한다. 테마용 단색 레이어도 별도로 설계한다.
- 공식 기준은 각 레이어 108×108dp, 중앙 66×66dp 안전영역이다.
- 핵심 실루엣이 기기별 마스크에서 잘리지 않게 배치한다.
- 외곽 마스크와 아이콘 바깥 그림자를 원본 레이어에 굽지 않는다.

출처: [Android Adaptive icons](https://developer.android.com/develop/ui/compose/system/icon_design_adaptive), 2026-10-19 확인.

### Google Play 등록용 아이콘

- 512×512px, 32-bit PNG, sRGB, 최대 1024KB.
- 정사각형 원본으로 준비하고 모서리를 미리 둥글게 자르지 않는다.
- 512px이면 캐릭터를 16×24 = 384px로 두는 식으로 정수 배율을 지킨다.

출처: [Google Play icon design specifications](https://developer.android.com/distribute/google-play/resources/icon-design-specifications), 2026-10-19 확인.

### Apple 앱 아이콘

- 디자인 작업판 1024×1024px. 시스템 모서리 마스크를 원본에 굽지 않는다.
- Icon Composer 등의 시스템 효과로 픽셀 윤곽이 흐려지지 않는지 실제 표시 크기에서 확인한다.

출처: [Apple App icons](https://developer.apple.com/design/human-interface-guidelines/app-icons), 2026-10-19 확인.

## 10. 작업·납품 점검

- [ ] 16×16 그리드와 4절 픽셀 맵이 일치하는가.
- [ ] 셔터·잘린 모서리·발이 모든 표정에서 같은가.
- [ ] 표정 요소가 라벨 영역 안에만 있는가.
- [ ] 표시 크기가 16의 배수인가.
- [ ] 밝은 배경과 어두운 배경에서 외곽선이 보이는가(다크 버전 필요).
- [ ] 작은 크기에서 눈·입이 붙지 않는가.
- [ ] 플랫폼 아이콘의 마스크·레이어·파일 규격을 확인했는가.

## 11. 파일 관리

현재 기준 파일:

- 표정 SVG 6종: `design-guide/floppy-{base,happy,curious,surprised,sad,sleepy}.svg`
- 가이드: `design-guide/floppy-mascot-icon-guide.md`

형태·색상이 바뀌면 이 문서의 픽셀 맵·컬러·표정 표를 함께 갱신한다. 날짜나 회차만 다른 별도 가이드를 만들지 않는다.

## 12. 변경 이력

- 2026-10-19 문어형 마스코트 기준 문서 작성
- 2026-10-29 플로피형으로 교체. 16×16 픽셀 맵, 표정 6종, 컬러, UI 배치 규칙 갱신. 플랫폼 아이콘 규격은 유지
- 2026-10-29 문서 파일명을 `floppy-mascot-icon-guide.md`로 변경, 표정 SVG를 `design-guide/`에 추가
