import type { MultiplayerAction, PlayerRoomView } from "./multiplayer.ts";

export interface RoomSession {
  code: string;
  playerId: string;
  token: string;
}

export type DialogueMode = "checking" | "configured" | "live" | "local";

export async function fetchDialogueRuntime(): Promise<{ dialogueMode: Exclude<DialogueMode, "checking" | "live">; provider?: string; model: string | null }> {
  const response = await fetch("/api/runtime", { cache: "no-store" });
  if (!response.ok) return { dialogueMode: "local", model: null };
  return response.json() as Promise<{ dialogueMode: "configured" | "local"; provider?: string; model: string | null }>;
}

interface RoomResponse {
  room: PlayerRoomView;
  session?: RoomSession;
  dialogueMode?: Exclude<DialogueMode, "checking">;
  error?: string;
}

async function roomRequest(
  path: string,
  options: { method?: "GET" | "POST"; body?: unknown; session?: RoomSession } = {},
): Promise<RoomResponse> {
  const response = await fetch(path, {
    method: options.method ?? "GET",
    cache: "no-store",
    headers: {
      "content-type": "application/json",
      ...(options.session ? {
        "x-player-id": options.session.playerId,
        "x-room-token": options.session.token,
      } : {}),
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const payload = await response.json().catch(() => ({ error: "서버 응답을 읽지 못했습니다." })) as RoomResponse;
  if (!response.ok) throw new Error(payload.error || "요청을 처리하지 못했습니다.");
  return payload;
}

export async function createRoom(nickname: string, mode: "multiplayer" | "solo-ai" = "multiplayer"): Promise<{ session: RoomSession; room: PlayerRoomView }> {
  const payload = await roomRequest("/api/rooms", { method: "POST", body: { nickname, mode } });
  if (!payload.session) throw new Error("방 참가 정보를 받지 못했습니다.");
  return { session: payload.session, room: payload.room };
}

export async function joinRoom(code: string, nickname: string): Promise<{ session: RoomSession; room: PlayerRoomView }> {
  const payload = await roomRequest("/api/rooms/join", { method: "POST", body: { code, nickname } });
  if (!payload.session) throw new Error("방 참가 정보를 받지 못했습니다.");
  return { session: payload.session, room: payload.room };
}

export async function fetchRoom(session: RoomSession): Promise<PlayerRoomView> {
  return (await roomRequest(`/api/rooms/${session.code}`, { session })).room;
}

export async function sendRoomAction(session: RoomSession, action: MultiplayerAction): Promise<{ room: PlayerRoomView; dialogueMode?: Exclude<DialogueMode, "checking"> }> {
  const payload = await roomRequest(`/api/rooms/${session.code}/action`, {
    method: "POST",
    session,
    body: action,
  });
  return { room: payload.room, dialogueMode: payload.dialogueMode };
}
