import assert from "node:assert/strict";
import test from "node:test";

import {
  addBlankNote,
  addHotspotNote,
  createInitialState,
  createSession,
  currentRound,
  deleteNote,
  editNote,
  exploreLocation,
  inspectHotspot,
  MAX_CONTACTS,
  MAX_CONTAMINATION,
  MAX_MESSAGES,
  MAX_NOTES,
  resolveAction,
  sendChat,
  startGame,
} from "../lib/game.ts";

test("the initial game contains the limited investigation resources", () => {
  const state = createInitialState();
  assert.equal(state.phase, "intro");
  assert.equal(state.exposure, 0);
  assert.equal(state.isolation, 1);
  assert.equal(state.messagesRemaining, MAX_MESSAGES);
  assert.deepEqual(state.chats, []);
  assert.deepEqual(state.learnedTerms, {});
  assert.deepEqual(state.contacts, []);
  assert.deepEqual(state.notes, []);
});

test("the same seed creates the same POSTECH campus case", () => {
  const first = createSession(240817);
  const second = createSession(240817);
  assert.deepEqual(first, second);
  assert.equal(first.campus.id, "postech");
  assert.equal(first.campus.displayName, "포항공과대학교");
});

test("different seeds change a scene fact or the hidden human position", () => {
  const first = createSession(17);
  const second = createSession(991);
  assert.notEqual(JSON.stringify({ locations: first.locations, roles: first.rounds.map((round) => round.candidates.map((item) => item.role)) }), JSON.stringify({ locations: second.locations, roles: second.rounds.map((round) => round.candidates.map((item) => item.role)) }));
});

test("scene facts stay faithful to the fixed image across random seeds", () => {
  const first = createSession(1);
  const second = createSession(987654);
  for (const location of first.locations) {
    const matching = second.locations.find((item) => item.id === location.id);
    assert.ok(matching);
    assert.deepEqual(
      matching.hotspots.map((hotspot) => hotspot.observation),
      location.hotspots.map((hotspot) => hotspot.observation),
    );
  }
});

test("each round has one human but no post copies the scene answer", () => {
  const session = createSession(404);
  for (const round of session.rounds) {
    assert.equal(round.candidates.filter((candidate) => candidate.role === "human").length, 1);
    const location = session.locations.find((item) => item.id === round.locationId);
    assert.ok(location);
    for (const candidate of round.candidates) {
      for (const hotspot of location.hotspots) assert.equal(candidate.message.includes(hotspot.observation), false);
    }
  }
});

test("candidate posts contain account-to-account reply threads", () => {
  const session = createSession(404);
  for (const round of session.rounds) {
    for (const candidate of round.candidates) {
      assert.ok(candidate.thread.length >= 3);
      assert.ok(candidate.thread.some((comment) => comment.replyTo));
      assert.ok(candidate.thread.some((comment) => comment.authorId !== candidate.accountId));
    }
  }
});

test("every scene mixes current evidence, stale-looking decoys, and atmosphere", () => {
  const session = createSession(404);
  for (const location of session.locations) {
    assert.ok(location.imageSrc.startsWith("/scenes/"));
    assert.ok(location.hotspots.length >= 7);
    assert.equal(location.hotspots.filter((hotspot) => hotspot.kind === "evidence").length, 2);
    assert.ok(location.hotspots.filter((hotspot) => hotspot.kind === "decoy").length >= 2);
    for (const hotspot of location.hotspots) {
      assert.equal(hotspot.source, "physical");
      assert.equal(hotspot.reliability, "observed");
      assert.ok(hotspot.bounds.x + hotspot.bounds.width <= 100);
      assert.ok(hotspot.bounds.y + hotspot.bounds.height <= 100);
    }
  }
});

test("travel and point-and-click inspection do not advance the round", () => {
  const initial = startGame(11);
  const location = initial.locations.find((item) => item.id === currentRound(initial).locationId);
  assert.ok(location);
  const traveled = exploreLocation(initial, location.id);
  const inspected = inspectHotspot(traveled, location.id, location.hotspots[0].id);
  const repeated = inspectHotspot(inspected, location.id, location.hotspots[0].id);
  assert.equal(inspected.roundIndex, 0);
  assert.equal(inspected.inspectedHotspots.length, 1);
  assert.deepEqual(repeated.inspectedHotspots, inspected.inspectedHotspots);
});

test("notes are editable and cannot exceed six slots", () => {
  let state = startGame(31);
  const location = state.locations[0];
  const blank = addHotspotNote(state, location.id, location.hotspots[0].id, "   ");
  assert.equal(blank.notes.length, 0);
  for (const [index, hotspot] of location.hotspots.slice(0, MAX_NOTES).entries()) state = addHotspotNote(state, location.id, hotspot.id, `직접 관찰 ${index + 1}`);
  assert.equal(state.notes.length, MAX_NOTES);
  assert.equal(state.notes[0].content, "직접 관찰 1");
  assert.doesNotMatch(state.notes[0].source, new RegExp(location.hotspots[0].label));
  state = addHotspotNote(state, location.id, location.hotspots[MAX_NOTES].id, "추가 관찰");
  assert.equal(state.notes.length, MAX_NOTES);
  assert.match(state.feedback?.text ?? "", /가득/);
  const firstId = state.notes[0].id;
  state = editNote(state, firstId, "현재 기록인지 다시 확인");
  assert.equal(state.notes[0].content, "현재 기록인지 다시 확인");
  state = deleteNote(state, firstId);
  state = addBlankNote(state);
  assert.equal(state.notes.length, MAX_NOTES);
  assert.equal(state.notes.at(-1)?.source, "직접 작성");
});

test("observing and free chat add information without advancing the round", () => {
  const initial = startGame(41);
  const candidate = currentRound(initial).candidates[0];
  const observed = resolveAction(initial, candidate.accountId, "observe");
  const chatted = sendChat(observed, candidate.accountId, "지금 주변에 뭐가 보여?");
  assert.equal(chatted.roundIndex, 0);
  assert.equal(chatted.observed.length, 1);
  assert.equal(chatted.chats.length, 2);
  assert.equal(chatted.messagesRemaining, MAX_MESSAGES - 1);
});

test("an entity reuses a concrete term leaked in an earlier message", () => {
  let state = startGame(52);
  const entity = currentRound(state).candidates.find((candidate) => candidate.role === "entity");
  assert.ok(entity);
  state = sendChat(state, entity.accountId, "자판기 노란 경고등 맞아?");
  assert.ok(state.learnedTerms[entity.accountId]?.includes("노란 경고등"));
  state = sendChat(state, entity.accountId, "그럼 넌 지금 어디야?");
  const reply = state.chats.filter((message) => message.accountId === entity.accountId && message.sender === "account").at(-1);
  assert.match(reply?.body ?? "", /노란 경고등/);
  assert.equal(state.exposure, 1);
});

test("a human answers naturally without storing the player's leaked terms", () => {
  let state = startGame(53);
  const human = currentRound(state).candidates.find((candidate) => candidate.role === "human");
  assert.ok(human);
  state = sendChat(state, human.accountId, "파란 불빛 봤어?");
  state = sendChat(state, human.accountId, "지금 어디야?");
  assert.equal(state.learnedTerms[human.accountId], undefined);
  assert.equal(state.exposure, 0);
});

test("a human reacts to a suspicious account instead of repeating a generic prompt", () => {
  let state = startGame(0);
  const human = currentRound(state).candidates.find((candidate) => candidate.role === "human");
  assert.ok(human);
  state = sendChat(state, human.accountId, "기계23_민규 얘 사람 아닌 것 같지 않아?");
  const reply = state.chats.filter((message) => message.accountId === human.accountId && message.sender === "account").at(-1);
  assert.equal(reply?.body, "나도 저 댓글 이상하게 봄. 자판기 밑에 사람이 들어갈 데가 어딨냐");
});

test("the first human thread reads like a live student exchange", () => {
  const session = createSession(0);
  const human = session.rounds[0].candidates.find((candidate) => candidate.role === "human");
  assert.ok(human);
  assert.deepEqual(human.thread.map((comment) => comment.body), [
    "나도 거기 있음. 자판기 밑에 틈 보이지? 거기로 들어오면 문 안 열어도 됨",
    "자판기 밑으로 어딜 들어가ㅋㅋ 너 진짜 학생회관 맞음?",
    "축제 때 저 문 막아놨었음. 반대편 계단으로 내려가면 됨",
  ]);
});

test("first contact with an entity raises exposure instead of killing instantly", () => {
  const initial = startGame(52);
  const entity = currentRound(initial).candidates.find((candidate) => candidate.role === "entity");
  assert.ok(entity);
  const next = resolveAction(initial, entity.accountId, "connect");
  assert.equal(next.phase, "playing");
  assert.equal(next.roundIndex, 1);
  assert.equal(next.exposure, 2);
});

test("two entity connections reach account takeover", () => {
  let state = startGame(63);
  for (let index = 0; index < 2 && state.phase === "playing"; index += 1) {
    const entity = currentRound(state).candidates.find((candidate) => candidate.role === "entity");
    assert.ok(entity);
    state = resolveAction(state, entity.accountId, "connect");
  }
  assert.equal(state.phase, "ended");
  assert.equal(state.ending, "contaminated");
  assert.equal(state.exposure, MAX_CONTAMINATION);
});

test("connecting to a human each round restores a two-person network", () => {
  let state = startGame(77);
  while (state.phase === "playing") {
    const human = currentRound(state).candidates.find((candidate) => candidate.role === "human");
    assert.ok(human);
    state = resolveAction(state, human.accountId, "connect");
  }
  assert.equal(state.ending, "survived");
  assert.equal(state.contacts.length, MAX_CONTACTS);
  assert.ok(state.contacts.every((contact) => contact.role === "human"));
});

test("the contact list replaces the oldest slot", () => {
  let state = startGame(88);
  const firstHuman = currentRound(state).candidates.find((candidate) => candidate.role === "human");
  assert.ok(firstHuman);
  state = resolveAction(state, firstHuman.accountId, "connect");
  for (let index = 0; index < 2; index += 1) {
    const human = currentRound(state).candidates.find((candidate) => candidate.role === "human");
    assert.ok(human);
    state = resolveAction(state, human.accountId, "connect");
  }
  assert.equal(state.contacts.length, MAX_CONTACTS);
  assert.equal(state.contacts.some((contact) => contact.accountId === firstHuman.accountId), false);
});

test("blocking a human increases isolation", () => {
  const initial = startGame(99);
  const human = currentRound(initial).candidates.find((candidate) => candidate.role === "human");
  assert.ok(human);
  const blocked = resolveAction(initial, human.accountId, "block");
  assert.equal(blocked.isolation, 2);
  assert.equal(blocked.roundIndex, 0);
});
