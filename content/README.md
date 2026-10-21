# 바이트데이 콘텐츠

앱에 나오는 채널·트랙·레슨·진단 문제의 원본이에요. DB는 이 파일을 가져와(import) 채워요. 레슨을 고칠 때는 DB가 아니라 이 파일을 고쳐요.

## 구조

```
content/
  channels.yaml                  채널 목록과 레벨별 트랙 이름
  <채널>/placement.yaml           시스템 진단 문제
  <채널>/<레벨>/track.yaml        단원 순서와 단원별 레슨 순서
  <채널>/<레벨>/<레슨 slug>.yaml  레슨 1개
```

- 레벨 폴더 이름: `beginner`, `elementary`, `intermediate`, `advanced`
- 레슨 slug는 전체에서 하나뿐이어야 하고, 파일 이름과 같아야 해요. 한번 공개한 slug와 문제 key는 바꾸지 않아요. 바꾸면 다른 레슨·문제로 취급돼 기존 학습 기록과 이어지지 않아요
- 문제를 빼면 DB에서 지우지 않고 보관해요. 사용자의 풀이 기록과 디버그 노트는 그대로 남아요

## 상태와 검수 흐름

| 상태 | 뜻 | 앱 노출 |
|---|---|---|
| `DRAFT` | 초안. LLM이 만든 직후 | 안 함 |
| `REVIEW` | 작성자가 다듬어 검수를 기다림 | 개발 DB에서만 미리 보기(`db:seed`, `content import --preview`) |
| `PUBLISHED` | 사람 검수 완료. `review`(검수자·검수일)가 반드시 있어야 함 | 함 |
| `ARCHIVED` | 더 이상 출제하지 않음 | 안 함 |

1. 초안 만들기: 직접 쓰거나 `npm run content:draft -w @byteday/api -- --channel dev --level beginner --unit how-the-web-works --slug dns-basics --topic "DNS가 하는 일"`
2. 내용을 확인·수정하고 `status: REVIEW`로 바꾸기
3. 검증: `npm run content -w @byteday/api -- validate`
4. 검수 체크리스트를 통과하면 공개: `npm run content -w @byteday/api -- publish dev/beginner/dns-basics --by 검수자이름`
5. DB 반영: 개발은 `npm run db:seed -w @byteday/api`, 운영은 `npm run content -w @byteday/api -- import`

## 검수 체크리스트

- [ ] 사실이 정확하다. 확신이 없는 문장은 공식 문서로 확인했다
- [ ] 요금·버전·출시일처럼 자주 바뀌는 정보가 없거나, 있으면 `expiresAt`(재검수 기한)을 넣었다
- [ ] 문제마다 정답이 하나로 분명하고, 오답 보기도 그럴듯하지만 확실히 틀렸다
- [ ] 해설이 왜 정답인지 설명한다
- [ ] 레벨에 맞는 난이도이고, 같은 트랙의 다른 레슨과 내용이 겹치지 않는다
- [ ] 해요체·친근한 톤이고, 낯선 용어를 풀어 썼다
- [ ] 외부 문서·책의 문장을 그대로 옮기지 않았다
- [ ] 실제 회사·개인 정보, 실제 서버 IP 등 민감한 값이 없다 (예시 IP는 `203.0.113.x` 같은 문서용 대역 사용)

## 자동 검증 항목 (`validate`)

- 파일 형식, slug 규칙, 글자 수 제한
- 정답이 실제 보기를 가리키는지, 빈칸·연결·순서 문제의 정답이 빠짐없이 맞는지
- 문제 key 중복, 레슨 slug 중복, track.yaml에 없는 파일이나 없는 레슨
- 레슨 설명에 HTML 태그·링크가 없는지 (앱은 링크·HTML을 해석하지 않고 글자 그대로 보여요)
- `PUBLISHED`인데 검수 정보가 없는 파일
