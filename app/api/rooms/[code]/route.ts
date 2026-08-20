import type { NextRequest } from "next/server";

import { readRoom } from "../../../../db/rooms.ts";
import { viewRoomForPlayer } from "../../../../lib/multiplayer.ts";
import { cleanRoomCode, jsonError, roomSessionHeaders } from "../http.ts";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ code: string }> },
): Promise<Response> {
  try {
    const { code: rawCode } = await context.params;
    const code = cleanRoomCode(rawCode);
    const { playerId, token } = roomSessionHeaders(request);
    const room = await readRoom(code);
    if (!room) return jsonError(new Error("방을 찾을 수 없습니다."), 404);
    return Response.json({ room: viewRoomForPlayer(room, playerId, token) });
  } catch (error) {
    return jsonError(error);
  }
}
