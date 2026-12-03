# 인수의 운동 기록 (v4 · 독립 웹앱)

머신 위주 4주 전신 루틴용 개인 운동 기록 앱입니다. 폰에 설치해서 쓰는 웹앱(PWA)이고, 인터넷이 없어도 열립니다.

- 주소: https://secuinsu-blip.github.io/gym-log/
- 기록 저장 위치: **폰의 브라우저 저장소(IndexedDB)** 우선. 설정에서 연결하면 **비공개 저장소 secuinsu-blip/gym-log-data**로 자동 동기화(`src/lib/sync.js`)
- 백업: 설정 → 백업 파일 보내기(카톡 나에게·드라이브). 복원: 설정 → 백업에서 복원.
- AI 코칭: 앱에 AI는 없습니다. "Claude에게 코칭 받기"를 누르면 기록이 정리된 글이 복사되고, Claude 채팅에 붙여 넣으면 됩니다.

## 쓰는 오픈소스

- 화면: React 18 + Tailwind CSS 3, 글꼴 Pretendard
- 컴포넌트: Radix UI(스위치·세그먼트 선택·접는 카드, shadcn/ui 방식), vaul(끌어내리는 시트), sonner(알림)
- 움직임: Motion(구 Framer Motion), NumberFlow(굴러가는 숫자), canvas-confetti
- 아이콘: Lucide · 그래프: Recharts · 설치형 앱: vite-plugin-pwa(Workbox)

## 글자 체계

`src/index.css`의 다섯 가지만 씁니다: `t-h1`(26 화면 제목), `t-h2`(19 카드 제목), `t-b1`(16 굵게, 항목 이름), `t-b2`(15 설명), `t-cap`(13 회색 라벨). 숫자는 `.num`.

## 개발

```
npm install
npm run dev      # 개발 서버
npm run build    # dist/ 에 배포용 파일 생성
```

`main` 브랜치에 푸시하면 GitHub Actions(`.github/workflows/deploy.yml`)가 빌드해서 GitHub Pages에 올립니다.

## 구조

- `src/lib/data.js` — 운동(EX)·대체 기구·사용법(MOV)·기본 루틴(코스 tier 1·2·3)·주차별 계획 `plan()`
- `src/lib/core.js` — 상태(S)와 모든 로직: 저장, 자동 증량(`targetFor`), 신기록, 통계, 주간 요약(`weekSummary`), Claude에게 보낼 글(`claudeText`), 운동 흐름, 타이머, 기록 수정, 백업·복원
- `src/lib/storage.js` — IndexedDB 저장소(막히면 localStorage), 저장 공간 보호 요청, 파일 공유·저장, 복사
- `src/App.jsx` — 레이아웃·하단 탭·`useStore()` 훅
- `src/screens/` — Today(시작 전·운동 중) / Reports(요약) / Progress(달력·그래프) / Settings
- `src/components/FocusMode.jsx` — 한 세트씩 보는 화면 + 휴식 화면
- `src/sheets/SheetHost.jsx` — 끌어내리는 시트(운동 요약, 주간 요약, 사용법, 기록 수정, 루틴 편집, 종목 추가, 첫 사용 안내)
- `public/` — 사용법 사진(free-exercise-db, 퍼블릭 도메인), 앱 아이콘

상태는 `core.js`의 `S`를 직접 바꾸고 `emit()`을 부르면 다시 그려집니다(useSyncExternalStore).

## 기록 동기화 (로컬 우선)

- 폰에 먼저 저장 → 인터넷이 되면 Git Data API로 바뀐 파일을 한 커밋에 묶어 올리고, 저장소에서 바뀐 파일(sha가 다른 것)만 내려받음
- 데이터 저장소 파일: `settings/main.json`, `sessions/<id>.json`, `reports/<id>.json`, `body/<날짜>.json`, `nutrition/<날짜>.json`
- 양쪽에서 같은 파일을 고치면 `_u`(고친 시각, ms)가 큰 쪽이 이김. 저장소 파일을 손으로 고칠 땐 `_u`를 현재 시각으로
- 운동 중인 세션 파일은 내려받아 덮어쓰지 않음. 토큰·색인은 폰의 `_sync/` 경로에만 저장
- 비공개 저장소가 아니면 연결을 거부함

## 바꾸면 안 되는 것

1. 저장 경로와 형식(v2): `settings/main`, `sessions/<id>`, `reports/<id>`, `body/<날짜>`, `nutrition/<날짜>`. 필드 추가는 괜찮지만 이름 변경·삭제는 금지(예전 백업 복원이 깨짐)
2. 운동 ID(EX의 키). 새 운동은 새 ID로 추가
3. IndexedDB 이름 `gym-log` / 저장소 `docs` (바꾸면 폰의 기존 기록이 안 보임)
4. 서비스 워커는 `registerType: 'prompt'` 유지 — 운동 중 자동 새로고침 금지

## 품질 기준

- 360px 폭에서 가로 스크롤 없음, 터치 영역 44px 이상
- '동작 줄이기' 설정 시 애니메이션 생략(`reduceMotion`)
- 오프라인에서 열리고 기록되는지 확인
