import type { NextRequest } from "next/server";

import { mutateRoom, readRoom } from "../../../../../db/rooms.ts";
import { generateAdaptiveDialogue, resolveDialogueProvider } from "../../../../../lib/dialogue-ai.ts";
import { accounts, type AccountId } from "../../../../../lib/game.ts";
import {
  applyMultiplayerAction,
  buildDialogueGenerationContext,
  type MultiplayerAction,
  verifyRoomSession,
  viewRoomForPlayer,
} from "../../../../../lib/multiplayer.ts";
import { cleanRoomCode, jsonBody, jsonError, roomSessionHeaders } from "../../http.ts";

function parseAction(body: Record<string, unknown>): MultiplayerAction {
  const accountId = (value: unknown): AccountId => {
    const candidate = String(value ?? "");
    if (!(candidate in accounts)) throw new Error("알 수 없는 계정입니다.");
    return candidate as AccountId;
  };
  const type = String(body.type ?? "");
  if (type === "start") return { type };
  if (type === "inspect") return { type, hotspotId: String(body.hotspotId ?? "") };
  if (type === "team_message") return { type, body: String(body.body ?? "") };
  if (type === "account_message") return {
    type,
    accountId: accountId(body.accountId),
    body: String(body.body ?? ""),
  };
  if (type === "contact") return {
    type,
    accountId: accountId(body.accountId),
  };
  if (type === "spectate_tick") return { type };
  throw new Error("알 수 없는 행동입니다.");
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ code: string }> },
): Promise<Response> {
  try {
    const startedAt = Date.now();
    const { code: rawCode } = await context.params;
    const code = cleanRoomCode(rawCode);
    const { playerId, token } = roomSessionHeaders(request);
    const action = parseAction(await jsonBody(request));
    const { env } = await import("cloudflare:workers");
    const runtimeEnv = env as unknown as {
      AI_PROVIDER?: string;
      GEMINI_API_KEY?: string;
      GEMINI_MODEL?: string;
      OPENAI_API_KEY?: string;
      OPENAI_MODEL?: string;
    };
    const dialogueConfig = {
      provider: runtimeEnv.AI_PROVIDER,
      geminiApiKey: runtimeEnv.GEMINI_API_KEY,
      geminiModel: runtimeEnv.GEMINI_MODEL,
      openAiApiKey: runtimeEnv.OPENAI_API_KEY,
      openAiModel: runtimeEnv.OPENAI_MODEL,
    };
    const runtimeSelection = resolveDialogueProvider(dialogueConfig);
    const snapshot = await readRoom(code);
    if (!snapshot) throw new Error("방을 찾을 수 없습니다.");
    if (!verifyRoomSession(snapshot, playerId, token)) throw new Error("참가 정보가 일치하지 않습니다.");
    let accountReply: string | undefined;
    let dialogueMode: "configured" | "live" | "local" = runtimeSelection.configured ? "configured" : "local";
    let dialogueProvider = runtimeSelection.provider;
    if (action.type === "account_message") {
      const generationContext = buildDialogueGenerationContext(snapshot, playerId, action.accountId, action.body);
      const generated = await generateAdaptiveDialogue(generationContext, dialogueConfig);
      accountReply = generated.text;
      dialogueMode = generated.source;
      dialogueProvider = generated.provider;
      const minimumReplyDelay = Math.min(3400, 950 + action.body.trim().length * 32);
      const remainingDelay = minimumReplyDelay - (Date.now() - startedAt);
      if (remainingDelay > 0) await new Promise((resolve) => setTimeout(resolve, remainingDelay));
    }
    const room = await mutateRoom(code, (current) => {
      if (!verifyRoomSession(current, playerId, token)) throw new Error("참가 정보가 일치하지 않습니다.");
      return applyMultiplayerAction(current, playerId, action, { accountReply });
    });
    return Response.json({ room: viewRoomForPlayer(room, playerId, token), dialogueMode, dialogueProvider });
  } catch (error) {
    return jsonError(error);
  }
}
