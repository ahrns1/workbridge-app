# workbridge-app

워크브릿지 웹 앱(테스트 데이터판) 코드 저장소다.

- 이 판은 서버, DB, 결제대행, 메일 발송을 만들지 않는다. 브라우저 안의 테스트 데이터 층(localStorage)이 그 자리를 대신한다.
- 기술: Next.js(App Router) + TypeScript, 정적 내보내기.
- 기획 정본: 기획 저장소 `ahrns1/workbridge-planning`의 `서비스개발/00_서비스개발_기획.md`.
- 화면 정본: 기획 저장소의 `하이파이/wireframe/hifi.html`, `hifi2.html`, `hifi3.html`과 `하이파이/model/screens*.yaml`.
- 현재 단계: 개발. 묶음 0(공통 틀) 끝. 범위는 묶음 1~4의 23화면과 알림함, 합계 24화면이다.
- 브랜치: Windows 고장 기간에는 `mac-dual-pc-support`만 쓴다.

## 실행

```
npm install
npm run dev          # 개발 서버 http://localhost:3000
npm run build        # 정적 파일을 out/에 만든다
npm test             # 단위 시험(Vitest)
npm run gen          # model-snapshot에서 문구 표(src/copy/model.gen.ts)와 CSS(src/styles/hifi.gen.css)를 다시 만든다
```

- 화면 오른쪽 아래 "테스트 도구"에서 계정 전환, 시각 이동, 테스트 메일함, 검수 처리, 예시 데이터 세트를 고른다.
- 생성물(`src/copy/model.gen.ts`, `src/styles/hifi.gen.css`)은 손으로 고치지 않는다. 하이파이 모델이 바뀌면 `model-snapshot/`을 갱신하고 `npm run gen`을 실행한다.

## 글꼴 라이선스

- Pretendard: SIL Open Font License 1.1. npm 패키지 `pretendard`의 license 필드로 확인했다. 글꼴 파일을 직접 배포하는 배포 단계에서 라이선스 전문을 함께 둔다(디자인가이드 2.1).
- 아이콘 Lucide(`lucide-react`): ISC 라이선스.
