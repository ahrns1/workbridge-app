# workbridge-app

워크브릿지 웹 앱(테스트 데이터판) 코드 저장소다.

- 이 판은 서버, DB, 결제대행, 메일 발송을 만들지 않는다. 브라우저 안의 테스트 데이터 층(localStorage)이 그 자리를 대신한다.
- 기술: Next.js(App Router) + TypeScript, 정적 내보내기.
- 기획 정본: 기획 저장소 `ahrns1/workbridge-planning`의 `서비스개발/00_서비스개발_기획.md`.
- 화면 정본: 기획 저장소의 `하이파이/wireframe/hifi.html`, `hifi2.html`, `hifi3.html`과 `하이파이/model/screens*.yaml`.
- 현재 단계: 개발. 묶음 0(공통 틀), 묶음 1(둘러보기: H-01, H-11~H-13, H-02, H-03), 묶음 2(계정: H-14, H-15, H-27~H-30과 남은 가입 단계, 소셜 인증(테스트)) 끝. 범위는 묶음 1~4의 23화면과 알림함, 합계 24화면이다. 뒤 묶음 화면으로 가는 주소는 "개발 묶음 N에서 만듭니다" 안내 화면이 임시로 받는다.
- 브랜치: Windows 고장 기간에는 `mac-dual-pc-support`만 쓴다.

## 실행

```
npm install
npm run dev          # 개발 서버 http://localhost:3000
npm run build        # 정적 파일을 out/에 만든다
npm test             # 단위 시험(Vitest)
npm run gen          # model-snapshot에서 문구 표(src/copy/model.gen.ts)와 CSS(src/styles/hifi.gen.css)를 다시 만든다
npm run test:e2e     # 흐름 시험(Playwright). 먼저 npm run build. 이 컴퓨터의 Chrome을 임시 프로필로 띄운다
```

- 흐름 시험은 `out/`을 `python3 -m http.server`로 띄운다. 캡처는 `test-results/captures/pc|mo/<그림 상태 ID>.png`에 남는다(하이파이 대조용, Git 제외).
- 랜딩 화면 글(landing.yaml)에는 문구 ID가 없다. 생성기가 구역 ID와 wire 블록 순번으로 `LD-L-06-1` 같은 ID를 만든다. 안내 띠는 `LD-K-01`, 역할 버튼은 `LD-B-01`이다.

- 화면 오른쪽 아래 "테스트 도구"에서 계정 전환, 시각 이동, 테스트 메일함, 검수 처리, 예시 데이터 세트를 고른다.
- 생성물(`src/copy/model.gen.ts`, `src/styles/hifi.gen.css`)은 손으로 고치지 않는다. 하이파이 모델이 바뀌면 `model-snapshot/`을 갱신하고 `npm run gen`을 실행한다.

### 서버판 흐름 시험

서버판(Supabase `workbridge`, 토스 테스트 키)은 원격 데이터를 초기화하므로 기존 흐름 시험과 따로 돌린다. 키와 비밀번호는 출력하지 않는다.

1. 공개 키: `npx supabase projects api-keys --project-ref fwjpgvivgiwwhdumkanw -o json`의 publishable 값. 비밀 키가 같이 나오므로 파일로 받으면 공개 키만 남기고 지운다.
2. 서버판 빌드: `NEXT_PUBLIC_BACKEND=supabase NEXT_PUBLIC_SUPABASE_URL=https://fwjpgvivgiwwhdumkanw.supabase.co NEXT_PUBLIC_SUPABASE_ANON_KEY=<공개 키> npx next build` 뒤 `out/`을 `out-server/`로 옮긴다(Git 제외). 이 세 값은 `.env.production.local`에 넣지 않는다(local 빌드와 흐름 시험이 같이 읽는다).
3. 시험: `WB_ANON_KEY=<공개 키> WB_TEST_PASSWORD=<supabase/.env.secrets.local의 TEST_PASSWORD> npx playwright test -c playwright.server.config.ts`. 주소는 `http://localhost:3000`이어야 한다(`api` 함수 ORIGINS).
4. 토스 결제창 안의 카드 인증은 실제 카드사 화면으로 넘어가므로 자동화하지 않는다. 시험은 결제창이 서버 금액으로 열리는 데까지 본다. 승인 성공 왕복은 사람이 확인한다.
5. 끝나면 `npm run build`로 local 빌드를 다시 만든다(서버판 빌드가 `out/`을 덮었기 때문이다).

## 글꼴 라이선스

- Pretendard: SIL Open Font License 1.1. npm 패키지 `pretendard`의 license 필드로 확인했다. 글꼴 파일을 직접 배포하는 배포 단계에서 라이선스 전문을 함께 둔다(디자인가이드 2.1).
- 아이콘 Lucide(`lucide-react`): ISC 라이선스.
