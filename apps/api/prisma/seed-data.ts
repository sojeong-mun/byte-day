import type { Level, QuestionContent } from '@byteday/shared';

export type SeedQuestion = QuestionContent & { prompt: string; explanation: string };

export interface SeedLesson {
  title: string;
  explanation: string;
  keywords: { term: string; definition: string }[];
  questions: SeedQuestion[];
}

export interface SeedCategory {
  slug: string;
  name: string;
  color: string;
  tracks: Record<Level, string>;
  units?: Partial<Record<Level, { title: string; lessons: SeedLesson[] }[]>>;
  placement?: (SeedQuestion & { level: Level })[];
}

const defaultTracks = (name: string): Record<Level, string> => ({
  BEGINNER: `${name} 입문`,
  ELEMENTARY: `${name} 초급`,
  INTERMEDIATE: `${name} 중급`,
  ADVANCED: `${name} 고급`,
});

export const categories: SeedCategory[] = [
  {
    slug: 'dev',
    name: '개발',
    color: '#4F5BFF',
    tracks: defaultTracks('개발'),
    units: {
      BEGINNER: [
        {
          title: '웹은 어떻게 동작할까',
          lessons: [
            {
              title: '클라이언트와 서버',
              explanation: [
                '웹은 **클라이언트**와 **서버**가 대화하는 구조예요.',
                '',
                '- 클라이언트: 필요한 것을 요청하는 쪽 (예: 웹 브라우저, 모바일 앱)',
                '- 서버: 요청을 받아 처리하고 결과를 돌려주는 쪽',
                '',
                '브라우저에서 페이지를 열면 브라우저(클라이언트)가 서버에 **요청**을 보내고, 서버는 HTML 같은 결과를 **응답**으로 돌려줘요.',
              ].join('\n'),
              keywords: [
                { term: '클라이언트', definition: '서버에 요청을 보내는 쪽. 웹 브라우저, 모바일 앱 등' },
                { term: '서버', definition: '요청을 받아 처리하고 응답을 돌려주는 컴퓨터나 프로그램' },
                { term: '요청 (Request)', definition: '클라이언트가 서버에 무언가를 해 달라고 보내는 메시지' },
                { term: '응답 (Response)', definition: '서버가 요청을 처리한 뒤 클라이언트에 돌려주는 메시지' },
              ],
              questions: [
                {
                  type: 'OX',
                  prompt: '서버는 요청을 보내는 쪽이고, 클라이언트는 응답을 보내는 쪽이다.',
                  payload: {},
                  answer: { value: false },
                  explanation: '반대예요. 클라이언트가 요청을 보내고 서버가 응답을 돌려줘요.',
                },
                {
                  type: 'MULTIPLE_CHOICE',
                  prompt: '웹 브라우저는 어디에 해당할까요?',
                  payload: {
                    choices: [
                      { id: 'a', text: '클라이언트' },
                      { id: 'b', text: '서버' },
                      { id: 'c', text: '데이터베이스' },
                      { id: 'd', text: '라우터' },
                    ],
                  },
                  answer: { choiceId: 'a' },
                  explanation: '브라우저는 서버에 페이지를 요청하는 클라이언트예요.',
                },
                {
                  type: 'FILL_BLANK_CHOICE',
                  prompt: '빈칸에 알맞은 말을 골라 주세요.',
                  payload: {
                    template: '클라이언트가 {{b1}}을 보내면 서버가 {{b2}}을 돌려준다.',
                    blanks: [
                      { id: 'b1', choices: [{ id: 'req', text: '요청' }, { id: 'res', text: '응답' }] },
                      { id: 'b2', choices: [{ id: 'req', text: '요청' }, { id: 'res', text: '응답' }] },
                    ],
                  },
                  answer: { blanks: { b1: 'req', b2: 'res' } },
                  explanation: '요청은 클라이언트 → 서버, 응답은 서버 → 클라이언트 방향이에요.',
                },
              ],
            },
            {
              title: 'HTTP와 상태 코드',
              explanation: [
                '**HTTP**는 클라이언트와 서버가 웹에서 주고받는 메시지의 규칙이에요.',
                '',
                '요청에는 무엇을 할지 나타내는 **메서드**가 있어요. 조회는 `GET`, 생성은 주로 `POST`를 써요.',
                '',
                '응답에는 결과를 숫자로 알려주는 **상태 코드**가 붙어요.',
                '- `200 OK`: 성공',
                '- `404 Not Found`: 요청한 리소스를 찾을 수 없음',
                '- `500 Internal Server Error`: 서버 내부에서 오류가 남',
              ].join('\n'),
              keywords: [
                { term: 'HTTP', definition: '웹에서 클라이언트와 서버가 메시지를 주고받는 규칙(프로토콜)' },
                { term: 'HTTP 메서드', definition: '요청의 목적을 나타내는 동사. GET(조회), POST(생성) 등' },
                { term: '상태 코드', definition: '응답 결과를 나타내는 세 자리 숫자' },
                { term: '404 Not Found', definition: '요청한 리소스를 서버에서 찾을 수 없다는 뜻' },
              ],
              questions: [
                {
                  type: 'MATCHING',
                  prompt: '상태 코드와 의미를 연결해 주세요.',
                  payload: {
                    left: [
                      { id: 's200', text: '200' },
                      { id: 's404', text: '404' },
                      { id: 's500', text: '500' },
                    ],
                    right: [
                      { id: 'ok', text: '성공' },
                      { id: 'notfound', text: '리소스를 찾을 수 없음' },
                      { id: 'server', text: '서버 내부 오류' },
                    ],
                  },
                  answer: { pairs: { s200: 'ok', s404: 'notfound', s500: 'server' } },
                  explanation: '2xx는 성공, 4xx는 클라이언트 쪽 문제, 5xx는 서버 쪽 문제를 뜻해요.',
                },
                {
                  type: 'MULTIPLE_CHOICE',
                  prompt: '데이터를 조회할 때 주로 쓰는 HTTP 메서드는?',
                  payload: {
                    choices: [
                      { id: 'a', text: 'POST' },
                      { id: 'b', text: 'GET' },
                      { id: 'c', text: 'DELETE' },
                      { id: 'd', text: 'PUT' },
                    ],
                  },
                  answer: { choiceId: 'b' },
                  explanation: 'GET은 서버의 데이터를 바꾸지 않고 가져올 때 써요.',
                },
                {
                  type: 'ORDERING',
                  prompt: '브라우저 주소창에 주소를 입력한 뒤 일어나는 일을 순서대로 놓아 주세요.',
                  payload: {
                    items: [
                      { id: 'render', text: '응답을 받아 화면을 그린다' },
                      { id: 'dns', text: 'DNS로 도메인의 IP 주소를 찾는다' },
                      { id: 'request', text: 'HTTP 요청을 보낸다' },
                      { id: 'connect', text: '서버와 연결을 맺는다' },
                    ],
                  },
                  answer: { order: ['dns', 'connect', 'request', 'render'] },
                  explanation: '주소 찾기(DNS) → 연결 → 요청 → 응답 처리 순서예요. 실제로는 캐시 등으로 일부 단계가 생략될 수 있어요.',
                },
              ],
            },
            {
              title: '변수와 자료형',
              explanation: [
                '**변수**는 값을 담아 두는 이름 붙은 상자예요. 상자에 담기는 값의 종류를 **자료형**이라고 해요.',
                '',
                'JavaScript의 대표 자료형',
                '- 문자열: `\'hello\'`',
                '- 숫자: `42`',
                '- 불리언: `true` / `false`',
                '',
                '`const`로 선언한 변수에는 다른 값을 다시 할당할 수 없고, `let`은 다시 할당할 수 있어요.',
              ].join('\n'),
              keywords: [
                { term: '변수', definition: '값을 저장하고 이름으로 꺼내 쓰는 공간' },
                { term: '자료형', definition: '값의 종류. 문자열, 숫자, 불리언 등' },
                { term: 'const', definition: '재할당할 수 없는 변수를 선언하는 JavaScript 키워드' },
                { term: 'let', definition: '재할당할 수 있는 변수를 선언하는 JavaScript 키워드' },
              ],
              questions: [
                {
                  type: 'CODE_OUTPUT',
                  prompt: '아래 코드의 출력 결과는?',
                  payload: {
                    language: 'javascript',
                    code: "const a = '1';\nconst b = 2;\nconsole.log(a + b);",
                    choices: [
                      { id: 'a', text: '3' },
                      { id: 'b', text: '12' },
                      { id: 'c', text: 'NaN' },
                      { id: 'd', text: '에러 발생' },
                    ],
                  },
                  answer: { choiceId: 'b' },
                  explanation: "문자열과 숫자를 +로 더하면 숫자가 문자열로 바뀌어 이어 붙여져요. 결과는 '12'예요.",
                },
                {
                  type: 'OX',
                  prompt: 'JavaScript에서 const로 선언한 변수에는 다른 값을 다시 할당할 수 없다.',
                  payload: {},
                  answer: { value: true },
                  explanation: 'const 변수에 재할당하면 TypeError가 발생해요. 단, 객체 내부 속성은 바꿀 수 있어요.',
                },
              ],
            },
          ],
        },
      ],
    },
    placement: [
      {
        level: 'BEGINNER',
        type: 'OX',
        prompt: 'HTML은 웹 페이지의 구조를 표현하는 언어다.',
        payload: {},
        answer: { value: true },
        explanation: 'HTML은 제목, 문단, 링크 같은 웹 페이지의 구조를 표현해요.',
      },
      {
        level: 'ELEMENTARY',
        type: 'MULTIPLE_CHOICE',
        prompt: 'Git에서 로컬 커밋을 원격 저장소에 올리는 명령은?',
        payload: {
          choices: [
            { id: 'a', text: 'git pull' },
            { id: 'b', text: 'git push' },
            { id: 'c', text: 'git clone' },
            { id: 'd', text: 'git stash' },
          ],
        },
        answer: { choiceId: 'b' },
        explanation: 'git push는 로컬 커밋을 원격 저장소로 보내요.',
      },
      {
        level: 'INTERMEDIATE',
        type: 'MULTIPLE_CHOICE',
        prompt: 'REST API에서 리소스의 일부 필드만 수정할 때 주로 쓰는 메서드는?',
        payload: {
          choices: [
            { id: 'a', text: 'GET' },
            { id: 'b', text: 'PUT' },
            { id: 'c', text: 'PATCH' },
            { id: 'd', text: 'HEAD' },
          ],
        },
        answer: { choiceId: 'c' },
        explanation: 'PATCH는 부분 수정, PUT은 리소스 전체 교체에 주로 써요.',
      },
      {
        level: 'ADVANCED',
        type: 'MULTIPLE_CHOICE',
        prompt: '트랜잭션의 ACID 속성 중 I가 뜻하는 것은?',
        payload: {
          choices: [
            { id: 'a', text: 'Integrity (무결성)' },
            { id: 'b', text: 'Isolation (격리성)' },
            { id: 'c', text: 'Index (색인)' },
            { id: 'd', text: 'Idempotency (멱등성)' },
          ],
        },
        answer: { choiceId: 'b' },
        explanation: 'ACID는 Atomicity, Consistency, Isolation, Durability예요.',
      },
    ],
  },
  { slug: 'data', name: '데이터', color: '#F97316', tracks: defaultTracks('데이터') },
  { slug: 'ai', name: 'AI', color: '#8B5CF6', tracks: defaultTracks('AI') },
  { slug: 'security', name: '보안', color: '#EF4444', tracks: defaultTracks('보안') },
  { slug: 'infra', name: '인프라', color: '#0EA5E9', tracks: defaultTracks('인프라') },
  { slug: 'cloud', name: '클라우드', color: '#06B6D4', tracks: defaultTracks('클라우드') },
];
