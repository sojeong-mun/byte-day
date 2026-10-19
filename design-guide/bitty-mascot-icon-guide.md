# 바이트데이 비티 — 마스코트·아이콘 제작 가이드

- 갱신일: 2026-10-19
- 앱: 바이트데이(byteday), IT 지식 학습 앱
- 마스코트: 비티(Bitty)
- 목적: 후속 마스코트, 표정, 앱 아이콘 작업에서 같은 캐릭터와 비율을 유지하기 위한 단일 기준 문서
- 기준 이미지: `C:\Users\munso\Downloads\bitty-octopus-base-v4.png`

## 1. 적용 기준과 현재 산출물

이 문서는 현재 대화에서 정한 문어형 비티와 마지막 수정 이미지만을 기준으로 한다. 초기 마이크로칩 브리프의 형태·색상·설정은 적용하지 않는다.

![비티 현재 기본형](C:/Users/munso/Downloads/bitty-octopus-base-v4.png)

| 항목 | 상태 |
| --- | --- |
| 문어형 크툴루, 픽셀아트, 작은 날개 | 사용자 선택 방향 |
| 인간형 팔·다리 없음, 이마 8칸 표식 없음 | 사용자 요청 반영 |
| 촉수 6개, 짧은 촉수, 머리 크기 소폭 조정 | 현재 기본형에 반영 |
| 기본형 PNG | 1254×1254, 알파 채널 포함 |
| 표정 6종 | 기본·기쁨·호기심·놀람·시무룩·졸림 구성. 최종 비율로 다시 제작할 대상 |
| 플랫폼별 앱 아이콘 | 아직 제작하지 않음 |
| 논리 픽셀 그리드·고정 팔레트 | 제작용 제안. 정식 픽셀 마스터에서 확정할 항목 |

현재 PNG는 이미지 생성 도구로 만든 형태 시안이다. 실제 48×48 또는 64×64 논리 그리드로 제작된 원본이라고 간주하지 않는다. 팔레트 색 수, 모든 픽셀의 그리드 정합성, 전체 알파 경계는 아직 정밀 검증하지 않았다.

## 2. 캐릭터 핵심

**짧고 통통한 촉수와 작은 날개를 가진, 표정이 잘 보이는 귀여운 문어형 크툴루.**

- 하나의 둥근 머리 겸 몸통 아래에 촉수가 바로 연결된다.
- 별도 목·가슴·허리·사람형 몸통은 만들지 않는다.
- 눈썹·눈·입으로 감정이 즉시 읽혀야 한다.
- 공포 요소보다 둥근 덩어리, 짧은 촉수, 친근한 표정을 우선한다.
- 바이트의 디지털 이미지는 픽셀 표현과 앱 맥락으로 전달한다.
- 바이트를 설명하기 위해 이마 표식, 숫자, 이진수, 칩 장식 등을 다시 넣지 않는다.
- 촉수 6개를 1바이트의 비트 수로 설명하지 않는다.

## 3. 반드시 유지할 형태

### 3.1 머리와 얼굴

- 기준 이미지의 둥근 머리 실루엣과 이목구비 간격을 사용한다.
- 이마는 비워 두고, 왼쪽 위 계단형 하이라이트만 남긴다.
- 볼 하이라이트는 얼굴 면 안에 있는 작은 색 덩어리다. 촉수처럼 돌출시키지 않는다.
- 눈과 입은 어두운 잉크색으로 명확하게 구분한다.
- 머리를 더 조정할 때는 빈 이마와 윗윤곽부터 수정한다.
- 전체 캐릭터를 축소한 뒤 캔버스에 맞춰 다시 확대하는 방식은 피한다. 촉수·날개의 상대 비율이 달라지기 때문이다.

### 3.2 촉수

- **총 6개: 아래쪽 앞 촉수 4개 + 좌우 바깥 촉수 각 1개.**
- 가운데에는 촉수 1개가 아니라, 중앙 촉수 2개를 나누는 틈이 있어야 한다.
- 끝은 짧고 통통하게 유지한다. 폭이 가늘어지거나 끝이 뾰족해지지 않게 한다.
- 좌우 촉수는 짧게 바깥으로 휘되 길게 말리거나 고리를 만들지 않는다.
- 눈 아래·볼 옆에 별도 촉수를 추가하지 않는다.
- 뒤쪽 촉수, 빨판, 수염 같은 가는 돌기, 촉수끼리 겹치는 구조는 추가하지 않는다.
- 손·손가락·팔꿈치·신발처럼 보이는 형태를 만들지 않는다.

### 3.3 날개

- 좌우 한 쌍의 작은 박쥐형 날개를 유지한다.
- 날개는 짙은 청록 계열로 몸통과 구분한다.
- 날개의 너비·높이·내부 무늬를 표정마다 바꾸지 않는다.
- 날개가 얼굴보다 먼저 보이거나 몸보다 커지지 않게 한다.

## 4. 비율 수정 시 주의사항

촉수 길이를 줄인 뒤 머리를 축소하는 과정에서 촉수가 상대적으로 길어 보이는 문제가 발생했다. 현재 기준 이미지는 짧은 촉수 비율을 복원한 수정본이다.

1. 이후 작업은 항상 이 문서의 기준 이미지에서 시작한다.
2. “촉수 약 20% 단축”은 이전 단계의 조정 의도다. 매번 20%씩 추가로 줄이라는 뜻이 아니다.
3. “머리 약 10% 축소”를 다시 적용하지 않는다. 실제 기준은 현재 이미지의 윗윤곽과 짧은 촉수 관계다.
4. 머리를 수정할 때 촉수 뿌리·끝 위치, 폭, 중앙 틈을 함께 비교한다.
5. 그림 전체를 같은 배율로 맞춰 겹쳐 보고, 머리 이외의 요소가 변하지 않았는지 확인한다.
6. 표현이 모호하면 비율을 새로 추정하기보다 기준 이미지의 실루엣을 우선한다.

비율 변경은 한 번에 한 항목씩 진행한다. 표정 작업에서는 머리·날개·촉수 비율을 수정하지 않는다.

## 5. 픽셀아트 제작 규칙

### 표현

- 한 캐릭터 안에서 논리 픽셀 크기를 일정하게 맞춘다.
- 곡선은 사각 픽셀이 만드는 계단형 윤곽으로 표현한다.
- 어두운 외곽선과 넓은 색 덩어리를 사용한다.
- 벡터식 매끈한 곡선, 미세한 안티앨리어싱, 흐림, 외곽 광채, 복잡한 그라데이션은 추가하지 않는다.
- 현재 시안의 미세한 명암·색 번짐까지 필수 스타일로 복제하지 않는다. 정식 마스터에서는 단색 면으로 정리한다.

### 정식 마스터 제안

- 시작 그리드: **64×64 논리 픽셀**. 작업자가 형태 가독성을 확인한 뒤 확정한다.
- 확대본은 정수 배율과 nearest-neighbor 방식을 사용한다.
- 예: 64×64 마스터를 16배 확대하면 1024×1024가 된다.
- 현재 1254×1254 시안을 단순 축소해 64×64 원본이라고 부르지 않는다. 그리드에 맞춰 윤곽과 표정을 직접 정리해야 한다.
- 32px 이하 자산은 작은 크기 전용으로 재정리한다. 큰 이미지를 반복 축소해 쓰지 않는다.
- SVG를 만들 경우 사각 픽셀 형태를 보존한다. 자동 추적으로 외곽선을 둥글게 만들지 않는다.

## 6. 컬러 가이드

아래는 현재 기준 PNG의 실제 지점에서 읽은 RGB 표본을 바탕으로 한 **제작용 제안값**이다. 전체 이미지가 이 다섯 색으로만 이루어졌다는 뜻은 아니며, 확정 브랜드 토큰도 아니다.

| 토큰 | 제안 HEX | 용도 |
| --- | --- | --- |
| ink | `#02201E` | 외곽선, 눈, 입, 눈썹 |
| body | `#9AD39B` | 밝은 녹색 머리·촉수 |
| wing | `#308F87` | 청록 날개, 깊은 색 면 |
| highlight | `#F6F8E6` | 이마·볼의 작은 밝은 픽셀 |
| shade | `#6BB08D` | 선택적 몸통 음영 |

- 기본 네 색을 중심으로 정리하고, 필요한 경우 shade를 추가한다.
- 표정별로 몸 색상이나 외곽선 색상을 바꾸지 않는다.
- 컬러가 달라져야 하는 별도 테마는 기본형과 구분해 관리한다.
- 밝은 배경과 어두운 배경에서 외곽선·날개·눈이 각각 읽히는지 확인한다.
- 색 대비율을 검증한 UI 토큰으로 사용하지 않는다. 앱의 텍스트·버튼 컬러는 별도 검증 대상이다.

## 7. 표정 바리에이션

표정 작업은 동일한 기본형을 복제하고 눈썹·눈·입만 수정하는 방식으로 진행한다. 시트 내 순서는 다음과 같다.

| 위치 | 표정 | 변경 요소 |
| --- | --- | --- |
| 위 왼쪽 | 기본 | 열린 눈, 편안한 눈썹, 작은 미소 |
| 위 가운데 | 기쁨 | 위로 올라간 꺾쇠형 웃는 눈, 넓은 웃음 |
| 위 오른쪽 | 호기심 | 한쪽 눈썹 상승, 옆을 보는 시선, 작은 비대칭 입 |
| 아래 왼쪽 | 놀람 | 올라간 눈썹, 열린 눈, 작은 O자 입 |
| 아래 가운데 | 시무룩 | 안쪽이 올라간 눈썹, 내려간 시선, 작은 처진 입 |
| 아래 오른쪽 | 졸림 | 낮은 수평 눈꺼풀, 힘이 빠진 눈썹, 작은 하품 |

- 시트는 3열×2행으로 구성한다.
- 모든 칸에서 몸 크기·기준선·여백·논리 픽셀 크기를 맞춘다.
- 표정 변경 때문에 촉수 수가 5개로 합쳐지거나 8개로 늘어나지 않게 한다.
- 표정 시트는 검토용이다. 앱 적용 시 개별 PNG 또는 정식 스프라이트 자산으로 분리한다.
- 이전 비율의 표정 시트에서 몸 형태를 가져오지 않는다. 현재 기본형에 얼굴만 다시 적용한다.

## 8. 아이콘 디자인 규칙

### 공통 구성

- 기본 미소의 비티 한 마리를 중심에 배치한다.
- 얼굴, 작은 날개, 짧은 촉수로 캐릭터를 인지할 수 있어야 한다.
- 앱 이름·글자·숫자·이마 장식은 넣지 않는다.
- 아이콘을 가득 채우려고 머리를 늘리거나 촉수·날개를 잘라내지 않는다.
- 작은 크기에서는 미세 음영, 볼 하이라이트, 이마 하이라이트 순으로 디테일을 줄인다.
- 촉수 6개의 실루엣과 중앙 틈은 가능한 범위에서 유지한다. 서로 붙으면 해당 크기 그리드에서 다시 배치한다.
- 앱 내부 마스코트의 투명 배경과 스토어·런처 아이콘의 배경을 구분한다.
- 단색 아이콘은 컬러 PNG를 무조건 검게 덮는 방식보다 얼굴·촉수 사이의 음각 여백까지 설계한다.

### 작업용 크기 제안

| 용도 | 작업 기준 |
| --- | --- |
| 마스코트 픽셀 마스터 | 64×64 논리 픽셀부터 검토 |
| 공통 앱 아이콘 디자인 작업판 | 1024×1024 |
| 가독성 비교 | 128px, 64px, 48px, 32px |
| 작은 인라인 심볼 | 32px·24px·16px 전용 그리드 검토 |

가독성 비교 크기는 내부 디자인 점검용이며, 모든 플랫폼의 납품 규격을 뜻하지 않는다.

### Android 적응형 아이콘

- 전경과 배경을 분리한다. 테마용 단색 레이어도 별도로 설계한다.
- 공식 기준은 각 레이어 108×108dp, 중앙 66×66dp 안전영역이다.
- 핵심 실루엣이 기기별 마스크에서 잘리지 않게 배치한다.
- 외곽 마스크와 아이콘 바깥 그림자를 원본 레이어에 굽지 않는다.
- dp를 PNG 파일의 픽셀 수로 혼동하지 않는다. 실제 내보내기는 구현 환경의 밀도·리소스 구성을 따른다.

출처: [Android Adaptive icons](https://developer.android.com/develop/ui/compose/system/icon_design_adaptive), 2026-10-19 확인.

### Google Play 등록용 아이콘

- 512×512px, 32-bit PNG, sRGB, 최대 1024KB.
- 정사각형 원본으로 준비하고 모서리를 미리 둥글게 자르지 않는다.
- 런처의 적응형 아이콘 레이어와 별도 산출물로 관리한다.
- 배경은 캐릭터가 잘 드러나는 불투명 단색을 우선 검토한다.

출처: [Google Play icon design specifications](https://developer.android.com/distribute/google-play/resources/icon-design-specifications), 2026-10-19 확인.

### Apple 앱 아이콘

- iPhone·iPad·Mac 기준 디자인 작업판은 1024×1024px.
- 캐릭터와 배경을 분리해 관리하고, 시스템이 적용할 모서리 마스크를 원본에 굽지 않는다.
- 레이어 방식으로 구현할 때 Icon Composer에서 외형 모드와 시스템 효과를 검토한다.
- 픽셀아트 윤곽이 시스템 효과로 흐려지지 않는지 실제 표시 크기에서 확인한다.
- 지원 OS·도구 체인에 따라 Icon Composer 또는 에셋 카탈로그 적용 방식을 정한다. 이 문서에서 개발 프레임워크를 가정하지 않는다.

출처: [Apple App icons](https://developer.apple.com/design/human-interface-guidelines/app-icons), [Creating your app icon using Icon Composer](https://developer.apple.com/documentation/xcode/creating-your-app-icon-using-icon-composer), 2026-10-19 확인.

## 9. 재사용 프롬프트

모든 생성·수정 요청에 현재 기준 PNG를 함께 첨부한다. 텍스트만으로 다시 생성하면 비율이 변할 수 있다.

### 공통 고정 조건

```text
Use the attached Bitty image as the sole character identity and proportion reference.
Preserve the compact round octopus-like Cthulhu body, two small bat wings,
exactly SIX short thick tentacles: FOUR front tentacles and TWO side tentacles.
Keep a clear central gap between the two middle tentacles.
Preserve the current SHORT tentacle lengths, widths, roots and tip positions.
No human arms, hands, legs, feet, separate torso, cheek tendrils, suction cups,
forehead badge, binary digits, lettering or extra appendages.
Preserve the green palette, expressive pixel face, upper-left highlight,
coarse square pixel grid and hard stepped outline.
Do not rescale the whole character or change its head-to-tentacle proportions.
True transparent alpha outside the character. No outer glow or baked background.
Change only the specifically requested feature.
```

### 표정 작업용 추가 조건

```text
Change only the eyebrows, eyes and mouth to express [EXPRESSION].
Keep the entire body silhouette, head size, wings, six short tentacles,
pixel size, canvas, baseline and padding identical to the reference.
Do not add props or change the pose.
```

### 머리 미세 조정용 추가 조건

```text
Adjust only the upper forehead contour by one logical pixel step.
Keep everything from the eyebrows downward unchanged.
Do not shorten or enlarge the whole sprite.
Do not make the tentacles longer, thinner, or more spread out.
Preserve the compact short-tentacle appearance of the reference.
```

### 아이콘 작업용 추가 조건

```text
Adapt the approved Bitty mascot into a small app icon.
Keep its compact proportions, six short tentacles, small wings and friendly face.
Simplify minor highlights only where needed for small-size legibility.
Keep the entire identifying silhouette inside the target platform's safe region.
Do not crop the wings or tentacle tips, add text, or change the character anatomy.
Prepare the character foreground separately from the icon background.
```

## 10. 작업·납품 점검

- [ ] 기준 이미지와 같은 비율인가.
- [ ] 촉수가 정확히 6개이며 가운데 틈이 남아 있는가.
- [ ] 촉수가 기준보다 길거나 가늘어지지 않았는가.
- [ ] 인간형 팔·다리·몸통, 이마 표식, 볼 옆 추가 촉수가 없는가.
- [ ] 표정이 바뀌어도 몸과 날개의 형태가 동일한가.
- [ ] 픽셀 크기와 외곽선 두께가 일정한가.
- [ ] 밝은 배경과 어두운 배경에서 눈·외곽선·날개가 보이는가.
- [ ] 투명 PNG의 알파와 가장자리를 실제 배경 위에서 확인했는가.
- [ ] 작은 크기에서 눈·입·촉수 사이가 붙지 않는가.
- [ ] 플랫폼 아이콘의 마스크·레이어·파일 규격을 확인했는가.

## 11. 파일 관리

현재 기준 파일:

- 이미지: `C:\Users\munso\Downloads\bitty-octopus-base-v4.png`
- 가이드: `C:\Users\munso\Downloads\bitty-mascot-icon-guide.md`

후속 형태 변경이 생기면 이 문서의 기준 이미지·색상·결정 내용을 함께 갱신한다. 날짜나 작업 회차만 다른 별도 가이드, 요약본, 완료본을 만들지 않는다. 새 산출물은 별도 지정이 없으면 Downloads에 저장한다.

표정 개별본·아이콘·편집 가능한 픽셀 마스터는 향후 제작 대상이다. 현재 기본형 PNG나 이 문서가 해당 산출물까지 완성했다는 뜻은 아니다.
