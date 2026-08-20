# 접속자 없음 — Codex 작업 지침

## 프로젝트 목표

한국 대학 익명 커뮤니티를 배경으로 한 멀티플레이 나폴리탄 호러 게임이다. 인간 플레이어만 현장을 직접 조사할 수 있으며, 괴물 계정은 플레이어가 대화에서 흘린 정보만 기억하고 재사용한다.

## 반드시 지킬 규칙

- 괴물 프롬프트에 비공개 조사 원문이나 다른 플레이어의 비공개 화면을 전달하지 않는다.
- `GEMINI_API_KEY`와 다른 비밀값을 소스, 로그, 브라우저 응답, Git 커밋에 넣지 않는다.
- 실제 대학 커뮤니티 말투를 짧은 원문 예시로 회상하되 같은 답장을 반복하지 않는다.
- 조사 결과를 텍스트 목록으로 바로 공개하지 않는다. 사용자가 장면을 확대해 직접 확인하게 한다.
- 기존 `.openai/hosting.json`과 Sites 배포 경로를 보존한다.

## 주요 명령

- 설치: `npm ci`
- 로컬 데이터베이스 준비: `npm run db:migrate:local`
- 로컬 실행: `npm run dev`
- 전체 검증: `npm test`
- Cloudflare 로그인: `npm run cloudflare:login`
- Cloudflare D1 연결: `npm run cloudflare:setup`
- Gemini 서버 비밀키 등록: `npm run secret:gemini`
- 원격 DB 마이그레이션: `npm run db:migrate:remote`
- 공개 배포: `npm run deploy:cloudflare`

## 완료 기준

코드 수정 뒤에는 관련 단위 테스트와 `npm test`를 실행한다. 공개 배포 전에는 방 생성, AI 대화, 새로고침 복귀를 실제 배포 주소에서 확인한다.
