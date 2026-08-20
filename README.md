# 접속자 없음

한국 대학 익명 커뮤니티를 배경으로 한 1–4인 나폴리탄 호러 추리 게임이다. 플레이어만 현장을 직접 조사할 수 있고, 괴물 계정은 대화에서 인간이 흘린 정보와 말투를 기억해 다른 플레이어를 속인다.

## Prerequisites

- Node.js `>=22.13.0`
- Git
- 로컬 실행만 할 때는 Cloudflare 계정이 필요하지 않음
- 실제 공개 배포에는 Cloudflare 계정이 필요함

## Codex에서 로컬 실행

1. 이 저장소를 clone하거나 ZIP을 풀고, `package.json`이 있는 루트 폴더를 Codex 로컬 프로젝트로 연다.
2. 의존성과 로컬 D1 스키마를 준비한다.

```bash
npm ci
npm run db:migrate:local
```

3. Gemini를 로컬에서 시험하려면 `.dev.vars.example`을 `.dev.vars`로 복사하고 `GEMINI_API_KEY` 값만 교체한다. `.dev.vars`는 Git에서 제외된다.
4. 개발 서버를 시작한다.

```bash
npm run dev
```

키가 없거나 Gemini 요청이 실패하면 게임은 자동으로 로컬 회상 엔진을 사용한다.

## 사용자 소유 Cloudflare에 공개 배포

비밀번호나 API 키를 소스에 넣지 않는다. 로그인과 Gemini 키 입력은 터미널에서 열리는 보안 입력 또는 브라우저 승인 화면에서만 수행한다.

```bash
npm run cloudflare:login
npm run cloudflare:setup
npm run db:migrate:remote
npm run secret:gemini
npm run deploy:cloudflare
```

- `cloudflare:setup`은 아시아·태평양 리전에 D1 데이터베이스를 만들거나 기존 `no-users-online-db`를 찾아 `wrangler.json`에 연결한다.
- `secret:gemini`는 키를 Cloudflare Secret으로 저장한다. GitHub와 브라우저 응답에는 포함되지 않는다.
- 이후 수정본은 `npm test` 후 `npm run deploy:cloudflare`로 다시 배포할 수 있다.

## Gemini 런타임

- 기본 제공자: `gemini`
- 기본 모델: `gemini-3-flash-preview`
- 개발 비밀값: `.dev.vars`의 `GEMINI_API_KEY`
- 운영 비밀값: Cloudflare Worker Secret `GEMINI_API_KEY`
- API 호출 위치: 서버 라우트만 사용하며 브라우저에 키를 보내지 않음

## Sites Lifecycle

The Sites lifecycle CLI runs the locked dependency install before returning this checkout. Edit the source under `app/`, then checkpoint when a coherent milestone is ready to inspect or share. The remote Sites builder runs `npm run build` against the pushed commit. Do not repeat install or build as a normal pre-checkpoint step.

독립 Cloudflare 배포 설정은 `wrangler.json`, ChatGPT Sites 배포 식별자는 `.openai/hosting.json`에 분리되어 있다.

`install:ci` is intentionally a single, non-retrying `npm ci`. It refuses a concurrent install for the same project, consumes a matching image-seeded npm cache with `--prefer-offline` while retaining registry fallback for a missing cache object, otherwise downloads and verifies the complete vinext tarball recorded in `package-lock.json`, limits npm to one socket, and terminates a stalled install. `build` applies a short timeout and then validates the Sites artifact. These helpers target Linux and use GNU `timeout`; they are not native macOS scripts.

Scripts that need writable project-scoped home, npm, XDG, and temporary paths use `scripts/sites-env.sh`. The `dev` and `start` scripts honor the caller's runtime environment and keep Wrangler logs inside the checkout. The generated `.sites-runtime/` directory is disposable and ignored by Git.

## Included Shape

- edit site code under `app/`
- `app/chatgpt-auth.ts` provides optional dispatch-owned ChatGPT sign-in helpers
- `.openai/hosting.json` declares optional Sites D1 and R2 bindings
- `vite.config.ts` simulates declared bindings for local development
- `db/index.ts` reads the D1 binding from the Cloudflare Worker environment
- `db/schema.ts` starts intentionally empty
- `examples/d1/` contains an optional D1 example surface
- `drizzle.config.ts` supports local migration generation when needed

## Workspace Auth Headers

OpenAI workspace sites can read the current user's email from
`oai-authenticated-user-email`.

SIWC-authenticated workspace sites may also receive
`oai-authenticated-user-full-name` when the user's SIWC profile has a non-empty
`name` claim. The full-name value is percent-encoded UTF-8 and is accompanied by
`oai-authenticated-user-full-name-encoding: percent-encoded-utf-8`.

Treat the full name as optional and fall back to email when it is absent:

```tsx
import { headers } from "next/headers";

export default async function Home() {
  const requestHeaders = await headers();
  const email = requestHeaders.get("oai-authenticated-user-email");
  const encodedFullName = requestHeaders.get("oai-authenticated-user-full-name");
  const fullName =
    encodedFullName &&
    requestHeaders.get("oai-authenticated-user-full-name-encoding") ===
      "percent-encoded-utf-8"
      ? decodeURIComponent(encodedFullName)
      : null;

  const displayName = fullName ?? email;
  // ...
}
```

## Optional Dispatch-Owned ChatGPT Sign-In

Import the ready-to-use helpers from `app/chatgpt-auth.ts` when the site needs
optional or required ChatGPT sign-in:

- Use `getChatGPTUser()` for optional signed-in UI.
- Use `requireChatGPTUser(returnTo)` for server-rendered pages that should send
  anonymous visitors through Sign in with ChatGPT.
- Use `chatGPTSignInPath(returnTo)` and `chatGPTSignOutPath(returnTo)` for
  browser links or actions.
- Pass a same-origin relative `returnTo` path for the destination after sign-in
  or sign-out. The helper validates and safely encodes it.
- Mark protected pages with `export const dynamic = "force-dynamic"` because
  they depend on per-request identity headers.

Dispatch owns `/signin-with-chatgpt`, `/signout-with-chatgpt`, `/callback`, the
OAuth cookies, and identity header injection. Do not implement app routes for
those reserved paths. Routes that do not import and call the helper remain
anonymous-compatible.

SIWC establishes identity only; it does not prove workspace membership. Use the
Sites hosting platform's access policy controls for workspace-wide restrictions,
or enforce explicit server-side membership or allowlist checks.

Use SIWC for account pages, user-specific dashboards, saved records, and write
actions tied to the current ChatGPT user. Leave public content anonymous.

## Diagnostic Commands

- `npm run install:ci`: perform the one bounded lockfile install
- `npm run dev`: start the Vite/Vinext development server
- `npm run build`: build and validate the deployable Sites artifact
- `npm run start`: start the built Vinext application
- `npm test`: build, validate, and verify the rendered development-preview metadata
- `npm run validate:artifact`: recheck an existing artifact's manifest and ESM `default.fetch` export
- `npm run db:generate`: generate Drizzle migrations after schema changes

Use build and validation commands for targeted diagnosis after a remote failure, not as part of the normal checkpoint path.

The timeout defaults can be overridden for a controlled canary with `SITES_INSTALL_TIMEOUT`, `SITES_INSTALL_KILL_AFTER`, `SITES_BUILD_TIMEOUT`, and `SITES_BUILD_KILL_AFTER`. A timeout fails the command; the helpers never retry an unchanged install or build.

## Learn More

- [vinext Documentation](https://github.com/cloudflare/vinext)
- [Drizzle D1 Guide](https://orm.drizzle.team/docs/get-started/d1-new)
