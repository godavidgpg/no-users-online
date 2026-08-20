import type { MultiplayerRoom } from "../lib/multiplayer.ts";

interface StoredRoomRow {
  state_json: string;
  revision: number;
}

async function database() {
  const { env } = await import("cloudflare:workers");
  if (!env.DB) throw new Error("멀티플레이 저장소를 사용할 수 없습니다.");
  return env.DB;
}

export async function readRoom(code: string): Promise<MultiplayerRoom | null> {
  const row = await (await database())
    .prepare("SELECT state_json, revision FROM rooms WHERE code = ?")
    .bind(code.toUpperCase())
    .first<StoredRoomRow>();
  if (!row) return null;
  const room = JSON.parse(row.state_json) as MultiplayerRoom;
  room.revision = row.revision;
  room.monsterStyleSamples ??= [];
  room.mode ??= "multiplayer";
  room.players.forEach((player) => {
    player.isBot ??= false;
    player.botStrategy ??= null;
  });
  return room;
}

export async function insertRoom(room: MultiplayerRoom): Promise<boolean> {
  const result = await (await database())
    .prepare("INSERT OR IGNORE INTO rooms (code, state_json, revision, created_at, updated_at) VALUES (?, ?, ?, ?, ?)")
    .bind(room.code, JSON.stringify(room), room.revision, room.createdAt, room.updatedAt)
    .run();
  return (result.meta.changes ?? 0) === 1;
}

export async function deleteStaleRooms(cutoff: number): Promise<void> {
  await (await database())
    .prepare("DELETE FROM rooms WHERE updated_at < ?")
    .bind(cutoff)
    .run();
}

export async function replaceRoom(room: MultiplayerRoom, expectedRevision: number): Promise<boolean> {
  const result = await (await database())
    .prepare("UPDATE rooms SET state_json = ?, revision = ?, updated_at = ? WHERE code = ? AND revision = ?")
    .bind(JSON.stringify(room), room.revision, room.updatedAt, room.code, expectedRevision)
    .run();
  return (result.meta.changes ?? 0) === 1;
}

export async function mutateRoom(
  code: string,
  mutation: (room: MultiplayerRoom) => MultiplayerRoom | Promise<MultiplayerRoom>,
  attempts = 3,
): Promise<MultiplayerRoom> {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const current = await readRoom(code);
    if (!current) throw new Error("방을 찾을 수 없습니다.");
    const expectedRevision = current.revision;
    const next = await mutation(current);
    if (next.revision <= expectedRevision) throw new Error("게임 상태가 갱신되지 않았습니다.");
    if (await replaceRoom(next, expectedRevision)) return next;
  }
  throw new Error("동시에 여러 행동이 발생했습니다. 다시 시도해주세요.");
}
