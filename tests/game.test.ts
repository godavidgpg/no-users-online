import assert from "node:assert/strict";
import test from "node:test";

import {
  createInitialState,
  createSession,
  currentRound,
  exploreLocation,
  inspectHotspot,
  MAX_CONTAMINATION,
  resolveAction,
  startGame,
} from "../lib/game.ts";

test("the initial game is an untouched intro state", () => {
  const state = createInitialState();

  assert.equal(state.phase, "intro");
  assert.equal(state.roundIndex, 0);
  assert.equal(state.contamination, 0);
  assert.equal(state.humanContacts, 0);
  assert.deepEqual(state.explored, []);
  assert.deepEqual(state.inspectedHotspots, []);
});

test("the same seed creates the same campus case", () => {
  const first = createSession(240817);
  const second = createSession(240817);

  assert.deepEqual(first, second);
});

test("different seeds change at least one location fact or truthful account", () => {
  const first = createSession(17);
  const second = createSession(991);

  const firstSignature = JSON.stringify({
    locations: first.locations,
    roles: first.rounds.map((round) =>
      round.candidates.map((candidate) => candidate.role),
    ),
  });
  const secondSignature = JSON.stringify({
    locations: second.locations,
    roles: second.rounds.map((round) =>
      round.candidates.map((candidate) => candidate.role),
    ),
  });

  assert.notEqual(firstSignature, secondSignature);
});

test("every round has exactly one truthful human account", () => {
  const session = createSession(404);

  for (const round of session.rounds) {
    assert.equal(
      round.candidates.filter((candidate) => candidate.role === "human").length,
      1,
    );
  }
});

test("every scene mixes decisive evidence with decoys and atmosphere", () => {
  const session = createSession(404);

  for (const location of session.locations) {
    assert.ok(location.imageSrc.startsWith("/scenes/"));
    assert.ok(location.hotspots.length >= 7);
    assert.equal(
      location.hotspots.filter((hotspot) => hotspot.kind === "evidence").length,
      2,
    );
    assert.ok(location.hotspots.filter((hotspot) => hotspot.kind === "decoy").length >= 2);
    assert.ok(location.hotspots.filter((hotspot) => hotspot.kind === "flavor").length >= 2);

    for (const hotspot of location.hotspots) {
      assert.ok(hotspot.observation.length > 10);
      assert.ok(hotspot.note.length > 4);
      assert.ok(hotspot.bounds.x >= 0 && hotspot.bounds.x <= 100);
      assert.ok(hotspot.bounds.y >= 0 && hotspot.bounds.y <= 100);
      assert.ok(hotspot.bounds.width > 0 && hotspot.bounds.width <= 100);
      assert.ok(hotspot.bounds.height > 0 && hotspot.bounds.height <= 100);
      assert.ok(hotspot.bounds.x + hotspot.bounds.width <= 100);
      assert.ok(hotspot.bounds.y + hotspot.bounds.height <= 100);
    }
  }
});

test("community posts never repeat the scene observation like an answer key", () => {
  const session = createSession(8128);

  for (const round of session.rounds) {
    const location = session.locations.find((item) => item.id === round.locationId);
    assert.ok(location);
    const evidence = location.hotspots.filter((hotspot) => hotspot.kind === "evidence");

    for (const candidate of round.candidates) {
      assert.ok(candidate.subject.length > 2);
      assert.ok(candidate.board.length > 2);
      for (const hotspot of evidence) {
        assert.equal(candidate.message.includes(hotspot.observation), false);
      }
    }
  }
});

test("exploring a place records it once without advancing the round", () => {
  const initial = startGame(11);
  const locationId = currentRound(initial).locationId;
  const explored = exploreLocation(initial, locationId);
  const repeated = exploreLocation(explored, locationId);

  assert.deepEqual(explored.explored, [locationId]);
  assert.deepEqual(repeated.explored, [locationId]);
  assert.equal(repeated.roundIndex, 0);
});

test("inspecting a hotspot records only that finding and is idempotent", () => {
  const initial = startGame(11);
  const location = initial.locations.find((item) => item.id === currentRound(initial).locationId);
  assert.ok(location);
  const hotspot = location.hotspots[0];

  const inspected = inspectHotspot(initial, location.id, hotspot.id);
  const repeated = inspectHotspot(inspected, location.id, hotspot.id);

  assert.deepEqual(inspected.inspectedHotspots, [`${location.id}:${hotspot.id}`]);
  assert.deepEqual(repeated.inspectedHotspots, inspected.inspectedHotspots);
  assert.equal(repeated.roundIndex, 0);
});

test("connecting to the truthful account advances without a question", () => {
  const initial = startGame(21);
  const human = currentRound(initial).candidates.find(
    (candidate) => candidate.role === "human",
  );
  assert.ok(human);

  const state = resolveAction(initial, human.accountId, "connect");

  assert.equal(state.roundIndex, 1);
  assert.equal(state.humanContacts, 1);
  assert.equal(state.trust, 1);
});

test("connecting to a lying entity is fatal", () => {
  const initial = startGame(31);
  const entity = currentRound(initial).candidates.find(
    (candidate) => candidate.role === "entity",
  );
  assert.ok(entity);

  const state = resolveAction(initial, entity.accountId, "connect");

  assert.equal(state.phase, "ended");
  assert.equal(state.ending, "contaminated");
  assert.equal(state.contamination, MAX_CONTAMINATION);
});

test("finding the truthful account across the night reaches survival", () => {
  let state = startGame(77);

  while (state.phase === "playing") {
    const human = currentRound(state).candidates.find(
      (candidate) => candidate.role === "human",
    );
    assert.ok(human);
    state = resolveAction(state, human.accountId, "connect");
  }

  assert.equal(state.ending, "survived");
  assert.equal(state.humanContacts, 4);
});

test("two rounds without human contact produce isolation", () => {
  let state = startGame(88);

  for (let index = 0; index < 2 && state.phase === "playing"; index += 1) {
    const entity = currentRound(state).candidates.find(
      (candidate) => candidate.role === "entity",
    );
    assert.ok(entity);
    state = resolveAction(state, entity.accountId, "block");
  }

  assert.equal(state.phase, "ended");
  assert.equal(state.ending, "isolated");
});
