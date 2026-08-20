import { resolveDialogueProvider } from "../../../lib/dialogue-ai.ts";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const { env } = await import("cloudflare:workers");
  const runtimeEnv = env as unknown as {
    AI_PROVIDER?: string;
    GEMINI_API_KEY?: string;
    GEMINI_MODEL?: string;
    OPENAI_API_KEY?: string;
    OPENAI_MODEL?: string;
  };
  const selection = resolveDialogueProvider({
    provider: runtimeEnv.AI_PROVIDER,
    geminiApiKey: runtimeEnv.GEMINI_API_KEY,
    geminiModel: runtimeEnv.GEMINI_MODEL,
    openAiApiKey: runtimeEnv.OPENAI_API_KEY,
    openAiModel: runtimeEnv.OPENAI_MODEL,
  });
  return Response.json({
    dialogueMode: selection.configured ? "configured" : "local",
    provider: selection.provider,
    model: selection.model,
  }, {
    headers: { "cache-control": "no-store" },
  });
}
