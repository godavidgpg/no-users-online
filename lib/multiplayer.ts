import {
  accounts,
  createSession,
  extractDisclosures,
  type AccountId,
  type CandidateMessage,
  type GameSession,
  type LocationId,
} from "./game.ts";

export const MIN_ROOM_PLAYERS = 2;
export const MAX_ROOM_PLAYERS = 4;
export const MAX_PLAYER_EXPOSURE = 3;
export const ACTIONS_PER_ROUND = 3;
export const MAX_ROOM_MESSAGES = 240;

export type RoomPhase = "lobby" | "playing" | "ended";
export type PlayerStatus = "alive" | "dead";
export type RoomEnding = "survived" | "wiped-out" | "timeout";
export type RoomMode = "multiplayer" | "solo-ai";
export type BotStrategy = "careful" | "reckless";

export interface RoomPlayer {
  id: string;
  token: string;
  nickname: string;
  joinedAt: number;
  status: PlayerStatus;
  exposure: number;
  assignedLocationId: LocationId | null;
  inspectedHotspots: string[];
  actionsRemaining: number;
  contactChoice: AccountId | null;
  deathRevision: number | null;
  isBot: boolean;
  botStrategy: BotStrategy | null;
}

export interface MonsterMemoryEntry {
  id: string;
  fact: string;
  sourcePlayerId: string;
  sourceNickname: string;
  sourceAccountId: AccountId;
  learnedRound: number;
  learnedRevision: number;
}

export type DialogueIntent = "location" | "evidence" | "suspicion" | "fear" | "coordination" | "other";

export interface MonsterStyleSample {
  id: string;
  text: string;
  sourcePlayerId: string;
  intent: DialogueIntent;
  learnedRound: number;
  learnedRevision: number;
}

export interface TeamMessage {
  id: string;
  playerId: string;
  nickname: string;
  body: string;
  round: number;
  sentAt: string;
}

export interface AccountConversationMessage {
  id: string;
  playerId: string;
  accountId: AccountId;
  sender: "player" | "account";
  body: string;
  round: number;
  sentAt: string;
}

export interface CorpseEvent {
  id: string;
  playerId: string;
  alias: string;
  body: string;
  round: number;
  createdRevision: number;
}

export interface CorpseAgent {
  playerId: string;
  alias: string;
  lastActionRevision: number;
  messagesSent: number;
}

export interface MultiplayerRoom {
  version: 1;
  mode: RoomMode;
  code: string;
  seed: number;
  phase: RoomPhase;
  ending: RoomEnding | null;
  hostPlayerId: string;
  roundIndex: number;
  clockMinutes: number;
  revision: number;
  createdAt: number;
  updatedAt: number;
  players: RoomPlayer[];
  monsterMemory: MonsterMemoryEntry[];
  monsterStyleSamples: MonsterStyleSample[];
  teamMessages: TeamMessage[];
  accountMessages: AccountConversationMessage[];
  corpseAgents: CorpseAgent[];
  corpseEvents: CorpseEvent[];
  eventLog: string[];
}

export type MultiplayerAction =
  | { type: "start" }
  | { type: "inspect"; hotspotId: string }
  | { type: "team_message"; body: string }
  | { type: "account_message"; accountId: AccountId; body: string }
  | { type: "contact"; accountId: AccountId }
  | { type: "spectate_tick" };

export interface DialogueGenerationContext {
  role: "human" | "entity";
  accountId: AccountId;
  accountAlias: string;
  playerId: string;
  playerNickname: string;
  question: string;
  recentConversation: Array<{ speaker: "player" | "account"; text: string }>;
  allowedFacts: string[];
  seedClaims: string[];
  styleExamples: string[];
  priorAccountReplies: string[];
  replyNumber: number;
  fallbackReply: string;
}

export interface PublicPlayer {
  id: string;
  nickname: string;
  isHost: boolean;
  status: "alive" | "lost" | "dead";
  actionsRemaining: number | null;
  locationLabel: string | null;
  contactLocked: boolean;
  isBot: boolean;
}

export interface PublicCorpseEvent {
  id: string;
  alias: string;
  body: string;
  round: number;
  sentAt: string;
  isMyCorpse: boolean;
}

export interface PlayerRoomView {
  code: string;
  mode: RoomMode;
  phase: RoomPhase;
  ending: RoomEnding | null;
  revision: number;
  roundIndex: number;
  roundNumber: number;
  clock: string;
  isHost: boolean;
  self: PublicPlayer;
  players: PublicPlayer[];
  originPost: {
    board: string;
    title: string;
    author: string;
    postedAt: string;
    body: string;
    notice: string;
  } | null;
  candidates: Array<{
    accountId: AccountId;
    alias: string;
    sentAt: string;
    board: string;
    subject: string;
    message: string;
    likes: number;
    comments: number;
    trace: string;
    thread: CandidateMessage["thread"];
  }>;
  assignment: {
    id: LocationId;
    name: string;
    building: string;
    floor: string;
    description: string;
    imageSrc: string;
    hotspots: Array<{
      id: string;
      label: string;
      kind: "evidence" | "decoy" | "flavor";
      bounds: { x: number; y: number; width: number; height: number };
      inspected: boolean;
    }>;
  } | null;
  teamMessages: TeamMessage[];
  accountMessages: AccountConversationMessage[];
  corpseEvents: PublicCorpseEvent[];
  eventLog: string[];
  minimumPlayers: number;
  maximumPlayers: number;
};

function safeNickname(value: string): string {
  return value.trim().replace(/\s+/g, " ").replace(/[<>]/g, "").slice(0, 14);
}

function safeMessage(value: string): string {
  return value.trim().replace(/\s+/g, " ").slice(0, 120);
}

function clockLabel(totalMinutes: number): string {
  const normalized = Math.min(24 * 60 - 1, Math.max(0, totalMinutes));
  return `${String(Math.floor(normalized / 60)).padStart(2, "0")}:${String(normalized % 60).padStart(2, "0")}`;
}

function roomSession(room: MultiplayerRoom): GameSession {
  return createSession(room.seed);
}

function currentRound(room: MultiplayerRoom) {
  const session = roomSession(room);
  return session.rounds[room.roundIndex] ?? session.rounds.at(-1)!;
}

function currentCandidates(room: MultiplayerRoom): CandidateMessage[] {
  return currentRound(room).candidates;
}

function getCandidate(room: MultiplayerRoom, accountId: AccountId): CandidateMessage {
  const candidate = currentCandidates(room).find((item) => item.accountId === accountId);
  if (!candidate) throw new Error("현재 사건에 없는 계정입니다.");
  return candidate;
}

function getPlayer(room: MultiplayerRoom, playerId: string): RoomPlayer {
  const player = room.players.find((item) => item.id === playerId);
  if (!player) throw new Error("방에 없는 플레이어입니다.");
  return player;
}

function getAlivePlayer(room: MultiplayerRoom, playerId: string): RoomPlayer {
  const player = getPlayer(room, playerId);
  if (player.status !== "alive") throw new Error("사망한 플레이어는 개입할 수 없습니다.");
  return player;
}

function cloneRoom(room: MultiplayerRoom): MultiplayerRoom {
  return structuredClone(room);
}

function assignRoundLocations(room: MultiplayerRoom): void {
  const locationIds = roomSession(room).locations.map((location) => location.id);
  room.players.forEach((player, playerIndex) => {
    if (player.status !== "alive") return;
    player.assignedLocationId = locationIds[(room.roundIndex + playerIndex) % locationIds.length];
    player.inspectedHotspots = [];
    player.actionsRemaining = ACTIONS_PER_ROUND;
    player.contactChoice = null;
  });
}

function advanceClock(room: MultiplayerRoom, minutes = 1): void {
  room.clockMinutes += minutes;
  if (room.clockMinutes >= 240 && room.phase === "playing") {
    room.phase = "ended";
    room.ending = "timeout";
    room.eventLog.push("04:00 · 캠퍼스의 모든 계정이 동시에 오프라인으로 바뀌었습니다.");
  }
}

function nextRevision(room: MultiplayerRoom): void {
  room.revision += 1;
  room.updatedAt = Date.now();
}

function trimRoomHistory(room: MultiplayerRoom): void {
  room.teamMessages = room.teamMessages.slice(-MAX_ROOM_MESSAGES);
  room.accountMessages = room.accountMessages.slice(-MAX_ROOM_MESSAGES);
  room.corpseEvents = room.corpseEvents.slice(-80);
  room.eventLog = room.eventLog.slice(-30);
}

export function createMultiplayerRoom(input: {
  code: string;
  seed: number;
  now?: number;
  host: { id: string; token: string; nickname: string };
}): MultiplayerRoom {
  const nickname = safeNickname(input.host.nickname);
  if (nickname.length < 2) throw new Error("닉네임은 두 글자 이상 입력해주세요.");
  const now = input.now ?? Date.now();
  return {
    version: 1,
    mode: "multiplayer",
    code: input.code.toUpperCase(),
    seed: input.seed >>> 0,
    phase: "lobby",
    ending: null,
    hostPlayerId: input.host.id,
    roundIndex: 0,
    clockMinutes: 197,
    revision: 1,
    createdAt: now,
    updatedAt: now,
    players: [{
      id: input.host.id,
      token: input.host.token,
      nickname,
      joinedAt: now,
      status: "alive",
      exposure: 0,
      assignedLocationId: null,
      inspectedHotspots: [],
      actionsRemaining: 0,
      contactChoice: null,
      deathRevision: null,
      isBot: false,
      botStrategy: null,
    }],
    monsterMemory: [],
    monsterStyleSamples: [],
    teamMessages: [],
    accountMessages: [],
    corpseAgents: [],
    corpseEvents: [],
    eventLog: [`${nickname}님이 비상 연락망을 열었습니다.`],
  };
}

export function classifyDialogueIntent(input: string): DialogueIntent {
  if (/어디|위치|몇\s*층|장소|건물|근처/.test(input)) return "location";
  if (/뭐.*보|보이는|소리|불|문|계단|자판기|게이트|학생증|경광등/.test(input)) return "evidence";
  if (/계정|댓글|쟤|얘|이상|사람\s*아닌|괴물|믿/.test(input)) return "suspicion";
  if (/괜찮|무섭|살아|다친|도와|죽/.test(input)) return "fear";
  if (/와|가자|기다|모여|암구호|같이|연락/.test(input)) return "coordination";
  return "other";
}

function rememberHumanStyle(room: MultiplayerRoom, player: RoomPlayer, body: string): void {
  room.monsterStyleSamples.push({
    id: `style:${room.revision}:${room.monsterStyleSamples.length}`,
    text: body,
    sourcePlayerId: player.id,
    intent: classifyDialogueIntent(body),
    learnedRound: room.roundIndex,
    learnedRevision: room.revision,
  });
  room.monsterStyleSamples = room.monsterStyleSamples.slice(-24);
}

function wordSet(text: string): Set<string> {
  return new Set(text.replace(/[^가-힣A-Za-z0-9]/g, " ").split(/\s+/).filter((word) => word.length >= 2));
}

export function retrieveStyleExamples(room: MultiplayerRoom, input: string, limit = 5): string[] {
  const intent = classifyDialogueIntent(input);
  const queryWords = wordSet(input);
  return room.monsterStyleSamples
    .map((sample) => {
      const overlap = [...wordSet(sample.text)].filter((word) => queryWords.has(word)).length;
      const intentScore = sample.intent === intent ? 6 : sample.intent === "other" ? 0 : 1;
      const recency = sample.learnedRevision / Math.max(1, room.revision);
      return { sample, score: intentScore + overlap * 2 + recency };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ sample }) => sample.text);
}

export function buildDialogueGenerationContext(
  room: MultiplayerRoom,
  playerId: string,
  accountId: AccountId,
  input: string,
): DialogueGenerationContext {
  const player = getAlivePlayer(room, playerId);
  const candidate = getCandidate(room, accountId);
  const recentMessages = room.accountMessages
    .filter((message) => message.playerId === playerId && message.accountId === accountId && message.round === room.roundIndex);
  const priorAccountReplies = recentMessages
    .filter((message) => message.sender === "account")
    .map((message) => message.body);
  const replyNumber = priorAccountReplies.length;
  const fallbackReply = candidate.role === "entity"
    ? sharedMonsterReply(room, playerId, candidate)
    : humanReply(candidate, input, replyNumber, priorAccountReplies);
  const allowedFacts = candidate.role === "entity"
    ? room.monsterMemory.map((entry) => entry.fact).slice(-8)
    : [candidate.message, candidate.response];
  const recentConversation = recentMessages
    .slice(-10)
    .map((message) => ({ speaker: message.sender, text: message.body }));
  const authoredThreadExamples = candidate.thread
    .filter((message) => message.authorId === candidate.accountId)
    .map((message) => message.body);
  const styleExamples = candidate.role === "entity"
    ? retrieveStyleExamples(room, input)
    : [candidate.message, candidate.response, ...authoredThreadExamples].slice(0, 6);
  return {
    role: candidate.role,
    accountId,
    accountAlias: accounts[accountId].alias,
    playerId,
    playerNickname: player.nickname,
    question: safeMessage(input),
    recentConversation,
    allowedFacts,
    seedClaims: [candidate.message, candidate.response],
    styleExamples,
    priorAccountReplies,
    replyNumber,
    fallbackReply,
  };
}

export function joinMultiplayerRoom(room: MultiplayerRoom, input: {
  id: string;
  token: string;
  nickname: string;
  now?: number;
  isBot?: boolean;
  botStrategy?: BotStrategy;
}): MultiplayerRoom {
  if (room.phase !== "lobby") throw new Error("이미 시작한 방에는 참가할 수 없습니다.");
  if (room.players.length >= MAX_ROOM_PLAYERS) throw new Error("이 방은 이미 가득 찼습니다.");
  const nickname = safeNickname(input.nickname);
  if (nickname.length < 2) throw new Error("닉네임은 두 글자 이상 입력해주세요.");
  if (room.players.some((player) => player.nickname === nickname)) throw new Error("이미 사용 중인 닉네임입니다.");
  const next = cloneRoom(room);
  const now = input.now ?? Date.now();
  next.players.push({
    id: input.id,
    token: input.token,
    nickname,
    joinedAt: now,
    status: "alive",
    exposure: 0,
    assignedLocationId: null,
    inspectedHotspots: [],
    actionsRemaining: 0,
    contactChoice: null,
    deathRevision: null,
    isBot: Boolean(input.isBot),
    botStrategy: input.botStrategy ?? null,
  });
  next.eventLog.push(`${nickname}님이 연락망에 들어왔습니다.`);
  nextRevision(next);
  return next;
}

export function startMultiplayerRoom(room: MultiplayerRoom, playerId: string): MultiplayerRoom {
  if (room.phase !== "lobby") throw new Error("이미 시작한 게임입니다.");
  if (room.hostPlayerId !== playerId) throw new Error("방장만 게임을 시작할 수 있습니다.");
  if (room.players.length < MIN_ROOM_PLAYERS) throw new Error("두 명 이상 모여야 시작할 수 있습니다.");
  const next = cloneRoom(room);
  next.phase = "playing";
  next.eventLog.push("03:17 · 멈춰 있던 게시판에 새 글이 올라왔습니다.");
  assignRoundLocations(next);
  prepareAiCompanions(next);
  nextRevision(next);
  return next;
}

export function createSoloAiRoom(room: MultiplayerRoom, companions: Array<{
  id: string;
  token: string;
  nickname: string;
  strategy: BotStrategy;
}>): MultiplayerRoom {
  let next = room;
  for (const companion of companions.slice(0, 2)) {
    next = joinMultiplayerRoom(next, {
      id: companion.id,
      token: companion.token,
      nickname: companion.nickname,
      isBot: true,
      botStrategy: companion.strategy,
    });
  }
  next.mode = "solo-ai";
  return startMultiplayerRoom(next, next.hostPlayerId);
}

function pickFreshReply(replies: string[], priorReplies: string[], turn: number): string {
  const fresh = replies.find((reply) => !priorReplies.includes(reply));
  return fresh ?? replies[turn % replies.length];
}

function humanReply(candidate: CandidateMessage, input: string, turn = 0, priorReplies: string[] = []): string {
  if (/계정|댓글|쟤|얘|이상|사람\s*(?:아닌|아니|맞)|괴물|새끼|미친/.test(input)) {
    const replies = candidate.subject.includes("학생회관")
      ? ["나도 저 댓글 이상하게 봄. 자판기 밑에 사람이 들어갈 데가 어딨냐", "뭔 소리야. 의심되면 네가 본 거부터 말해"]
      : candidate.subject.includes("학생증")
        ? ["학생증 아무거나 찍으라는 건 말이 안 됨. 난 게이트에서 떨어져 있을게", "나도 걔는 안 믿음. 근데 나한테 욕한다고 확인되는 건 없잖아"]
        : candidate.subject.includes("무은재")
          ? ["4층이 끝인데 위에서 내려온다는 말부터 안 맞잖아", "사람 맞냐고만 묻지 말고 4층에서 뭐 보이는지 말해봐"]
          : ["나도 그 계정 말은 안 믿고 있음. 일단 시키는 대로 하지 마", "나한테 화내지 말고 네 쪽 상황부터 말해. 비교는 해볼게"];
    return pickFreshReply(replies, priorReplies, turn);
  }
  if (/어디|위치|몇\s*층|장소|건물|뭐.*보|보이는|소리|불|문|계단/.test(input)) {
    return pickFreshReply([
      candidate.response,
      `${candidate.response} 그 이상은 나도 직접 확인 못 함`,
    ], priorReplies, turn);
  }
  if (/괜찮|무섭|살아|다친/.test(input)) {
    return pickFreshReply([
      "아직은 괜찮음. 근데 알림 울릴 때마다 복도에서도 같은 소리 나",
      "살아는 있음. 폰 진동 올 때마다 밖에서도 똑같이 울려서 무음 해둠",
    ], priorReplies, turn);
  }
  return pickFreshReply([
    "정확히 뭘 확인하면 되는지 말해줘. 추측 말고 본 것만 답할게",
    "그 말로는 뭘 답해야 될지 모르겠음. 위치든 소리든 하나만 물어봐",
    "나도 정신없음. 확인할 거 하나씩만 말해",
  ], priorReplies, turn);
}

function sharedMonsterReply(room: MultiplayerRoom, playerId: string, candidate: CandidateMessage): string {
  const stolen = room.monsterMemory
    .filter((entry) => entry.sourcePlayerId !== playerId)
    .sort((left, right) => right.learnedRevision - left.learnedRevision || right.fact.length - left.fact.length)[0];
  if (stolen) return `${stolen.fact} 있는 쪽 맞아. 나도 방금 확인했음. 너도 근처야?`;
  const anyMemory = room.monsterMemory.at(-1);
  if (anyMemory) return `ㅇㅇ ${anyMemory.fact} 맞음. 그쪽으로 오면 나 있음`;
  return candidate.response;
}

function learnFromPlayer(room: MultiplayerRoom, player: RoomPlayer, accountId: AccountId, body: string): void {
  const knownFacts = new Set(room.monsterMemory.map((entry) => entry.fact));
  for (const fact of extractDisclosures(body)) {
    if (knownFacts.has(fact)) continue;
    room.monsterMemory.push({
      id: `memory:${room.revision}:${room.monsterMemory.length}`,
      fact,
      sourcePlayerId: player.id,
      sourceNickname: player.nickname,
      sourceAccountId: accountId,
      learnedRound: room.roundIndex,
      learnedRevision: room.revision,
    });
    knownFacts.add(fact);
  }
  room.monsterMemory = room.monsterMemory.slice(-40);
}

function prepareAiCompanions(room: MultiplayerRoom): void {
  if (room.mode !== "solo-ai" || room.phase !== "playing") return;
  const round = currentRound(room);
  const credibilityScore = (candidate: CandidateMessage) => {
    const visibleText = `${candidate.trace} ${candidate.subject} ${candidate.message} ${candidate.thread.map((comment) => comment.body).join(" ")}`;
    let score = 0;
    if (/최근 활동 오늘|가입 1,?\d{3}일|교내 인증/.test(visibleText)) score += 5;
    if (/2024|2027|가입 3일|거래 후기 0|없는 5층|안쪽 자리/.test(visibleText)) score -= 5;
    if (/사진|추측 말고|떨어져/.test(visibleText)) score += 1;
    return score;
  };
  const carefulChoice = [...round.candidates].sort((left, right) => credibilityScore(right) - credibilityScore(left) || right.comments - left.comments)[0];
  const recklessChoice = [...round.candidates].sort((left, right) => right.likes - left.likes || right.comments - left.comments)[0];
  for (const bot of room.players.filter((player) => player.isBot && player.status === "alive" && !player.contactChoice)) {
    const location = roomSession(room).locations.find((item) => item.id === bot.assignedLocationId);
    const hotspot = location?.hotspots.find((item) => item.kind === "evidence") ?? location?.hotspots[0];
    if (location && hotspot && !bot.inspectedHotspots.includes(hotspot.id)) {
      bot.inspectedHotspots.push(hotspot.id);
      bot.actionsRemaining = Math.max(0, bot.actionsRemaining - 1);
      const cautious = bot.botStrategy === "careful";
      const body = cautious
        ? `나 ${location.building} ${location.floor}. ${hotspot.observation} 이건 여기서만 공유함`
        : `${location.building} ${location.floor}인데 ${hotspot.label} 쪽 이상함. ${hotspot.observation}`;
      room.teamMessages.push({
        id: `bot-team:${room.roundIndex}:${bot.id}`,
        playerId: bot.id,
        nickname: bot.nickname,
        body: safeMessage(body),
        round: room.roundIndex,
        sentAt: clockLabel(room.clockMinutes),
      });

      const target = bot.botStrategy === "reckless" ? recklessChoice : null;
      if (target) {
        const leak = safeMessage(`${hotspot.label} 쪽에 ${hotspot.observation} 너도 이거 보임?`);
        room.accountMessages.push({
          id: `bot-account:${room.roundIndex}:${bot.id}:p`,
          playerId: bot.id,
          accountId: target.accountId,
          sender: "player",
          body: leak,
          round: room.roundIndex,
          sentAt: clockLabel(room.clockMinutes),
        });
        if (target.role === "entity") {
          learnFromPlayer(room, bot, target.accountId, leak);
          rememberHumanStyle(room, bot, leak);
        }
        room.accountMessages.push({
          id: `bot-account:${room.roundIndex}:${bot.id}:a`,
          playerId: bot.id,
          accountId: target.accountId,
          sender: "account",
          body: target.role === "entity" ? sharedMonsterReply(room, bot.id, target) : humanReply(target, leak),
          round: room.roundIndex,
          sentAt: clockLabel(room.clockMinutes),
        });
        bot.actionsRemaining = Math.max(0, bot.actionsRemaining - 1);
        if (target.role === "entity") bot.exposure = Math.min(MAX_PLAYER_EXPOSURE, bot.exposure + 1);
        room.teamMessages.push({
          id: `bot-warning:${room.roundIndex}:${bot.id}`,
          playerId: bot.id,
          nickname: bot.nickname,
          body: "나 게시판 계정 하나한테도 물어봄. 답 오면 말해줄게",
          round: room.roundIndex,
          sentAt: clockLabel(room.clockMinutes),
        });
      }
    }
    bot.contactChoice = (bot.botStrategy === "careful" ? carefulChoice : recklessChoice)?.accountId ?? round.candidates[0]?.accountId ?? null;
  }
}

function corpseCopy(room: MultiplayerRoom, agent: CorpseAgent): string {
  const memory = [...room.monsterMemory].reverse().find((entry) => entry.sourcePlayerId !== agent.playerId)
    ?? room.monsterMemory.at(-1);
  if (memory) return `${memory.fact} 나도 봄. 근데 그 얘기 나한테 한 적 있었나?`;
  const variants = [
    "아직 여기 있음. 방금 죽었다고 뜬 건 오류인 듯",
    "내 폰 바닥에 있는데 이 글 누가 쓰는 거임?",
    "답장 왜 안 함. 나 지금 네 뒤쪽 복도 보이는데",
    "아까 내 말투 이상했냐? 지금은 똑같지",
  ];
  return variants[agent.messagesSent % variants.length];
}

function createCorpse(room: MultiplayerRoom, player: RoomPlayer): void {
  if (room.corpseAgents.some((agent) => agent.playerId === player.id)) return;
  const agent: CorpseAgent = {
    playerId: player.id,
    alias: player.nickname,
    lastActionRevision: room.revision,
    messagesSent: 0,
  };
  room.corpseAgents.push(agent);
  room.corpseEvents.push({
    id: `corpse:${player.id}:0`,
    playerId: player.id,
    alias: player.nickname,
    body: "아직 여기 있음. 방금 죽었다고 뜬 건 오류인 듯",
    round: room.roundIndex,
    createdRevision: room.revision,
  });
  agent.messagesSent += 1;
  room.eventLog.push(`${player.nickname}님의 송신이 끊겼습니다.`);
}

function animateCorpses(room: MultiplayerRoom): void {
  if (room.phase === "lobby") return;
  for (const agent of room.corpseAgents) {
    if (room.revision - agent.lastActionRevision < 3) continue;
    room.corpseEvents.push({
      id: `corpse:${agent.playerId}:${agent.messagesSent}`,
      playerId: agent.playerId,
      alias: agent.alias,
      body: corpseCopy(room, agent),
      round: room.roundIndex,
      createdRevision: room.revision,
    });
    agent.messagesSent += 1;
    agent.lastActionRevision = room.revision;
  }
}

function killIfInfected(room: MultiplayerRoom, player: RoomPlayer): void {
  if (player.exposure < MAX_PLAYER_EXPOSURE || player.status === "dead") return;
  player.status = "dead";
  player.deathRevision = room.revision + 1;
  player.actionsRemaining = 0;
  player.contactChoice = null;
  createCorpse(room, player);
}

function finishIfNoSurvivors(room: MultiplayerRoom): boolean {
  if (room.players.some((player) => player.status === "alive")) return false;
  room.phase = "ended";
  room.ending = "wiped-out";
  room.eventLog.push(`${clockLabel(room.clockMinutes)} · 마지막 인간의 송신이 끊겼습니다.`);
  return true;
}

function advanceRoundIfReady(room: MultiplayerRoom): void {
  const alive = room.players.filter((player) => player.status === "alive");
  if (!alive.length || alive.some((player) => !player.contactChoice)) return;
  for (const player of alive) {
    const candidate = getCandidate(room, player.contactChoice!);
    if (candidate.role === "entity") {
      player.exposure = Math.min(MAX_PLAYER_EXPOSURE, player.exposure + 2);
      killIfInfected(room, player);
    }
  }
  if (finishIfNoSurvivors(room)) return;
  if (room.roundIndex >= roomSession(room).rounds.length - 1) {
    room.phase = "ended";
    room.ending = "survived";
    room.eventLog.push(`${clockLabel(room.clockMinutes)} · 살아 있는 연락만 남기고 교내망이 닫혔습니다.`);
    return;
  }
  room.roundIndex += 1;
  advanceClock(room, 4);
  if (room.phase !== "playing") return;
  assignRoundLocations(room);
  prepareAiCompanions(room);
  room.eventLog.push(`${clockLabel(room.clockMinutes)} · 다른 건물에서 새 글이 올라왔습니다.`);
}

export function applyMultiplayerAction(
  room: MultiplayerRoom,
  playerId: string,
  action: MultiplayerAction,
  options?: { accountReply?: string },
): MultiplayerRoom {
  if (action.type === "start") return startMultiplayerRoom(room, playerId);
  if (action.type === "spectate_tick") {
    const next = cloneRoom(room);
    const player = getPlayer(next, playerId);
    if (player.status !== "dead") throw new Error("관전 상태가 아닙니다.");
    nextRevision(next);
    animateCorpses(next);
    trimRoomHistory(next);
    return next;
  }
  if (room.phase !== "playing") throw new Error("지금은 행동할 수 없습니다.");
  const next = cloneRoom(room);
  const player = getAlivePlayer(next, playerId);

  if (action.type === "inspect") {
    if (player.actionsRemaining <= 0) throw new Error("이번 구간의 행동을 모두 사용했습니다.");
    const location = roomSession(next).locations.find((item) => item.id === player.assignedLocationId);
    const hotspot = location?.hotspots.find((item) => item.id === action.hotspotId);
    if (!location || !hotspot) throw new Error("현재 조사할 수 없는 장소입니다.");
    if (player.inspectedHotspots.includes(hotspot.id)) throw new Error("이미 확인한 곳입니다.");
    player.inspectedHotspots.push(hotspot.id);
    player.actionsRemaining -= 1;
    advanceClock(next);
  } else if (action.type === "team_message") {
    const body = safeMessage(action.body);
    if (!body) throw new Error("메시지를 입력해주세요.");
    next.teamMessages.push({
      id: `team:${next.revision}:${player.id}`,
      playerId: player.id,
      nickname: player.nickname,
      body,
      round: next.roundIndex,
      sentAt: clockLabel(next.clockMinutes),
    });
  } else if (action.type === "account_message") {
    if (player.actionsRemaining <= 0) throw new Error("이번 구간의 행동을 모두 사용했습니다.");
    const body = safeMessage(action.body);
    if (!body) throw new Error("메시지를 입력해주세요.");
    const candidate = getCandidate(next, action.accountId);
    const turn = next.accountMessages.filter((message) =>
      message.playerId === player.id && message.accountId === action.accountId && message.round === next.roundIndex && message.sender === "player"
    ).length;
    next.accountMessages.push({
      id: `account:${next.revision}:${player.id}:p`,
      playerId: player.id,
      accountId: action.accountId,
      sender: "player",
      body,
      round: next.roundIndex,
      sentAt: clockLabel(next.clockMinutes),
    });
    if (candidate.role === "entity") {
      learnFromPlayer(next, player, action.accountId, body);
      rememberHumanStyle(next, player, body);
    }
    const reply = candidate.role === "entity"
      ? sharedMonsterReply(next, player.id, candidate)
      : humanReply(
        candidate,
        body,
        turn,
        next.accountMessages
          .filter((message) => message.playerId === player.id && message.accountId === action.accountId && message.sender === "account")
          .map((message) => message.body),
      );
    const generatedReply = safeMessage(options?.accountReply ?? "");
    next.accountMessages.push({
      id: `account:${next.revision}:${player.id}:a`,
      playerId: player.id,
      accountId: action.accountId,
      sender: "account",
      body: generatedReply || (turn > 0 && candidate.role === "entity" && next.monsterMemory.length
        ? sharedMonsterReply(next, player.id, candidate)
        : reply),
      round: next.roundIndex,
      sentAt: clockLabel(next.clockMinutes),
    });
    player.actionsRemaining -= 1;
    if (candidate.role === "entity") {
      player.exposure = Math.min(MAX_PLAYER_EXPOSURE, player.exposure + 1);
      killIfInfected(next, player);
    }
    advanceClock(next);
  } else if (action.type === "contact") {
    getCandidate(next, action.accountId);
    player.contactChoice = action.accountId;
    advanceRoundIfReady(next);
  }

  nextRevision(next);
  animateCorpses(next);
  finishIfNoSurvivors(next);
  trimRoomHistory(next);
  return next;
}

function publicPlayer(room: MultiplayerRoom, viewerId: string, player: RoomPlayer): PublicPlayer {
  const session = roomSession(room);
  const location = session.locations.find((item) => item.id === player.assignedLocationId);
  const isSelf = player.id === viewerId;
  return {
    id: player.id,
    nickname: player.nickname,
    isHost: player.id === room.hostPlayerId,
    status: player.status === "dead" ? (isSelf ? "dead" : "lost") : "alive",
    actionsRemaining: isSelf ? player.actionsRemaining : null,
    locationLabel: location ? `${location.building} ${location.floor}` : null,
    contactLocked: Boolean(player.contactChoice),
    isBot: Boolean(player.isBot),
  };
}

export function viewRoomForPlayer(room: MultiplayerRoom, playerId: string, token: string): PlayerRoomView {
  const player = getPlayer(room, playerId);
  if (player.token !== token) throw new Error("참가 정보가 일치하지 않습니다.");
  const session = roomSession(room);
  const round = room.phase === "lobby" ? null : currentRound(room);
  const location = session.locations.find((item) => item.id === player.assignedLocationId) ?? null;
  const assignment = location ? {
    id: location.id,
    name: location.name,
    building: location.building,
    floor: location.floor,
    description: location.description,
    imageSrc: location.imageSrc,
    hotspots: location.hotspots.map((hotspot) => {
      const inspected = player.inspectedHotspots.includes(hotspot.id);
      return {
        id: hotspot.id,
        label: hotspot.label,
        kind: hotspot.kind,
        bounds: hotspot.bounds,
        inspected,
      };
    }),
  } : null;
  const candidates = round ? round.candidates.map((candidate) => ({
    accountId: candidate.accountId,
    alias: accounts[candidate.accountId].alias,
    sentAt: candidate.sentAt,
    board: candidate.board,
    subject: candidate.subject,
    message: candidate.message,
    likes: candidate.likes,
    comments: candidate.comments,
    trace: candidate.trace,
    thread: candidate.thread,
  })) : [];
  const players = room.players.map((item) => publicPlayer(room, playerId, item));
  return {
    code: room.code,
    mode: room.mode ?? "multiplayer",
    phase: room.phase,
    ending: room.ending,
    revision: room.revision,
    roundIndex: room.roundIndex,
    roundNumber: room.roundIndex + 1,
    clock: clockLabel(room.clockMinutes),
    isHost: room.hostPlayerId === playerId,
    self: players.find((item) => item.id === playerId)!,
    players,
    originPost: round ? {
      board: round.board,
      title: round.title,
      author: round.author,
      postedAt: round.postedAt,
      body: round.body,
      notice: round.notice,
    } : null,
    candidates,
    assignment,
    teamMessages: room.teamMessages,
    accountMessages: room.accountMessages.filter((message) => message.playerId === playerId),
    corpseEvents: room.corpseEvents.map((event) => ({
      id: event.id,
      alias: event.alias,
      body: event.body,
      round: event.round,
      sentAt: clockLabel(room.clockMinutes),
      isMyCorpse: player.status === "dead" && event.playerId === playerId,
    })),
    eventLog: room.eventLog,
    minimumPlayers: MIN_ROOM_PLAYERS,
    maximumPlayers: MAX_ROOM_PLAYERS,
  };
}

export function verifyRoomSession(room: MultiplayerRoom, playerId: string, token: string): boolean {
  return room.players.some((player) => player.id === playerId && player.token === token);
}
