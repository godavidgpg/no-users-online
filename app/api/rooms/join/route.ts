import type { NextRequest } from "next/server";

import { mutateRoom } from "../../../../db/rooms.ts";
import { joinMultiplayerRoom, viewRoomForPlayer } from "../../../../lib/multiplayer.ts";
import { cleanRoomCode, jsonBody, jsonError } from "../http.ts";

export async function POST(request: NextRequest): Promise<Response> {
  try {
    const body = await jsonBody(request);
    const code = cleanRoomCode(body.code);
    const nickname = String(body.nickname ?? "");
    const identity = {
      id: crypto.randomUUID(),
      token: `${crypto.randomUUID()}${crypto.randomUUID()}`.replaceAll("-", ""),
    };
    const room = await mutateRoom(code, (current) => joinMultiplayerRoom(current, {
      ...identity,
      nickname,
    }));
    return Response.json({
      session: { code, playerId: identity.id, token: identity.token },
      room: viewRoomForPlayer(room, identity.id, identity.token),
    });
  } catch (error) {
    return jsonError(error);
  }
}
