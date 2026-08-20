import type { NextRequest } from "next/server";

export function jsonError(error: unknown, status = 400): Response {
  const message = error instanceof Error ? error.message : "요청을 처리하지 못했습니다.";
  return Response.json({ error: message }, { status });
}

export async function jsonBody(request: NextRequest): Promise<Record<string, unknown>> {
  try {
    const value = await request.json();
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error();
    return value as Record<string, unknown>;
  } catch {
    throw new Error("요청 형식이 올바르지 않습니다.");
  }
}

export function roomSessionHeaders(request: NextRequest): { playerId: string; token: string } {
  const playerId = request.headers.get("x-player-id")?.trim() ?? "";
  const token = request.headers.get("x-room-token")?.trim() ?? "";
  if (!playerId || !token) throw new Error("참가 정보가 없습니다.");
  return { playerId, token };
}

export function cleanRoomCode(value: unknown): string {
  const code = String(value ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  if (code.length !== 6) throw new Error("초대 코드는 여섯 자리입니다.");
  return code;
}
