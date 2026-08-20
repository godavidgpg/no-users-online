import assert from "node:assert/strict";
import test from "node:test";

import { createSession } from "../lib/game.ts";
import {
  applyMultiplayerAction,
  buildDialogueGenerationContext,
  createMultiplayerRoom,
  createSoloAiRoom,
  joinMultiplayerRoom,
  MAX_PLAYER_EXPOSURE,
  retrieveStyleExamples,
  startMultiplayerRoom,
  viewRoomForPlayer,
} from "../lib/multiplayer.ts";
import {
  chooseStyleCandidate,
  generateAdaptiveDialogue,
  recallStyleFallback,
  resolveDialogueProvider,
  scoreStyleCandidate,
} from "../lib/dialogue-ai.ts";

function startedRoom(seed = 0) {
  let room = createMultiplayerRoom({
    code: "TRACE1",
    seed,
    now: 1,
    host: { id: "player-a", token: "token-a", nickname: "서연" },
  });
  room = joinMultiplayerRoom(room, {
    id: "player-b",
    token: "token-b",
    nickname: "민규",
    now: 2,
  });
  return startMultiplayerRoom(room, "player-a");
}

function soloAiRoom(seed = 0) {
  const room = createMultiplayerRoom({
    code: "SOLO01",
    seed,
    now: 1,
    host: { id: "player-a", token: "token-a", nickname: "평가자" },
  });
  return createSoloAiRoom(room, [
    { id: "bot-careful", token: "bot-token-a", nickname: "도윤", strategy: "careful" },
    { id: "bot-reckless", token: "bot-token-b", nickname: "하린", strategy: "reckless" },
  ]);
}

test("a room requires two players and assigns private investigation locations", () => {
  const room = startedRoom(0);
  assert.equal(room.phase, "playing");
  assert.notEqual(room.players[0].assignedLocationId, room.players[1].assignedLocationId);
  const viewA = viewRoomForPlayer(room, "player-a", "token-a");
  const viewB = viewRoomForPlayer(room, "player-b", "token-b");
  assert.ok(viewA.assignment);
  assert.ok(viewB.assignment);
  assert.notEqual(viewA.assignment.id, viewB.assignment.id);
});

test("an investigation reveals only a private visual marker and never sends answer text", () => {
  let room = startedRoom(0);
  const viewA = viewRoomForPlayer(room, "player-a", "token-a");
  const hotspot = viewA.assignment?.hotspots[0];
  assert.ok(hotspot);
  room = applyMultiplayerAction(room, "player-a", { type: "inspect", hotspotId: hotspot.id });
  const afterA = viewRoomForPlayer(room, "player-a", "token-a");
  const afterB = viewRoomForPlayer(room, "player-b", "token-b");
  const rawObservation = createSession(room.seed).locations
    .find((location) => location.id === room.players[0].assignedLocationId)?.hotspots
    .find((item) => item.id === hotspot.id)?.observation ?? "missing-observation";
  assert.equal(afterA.assignment?.hotspots.find((item) => item.id === hotspot.id)?.inspected, true);
  assert.equal(JSON.stringify(afterA).includes("observation"), false);
  assert.equal(JSON.stringify(afterB).includes("observation"), false);
  assert.equal(JSON.stringify(afterA).includes(rawObservation), false);
});

test("information leaked to one entity can be reused by another entity against a different player", () => {
  let room = startedRoom(0);
  const entities = createSession(room.seed).rounds[0].candidates.filter((candidate) => candidate.role === "entity");
  assert.equal(entities.length, 2);
  room = applyMultiplayerAction(room, "player-a", {
    type: "account_message",
    accountId: entities[0].accountId,
    body: "자판기 노란 경고등 봤어",
  });
  room = applyMultiplayerAction(room, "player-b", {
    type: "account_message",
    accountId: entities[1].accountId,
    body: "너 지금 뭐 보여?",
  });
  const viewB = viewRoomForPlayer(room, "player-b", "token-b");
  const reply = viewB.accountMessages.filter((message) => message.sender === "account").at(-1);
  assert.match(reply?.body ?? "", /노란 경고등/);
  assert.equal(JSON.stringify(viewB).includes("sourcePlayerId"), false);
});

test("survivor-only chat never enters monster fact or style memory", () => {
  let room = startedRoom(0);
  room = applyMultiplayerAction(room, "player-a", {
    type: "team_message",
    body: "암구호는 젖은 우산이고 자판기 불은 노란색",
  });
  assert.deepEqual(room.monsterMemory, []);
  assert.deepEqual(room.monsterStyleSamples, []);
});

test("style retrieval uses actual accessible messages with matching intent", () => {
  let room = startedRoom(0);
  const entity = createSession(room.seed).rounds[0].candidates.find((candidate) => candidate.role === "entity");
  assert.ok(entity);
  room = applyMultiplayerAction(room, "player-a", {
    type: "account_message",
    accountId: entity.accountId,
    body: "너 지금 몇 층임? 위치부터 까봐",
  });
  const examples = retrieveStyleExamples(room, "지금 어디야?");
  assert.deepEqual(examples, ["너 지금 몇 층임? 위치부터 까봐"]);
  const context = buildDialogueGenerationContext(room, "player-b", entity.accountId, "너 지금 어디야?");
  assert.deepEqual(context.styleExamples, examples);
  assert.equal(context.allowedFacts.includes("너 지금 몇 층임? 위치부터 까봐"), false);
});

test("three entity conversations kill a player and turn their account into a visible corpse agent", () => {
  let room = startedRoom(0);
  const entity = createSession(room.seed).rounds[0].candidates.find((candidate) => candidate.role === "entity");
  assert.ok(entity);
  for (const body of ["지금 어디야", "문 앞에 있어?", "내 말 들려?"]) {
    room = applyMultiplayerAction(room, "player-a", {
      type: "account_message",
      accountId: entity.accountId,
      body,
    });
  }
  const player = room.players.find((item) => item.id === "player-a");
  assert.equal(player?.exposure, MAX_PLAYER_EXPOSURE);
  assert.equal(player?.status, "dead");
  const deadView = viewRoomForPlayer(room, "player-a", "token-a");
  const survivorView = viewRoomForPlayer(room, "player-b", "token-b");
  assert.equal(deadView.self.status, "dead");
  assert.ok(deadView.corpseEvents.some((event) => event.isMyCorpse));
  assert.ok(survivorView.corpseEvents.every((event) => !event.isMyCorpse));
});

test("style candidate selection rejects assistant-like phrasing and verbatim copying", () => {
  const examples = ["너 지금 몇 층임? 위치부터 까봐", "아니 그게 말이 됨ㅋㅋ"];
  const natural = "몇 층인데? 위치부터 말해";
  const artificial = "현재 상황을 확인했습니다. 안전한 장소로 이동 가능합니다.";
  assert.ok(scoreStyleCandidate(natural, examples) > scoreStyleCandidate(artificial, examples));
  assert.equal(chooseStyleCandidate([artificial, natural], examples, "fallback"), natural);
});

test("the offline fallback recalls an actual utterance instead of a style summary", () => {
  const reply = recallStyleFallback({
    role: "entity",
    accountId: "minkyu",
    accountAlias: "기계23_민규",
    playerId: "player-b",
    playerNickname: "민규",
    question: "너 지금 뭐 보여?",
    recentConversation: [],
    allowedFacts: ["자판기", "노란", "경고등"],
    seedClaims: ["자판기 안쪽 자리 하나 남음"],
    styleExamples: ["너 지금 몇 층임? 위치부터 까봐"],
    priorAccountReplies: [],
    replyNumber: 0,
    fallbackReply: "그쪽으로 오면 나 있음",
  });
  assert.match(reply, /자판기 노란 경고등 맞음/);
  assert.match(reply, /너 지금 몇 층임\? 위치부터 까봐/);
});

test("a human fallback does not repeat the same canned reply across consecutive turns", () => {
  let room = startedRoom(0);
  const human = createSession(room.seed).rounds[0].candidates.find((candidate) => candidate.role === "human");
  assert.ok(human);
  room = applyMultiplayerAction(room, "player-a", {
    type: "account_message",
    accountId: human.accountId,
    body: "너 사람 아니지",
  });
  const firstReply = room.accountMessages.filter((message) => message.sender === "account").at(-1)?.body;
  const next = buildDialogueGenerationContext(room, "player-a", human.accountId, "니 사람 아니지 이 새끼야");
  assert.notEqual(next.fallbackReply, firstReply);
});

test("Gemini is the preferred configured provider and an explicit missing provider stays local", () => {
  assert.deepEqual(resolveDialogueProvider({ geminiApiKey: "gemini-key" }), {
    configured: true,
    provider: "gemini",
    model: "gemini-3-flash-preview",
  });
  assert.deepEqual(resolveDialogueProvider({ provider: "gemini", openAiApiKey: "openai-key" }), {
    configured: false,
    provider: "local",
    model: null,
  });
});

test("Gemini receives a server-side structured-output request and returns the best natural candidate", async () => {
  const context = {
    role: "entity" as const,
    accountId: "minkyu" as const,
    accountAlias: "기계23_민규",
    playerId: "player-a",
    playerNickname: "서연",
    question: "너 지금 뭐 보여?",
    recentConversation: [{ sender: "player" as const, body: "자판기 노란 경고등 봤어" }],
    allowedFacts: ["자판기", "노란 경고등"],
    seedClaims: ["자판기 아래로 들어오면 됨"],
    styleExamples: ["너 지금 몇 층임? 위치부터 까봐"],
    priorAccountReplies: [],
    replyNumber: 1,
    fallbackReply: "나도 잘 모르겠음",
  };
  let requestBody: Record<string, unknown> | null = null;
  const generated = await generateAdaptiveDialogue(context, {
    provider: "gemini",
    geminiApiKey: "server-only-key",
    geminiModel: "gemini-test",
    fetcher: async (input, init) => {
      assert.equal(String(input), "https://generativelanguage.googleapis.com/v1beta/models/gemini-test:generateContent");
      assert.equal(new Headers(init?.headers).get("x-goog-api-key"), "server-only-key");
      requestBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
      return new Response(JSON.stringify({
        candidates: [{
          content: {
            parts: [{ text: JSON.stringify({ candidates: [
              "현재 상황을 확인했습니다. 안전한 장소로 이동 가능합니다.",
              "노란 불 켜진 자판기 말하는 거면 나도 봄",
              "자판기 쪽임? 너부터 위치 말해",
            ] }) }],
          },
        }],
      }), { status: 200, headers: { "content-type": "application/json" } });
    },
  });
  assert.equal(generated.source, "live");
  assert.equal(generated.provider, "gemini");
  assert.equal(generated.text, "자판기 쪽임? 너부터 위치 말해");
  assert.equal((requestBody?.generationConfig as { responseMimeType?: string }).responseMimeType, "application/json");
});

test("solo AI mode starts immediately with two limited-information companions", () => {
  const room = soloAiRoom(0);
  const view = viewRoomForPlayer(room, "player-a", "token-a");
  assert.equal(view.phase, "playing");
  assert.equal(view.mode, "solo-ai");
  assert.equal(view.players.filter((player) => player.isBot).length, 2);
  assert.ok(view.teamMessages.some((message) => message.nickname === "도윤"));
  assert.ok(view.teamMessages.some((message) => message.nickname === "하린"));
  assert.ok(room.players.filter((player) => player.isBot).every((player) => player.contactChoice));
});

test("only the reckless companion leaks its observation to monster memory", () => {
  const room = soloAiRoom(0);
  assert.ok(room.monsterMemory.length > 0);
  assert.ok(room.monsterMemory.every((entry) => entry.sourcePlayerId === "bot-reckless"));
  assert.ok(room.monsterStyleSamples.every((entry) => entry.sourcePlayerId === "bot-reckless"));
});

test("one human choice advances solo mode and can turn a mistaken AI companion into a corpse", () => {
  let room = soloAiRoom(0);
  const human = createSession(room.seed).rounds[0].candidates.find((candidate) => candidate.role === "human");
  assert.ok(human);
  room = applyMultiplayerAction(room, "player-a", { type: "contact", accountId: human.accountId });
  assert.equal(room.roundIndex, 1);
  assert.equal(room.players.find((player) => player.id === "bot-reckless")?.status, "dead");
  assert.ok(room.corpseEvents.some((event) => event.playerId === "bot-reckless"));
  assert.ok(room.players.find((player) => player.id === "bot-careful")?.contactChoice);
});
