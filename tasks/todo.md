# 접속자 없음 MVP 작업 목록

## Task 1: 게임 상태 모델과 시나리오

**Acceptance criteria:**
- [x] 네 라운드와 각 계정의 인간/위험 속성이 데이터로 정의된다.
- [x] 연결, 질문, 차단 행동이 오염·고립·신뢰 수치를 변경한다.
- [x] 승리와 두 종류의 죽음 조건이 결정론적으로 계산된다.

**Verification:** `node --test tests/game.test.ts`

**Dependencies:** None

**Estimated scope:** Medium

## Task 2: 상태 전이 테스트

**Acceptance criteria:**
- [x] 인간에게 연결할 때 생존 연결이 유지되는 경로가 검증된다.
- [x] 위험 계정에 답할 때 오염이 증가하는 경로가 검증된다.
- [x] 승리·오염·고립 엔딩이 모두 검증된다.

**Verification:** `node --test tests/game.test.ts`

**Dependencies:** Task 1

**Estimated scope:** Small

## Checkpoint: Foundation

- [x] 게임 규칙 테스트 통과
- [x] 상태 모델 검토

## Task 3: 커뮤니티 셸과 디자인

**Acceptance criteria:**
- [x] 데스크톱 3열과 모바일 단일 피드 레이아웃이 구현된다.
- [x] 상태·게시물·수칙이 명확히 구분된다.
- [x] 라운드 진행에 따른 시각적 오염이 단서로 작동한다.

**Verification:** 브라우저 데스크톱·모바일 스크린샷 확인

**Dependencies:** Task 1

**Estimated scope:** Medium

## Task 4: 첫 라운드 상호작용

**Acceptance criteria:**
- [x] 시작 안내 후 첫 게시물을 열 수 있다.
- [x] 확인 질문, 연결 유지, 차단 중 하나를 선택할 수 있다.
- [x] 선택 결과와 다음 라운드 변화가 즉시 보인다.

**Verification:** 브라우저에서 첫 라운드 직접 실행

**Dependencies:** Tasks 1, 3

**Estimated scope:** Medium

## Checkpoint: First Playable Slice

- [x] 첫 선택까지 필요한 안내와 조작 구현
- [x] 빌드 통과

## Task 5: 전체 세션

**Acceptance criteria:**
- [x] 네 라운드가 서로 다른 단서와 계정 행동을 보여준다.
- [x] 선택 이력이 다음 게시물과 상태에 반영된다.
- [x] 정상 인간과의 연결이 생존에 실질적으로 필요하다.

**Verification:** 안전 경로와 위험 경로를 각각 플레이

**Dependencies:** Task 4

**Estimated scope:** Medium

## Task 6: 엔딩과 재시작

**Acceptance criteria:**
- [x] 생존, 오염, 고립 엔딩이 서로 다른 문구로 표시된다.
- [x] 엔딩 화면에서 즉시 새 게임을 시작할 수 있다.
- [x] 재시작 시 이전 세션 상태가 남지 않는다.

**Verification:** 각 엔딩 재현 후 재시작

**Dependencies:** Task 5

**Estimated scope:** Small

## Checkpoint: Complete Session

- [x] 엔딩까지 전체 상태 전이 검토
- [x] 단위 테스트와 빌드 통과

## Task 7: 접근성과 반응형 보완

**Acceptance criteria:**
- [x] 390px 모바일 레이아웃 규칙이 구현된다.
- [x] 모든 조작은 기본 버튼이며 키보드 포커스가 보인다.
- [x] `prefers-reduced-motion`에서 불필요한 흔들림이 제거된다.

**Verification:** 모바일 뷰포트와 키보드 플레이 확인

**Dependencies:** Task 6

**Estimated scope:** Small

## Task 8: 최종 검증

**Acceptance criteria:**
- [x] 단위 테스트와 프로덕션 빌드가 성공한다.
- [ ] 안전·오염·고립 핵심 분기를 브라우저에서 확인한다.
- [ ] 배포된 페이지가 정상적으로 열린다.

**Verification:** `npm test`, 브라우저 E2E, 배포 상태 확인

**Dependencies:** Task 7

**Estimated scope:** Small

## Checkpoint: Complete

- [ ] 모든 acceptance criteria 충족
- [ ] 사용자 검토 준비

## Task 14: 이미지 기반 현장 조사

**Acceptance criteria:**
- [x] 네 장소가 각각 7개 이상의 반응형 핫스폿을 가진다.
- [x] 장소마다 판정 맥락 2개와 가짜·분위기 단서가 함께 생성된다.
- [ ] 플레이어가 장면 속 사물을 눌러 한 항목씩 조사한다.

**Verification:** `node --test tests/game.test.ts`, 모바일·데스크톱 장면 확인

## Task 15: 선택형 메모와 커뮤니티 글 개편

**Acceptance criteria:**
- [ ] 조사한 항목 하나만 메모에 추가하거나 직접 편집할 수 있다.
- [x] 글이 자유·장터·분실물·공지 등 서로 다른 게시판 문맥을 가진다.
- [x] 괴물의 말투가 라운드마다 자연스러워지고 과거 글 재사용과 시간·공간 오류가 섞인다.

**Verification:** 렌더 문구 검사, 전체 안전 경로 플레이

## Task 16: 포인트앤클릭 튜토리얼과 배포

**Acceptance criteria:**
- [ ] 튜토리얼에서 사물 조사, 단서 선별, 메모, 계정 판정을 직접 수행한다.
- [ ] 전체 테스트·린트·빌드가 성공한다.
- [ ] 최신 프로덕션 배포가 성공 상태다.

## Task 9: 무작위 캠퍼스 사건 생성

**Acceptance criteria:**
- [x] 시드가 같으면 동일한 현장과 증언이 생성된다.
- [x] 시드가 다르면 한 곳 이상의 현장 상태 또는 진짜 계정이 달라진다.
- [x] 매 라운드 정확히 한 계정의 증언만 현장과 일치한다.

**Verification:** `node --test tests/game.test.ts`

**Dependencies:** Task 1

**Estimated scope:** Medium

## Task 10: 현장 탐색과 판정 규칙

**Acceptance criteria:**
- [x] 장소를 탐색하면 현재 게임의 현장 사실을 확인할 수 있다.
- [x] 기억 질문 없이 계정을 연결하거나 차단할 수 있다.
- [x] 인간 연결, 괴물 연결, 오판 차단의 결과가 기존 엔딩 규칙에 반영된다.

**Verification:** `node --test tests/game.test.ts`

**Dependencies:** Task 9

**Estimated scope:** Small

## Checkpoint: Investigation Rules

- [x] 랜덤 생성과 핵심 상태 전이 테스트 통과

## Task 11: 게시판·캠퍼스·메모 화면

**Acceptance criteria:**
- [x] 중앙 화면에서 게시판, 캠퍼스, 메모를 한 번에 전환할 수 있다.
- [x] 캠퍼스에서 현재 임무 장소와 실제 상태를 탐색할 수 있다.
- [x] 발견한 기록을 메모에 옮기거나 직접 입력할 수 있다.

**Verification:** 프로덕션 렌더 검사와 모바일 레이아웃 확인

**Dependencies:** Tasks 9, 10

**Estimated scope:** Medium

## Task 12: 튜토리얼과 한국어 문구 개편

**Acceptance criteria:**
- [x] 튜토리얼에서 탐색, 메모, 판정을 차례로 직접 수행한다.
- [x] 버튼은 `게임 시작`, `튜토리얼 건너뛰기`, `계속하기`처럼 짧은 행동형 문구를 사용한다.
- [x] 기억 질문과 번역체 표현이 화면에서 제거된다.

**Verification:** 렌더 HTML 문구 검사

**Dependencies:** Task 11

**Estimated scope:** Medium

## Task 13: 최종 검증과 배포

**Acceptance criteria:**
- [ ] 전체 테스트와 프로덕션 빌드가 성공한다.
- [ ] 배포 상태가 성공으로 확인된다.

**Verification:** `npm test`, `npm run lint`, 배포 상태 확인

**Dependencies:** Task 12

**Estimated scope:** Small

## Task 17: 제한형 수사 메모

**Acceptance criteria:**
- [ ] 조사 결과마다 `메모하기`와 `넘기기`를 선택할 수 있다.
- [ ] 메모는 최대 6개이며 각 기록을 직접 수정·삭제할 수 있다.
- [ ] 빈 메모를 직접 작성할 수 있고 넘긴 단서는 다시 조사할 수 있다.

**Verification:** 메모 추가·가득 참·삭제·재추가 흐름과 모바일 레이아웃 확인

**Dependencies:** Task 16

**Estimated scope:** Medium

## Task 18: 메모 선택 튜토리얼

**Acceptance criteria:**
- [ ] 튜토리얼에서 가짜 단서는 넘기고 유효 단서는 메모한다.
- [ ] 메모 6칸 제한과 직접 수정 가능성을 짧은 한국어 문구로 안내한다.

**Verification:** 렌더 문구 검사와 튜토리얼 전체 흐름 확인

**Dependencies:** Task 17

**Estimated scope:** Small
