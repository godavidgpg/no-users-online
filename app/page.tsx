"use client";

import { useState } from "react";

import {
  accounts,
  createInitialState,
  currentLocation,
  currentRound,
  endingCopy,
  exploreLocation,
  hotspotKey,
  inspectHotspot,
  MAX_CONTAMINATION,
  MAX_ISOLATION,
  resolveAction,
  startGame,
  type AccountId,
  type ActionKind,
  type CandidateMessage,
  type FeedbackTone,
  type GameState,
  type LocationId,
  type LocationState,
  type SceneHotspot,
} from "../lib/game";

type ViewMode = "board" | "campus" | "notes";

type MeterProps = {
  label: string;
  value: number;
  max: number;
  tone: "blue" | "red" | "gray";
  caption: string;
};

function Meter({ label, value, max, tone, caption }: MeterProps) {
  return (
    <div className="meter-block">
      <div className="meter-heading">
        <span>{label}</span>
        <strong>{value}/{max}</strong>
      </div>
      <div className={`meter meter-${tone}`} aria-label={`${label} ${value}/${max}`}>
        {Array.from({ length: max }, (_, index) => (
          <span
            className={index < value ? "meter-cell is-filled" : "meter-cell"}
            key={`${label}-${index}`}
          />
        ))}
      </div>
      <p>{caption}</p>
    </div>
  );
}

function StatusPanel({ game }: { game: GameState }) {
  const round = currentRound(game);
  const onlineCount = Math.max(0, round.online - game.blocked.length);

  return (
    <aside className="side-panel status-panel" aria-label="생존 상태">
      <div className="panel-kicker">NIGHT SESSION</div>
      <div className="clock-block">
        <span>현재 시각</span>
        <strong>{round.clock}</strong>
        <em>2026.10.17 · 04:00까지 버텨야 한다</em>
      </div>

      <div className="status-rule" />

      <Meter
        label="인간 연결"
        value={game.trust}
        max={4}
        tone="blue"
        caption="게임 종료 전 3명 이상 필요"
      />
      <Meter
        label="오염"
        value={game.contamination}
        max={MAX_CONTAMINATION}
        tone="red"
        caption="괴물과 연결하면 즉시 종료"
      />
      <Meter
        label="고립"
        value={game.isolation}
        max={MAX_ISOLATION}
        tone="gray"
        caption="사람을 찾지 못하면 증가"
      />

      <div className="field-progress">
        <span>조사한 사물</span>
        <strong>{game.inspectedHotspots.length}</strong>
      </div>

      <div className="online-card">
        <span className="online-pulse" aria-hidden="true" />
        <div>
          <strong className="online-number">{onlineCount}</strong>
          <span>명 접속 중</span>
        </div>
        <small>닉네임만 보고 믿지 마세요</small>
      </div>

      <div className="round-track" aria-label={`전체 ${game.rounds.length}개 중 ${round.id}번째 기록`}>
        {game.rounds.map((item) => (
          <span
            className={item.id <= round.id ? "round-dot is-active" : "round-dot"}
            key={item.id}
          >
            {item.id}
          </span>
        ))}
      </div>
    </aside>
  );
}

function RulesPanel({ game }: { game: GameState }) {
  const recent = game.history.slice(-3).reverse();

  return (
    <aside className="side-panel rules-panel" aria-label="야간 접속 수칙">
      <p className="memo-label">학생회 비상대책위원회</p>
      <h2>야간 접속 수칙</h2>
      <ol>
        <li><span>1</span><p>장소로 이동해 화면 속 <strong>사물을 조사</strong>할 것.</p></li>
        <li><span>2</span><p>날짜·위치·상태 중 필요한 것만 <strong>메모</strong>할 것.</p></li>
        <li><span>3</span><p>오래된 기록은 지금의 사실과 구분할 것.</p></li>
        <li><span>4</span><p>살아 있는 사람 한 명과 반드시 <strong>연결</strong>할 것.</p></li>
      </ol>

      <div className="scribble">걔들은 오래된 글부터 배웠다</div>

      <div className="history-block">
        <div className="history-title">
          <span>판정 기록</span>
          <small>{game.history.length.toString().padStart(2, "0")}</small>
        </div>
        {recent.length > 0 ? (
          <ul>
            {recent.map((entry, index) => (
              <li className={`history-${entry.tone}`} key={`${entry.round}-${index}`}>
                <time>R{entry.round}</time>
                <span>{entry.text}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty-history">아직 판정한 계정이 없다.</p>
        )}
      </div>
    </aside>
  );
}

function FeedbackBar({ tone, text }: { tone: FeedbackTone; text: string }) {
  return (
    <div className={`feedback-bar feedback-${tone}`} role="status">
      <span aria-hidden="true">{tone === "danger" ? "!" : "·"}</span>
      <p>{text}</p>
    </div>
  );
}

function WorkspaceTabs({
  activeView,
  noteCount,
  onChange,
}: {
  activeView: ViewMode;
  noteCount: number;
  onChange: (view: ViewMode) => void;
}) {
  const tabs: Array<{ id: ViewMode; label: string; meta: string }> = [
    { id: "board", label: "게시판", meta: "증언 확인" },
    { id: "campus", label: "캠퍼스", meta: "현장 탐색" },
    { id: "notes", label: "메모", meta: noteCount > 0 ? `${noteCount}자` : "기록 없음" },
  ];

  return (
    <nav className="workspace-tabs" aria-label="조사 화면">
      {tabs.map((tab) => (
        <button
          aria-current={activeView === tab.id ? "page" : undefined}
          className={activeView === tab.id ? "is-active" : ""}
          key={tab.id}
          onClick={() => onChange(tab.id)}
          type="button"
        >
          <strong>{tab.label}</strong>
          <small>{tab.meta}</small>
        </button>
      ))}
    </nav>
  );
}

function InvestigationGuide({
  hasExplored,
  hasNotes,
  onOpenCampus,
  onOpenNotes,
}: {
  hasExplored: boolean;
  hasNotes: boolean;
  onOpenCampus: () => void;
  onOpenNotes: () => void;
}) {
  return (
    <section className="investigation-guide" aria-label="이번 기록 진행 순서">
      <div className="mission-heading">
        <span>이번 임무</span>
        <strong>지금 이 상황을 이해하는 사람을 찾으세요</strong>
      </div>
      <div className="investigation-steps">
        <button
          className={hasExplored ? "investigation-step is-done" : "investigation-step is-active"}
          onClick={onOpenCampus}
          type="button"
        >
          <b>{hasExplored ? "✓" : "1"}</b>
          <span><strong>장소 이동</strong><small>장면 속 사물을 직접 조사</small></span>
        </button>
        <button
          className={hasNotes ? "investigation-step is-done" : hasExplored ? "investigation-step is-active" : "investigation-step"}
          onClick={onOpenNotes}
          type="button"
        >
          <b>{hasNotes ? "✓" : "2"}</b>
          <span><strong>기록 선별</strong><small>필요한 정보만 메모</small></span>
        </button>
        <div className={hasExplored ? "investigation-step is-active" : "investigation-step"}>
          <b>3</b>
          <span><strong>글의 맥락 판단</strong><small>연결 또는 차단</small></span>
        </div>
      </div>
    </section>
  );
}

function CandidateCard({
  candidate,
  onAction,
}: {
  candidate: CandidateMessage;
  onAction: (accountId: AccountId, action: ActionKind) => void;
}) {
  const account = accounts[candidate.accountId];

  return (
    <article className="reply-card">
      <div className="reply-avatar" aria-hidden="true">{account.alias.slice(0, 1)}</div>
      <div className="reply-content">
        <div className="reply-meta">
          <div><strong>{account.alias}</strong><span>{account.major}</span></div>
          <time>{candidate.sentAt}</time>
        </div>
        <div className="community-post-heading">
          <span>{candidate.board}</span>
          <strong>{candidate.subject}</strong>
        </div>
        <p className="reply-message">{candidate.message}</p>
        <div className="post-reactions" aria-label="게시글 반응">
          <span>공감 {candidate.likes}</span><span>댓글 {candidate.comments}</span>
        </div>
        <div className="reply-actions judgement-actions">
          <button
            className="action-button action-connect"
            onClick={() => onAction(candidate.accountId, "connect")}
            type="button"
          >
            연결
            <small>사람이라고 판단</small>
          </button>
          <button
            className="action-button action-block"
            onClick={() => onAction(candidate.accountId, "block")}
            type="button"
          >
            차단
            <small>괴물이라고 판단</small>
          </button>
        </div>
      </div>
    </article>
  );
}

function BoardView({
  game,
  hasNotes,
  onAction,
  onOpenCampus,
  onOpenNotes,
}: {
  game: GameState;
  hasNotes: boolean;
  onAction: (accountId: AccountId, action: ActionKind) => void;
  onOpenCampus: () => void;
  onOpenNotes: () => void;
}) {
  const round = currentRound(game);
  const targetExplored = game.explored.includes(round.locationId);

  return (
    <>
      <article className="main-post">
        <div className="post-topline">
          <span className="post-board">{round.board}</span>
          <time>{round.postedAt}</time>
        </div>
        <h1>{round.title}</h1>
        <div className="post-author">
          <span className="author-badge">P</span>
          <strong>{round.author}</strong>
          <span>재학생 인증</span>
        </div>
        <p className="post-body">{round.body}</p>
        <button className="post-notice" onClick={onOpenCampus} type="button">
          <span aria-hidden="true">↗</span>
          <p>{round.notice}</p>
        </button>
      </article>

      <InvestigationGuide
        hasExplored={targetExplored}
        hasNotes={hasNotes}
        onOpenCampus={onOpenCampus}
        onOpenNotes={onOpenNotes}
      />

      {game.feedback ? <FeedbackBar tone={game.feedback.tone} text={game.feedback.text} /> : null}

      <div className="reply-section-heading">
        <div>
          <span>같은 시각에 올라온 글 {round.candidates.length}</span>
          <small>{targetExplored ? "문장뿐 아니라 게시판·날짜·장소 맥락을 함께 보세요." : "글만 보고 고르기 전에 현장에 가보는 편이 안전합니다."}</small>
        </div>
        <span className="question-count">ROUND {round.id}</span>
      </div>

      <div className="reply-list">
        {round.candidates.map((candidate) => (
          <CandidateCard
            candidate={candidate}
            key={`${round.id}-${candidate.accountId}`}
            onAction={onAction}
          />
        ))}
      </div>
    </>
  );
}

function LocationDetail({
  game,
  location,
  selectedHotspotId,
  notes,
  onBack,
  onInspect,
  onSave,
}: {
  game: GameState;
  location: LocationState;
  selectedHotspotId: string | null;
  notes: string;
  onBack: () => void;
  onInspect: (hotspot: SceneHotspot) => void;
  onSave: (location: LocationState, hotspot: SceneHotspot) => void;
}) {
  const isTarget = currentRound(game).locationId === location.id;
  const selectedHotspot = location.hotspots.find((hotspot) => hotspot.id === selectedHotspotId) ?? null;
  const discoveredCount = location.hotspots.filter((hotspot) =>
    game.inspectedHotspots.includes(hotspotKey(location.id, hotspot.id)),
  ).length;

  return (
    <section className="location-detail scene-detail" aria-live="polite">
      <div className="location-detail-heading">
        <button className="back-to-map" onClick={onBack} type="button">← 지도</button>
        <div>
          <span>{location.building} · {location.floor}</span>
          <h2>{location.name}</h2>
        </div>
        {isTarget ? <strong>현재 임무</strong> : null}
      </div>
      <p className="location-description">{location.description}</p>

      <div className="scene-instruction">
        <span>조사 {discoveredCount}/{location.hotspots.length}</span>
        <p>눈에 걸리는 사물을 눌러 살펴보세요. 발견한 정보가 모두 필요한 것은 아닙니다.</p>
      </div>

      <div className="scene-frame">
        {/* Direct WebP avoids the hosted Vinext transformer, which rejects public scene paths. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt={`${location.building} ${location.floor} ${location.name} 조사 장면`}
          className="scene-image"
          decoding="async"
          height={941}
          loading={isTarget ? "eager" : "lazy"}
          src={location.imageSrc}
          width={1672}
        />
        {location.hotspots.map((hotspot) => {
          const discovered = game.inspectedHotspots.includes(hotspotKey(location.id, hotspot.id));
          const active = selectedHotspotId === hotspot.id;
          return (
            <button
              aria-label={`조사: ${hotspot.label}`}
              className={`scene-hotspot${discovered ? " is-discovered" : ""}${active ? " is-active" : ""}`}
              key={hotspot.id}
              onClick={() => onInspect(hotspot)}
              style={{
                left: `${hotspot.bounds.x}%`,
                top: `${hotspot.bounds.y}%`,
                width: `${hotspot.bounds.width}%`,
                height: `${hotspot.bounds.height}%`,
              }}
              type="button"
            >
              <span aria-hidden="true">{discovered ? "✓" : "+"}</span>
            </button>
          );
        })}
      </div>

      {selectedHotspot ? (
        <article className="observation-card">
          <div><span>조사 결과</span><time>{currentRound(game).clock}</time></div>
          <h3>{selectedHotspot.label}</h3>
          <p>{selectedHotspot.observation}</p>
          <button
            disabled={notes.includes(selectedHotspot.note)}
            onClick={() => onSave(location, selectedHotspot)}
            type="button"
          >
            {notes.includes(selectedHotspot.note) ? "메모에 있음" : "메모에 추가"}
          </button>
        </article>
      ) : (
        <div className="observation-empty"><span aria-hidden="true">⌖</span><p>아직 선택한 사물이 없습니다.</p></div>
      )}
    </section>
  );
}

function CampusView({
  game,
  activeLocationId,
  selectedHotspotId,
  notes,
  onBack,
  onInspect,
  onSave,
  onTravel,
}: {
  game: GameState;
  activeLocationId: LocationId | null;
  selectedHotspotId: string | null;
  notes: string;
  onBack: () => void;
  onInspect: (location: LocationState, hotspot: SceneHotspot) => void;
  onSave: (location: LocationState, hotspot: SceneHotspot) => void;
  onTravel: (locationId: LocationId) => void;
}) {
  const round = currentRound(game);
  const activeLocation = game.locations.find((location) => location.id === activeLocationId) ?? null;

  if (activeLocation) {
    return (
      <LocationDetail
        game={game}
        location={activeLocation}
        notes={notes}
        onBack={onBack}
        onInspect={(hotspot) => onInspect(activeLocation, hotspot)}
        onSave={onSave}
        selectedHotspotId={selectedHotspotId}
      />
    );
  }

  return (
    <div className="campus-view">
      <div className="view-heading">
        <div><p>캠퍼스 이동</p><h1>어디로 갈까</h1></div>
        <span>SESSION #{game.seed.toString(16).slice(-6).toUpperCase()}</span>
      </div>
      <p className="view-intro">장소를 고르면 조사 장면으로 이동합니다. 사건과 상관없는 곳도 둘러볼 수 있습니다.</p>

      <div className="campus-map" aria-label="탐색 장소">
        {game.locations.map((location) => {
          const found = location.hotspots.filter((hotspot) =>
            game.inspectedHotspots.includes(hotspotKey(location.id, hotspot.id)),
          ).length;
          const target = round.locationId === location.id;
          return (
            <button
              className={`map-location${target ? " is-target" : ""}`}
              key={location.id}
              onClick={() => onTravel(location.id)}
              type="button"
            >
              <span>{target ? "현재 글의 장소" : found > 0 ? `조사 ${found}개` : "미확인"}</span>
              <strong>{location.building}</strong>
              <small>{location.floor} · {location.name}</small>
              <em>이동 →</em>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function NotesView({
  game,
  notes,
  onChange,
  onInsert,
}: {
  game: GameState;
  notes: string;
  onChange: (notes: string) => void;
  onInsert: (location: LocationState, hotspot: SceneHotspot) => void;
}) {
  const discoveries = game.locations.flatMap((location) =>
    location.hotspots
      .filter((hotspot) => game.inspectedHotspots.includes(hotspotKey(location.id, hotspot.id)))
      .map((hotspot) => ({ location, hotspot })),
  );

  return (
    <div className="notes-view">
      <div className="view-heading">
        <div><p>개인 기록</p><h1>수사 메모</h1></div>
        <span>{notes.length}/1000</span>
      </div>
      <p className="view-intro">게임은 단서를 자동으로 분류하지 않습니다. 현재 상황을 판단하는 데 필요한 기록만 남기세요.</p>

      <label className="notes-editor">
        <span>메모 내용</span>
        <textarea
          maxLength={1000}
          onChange={(event) => onChange(event.target.value)}
          placeholder="예: 학생회관 3층 — 비상문 바깥쪽 쇠사슬. 닷새 전 영수증은 제외."
          value={notes}
        />
      </label>

      <div className="quick-notes">
        <div className="quick-notes-heading"><strong>조사한 항목</strong><small>필요한 것만 골라 추가</small></div>
        {discoveries.length > 0 ? (
          <div className="quick-note-list">
            {discoveries.map(({ location, hotspot }) => (
              <button
                disabled={notes.includes(hotspot.note)}
                key={`${location.id}-${hotspot.id}`}
                onClick={() => onInsert(location, hotspot)}
                type="button"
              >
                <span>{location.building} {location.floor} · {hotspot.label}</span>
                <strong>{notes.includes(hotspot.note) ? "추가됨" : hotspot.note}</strong>
              </button>
            ))}
          </div>
        ) : (
          <p className="empty-notes">캠퍼스 장면에서 사물을 조사하면 여기에 나타납니다.</p>
        )}
      </div>

      {notes ? <button className="clear-notes" onClick={() => onChange("")} type="button">메모 지우기</button> : null}
    </div>
  );
}

type TutorialStep = "intro" | "decoy" | "evidence" | "judge" | "done";

function TutorialOverlay({
  isRevisit,
  onFinish,
  onSkip,
}: {
  isRevisit: boolean;
  onFinish: () => void;
  onSkip: () => void;
}) {
  const [step, setStep] = useState<TutorialStep>("intro");
  const [mistake, setMistake] = useState<string | null>(null);

  if (step === "intro") {
    return (
      <div className="overlay-shell">
        <section className="tutorial-card" aria-labelledby="tutorial-title">
          <div className="tutorial-system"><span>접속자 없음</span><time>튜토리얼</time></div>
          <div className="tutorial-body">
            <p className="tutorial-eyebrow">게임 방법</p>
            <h1 id="tutorial-title">장면을 조사하고, 글의 맥락을 판단하세요.</h1>
            <p className="tutorial-copy">게시판에는 사람의 잡담과 괴물이 베낀 과거 글이 함께 올라옵니다. 장소로 이동해 사물을 조사하고 필요한 정보만 메모하세요.</p>

            <div className="tutorial-goal-grid">
              <div><small>목표</small><strong>인간 3명 연결</strong><span>네 번의 기록이 끝나기 전</span></div>
              <div><small>실패</small><strong>괴물과 연결</strong><span>즉시 계정을 빼앗긴다</span></div>
              <div><small>실패</small><strong>고립 3칸</strong><span>사람을 찾지 못하면 증가</span></div>
            </div>

            <div className="tutorial-loop">
              <span><b>1</b><strong>사물 조사</strong></span>
              <i aria-hidden="true">→</i>
              <span><b>2</b><strong>단서 선별</strong></span>
              <i aria-hidden="true">→</i>
              <span><b>3</b><strong>글 판단</strong></span>
            </div>

            <div className="tutorial-actions">
              <button className="start-button" onClick={() => setStep("decoy")} type="button">연습 시작</button>
              <button className="skip-button" onClick={onSkip} type="button">{isRevisit ? "닫기" : "튜토리얼 건너뛰기"}</button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (step === "done") {
    return (
      <div className="overlay-shell">
        <section className="tutorial-card tutorial-complete" aria-live="polite">
          <div className="tutorial-system"><span>연습 완료</span><time>03:17</time></div>
          <div className="tutorial-body">
            <span className="complete-mark" aria-hidden="true">✓</span>
            <p className="tutorial-eyebrow">튜토리얼 완료</p>
            <h1>메모에는 판단을 남기세요.</h1>
            <p className="tutorial-copy">모든 조사 결과가 답은 아닙니다. 날짜와 장소가 지금 상황에 맞는지 확인하고, 평범해 보이는 오래된 글도 다시 보세요.</p>
            <button className="start-button tutorial-finish" onClick={onFinish} type="button">{isRevisit ? "계속하기" : "게임 시작"}</button>
          </div>
        </section>
      </div>
    );
  }

  if (step === "decoy" || step === "evidence") {
    const isEvidence = step === "evidence";
    return (
      <div className="overlay-shell">
        <section className="tutorial-card tutorial-play" aria-labelledby="training-location">
          <div className="tutorial-system"><span>연습 {isEvidence ? "2" : "1"}/3 · 장면 조사</span><time>03:17</time></div>
          <div className="tutorial-body">
            <div className="tutorial-objective"><small>임무</small><strong>{isEvidence ? "자판기를 조사하고 메모에 추가하세요." : "바닥의 영수증을 조사하세요."}</strong></div>
            <div className="tutorial-mini-tabs"><span>게시판</span><strong>캠퍼스</strong><span>메모</span></div>
            <div className="tutorial-scene" id="training-location">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt="학생회관 3층 자판기 앞 연습 장면"
                className="scene-image"
                decoding="async"
                height={941}
                loading="eager"
                src="/scenes/vending-corridor.webp"
                width={1672}
              />
              <button
                aria-label={isEvidence ? "자판기 조사" : "영수증 조사"}
                className="tutorial-scene-hotspot"
                onClick={() => setMistake(isEvidence ? "상품 칸은 켜져 있고 결제 단말기에 노란 오류등이 남아 있다." : "영수증 날짜는 닷새 전이다. 지금 상황의 기록은 아니다.")}
                style={isEvidence ? { left: "24%", top: "26%", width: "20%", height: "48%" } : { left: "16%", top: "82%", width: "10%", height: "12%" }}
                type="button"
              ><span aria-hidden="true">+</span></button>
            </div>
            {mistake ? (
              <div className="tutorial-observation">
                <strong>{isEvidence ? "자판기" : "구겨진 영수증"}</strong><p>{mistake}</p>
                <button onClick={() => { setMistake(null); setStep(isEvidence ? "judge" : "evidence"); }} type="button">
                  {isEvidence ? "메모에 추가" : "메모하지 않기"}
                </button>
              </div>
            ) : null}
            <div className="tutorial-coach"><strong>{isEvidence ? "필요한 기록" : "가짜 단서"}</strong><p>{isEvidence ? "글의 장소와 현재 상태를 판단할 수 있는 정보는 직접 메모합니다." : "조사할 수 있다고 모두 유효한 단서는 아닙니다. 작성 시점부터 확인하세요."}</p></div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="overlay-shell">
      <section className="tutorial-card tutorial-play" aria-labelledby="training-account">
        <div className="tutorial-system"><span>연습 3/3 · 글 판단</span><time>03:17</time></div>
        <div className="tutorial-body">
          <div className="tutorial-objective"><small>임무</small><strong>지금 상황을 이해하고 있는 사람과 연결하세요.</strong></div>
          <div className="training-note"><small>내 메모</small><p>자판기 전원은 살아 있음 / 비상계단으로 내려갈 수 없음 / 닷새 전 영수증은 제외</p></div>
          <article className="tutorial-account">
            <div className="reply-meta"><div><strong id="training-account">산경22_서연</strong><span>자유게시판</span></div><time>03:16</time></div>
            <h3>학생회관 안에 사람 있으면 답 좀</h3>
            <p>3층 비상계단 쪽은 못 내려감. 자판기 소리 나는 데서 기다리는 중인데 나 혼자 있는 거 아니지?</p>
            <div className="post-reactions"><span>공감 0</span><span>댓글 2</span></div>
            <div className="tutorial-judge-actions">
              <button
                onClick={() => {
                  setMistake(null);
                  setStep("done");
                }}
                type="button"
              >연결<small>사람이라고 판단</small></button>
              <button
                onClick={() => setMistake("이 글은 현장과 같은 상황을 자연스럽게 말하고 있습니다. 사람일 가능성이 높습니다.")}
                type="button"
              >차단<small>괴물이라고 판단</small></button>
            </div>
          </article>
          <div className={mistake ? "tutorial-coach is-error" : "tutorial-coach"} role="status"><strong>판단 기준</strong><p>{mistake ?? "사람은 답안처럼 말하지 않습니다. 현장·시간·행동이 함께 자연스러운지 보세요."}</p></div>
        </div>
      </section>
    </div>
  );
}

function EndingOverlay({ game, onRestart }: { game: GameState; onRestart: () => void }) {
  const ending = game.ending ? endingCopy[game.ending] : endingCopy.isolated;

  return (
    <div className="overlay-shell ending-shell">
      <section className={`ending-card ending-${game.ending ?? "isolated"}`}>
        <p>{ending.eyebrow}</p>
        <h1>{ending.title}</h1>
        <div className="ending-line" />
        <blockquote>{ending.body}</blockquote>
        <dl>
          <div><dt>연결한 인간</dt><dd>{game.humanContacts}</dd></div>
          <div><dt>차단한 계정</dt><dd>{game.blocked.length}</dd></div>
          <div><dt>확인한 장소</dt><dd>{game.explored.length}</dd></div>
        </dl>
        <button className="restart-button" onClick={onRestart} type="button">다시 시작</button>
      </section>
    </div>
  );
}

export default function Home() {
  const [game, setGame] = useState(createInitialState);
  const [tutorialOpen, setTutorialOpen] = useState(true);
  const [activeView, setActiveView] = useState<ViewMode>("board");
  const [activeLocationId, setActiveLocationId] = useState<LocationId | null>(null);
  const [selectedHotspotId, setSelectedHotspotId] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const round = currentRound(game);
  const corruption = Math.min(3, game.contamination + Math.floor(game.roundIndex / 2));

  function beginGame() {
    const next = startGame();
    setGame(next);
    setActiveView("board");
    setActiveLocationId(null);
    setSelectedHotspotId(null);
    setNotes("");
    setTutorialOpen(false);
  }

  function handleAction(accountId: AccountId, action: ActionKind) {
    const next = resolveAction(game, accountId, action);
    setGame(next);
    if (next.phase === "playing" && next.roundIndex !== game.roundIndex) {
      setActiveView("board");
      setActiveLocationId(null);
      setSelectedHotspotId(null);
    }
  }

  function saveObservation(location: LocationState, hotspot: SceneHotspot) {
    const entry = `[${location.building} ${location.floor}] ${hotspot.note}`;
    setNotes((current) => current.includes(entry) ? current : [current, entry].filter(Boolean).join("\n\n"));
    setActiveView("notes");
  }

  function travelTo(locationId: LocationId) {
    setGame((current) => exploreLocation(current, locationId));
    setActiveLocationId(locationId);
    setSelectedHotspotId(null);
  }

  function inspect(location: LocationState, hotspot: SceneHotspot) {
    setGame((current) => inspectHotspot(current, location.id, hotspot.id));
    setSelectedHotspotId(hotspot.id);
  }

  return (
    <main className={`game-shell corruption-${corruption}`}>
      <div className="ambient-grid" aria-hidden="true" />
      <header className="topbar">
        <button className="campus-mark" onClick={() => setActiveView("board")} type="button">
          <span className="campus-symbol">H</span>
          <span><strong>해송대학교 대연캠퍼스</strong><small>HAESONG UNIVERSITY · BUSAN</small></span>
        </button>
        <nav aria-label="게시판 메뉴"><span>자유게시판</span><span className="is-current">긴급게시판</span><span>쪽지함</span></nav>
        <div className="topbar-tools">
          <button className="help-button" onClick={() => setTutorialOpen(true)} type="button">튜토리얼</button>
          <div className="topbar-status"><span className="status-led" aria-hidden="true" />야간 접속</div>
        </div>
      </header>

      <div className="game-layout">
        <StatusPanel game={game} />

        <section className="board-column" aria-label="야간 조사 화면">
          <div className="board-heading">
            <div><p>{round.board}</p><h2>{currentLocation(game).building} 현장 확인</h2></div>
            <div className="board-round"><span>NIGHT LOG</span><strong>{round.id.toString().padStart(2, "0")}</strong></div>
          </div>

          <WorkspaceTabs activeView={activeView} noteCount={notes.length} onChange={setActiveView} />

          {activeView === "board" ? (
            <BoardView
              game={game}
              hasNotes={notes.length > 0}
              onAction={handleAction}
              onOpenCampus={() => {
                setActiveLocationId(null);
                setSelectedHotspotId(null);
                setActiveView("campus");
              }}
              onOpenNotes={() => setActiveView("notes")}
            />
          ) : null}

          {activeView === "campus" ? (
            <CampusView
              activeLocationId={activeLocationId}
              game={game}
              notes={notes}
              onBack={() => {
                setActiveLocationId(null);
                setSelectedHotspotId(null);
              }}
              onInspect={inspect}
              onSave={saveObservation}
              onTravel={travelTo}
              selectedHotspotId={selectedHotspotId}
            />
          ) : null}

          {activeView === "notes" ? (
            <NotesView game={game} notes={notes} onChange={setNotes} onInsert={saveObservation} />
          ) : null}

          <footer className="board-footer"><span>해송대학교 대연캠퍼스 비상대책위원회</span><span>사건 번호 {game.seed.toString(16).slice(-6).toUpperCase()}</span></footer>
        </section>

        <RulesPanel game={game} />
      </div>

      {tutorialOpen ? (
        <TutorialOverlay
          isRevisit={game.phase !== "intro"}
          onFinish={() => game.phase === "intro" ? beginGame() : setTutorialOpen(false)}
          onSkip={() => game.phase === "intro" ? beginGame() : setTutorialOpen(false)}
        />
      ) : null}

      {game.phase === "ended" ? (
        <EndingOverlay game={game} onRestart={beginGame} />
      ) : null}
    </main>
  );
}
