"use client";

/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";

import { type AccountId } from "../lib/game.ts";
import type { MultiplayerAction, PlayerRoomView } from "../lib/multiplayer.ts";
import {
  createRoom,
  fetchDialogueRuntime,
  fetchRoom,
  joinRoom,
  sendRoomAction,
  type RoomSession,
  type DialogueMode,
} from "../lib/room-client.ts";

const SESSION_KEY = "no-users-online-room-v2";

type GameTab = "board" | "scene" | "team";

function EngineBadge({ mode }: { mode: DialogueMode }) {
  return <span className={`mp-ai-status is-${mode}`}><i />{mode === "live" ? "LIVE AI" : mode === "configured" ? "AI READY" : mode === "local" ? "LOCAL REPLAY" : "AI CHECK"}</span>;
}

function Brand() {
  return <span className="mp-brand"><i aria-hidden="true" /><span><strong>접속자 없음</strong><small>POSTECH // EMERGENCY MESH 03</small></span></span>;
}

function EntryScreen({ busy, dialogueMode, error, onCreate, onJoin }: {
  busy: boolean;
  dialogueMode: DialogueMode;
  error: string | null;
  onCreate: (nickname: string, mode?: "multiplayer" | "solo-ai") => Promise<void>;
  onJoin: (code: string, nickname: string) => Promise<void>;
}) {
  const [mode, setMode] = useState<"create" | "join">("create");
  const [nickname, setNickname] = useState("");
  const [code, setCode] = useState("");
  function submit(event: FormEvent) {
    event.preventDefault();
    if (mode === "create") void onCreate(nickname, "multiplayer");
    else void onJoin(code, nickname);
  }
  return <main className="mp-entry">
    <section className="mp-entry-card">
      <header><Brand /><div className="mp-entry-status"><EngineBadge mode={dialogueMode} /><span className="mp-live-dot">03:17</span></div></header>
      <div className="mp-entry-copy">
        <p className="mp-kicker">1–4인 마피아식 나폴리탄 호러</p>
        <h1>사람이 본 것을<br />먼저 말하지 마세요.</h1>
        <p>각자 다른 건물을 조사하고 살아 있는 계정끼리 정보를 맞추세요. 상대가 괴물이라면 당신의 말투와 단서를 다음 사람에게 사용합니다.</p>
      </div>
      <div className="mp-mode-tabs"><button className={mode === "create" ? "is-active" : ""} onClick={() => setMode("create")} type="button">새 방 만들기</button><button className={mode === "join" ? "is-active" : ""} onClick={() => setMode("join")} type="button">초대 코드 참가</button></div>
      <form className="mp-entry-form" onSubmit={submit}>
        <label><span>닉네임</span><input autoComplete="off" maxLength={14} onChange={(event) => setNickname(event.target.value)} placeholder="게임에서 사용할 이름" value={nickname} /></label>
        {mode === "join" ? <label><span>초대 코드</span><input autoCapitalize="characters" autoComplete="off" className="mp-code-input" maxLength={6} onChange={(event) => setCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} placeholder="ABC123" value={code} /></label> : null}
        <button className="mp-primary" disabled={busy || nickname.trim().length < 2 || (mode === "join" && code.length !== 6)} type="submit">{busy ? "연결 중…" : mode === "create" ? "비상 연락망 열기" : "방에 들어가기"}</button>
      </form>
      <button className="mp-solo-launch" disabled={busy || nickname.trim().length < 2} onClick={() => void onCreate(nickname, "solo-ai")} type="button">
        <i>SOLO</i><span><strong>AI 동료로 혼자 체험</strong><small>도윤과 하린이 각자 조사하고 판단합니다. 둘 다 정답을 알지는 못합니다.</small></span><b>{busy ? "연결 중…" : "바로 시작 ›"}</b>
      </button>
      {error ? <p className="mp-form-error">{error}</p> : null}
      <div className="mp-rule-strip"><span><b>1</b> 개인별 현장 조사</span><span><b>2</b> 사람인지 직접 판별</span><span><b>3</b> 사망 후 시체 계정 관전</span></div>
    </section>
  </main>;
}

function Lobby({ room, busy, onLeave, onStart }: {
  room: PlayerRoomView;
  busy: boolean;
  onLeave: () => void;
  onStart: () => Promise<void>;
}) {
  const enough = room.players.length >= room.minimumPlayers;
  const [copied, setCopied] = useState(false);
  async function copyCode() {
    await navigator.clipboard.writeText(room.code).catch(() => undefined);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }
  return <main className="mp-lobby-shell">
    <section className="mp-lobby-card">
      <header><Brand /><button onClick={onLeave} type="button">나가기</button></header>
      <div className="mp-lobby-code">
        <span>초대 코드</span>
        <button aria-label="초대 코드 복사" onClick={copyCode} type="button"><strong>{room.code}</strong><small>{copied ? "복사됨" : "눌러서 복사"}</small></button>
      </div>
      <div className="mp-lobby-list">
        <div><h1>연락망 대기 중</h1><span>{room.players.length}/{room.maximumPlayers}</span></div>
        {room.players.map((player) => <p key={player.id}><i /><strong>{player.nickname}</strong>{player.isHost ? <b>방장</b> : <span>접속</span>}</p>)}
        {Array.from({ length: room.maximumPlayers - room.players.length }, (_, index) => <p className="is-empty" key={index}><i /><strong>응답 대기 중…</strong></p>)}
      </div>
      <p className="mp-lobby-note">게임이 시작되면 플레이어마다 다른 건물에 배정됩니다. 사람끼리의 채널은 괴물이 읽지 못합니다.</p>
      {room.isHost ? <button className="mp-primary" disabled={!enough || busy} onClick={() => void onStart()} type="button">{enough ? busy ? "시작 중…" : "사건 시작" : "두 명 이상 모여야 시작할 수 있습니다"}</button> : <div className="mp-waiting"><i /><span>방장이 게임을 시작하기를 기다리는 중</span></div>}
    </section>
  </main>;
}

function GameHeader({ dialogueMode, room, syncState, onLeave }: { dialogueMode: DialogueMode; room: PlayerRoomView; syncState: string; onLeave: () => void }) {
  return <header className="mp-header"><div className="mp-header-inner"><Brand /><div className="mp-case-meta"><span>{room.mode === "solo-ai" ? "SOLO · AI 동료 2명" : `ROOM ${room.code}`}</span><strong>{room.clock}</strong><small>{room.self.status === "dead" ? "관전 연결" : syncState}</small></div><div className="mp-header-actions"><EngineBadge mode={dialogueMode} /><button onClick={onLeave} type="button">연결 종료</button></div></div></header>;
}

function PlayerRoster({ room }: { room: PlayerRoomView }) {
  return <aside className="mp-roster">
    <div className="mp-panel-title"><span>생존자 신호</span><strong>{room.players.filter((player) => player.status === "alive").length}/{room.players.length}</strong></div>
    {room.players.map((player) => <article className={`mp-player ${player.status === "alive" ? "" : "is-lost"}`} key={player.id}>
      <i /><div><strong>{player.nickname}{player.id === room.self.id ? " · 나" : ""}{player.isBot ? <em>AI 동료</em> : null}</strong><span>{player.status === "alive" ? player.locationLabel ?? "배정 대기" : "송신 끊김"}</span></div>{player.contactLocked ? <b>선택 완료</b> : null}
    </article>)}
    <div className="mp-self-status">
      <p><span>남은 행동</span><strong>{room.self.actionsRemaining ?? 0}</strong></p>
    </div>
    <div className="mp-log">
      <span>최근 신호</span>
      {room.eventLog.slice(-4).reverse().map((event, index) => <p key={`${event}-${index}`}>{event}</p>)}
    </div>
  </aside>;
}

function PostHeader({ alias, sentAt, board }: { alias: string; sentAt: string; board: string }) {
  return <div className="mp-post-header"><i className="mp-avatar" /><p><strong>{alias}</strong><span>{sentAt} · {board}</span></p><b>⋮</b></div>;
}

function CandidateCard({ candidate, locked, spectator, onChat, onContact }: {
  candidate: PlayerRoomView["candidates"][number];
  locked: boolean;
  spectator: boolean;
  onChat: (accountId: AccountId) => void;
  onContact: (accountId: AccountId) => void;
}) {
  return <article className="mp-candidate">
    <PostHeader alias={candidate.alias} board={candidate.board} sentAt={candidate.sentAt} />
    <h3>{candidate.subject}</h3><p className="mp-post-body">{candidate.message}</p>
    <div className="mp-post-stats"><span>♡ {candidate.likes}</span><span>○ {candidate.comments}</span></div>
    <div className="mp-thread">{candidate.thread.map((comment) => <div className={comment.replyTo ? "is-reply" : ""} key={comment.id}><i className="mp-avatar is-small" /><p><strong>{comment.authorLabel}</strong><span>{comment.body}</span><small>{comment.sentAt}</small></p></div>)}</div>
    <footer><button disabled={spectator} onClick={() => onChat(candidate.accountId)} type="button">메시지</button><button className="is-contact" disabled={locked || spectator} onClick={() => onContact(candidate.accountId)} type="button">{locked ? "선택 완료" : "연락망에 남기기"}</button></footer>
  </article>;
}

function BoardView({ room, onChat, onContact }: {
  room: PlayerRoomView;
  onChat: (accountId: AccountId) => void;
  onContact: (accountId: AccountId) => void;
}) {
  const post = room.originPost;
  return <section className="mp-board">
    {post ? <article className="mp-origin"><PostHeader alias={post.author} board={post.board} sentAt={post.postedAt} /><h1>{post.title}</h1><p className="mp-post-body">{post.body}</p><div className="mp-origin-notice"><i>!</i><span>{post.notice}</span></div></article> : null}
    {room.corpseEvents.slice(-3).map((event) => <article className={`mp-corpse-post ${event.isMyCorpse ? "is-mine" : ""}`} key={event.id}><PostHeader alias={event.alias} board="자유게시판" sentAt={event.sentAt} /><p>{event.body}</p>{event.isMyCorpse ? <strong>이 글을 쓴 적 없음</strong> : null}</article>)}
    <div className="mp-section-heading"><span>응답 계정</span><small>말이 맞는다고 사람인 것은 아닙니다.</small></div>
    {room.candidates.map((candidate) => <CandidateCard candidate={candidate} key={candidate.accountId} locked={room.self.contactLocked} onChat={onChat} onContact={onContact} spectator={room.self.status === "dead"} />)}
  </section>;
}

function SceneView({ room, busy, onInspect }: {
  room: PlayerRoomView;
  busy: boolean;
  onInspect: (hotspotId: string) => Promise<void>;
}) {
  const [focusedHotspotId, setFocusedHotspotId] = useState<string | null>(null);
  const scene = room.assignment;
  if (!scene) return <section className="mp-empty-panel"><strong>배정된 조사 장소가 없습니다.</strong></section>;
  const focused = scene.hotspots.find((hotspot) => hotspot.id === focusedHotspotId) ?? null;
  const effectClass = (id: string) => {
    if (/light|lamp|camera|speaker|panel/.test(id)) return "is-flicker";
    if (/water|foot|drip|puddle/.test(id)) return "is-ripple";
    if (/door|gate|chain|handle/.test(id)) return "is-tremor";
    if (/paper|receipt|card|poster|note/.test(id)) return "is-glint";
    return "is-breathing";
  };
  async function focusHotspot(hotspot: NonNullable<typeof scene>["hotspots"][number]) {
    setFocusedHotspotId(hotspot.id);
    if (!hotspot.inspected) await onInspect(hotspot.id);
  }
  const focusStyle = focused ? {
    "--focus-x": `${focused.bounds.x + focused.bounds.width / 2}%`,
    "--focus-y": `${focused.bounds.y + focused.bounds.height / 2}%`,
  } as CSSProperties : undefined;
  return <section className="mp-scene-view">
    <header><div><span>FIELD VIEW // PRIVATE</span><h1>{scene.building} · {scene.floor}</h1><p>{scene.description}</p></div><strong>남은 조사 {room.self.actionsRemaining ?? 0}</strong></header>
    <div className="mp-scene">
      <img alt={`${scene.building} ${scene.floor} 조사 장면`} height={941} src={scene.imageSrc} width={1672} />
      {scene.hotspots.map((hotspot) => <button aria-label={hotspot.inspected ? `${hotspot.label} 다시 확대` : `${hotspot.label} 확대 조사`} className={`mp-hotspot-effect ${effectClass(hotspot.id)} ${hotspot.inspected ? "is-inspected" : ""}`} disabled={busy || (!hotspot.inspected && (room.self.status === "dead" || (room.self.actionsRemaining ?? 0) <= 0))} key={hotspot.id} onClick={() => void focusHotspot(hotspot)} style={{ left: `${hotspot.bounds.x}%`, top: `${hotspot.bounds.y}%`, width: `${hotspot.bounds.width}%`, height: `${hotspot.bounds.height}%` }} type="button" />)}
    </div>
    <div className="mp-private-warning"><i aria-hidden="true" /><p><strong>본 장면은 자동으로 공유되지 않습니다.</strong><span>빛이나 움직임이 이상한 곳을 눌러 확대하세요. 무엇을 봤는지는 직접 기억하고 전달해야 합니다.</span></p></div>
    {focused ? <div aria-label={`${focused.label} 확대 보기`} aria-modal="true" className="mp-inspection-layer" role="dialog">
      <button aria-label="확대 보기 닫기" className="mp-inspection-backdrop" onClick={() => setFocusedHotspotId(null)} type="button" />
      <section className="mp-inspection-panel">
        <header><div><span>OPTICAL ZOOM</span><strong>{focused.label}</strong></div><button aria-label="확대 보기 닫기" onClick={() => setFocusedHotspotId(null)} type="button">닫기</button></header>
        <div className="mp-inspection-image" style={focusStyle}><img alt="" height={941} src={scene.imageSrc} width={1672} /></div>
        <footer><i /><p><strong>확대 관찰 중</strong><span>이 화면은 기록으로 남지 않습니다.</span></p></footer>
      </section>
    </div> : null}
  </section>;
}

function TeamView({ room, busy, onSend }: {
  room: PlayerRoomView;
  busy: boolean;
  onSend: (body: string) => Promise<void>;
}) {
  const [draft, setDraft] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim()) return;
    const body = draft;
    setDraft("");
    await onSend(body);
  }
  return <section className="mp-team">
    <header><div><i /><p><strong>생존자 전용 채널</strong><span>살아 있는 플레이어만 송수신 가능</span></p></div><b>암호화됨</b></header>
    <div className="mp-team-messages">{room.teamMessages.length ? room.teamMessages.map((message) => <article className={message.playerId === room.self.id ? "is-self" : ""} key={message.id}><span>{message.nickname}{room.players.find((player) => player.id === message.playerId)?.isBot ? " · AI 동료" : ""}</span><p>{message.body}</p><small>{message.sentAt}</small></article>) : <div className="mp-team-empty"><strong>아직 공유된 정보가 없습니다.</strong><span>현장에서 본 것을 말할지, 일부러 숨길지 결정하세요.</span></div>}</div>
    <form onSubmit={submit}><textarea disabled={busy || room.self.status === "dead"} maxLength={120} onChange={(event) => setDraft(event.target.value)} placeholder={room.self.status === "dead" ? "사망한 플레이어는 송신할 수 없습니다." : "살아 있는 사람들에게만 보낼 메시지"} value={draft} /><button className="mp-primary" disabled={busy || !draft.trim() || room.self.status === "dead"} type="submit">보내기</button></form>
  </section>;
}

function AccountChat({ accountId, room, busy, dialogueMode, onClose, onSend }: {
  accountId: AccountId;
  room: PlayerRoomView;
  busy: boolean;
  dialogueMode: DialogueMode;
  onClose: () => void;
  onSend: (accountId: AccountId, body: string) => Promise<void>;
}) {
  const [draft, setDraft] = useState("");
  const [pendingBody, setPendingBody] = useState<string | null>(null);
  const candidate = room.candidates.find((item) => item.accountId === accountId);
  const messages = room.accountMessages.filter((message) => message.accountId === accountId && message.round === room.roundIndex);
  if (!candidate) return null;
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim()) return;
    const body = draft;
    setDraft("");
    setPendingBody(body);
    await onSend(accountId, body);
    setPendingBody(null);
  }
  const disabled = busy || room.self.status === "dead" || (room.self.actionsRemaining ?? 0) <= 0;
  return <div className="mp-chat-layer" role="dialog" aria-modal="true" aria-label={`${candidate.alias} 대화`}><button aria-label="대화 닫기" className="mp-chat-backdrop" onClick={onClose} type="button" /><aside className="mp-chat-panel">
    <header><div><i className="mp-avatar" /><p><strong>{candidate.alias}</strong><span>{candidate.trace}</span></p></div><div className="mp-chat-head-actions"><EngineBadge mode={dialogueMode} /><button aria-label="닫기" onClick={onClose} type="button">×</button></div></header>
    <div className="mp-chat-origin"><span>이 글에서 시작한 대화</span><strong>{candidate.subject}</strong></div>
    <div className="mp-chat-messages">{messages.length || pendingBody ? <>{messages.map((message) => <article className={message.sender === "player" ? "is-player" : ""} key={message.id}><span>{message.sender === "player" ? "나" : candidate.alias}</span><p>{message.body}</p><small>{message.sentAt}</small></article>)}{pendingBody ? <><article className="is-player is-pending"><span>나</span><p>{pendingBody}</p><small>전송됨</small></article><article className="mp-typing"><span>{candidate.alias}</span><p><i /><i /><i /></p><small>입력 중</small></article></> : null}</> : <div className="mp-chat-empty"><strong>무엇을 먼저 말할지 주의하세요.</strong><span>상대가 사람이 아니라면, 당신이 말한 정보와 말투를 다른 대화에서 사용할 수 있습니다.</span></div>}</div>
    <form onSubmit={submit}><div><span>행동 {room.self.actionsRemaining ?? 0}</span><small>{draft.length}/120</small></div><textarea disabled={disabled} maxLength={120} onChange={(event) => setDraft(event.target.value)} placeholder={disabled ? "지금은 메시지를 보낼 수 없습니다." : "직접 물어보세요."} value={draft} /><button className="mp-primary" disabled={disabled || !draft.trim()} type="submit">{busy ? "답장 기다리는 중…" : "메시지 보내기"}</button></form>
  </aside></div>;
}

function ContactDialog({ accountId, room, busy, onCancel, onConfirm }: {
  accountId: AccountId;
  room: PlayerRoomView;
  busy: boolean;
  onCancel: () => void;
  onConfirm: (accountId: AccountId) => Promise<void>;
}) {
  const candidate = room.candidates.find((item) => item.accountId === accountId);
  if (!candidate) return null;
  return <div className="mp-modal-layer" role="dialog" aria-modal="true"><section className="mp-confirm"><span>연락망 선택</span><h2>{candidate.alias}</h2><p>이 계정을 이번 구간의 연락 대상으로 남깁니다. 모든 생존자가 선택하면 다음 사건으로 넘어갑니다.</p><div><button disabled={busy} onClick={onCancel} type="button">다시 보기</button><button className="mp-primary" disabled={busy} onClick={() => void onConfirm(accountId)} type="button">{busy ? "연결 중…" : "이 계정 선택"}</button></div></section></div>;
}

function DeathEffect({ nickname, onFinish }: { nickname: string; onFinish: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(onFinish, 3600);
    return () => window.clearTimeout(timer);
  }, [onFinish]);
  return <div className="mp-death" role="alert"><div className="mp-claws"><i /><i /><i /></div><div className="mp-death-copy"><span>SIGNAL LOST</span><h1>화면이 꺼졌다.</h1><p>{nickname} 계정은<br />방금 새 글을 올렸다.</p></div></div>;
}

function DeathChoice({ nickname, onLeave, onWatch }: { nickname: string; onLeave: () => void; onWatch: () => void }) {
  return <div className="mp-death-choice" role="dialog" aria-modal="true" aria-label="사망 후 선택"><section>
    <span>ACCOUNT STILL ACTIVE</span>
    <h1>내가 쓰지 않은 글이<br />내 이름으로 올라왔다.</h1>
    <p><strong>{nickname}</strong> 계정은 아직 접속 중입니다. 남아서 이 계정이 누구를 속이는지 지켜볼 수 있습니다.</p>
    <div><button onClick={onLeave} type="button">연락망 나가기</button><button className="mp-primary" onClick={onWatch} type="button">내 계정 지켜보기</button></div>
  </section></div>;
}

function PostmortemView({ room, onLeave }: { room: PlayerRoomView; onLeave: () => void }) {
  const myEvents = room.corpseEvents.filter((event) => event.isMyCorpse);
  return <main className="mp-postmortem">
    <header><Brand /><div><span>POSTMORTEM FEED</span><strong>{room.clock}</strong></div></header>
    <section className="mp-postmortem-shell">
      <div className="mp-postmortem-title"><span>관전 전용 · 개입 불가</span><h1>내 이름으로<br />계속 말하고 있다.</h1><p>새 글이 올라올 때마다 계정은 살아 있을 때 들은 말에 조금 더 가까워집니다.</p></div>
      <div className="mp-postmortem-feed">{myEvents.length ? myEvents.map((event, index) => <article key={event.id}><header><i /><div><strong>{event.alias}</strong><span>내 계정 · 송신 위치 불명 · {event.sentAt}</span></div><b>{String(index + 1).padStart(2, "0")}</b></header><p>{event.body}</p></article>) : <div><strong>아직 아무 글도 올라오지 않았다.</strong><span>하지만 계정은 접속 중이다.</span></div>}</div>
      <aside><p><span>생존 신호</span><strong>{room.players.filter((player) => player.status === "alive").length}</strong></p><p><span>시체 계정</span><strong>{room.players.filter((player) => player.status !== "alive").length}</strong></p><button onClick={onLeave} type="button">관전 종료</button></aside>
    </section>
  </main>;
}

function Ending({ room, onLeave }: { room: PlayerRoomView; onLeave: () => void }) {
  const survived = room.ending === "survived";
  const status = survived ? "04:00 · RELAY RESTORED" : room.ending === "timeout" ? "04:00 · SIGNAL EXPIRED" : "ALL HUMAN SIGNALS LOST";
  return <main className="mp-ending"><section><div className="mp-ending-header"><Brand /><span>{status}</span></div><h1>{survived ? "새벽 네 시까지 사람의 목소리가 남았다." : "마지막 사람의 화면도 꺼졌다."}</h1><p>{survived ? "서로 본 장면을 맞춰 인간 연락망을 지켰습니다." : "그런데 방금 전까지 쓰던 계정들이 하나씩 다시 접속하고 있습니다."}</p><div>{room.players.map((player) => <p key={player.id}><span>{player.nickname}</span><strong className={player.status === "alive" ? "is-alive" : "is-dead"}>{player.status === "alive" ? "생존" : "계정만 접속 중"}</strong></p>)}</div><button className="mp-primary" onClick={onLeave} type="button">처음으로</button></section></main>;
}

export default function Home() {
  const [session, setSession] = useState<RoomSession | null>(null);
  const [room, setRoom] = useState<PlayerRoomView | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncState, setSyncState] = useState("연결됨");
  const [tab, setTab] = useState<GameTab>("board");
  const [activeAccountId, setActiveAccountId] = useState<AccountId | null>(null);
  const [contactAccountId, setContactAccountId] = useState<AccountId | null>(null);
  const [deathFx, setDeathFx] = useState(false);
  const [deathChoice, setDeathChoice] = useState(false);
  const [postmortem, setPostmortem] = useState(false);
  const [dialogueMode, setDialogueMode] = useState<DialogueMode>("checking");
  const previousStatus = useRef<PlayerRoomView["self"]["status"] | null>(null);

  const saveSession = useCallback((next: RoomSession | null) => {
    setSession(next);
    if (next) localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    else localStorage.removeItem(SESSION_KEY);
  }, []);

  const leave = useCallback(() => {
    saveSession(null);
    setRoom(null);
    setError(null);
    setActiveAccountId(null);
    setContactAccountId(null);
    setDeathChoice(false);
    setPostmortem(false);
    previousStatus.current = null;
  }, [saveSession]);

  useEffect(() => {
    let stopped = false;
    void fetchDialogueRuntime().then((runtime) => {
      if (!stopped) setDialogueMode(runtime.dialogueMode);
    }).catch(() => {
      if (!stopped) setDialogueMode("local");
    });
    return () => { stopped = true; };
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem(SESSION_KEY);
    if (!stored) return;
    try {
      const parsed = JSON.parse(stored) as RoomSession;
      if (parsed.code && parsed.playerId && parsed.token) {
        const timer = window.setTimeout(() => setSession(parsed), 0);
        return () => window.clearTimeout(timer);
      }
    } catch {
      localStorage.removeItem(SESSION_KEY);
    }
  }, []);

  useEffect(() => {
    if (!session) return;
    let stopped = false;
    let running = false;
    async function refresh() {
      if (running) return;
      running = true;
      try {
        const next = await fetchRoom(session!);
        if (!stopped) {
          setRoom((current) => !current || next.revision >= current.revision ? next : current);
          setSyncState("연결됨");
          setError(null);
        }
      } catch (caught) {
        if (!stopped) {
          setSyncState("재연결 중");
          setError(caught instanceof Error ? caught.message : "방에 다시 연결하지 못했습니다.");
        }
      } finally {
        running = false;
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 1500);
    return () => { stopped = true; window.clearInterval(timer); };
  }, [session]);

  useEffect(() => {
    const status = room?.self.status ?? null;
    if (previousStatus.current === "alive" && status === "dead") {
      setActiveAccountId(null);
      setContactAccountId(null);
      setDeathFx(true);
      setTab("board");
    }
    previousStatus.current = status;
  }, [room?.self.status]);

  useEffect(() => {
    if (!postmortem || !session || room?.self.status !== "dead") return;
    let running = false;
    const tick = async () => {
      if (running) return;
      running = true;
      try {
        const result = await sendRoomAction(session, { type: "spectate_tick" });
        setRoom((current) => !current || result.room.revision >= current.revision ? result.room : current);
      } catch {
        // The regular room poll keeps the spectator connected after transient failures.
      } finally {
        running = false;
      }
    };
    const timer = window.setInterval(tick, 3200);
    return () => window.clearInterval(timer);
  }, [postmortem, room?.self.status, session]);

  const act = useCallback(async (action: MultiplayerAction) => {
    if (!session) return;
    setBusy(true);
    setError(null);
    try {
      const result = await sendRoomAction(session, action);
      setRoom(result.room);
      if (result.dialogueMode) setDialogueMode(result.dialogueMode);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "행동을 처리하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  }, [session]);

  async function handleCreate(nickname: string, mode: "multiplayer" | "solo-ai" = "multiplayer") {
    setBusy(true);
    setError(null);
    try {
      const result = await createRoom(nickname, mode);
      saveSession(result.session);
      setRoom(result.room);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "방을 만들지 못했습니다.");
    } finally {
      setBusy(false);
    }
  }

  async function handleJoin(code: string, nickname: string) {
    setBusy(true);
    setError(null);
    try {
      const result = await joinRoom(code, nickname);
      saveSession(result.session);
      setRoom(result.room);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "방에 참가하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  }

  if (!session) return <EntryScreen busy={busy} dialogueMode={dialogueMode} error={error} onCreate={handleCreate} onJoin={handleJoin} />;
  if (!room) return <main className="mp-loading"><Brand /><span>비상 연락망에 다시 연결하는 중…</span>{error ? <button onClick={leave} type="button">처음으로</button> : null}</main>;
  if (room.phase === "lobby") return <Lobby busy={busy} onLeave={leave} onStart={() => act({ type: "start" })} room={room} />;
  if (postmortem) return <PostmortemView onLeave={leave} room={room} />;
  if (room.phase === "ended") return <><Ending onLeave={leave} room={room} />{deathFx ? <DeathEffect nickname={room.self.nickname} onFinish={() => { setDeathFx(false); setDeathChoice(true); }} /> : null}{deathChoice ? <DeathChoice nickname={room.self.nickname} onLeave={leave} onWatch={() => { setDeathChoice(false); setPostmortem(true); }} /> : null}</>;

  return <main className={`mp-game ${room.self.status === "dead" ? "is-spectating" : ""}`}>
    <GameHeader dialogueMode={dialogueMode} onLeave={leave} room={room} syncState={syncState} />
    {error ? <div className="mp-error-banner">{error}<button onClick={() => setError(null)} type="button">×</button></div> : null}
    <div className="mp-layout">
      <PlayerRoster room={room} />
      <section className="mp-workspace">
        <nav className="mp-tabs"><button className={tab === "board" ? "is-active" : ""} onClick={() => setTab("board")} type="button"><span>게시판</span><small>{room.candidates.length + room.corpseEvents.length}</small></button><button className={tab === "scene" ? "is-active" : ""} onClick={() => setTab("scene")} type="button"><span>내 조사</span><small>{room.assignment?.hotspots.filter((item) => item.inspected).length ?? 0}</small></button><button className={tab === "team" ? "is-active" : ""} onClick={() => setTab("team")} type="button"><span>생존자 채널</span><small>{room.teamMessages.length}</small></button></nav>
        {room.mode === "solo-ai" ? <div className="mp-solo-status"><i /><p><strong>AI 동료도 제한된 정보만 봅니다.</strong><span>조사는 자동으로 하지만 판단은 틀릴 수 있고, 괴물에게 먼저 말을 걸 수도 있습니다.</span></p></div> : null}
        {room.self.status === "dead" ? <div className="mp-spectator-strip"><i /><span>관전 중 · 살아 있는 플레이어에게 개입할 수 없습니다.</span></div> : null}
        {tab === "board" ? <BoardView onChat={setActiveAccountId} onContact={setContactAccountId} room={room} /> : null}
        {tab === "scene" ? <SceneView busy={busy} onInspect={(hotspotId) => act({ type: "inspect", hotspotId })} room={room} /> : null}
        {tab === "team" ? <TeamView busy={busy} onSend={(body) => act({ type: "team_message", body })} room={room} /> : null}
      </section>
      <aside className="mp-objective">
        <div className="mp-panel-title"><span>이번 구간</span><strong>{room.roundNumber}/4</strong></div>
        <h2>연락할 계정 하나를 고르세요.</h2>
        <p>모든 생존자가 선택하면 다음 게시글이 열립니다.</p>
        <div>{room.candidates.map((candidate) => <button disabled={room.self.contactLocked || room.self.status === "dead"} key={candidate.accountId} onClick={() => setContactAccountId(candidate.accountId)} type="button"><span>{candidate.alias}</span><b>›</b></button>)}</div>
        <small>{room.mode === "solo-ai" ? "AI 동료의 선택은 이미 끝났습니다. 당신의 판단이 구간을 진행시킵니다." : "맞는 정보를 말하는 계정도 이미 누군가의 말을 훔쳤을 수 있습니다."}</small>
      </aside>
    </div>
    <nav className="mp-mobile-nav"><button className={tab === "board" ? "is-active" : ""} onClick={() => setTab("board")} type="button">게시판</button><button className={tab === "scene" ? "is-active" : ""} onClick={() => setTab("scene")} type="button">내 조사</button><button className={tab === "team" ? "is-active" : ""} onClick={() => setTab("team")} type="button">생존자 채널</button></nav>
    {activeAccountId ? <AccountChat accountId={activeAccountId} busy={busy} dialogueMode={dialogueMode} onClose={() => setActiveAccountId(null)} onSend={(accountId, body) => act({ type: "account_message", accountId, body })} room={room} /> : null}
    {contactAccountId ? <ContactDialog accountId={contactAccountId} busy={busy} onCancel={() => setContactAccountId(null)} onConfirm={async (accountId) => { await act({ type: "contact", accountId }); setContactAccountId(null); setTab("board"); }} room={room} /> : null}
    {deathFx ? <DeathEffect nickname={room.self.nickname} onFinish={() => { setDeathFx(false); setDeathChoice(true); }} /> : null}
    {deathChoice ? <DeathChoice nickname={room.self.nickname} onLeave={leave} onWatch={() => { setDeathChoice(false); setPostmortem(true); }} /> : null}
  </main>;
}
