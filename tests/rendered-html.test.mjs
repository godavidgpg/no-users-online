import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const developmentPreviewMeta =
  /<meta(?=[^>]*\bname=["']codex-preview["'])(?=[^>]*\bcontent=["']development["'])[^>]*>/i;

test("renders development preview metadata", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  const response = await worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );

  assert.equal(response.status, 200);
  assert.match(
    response.headers.get("content-type") ?? "",
    /^text\/html\b/i,
  );
  const html = await response.text();

  assert.match(html, developmentPreviewMeta);
  assert.match(html, /<html[^>]*\blang=["']ko["']/i);
  assert.match(html, /접속자/);
  assert.match(html, /장면을 조사하고, 글의 맥락을 판단하세요/);
  assert.match(html, /현장 탐색/);
  assert.match(html, /사물 조사/);
  assert.match(html, /단서 선별/);
  assert.match(html, /연습 시작/);
  assert.match(html, /튜토리얼 건너뛰기/);
  assert.match(html, /연결/);
  assert.match(html, /차단/);
  assert.doesNotMatch(html, /설명은 됐어요/);
  assert.doesNotMatch(html, /기억 질문/);
  assert.doesNotMatch(html, /빨간 선택등/);
});

test("uses the requested Sandoll GothicNeo1 stack with safe Korean fallbacks", async () => {
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");

  assert.match(css, /local\("Sandoll 고딕Neo1"\)/);
  assert.match(css, /"Apple SD Gothic Neo"/);
  assert.match(css, /"Malgun Gothic"/);
});

test("serves optimized scene assets directly without the hosted image transformer", async () => {
  const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");

  assert.doesNotMatch(page, /from ["']next\/image["']/);
  assert.match(page, /<img[^>]+src=["']\/scenes\/vending-corridor\.webp["']/s);
});
