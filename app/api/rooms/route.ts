import type { NextRequest } from "next/server";

import { deleteStaleRooms, insertRoom } from "../../../db/rooms.ts";
import { createMultiplayerRoom, createSoloAiRoom, viewRoomForPlayer } from "../../../lib/multiplayer.ts";
import { jsonBody, jsonError } from "./http.ts";

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return [...bytes].map((value) => alphabet[value % alphabet.length]).join("");
}

function newIdentity() {
  return {
    id: crypto.randomUUID(),
    token: `${crypto.randomUUID()}${crypto.randomUUID()}`.replaceAll("-", ""),
  };
}

export async function POST(request: NextRequest): Promise<Response> {
  try {
    const body = await jsonBody(request);
    const nickname = String(body.nickname ?? "");
    const mode = body.mode === "solo-ai" ? "solo-ai" : "multiplayer";
    const identity = newIdentity();
    await deleteStaleRooms(Date.now() - 6 * 60 * 60 * 1000);
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const baseRoom = createMultiplayerRoom({
        code: randomCode(),
        seed: crypto.getRandomValues(new Uint32Array(1))[0],
        host: { ...identity, nickname },
      });
      const room = mode === "solo-ai"
        ? createSoloAiRoom(baseRoom, [
          { ...newIdentity(), nickname: "도윤", strategy: "careful" },
          { ...newIdentity(), nickname: "하린", strategy: "reckless" },
        ])
        : baseRoom;
      if (!await insertRoom(room)) continue;
      return Response.json({
        session: { code: room.code, playerId: identity.id, token: identity.token },
        room: viewRoomForPlayer(room, identity.id, identity.token),
      }, { status: 201 });
    }
    throw new Error("방 코드를 만들지 못했습니다. 다시 시도해주세요.");
  } catch (error) {
    return jsonError(error);
  }
}
