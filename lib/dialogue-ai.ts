import type { DialogueGenerationContext } from "./multiplayer.ts";

interface OpenAIResponse {
  output?: Array<{
    content?: Array<{ type?: string; text?: string }>;
  }>;
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
}

export type DialogueProvider = "gemini" | "openai" | "local";

export interface DialogueProviderConfig {
  provider?: string;
  geminiApiKey?: string;
  geminiModel?: string;
  openAiApiKey?: string;
  openAiModel?: string;
  timeoutMs?: number;
  fetcher?: typeof fetch;
}

export interface DialogueRuntimeSelection {
  configured: boolean;
  provider: DialogueProvider;
  model: string | null;
}

export interface DialogueGenerationResult {
  text: string;
  source: "live" | "local";
  provider: DialogueProvider;
}

const DEFAULT_GEMINI_MODEL = "gemini-3-flash-preview";
const DEFAULT_OPENAI_MODEL = "gpt-5.6-luna";

const replyCandidateSchema = {
  type: "object",
  properties: {
    candidates: {
      type: "array",
      items: { type: "string" },
      minItems: 3,
      maxItems: 3,
    },
  },
  required: ["candidates"],
  additionalProperties: false,
} as const;

const artificialMarkers = [
  "확인했습니다",
  "말씀하신",
  "현재 상황",
  "도와드릴",
  "안전한 장소",
  "가능합니다",
  "그렇군요",
  "이해했습니다",
];

function median(values: number[]): number {
  if (!values.length) return 24;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function longestSharedRun(left: string, right: string): number {
  let best = 0;
  for (let i = 0; i < left.length; i += 1) {
    for (let j = 0; j < right.length; j += 1) {
      let size = 0;
      while (left[i + size] && left[i + size] === right[j + size]) size += 1;
      best = Math.max(best, size);
    }
  }
  return best;
}

export function scoreStyleCandidate(candidate: string, examples: string[], avoid: string[] = []): number {
  const trimmed = candidate.trim();
  if (!trimmed) return Number.NEGATIVE_INFINITY;
  const targetLength = median(examples.map((example) => example.length));
  let score = -Math.abs(trimmed.length - targetLength) / 8;
  for (const marker of artificialMarkers) if (trimmed.includes(marker)) score -= 8;
  const exampleLaughs = examples.some((example) => /ㅋㅋ|ㅎㅎ|ㅇㅇ|ㄹㅇ/.test(example));
  if (exampleLaughs === /ㅋㅋ|ㅎㅎ|ㅇㅇ|ㄹㅇ/.test(trimmed)) score += 2;
  const examplePunctuation = examples.filter((example) => /[?!]/.test(example)).length >= Math.ceil(examples.length / 2);
  if (examplePunctuation === /[?!]/.test(trimmed)) score += 1;
  const copiedRun = Math.max(0, ...examples.map((example) => longestSharedRun(trimmed, example)));
  if (copiedRun > 18) score -= copiedRun / 2;
  for (const prior of avoid) {
    if (trimmed === prior.trim()) score -= 100;
    const repeatedRun = longestSharedRun(trimmed, prior);
    if (repeatedRun > 20) score -= repeatedRun;
  }
  if (trimmed.length > 70) score -= 6;
  return score;
}

export function chooseStyleCandidate(candidates: string[], examples: string[], fallback: string, avoid: string[] = []): string {
  const usable = candidates.map((candidate) => candidate.trim()).filter(Boolean);
  if (!usable.length) return fallback;
  return usable.sort((a, b) => scoreStyleCandidate(b, examples, avoid) - scoreStyleCandidate(a, examples, avoid))[0].slice(0, 120);
}

export function recallStyleFallback(context: DialogueGenerationContext): string {
  if (context.role !== "entity" || !context.styleExamples.length) return context.fallbackReply;
  const recalled = (context.styleExamples.find((sample) => !context.priorAccountReplies.includes(sample)) ?? context.styleExamples[0]).trim();
  if (!recalled) return context.fallbackReply;
  const fact = [...new Set(context.allowedFacts)].slice(-3).join(" ").trim();
  if (!fact) return recalled.slice(0, 120);
  const mentionsFact = context.allowedFacts.some((item) => item.length >= 2 && recalled.includes(item));
  if (mentionsFact) return recalled.slice(0, 120);
  if (/[?？]/.test(recalled)) return `${fact} 맞음. ${recalled}`.slice(0, 120);
  return `${recalled} ${fact} 쪽 말하는 거지?`.slice(0, 120);
}

function extractOutputText(payload: OpenAIResponse): string | null {
  for (const item of payload.output ?? []) {
    for (const content of item.content ?? []) {
      if (content.type === "output_text" && typeof content.text === "string") return content.text;
    }
  }
  return null;
}

function extractGeminiText(payload: GeminiResponse): string | null {
  for (const candidate of payload.candidates ?? []) {
    for (const part of candidate.content?.parts ?? []) {
      if (typeof part.text === "string" && part.text.trim()) return part.text;
    }
  }
  return null;
}

function buildSystemPrompt(context: DialogueGenerationContext): string {
  return [
    "너는 한국 대학 익명 커뮤니티 공포 게임의 짧은 답장 생성기다.",
    `정체: ${context.role === "entity" ? "인간을 흉내 내는 존재" : "겁먹은 실제 학생"}.`,
    "CURRENT_MESSAGE의 의미에 직접 답하라. 질문과 무관한 준비 문장을 반복하지 마라.",
    "PRIOR_ACCOUNT_REPLIES와 같은 답장 또는 같은 문장 골격을 다시 쓰지 마라.",
    "ALLOWED_FACTS 밖의 현재 장소·사물·시간을 새로 만들지 마라. 플레이어의 비공개 조사 화면은 볼 수 없다.",
    "자신이 AI, 모델, 학습 중이라는 말은 절대 하지 마라.",
    "설명문이나 친절한 상담 말투를 쓰지 말고 한두 문장으로 바로 답하라.",
    "STYLE_EXAMPLES는 요약이 아니라 실제 원문이다. 어미, 띄어쓰기, 웃음, 문장 길이를 회상하되 원문 전체를 복사하지 마라.",
    "SEED_CLAIMS는 계정이 이미 게시한 주장이다. 인간은 자기 주장과 ALLOWED_FACTS만 사용한다.",
    "정체가 인간을 흉내 내는 존재라면 새 현장 정보는 오직 ALLOWED_FACTS(사람에게 들은 말)에서만 가져온다. SEED_CLAIMS는 기존 거짓말을 이어갈 때만 쓴다.",
    "정체가 인간을 흉내 내는 존재라면 후보 하나는 허용된 사실의 대상이나 시점을 미묘하게 잘못 붙여도 된다.",
    "서로 다른 후보 세 개를 만들어라.",
  ].join("\n");
}

function buildUserPrompt(context: DialogueGenerationContext, examples: string[]): string {
  return JSON.stringify({
    account: context.accountAlias,
    player: context.playerNickname,
    reply_number: context.replyNumber,
    allowed_facts: context.allowedFacts,
    seed_claims: context.seedClaims,
    style_examples: examples,
    prior_account_replies: context.priorAccountReplies,
    recent_conversation: context.recentConversation,
    current_message: context.question,
  });
}

function parseCandidateText(text: string | null): string[] | null {
  if (!text) return null;
  try {
    const parsed = JSON.parse(text) as { candidates?: unknown };
    if (!Array.isArray(parsed.candidates)) return null;
    const candidates = parsed.candidates.filter((candidate): candidate is string => typeof candidate === "string");
    return candidates.length ? candidates : null;
  } catch {
    return null;
  }
}

export function resolveDialogueProvider(config: DialogueProviderConfig): DialogueRuntimeSelection {
  const requested = config.provider?.trim().toLowerCase();
  if (requested === "gemini") {
    return config.geminiApiKey?.trim()
      ? { configured: true, provider: "gemini", model: config.geminiModel?.trim() || DEFAULT_GEMINI_MODEL }
      : { configured: false, provider: "local", model: null };
  }
  if (requested === "openai") {
    return config.openAiApiKey?.trim()
      ? { configured: true, provider: "openai", model: config.openAiModel?.trim() || DEFAULT_OPENAI_MODEL }
      : { configured: false, provider: "local", model: null };
  }
  if (requested === "local") return { configured: false, provider: "local", model: null };
  if (config.geminiApiKey?.trim()) {
    return { configured: true, provider: "gemini", model: config.geminiModel?.trim() || DEFAULT_GEMINI_MODEL };
  }
  if (config.openAiApiKey?.trim()) {
    return { configured: true, provider: "openai", model: config.openAiModel?.trim() || DEFAULT_OPENAI_MODEL };
  }
  return { configured: false, provider: "local", model: null };
}

async function requestGeminiCandidates(
  context: DialogueGenerationContext,
  examples: string[],
  selection: DialogueRuntimeSelection,
  config: DialogueProviderConfig,
  signal: AbortSignal,
): Promise<string[] | null> {
  const model = (selection.model ?? DEFAULT_GEMINI_MODEL).replace(/^models\//, "");
  const response = await (config.fetcher ?? fetch)(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": config.geminiApiKey ?? "",
      },
      signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: buildSystemPrompt(context) }] },
        contents: [{ role: "user", parts: [{ text: buildUserPrompt(context, examples) }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseJsonSchema: replyCandidateSchema,
          maxOutputTokens: 300,
          temperature: 1,
        },
      }),
    },
  );
  if (!response.ok) {
    console.warn("dialogue model fallback", { provider: "gemini", status: response.status, model });
    return null;
  }
  return parseCandidateText(extractGeminiText(await response.json() as GeminiResponse));
}

async function requestOpenAiCandidates(
  context: DialogueGenerationContext,
  examples: string[],
  selection: DialogueRuntimeSelection,
  config: DialogueProviderConfig,
  signal: AbortSignal,
): Promise<string[] | null> {
  const model = selection.model ?? DEFAULT_OPENAI_MODEL;
  const response = await (config.fetcher ?? fetch)("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      authorization: `Bearer ${config.openAiApiKey ?? ""}`,
      "content-type": "application/json",
    },
    signal,
    body: JSON.stringify({
      model,
      store: false,
      input: [
        { role: "system", content: [{ type: "input_text", text: buildSystemPrompt(context) }] },
        { role: "user", content: [{ type: "input_text", text: buildUserPrompt(context, examples) }] },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "campus_reply_candidates",
          strict: true,
          schema: replyCandidateSchema,
        },
      },
      reasoning: { effort: "none" },
      max_output_tokens: 300,
    }),
  });
  if (!response.ok) {
    console.warn("dialogue model fallback", { provider: "openai", status: response.status, model });
    return null;
  }
  return parseCandidateText(extractOutputText(await response.json() as OpenAIResponse));
}

export async function generateAdaptiveDialogue(
  context: DialogueGenerationContext,
  config: DialogueProviderConfig,
): Promise<DialogueGenerationResult> {
  const recallFallback = recallStyleFallback(context);
  const selection = resolveDialogueProvider(config);
  if (!selection.configured) return { text: recallFallback, source: "local", provider: "local" };
  const examples = context.styleExamples.length
    ? context.styleExamples
    : ["너 지금 어디임?", "아니 그게 말이 됨? 위치 인증해봐", "나도 잘 모르겠음 일단 문에서 떨어져 있어"];
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.timeoutMs ?? 10000);
  try {
    const candidates = selection.provider === "gemini"
      ? await requestGeminiCandidates(context, examples, selection, config, controller.signal)
      : await requestOpenAiCandidates(context, examples, selection, config, controller.signal);
    if (!candidates) return { text: recallFallback, source: "local", provider: "local" };
    return {
      text: chooseStyleCandidate(
        candidates,
        examples,
        recallFallback,
        context.priorAccountReplies,
      ),
      source: "live",
      provider: selection.provider,
    };
  } catch (error) {
    console.warn("dialogue model fallback", {
      provider: selection.provider,
      reason: error instanceof Error ? error.name : "unknown",
      model: selection.model,
    });
    return { text: recallFallback, source: "local", provider: "local" };
  } finally {
    clearTimeout(timeout);
  }
}
