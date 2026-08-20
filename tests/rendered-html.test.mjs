import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const developmentPreviewMeta =
  /<meta(?=[^>]*\bname=["']codex-preview["'])(?=[^>]*\bcontent=["']development["'])[^>]*>/i;

test("renders the multiplayer entry screen and preview metadata", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  const response = await worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );

  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();

  assert.match(html, developmentPreviewMeta);
  assert.match(html, /<html[^>]*\blang=["']ko["']/i);
  assert.match(html, /1–4인 마피아식 나폴리탄 호러/);
  assert.match(html, /사람이 본 것을/);
  assert.match(html, /새 방 만들기/);
  assert.match(html, /초대 코드 참가/);
  assert.match(html, /개인별 현장 조사/);
  assert.match(html, /사람인지 직접 판별/);
  assert.match(html, /사망 후 시체 계정 관전/);
  assert.match(html, /AI 동료로 혼자 체험/);
  assert.match(html, /둘 다 정답을 알지는 못합니다/);
  assert.doesNotMatch(html, /솔로 커뮤니티 호러/);
});

test("uses the requested Sandoll GothicNeo1 stack with safe Korean fallbacks", async () => {
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");

  assert.match(css, /local\("Sandoll 고딕Neo1"\)/);
  assert.match(css, /"Apple SD Gothic Neo"/);
  assert.match(css, /"Malgun Gothic"/);
});

test("keeps multiplayer chat bubbles inside the drawer", async () => {
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");

  assert.match(css, /\.mp-chat-panel\s*\{[^}]*min-width:\s*0/s);
  assert.match(css, /\.mp-chat-messages\s*\{[^}]*overflow-x:\s*hidden/s);
  assert.match(css, /\.mp-chat-messages article\s*\{[^}]*min-width:\s*0/s);
  assert.match(css, /\.mp-chat-messages article p\s*\{[^}]*overflow-wrap:\s*anywhere/s);
});

test("uses an original night-campus identity and a three-column game shell", async () => {
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");

  assert.match(css, /--brand: #28556a/);
  assert.match(css, /--signal: #e08a36/);
  assert.match(css, /\.mp-layout\s*\{[^}]*grid-template-columns:\s*224px minmax\(0,700px\) 250px/s);
  assert.match(page, />생존자 신호</);
  assert.match(page, />이번 구간</);
  assert.doesNotMatch(css, /#c62917|#f91f15|rgba\(198,41,23/);
  assert.match(css, /--surface:\s*#111a1f/);
  assert.match(css, /\.mp-game\s*\{[^}]*background-color:\s*#080e12/s);
  assert.match(css, /@keyframes mpSignalSweep/);
});

test("serves scene assets directly without the hosted image transformer", async () => {
  const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const game = await readFile(new URL("../lib/game.ts", import.meta.url), "utf8");

  assert.doesNotMatch(page, /from ["']next\/image["']/);
  assert.match(page, /src=\{scene\.imageSrc\}/);
  assert.match(game, /\/scenes\/vending-corridor\.webp/);
});

test("keeps observations private and exposes death spectator feedback", async () => {
  const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const engine = await readFile(new URL("../lib/multiplayer.ts", import.meta.url), "utf8");
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");

  assert.match(page, /본 장면은 자동으로 공유되지 않습니다/);
  assert.match(page, /이 글을 쓴 적 없음/);
  assert.match(page, /className="mp-claws"/);
  assert.doesNotMatch(engine, /observation:\s*inspected\s*\?\s*hotspot\.observation\s*:\s*null/);
  assert.match(css, /@keyframes mpClaw/);
});

test("investigation uses scene effects and a visual zoom instead of answer icons or a text dump", async () => {
  const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");

  assert.match(page, /mp-hotspot-effect/);
  assert.match(page, /mp-inspection-layer/);
  assert.doesNotMatch(page, /className="mp-observations"/);
  assert.doesNotMatch(page, /hotspot\.observation/);
  assert.match(css, /@keyframes mpHotspotFlicker/);
});

test("exposes whether the deployed dialogue engine is live or local", async () => {
  const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const runtimeRoute = await readFile(new URL("../app/api/runtime/route.ts", import.meta.url), "utf8");

  assert.match(page, /dialogueMode/);
  assert.match(page, /LIVE AI|LOCAL REPLAY/);
  assert.match(runtimeRoute, /GEMINI_API_KEY/);
  assert.match(runtimeRoute, /AI_PROVIDER/);
});

test("shows the outgoing message and account typing state while waiting", async () => {
  const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");

  assert.match(page, /setPendingBody\(body\)/);
  assert.match(page, />전송됨</);
  assert.match(page, />입력 중</);
  assert.match(page, /답장 기다리는 중/);
  assert.match(css, /@keyframes mpTyping/);
});
