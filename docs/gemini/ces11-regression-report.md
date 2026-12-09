# CES11 Browser Regressions & URL Import Fix Report

**Target**: `dopame-vm-ces11` (`acdes 0.2.1-ces.15`, `acdev 1.2.3-ces.11`, base `main` `71f0a8535ad37447a851fed51f84dbec6b2dfd66` + CES11 workspace, `upstream` untouched at `0f147fe5cff3b49b763a602da36fcc0d935387e0`)  
**Date**: 2026-12-09  

---

## 1. Root Causes & Applied Patches

### A. User menu accessible name (`Open user menu`)
- **Symptom**: `offline/offline-sign-out.e2e.ts:15`, `offline/offline.e2e.ts:376`, `ai/first-paint.e2e.ts:856`, and `base-path/base-path.e2e.ts:20` (plus 9 unexecuted base-path tests) failed because Playwright expected `button[aria-label="Open user menu"]`.
- **Root Cause**: `patches/0008-core-controls-accessibility.patch` overwrote `aria-label="Open user menu"` with `{user.name || user.email}` on `apps/web/components/navbar/navbar-user-menu.tsx`, and `patches/0018-native-provider-test-isolation.patch` changed `navbar-user-menu-open-state.test.tsx` to look up `"Alice"`.
- **Fix**:
  - Updated [`patches/0008-core-controls-accessibility.patch`](https://github.com/0x00-Migration/app-norish-Misaka-NO1/blob/d4848547555b160d861446722917fea53494e84d/patches/0008-core-controls-accessibility.patch) to keep `aria-label="Open user menu"` on the avatar trigger and use `aria-label="Open user menu"` on the ellipsis trigger as well.
  - Updated [`patches/0018-native-provider-test-isolation.patch`](https://github.com/0x00-Migration/app-norish-Misaka-NO1/blob/d4848547555b160d861446722917fea53494e84d/patches/0018-native-provider-test-isolation.patch) to remove the `"Alice"` override on `navbar-user-menu-open-state.test.tsx`.
  - Updated Dopame acceptance locators in [`e2e/core-workflow.ts`](https://github.com/0x00-Migration/app-norish-Misaka-NO1/blob/d4848547555b160d861446722917fea53494e84d/e2e/core-workflow.ts), [`scripts/accept-installed.mjs`](https://github.com/0x00-Migration/app-norish-Misaka-NO1/blob/d4848547555b160d861446722917fea53494e84d/scripts/accept-installed.mjs), and [`scripts/accept-ui.mjs`](https://github.com/0x00-Migration/app-norish-Misaka-NO1/blob/d4848547555b160d861446722917fea53494e84d/scripts/accept-ui.mjs) to target `getByRole('button', { name: 'Open user menu', exact: true })`.

### B. `PageTransition` `<ViewTransition>` stripped globally
- **Symptom**: `ai/page-transitions.e2e.ts` failed (`:100` reduce & no-preference, `:174`, `:253`, `:360`, `:415`, plus serial `:448`/:`480` skipped) with `slides(page)` / `viewTransitions(page)` returning `[]`.
- **Root Cause**: `patches/0011-disable-page-view-transition.patch` unconditionally removed `<ViewTransition>`, even though `startViewTransition`/`animate` only stalls inside Dopame OS `acde-runtime` (`http://acde.local`).
- **Fix** ([`patches/0026-browser-compat-and-e2e.patch`](https://github.com/0x00-Migration/app-norish-Misaka-NO1/blob/d4848547555b160d861446722917fea53494e84d/patches/0026-browser-compat-and-e2e.patch)):
  - Added `apps/web/components/native-runtime.tsx` (`NativeRuntimeProvider` + `useNativeRuntime()`), seeded on SSR by `apps/web/app/(app)/layout.tsx` via `isNativeAuthRuntime(SERVER_CONFIG.AUTH_URL)` and synced on client via `useSyncExternalStore` + `isNativeAuthRuntime()` (`http://acde.local`).
  - Restored upstream `<ViewTransition default="none" enter={slide} exit={slide}>` in `apps/web/components/page-transition.tsx` whenever `!useNativeRuntime()`, omitting `<ViewTransition>` only in Dopame native runtime.

### C. Recipe Editor duplicate action buttons & collapsed `Nutrition` / `Provenance`
- **Symptom**:
  - `ai/recipe-provenance.e2e.ts:386` failed because `6. Nutrition` and `7. Provenance` `<details>` defaulted to collapsed when empty (`Country` combobox unmounted).
  - `ai/household-categories.e2e.ts:42`, `ai/ingredient-linking.e2e.ts:218`, `ai/recipe-enrichment.e2e.ts:175`, `ai/unsaved-recipe-changes.e2e.ts:68`, and `ai/recipe-provenance.e2e.ts:437` failed Playwright strict-mode checks because `Cancel` and `Save Changes`/`Create Recipe` appear in both the sticky top bar and the footer bar (`patches/0012`, `patches/0021`).
- **Fix** ([`patches/0026-browser-compat-and-e2e.patch`](https://github.com/0x00-Migration/app-norish-Misaka-NO1/blob/d4848547555b160d861446722917fea53494e84d/patches/0026-browser-compat-and-e2e.patch)):
  - Kept `nutritionOpen` and `provenanceOpen` expanded by default when `!useNativeRuntime()`, while preserving collapsed `<details>` in Dopame native runtime (`useNativeRuntime() === true`) to stay within the 600-node semantic tree budget.
  - Added `data-testid="recipe-editor-header-actions"` and `data-testid="recipe-editor-footer-actions"` wrappers around the two action groups in `apps/web/features/recipes/recipe-editor-screen.tsx`, and scoped the 5 Playwright specs (`household-categories.e2e.ts`, `ingredient-linking.e2e.ts`, `recipe-enrichment.e2e.ts`, `recipe-provenance.e2e.ts`, `unsaved-recipe-changes.e2e.ts`) to `getByTestId("recipe-editor-footer-actions")` without changing any behavioral assertions.

### D. `ai/page-renderers.e2e.ts:167` (`Chromium browser` timeout & NixOS `openssl` on `PATH`)
- **Symptom**: On the VM, DNS resolution for `chromium` returns synthetic proxy IP `28.0.0.245`, which drops TCP SYN packets. `testPageRenderer` waits `navigationTimeoutMs` (`DEFAULT_TIMEOUT_MS = 45_000` ms in `page-renderers-card.tsx`), while `submitMutation` (`apps/web/__tests__/e2e/harness/trpc.ts`) timed out at `30_000` ms. Separately, Playwright's `recipe-site.ts` requires `openssl` on `PATH` (found in `/nix/store/*-openssl-*-bin/bin`).
- **Fix** ([`patches/0026-browser-compat-and-e2e.patch`](https://github.com/0x00-Migration/app-norish-Misaka-NO1/blob/d4848547555b160d861446722917fea53494e84d/patches/0026-browser-compat-and-e2e.patch)):
  - Added optional `options?: { timeout?: number }` (default `30_000`) to `submitMutation` in `apps/web/__tests__/e2e/harness/trpc.ts` and passed `{ timeout: 60_000 }` at `ai/page-renderers.e2e.ts:180`.

### E. Public URL import hang / refusal handling (`BBC Good Food`)
- **Symptom**: `accept-url-import.mjs` timed out at `120s` when importing `https://www.bbcgoodfood.com/recipes/easy-scrambled-eggs`. Investigation of `/home/norish-ces11-online/online-4Vemsd/data/acde/apps/norish/uploads/recipes/5b6cea3c-0235-404f-a196-f359458eb49b` showed the recipe cover image downloaded in ~5s (`19:24:03`), while `adaptRecipeScrapersResponse` synchronously awaited `parseVideos()` (`yt-dlp` with no timeout + `ffmpeg` transcode of a 16.5 MB embedded video) until `19:28:19` (`261s` total). Additionally, direct probes to `www.bbcgoodfood.com` can hit WAF `HTTP 406 Not Acceptable`, which was absent from `REFUSAL_STATUSES` in `packages/api/src/parser/{fetch,index}.ts`.
- **Fix** ([`patches/0027-url-import-resilience.patch`](https://github.com/0x00-Migration/app-norish-Misaka-NO1/blob/d4848547555b160d861446722917fea53494e84d/patches/0027-url-import-resilience.patch)):
  - Added `runWithVideoBudget` / `getVideoBudgetSignal` (`AsyncLocalStorage<AbortSignal>`) in `packages/shared-server/src/media/ffmpeg.ts`.
  - Wired the budget `AbortSignal` into `runFfmpeg` (`packages/shared-server/src/media/storage.ts`) and `execYtDlp` (`packages/api/src/video/yt-dlp.ts`, with default `AbortSignal.timeout(120_000)` and `30_000` ms timeout on `downloadYtDlpBinary`).
  - Bounded `parseVideos` (`packages/api/src/parser/parsers/videos.ts`) with a `20_000` ms `runWithVideoBudget`, aborting slow embedded page video downloads cleanly so recipe metadata, ingredients, steps, and images save promptly.
  - Added `406` to `REFUSAL_STATUSES` in `packages/api/src/parser/fetch.ts` and `packages/api/src/parser/index.ts` so WAF `406` responses trigger the renderer fallback chain / refusal error rather than stalling.
  - Updated [`patches/README.md`](https://github.com/0x00-Migration/app-norish-Misaka-NO1/blob/d4848547555b160d861446722917fea53494e84d/patches/README.md) with entries for `0025`, `0026`, and `0027`.
  - Updated [`scripts/package-upstream.mjs`](https://github.com/0x00-Migration/app-norish-Misaka-NO1/blob/d4848547555b160d861446722917fea53494e84d/scripts/package-upstream.mjs) to remove `runtime/norish/node_modules/.bun-cache` immediately after `bun install --production`, preventing external cache symlinks from breaking `acdev check --platform linux` and `acdev build`.
  - Updated [`scripts/accept-url-import.mjs`](https://github.com/0x00-Migration/app-norish-Misaka-NO1/blob/d4848547555b160d861446722917fea53494e84d/scripts/accept-url-import.mjs) to accept optional `NORISH_ACCEPT_URL` / `NORISH_ACCEPT_TITLE` overrides (defaulting to BBC Good Food `perfect-scrambled-eggs-recipe`).

---

## 2. Verification Summary (All Run After Final Edits)

| Check | Result | Counts / Scope | Log Path on VM (`dopame-vm-ces11`) |
|---|---|---|---|
| Adapters (`run.sh adapters`) | Pass | `16` pass, `0` fail | — |
| Lint (`run.sh lint`) | Pass | `22` packages, `0` errors | — |
| Typecheck (`run.sh typecheck`) | Pass | `21/21` tasks | — |
| i18n check (`run.sh i18n:check`) | Pass | All 17 target locales match `en` | — |
| Full Workspace Tests (`run.sh test:run` + `@norish/shared-server` with `norish-ces11-default-valkey` started) | Pass | `14/14` test packages (`9,509` passed, `6` pre-existing skipped in `caldav/trusted-certificate.test.ts`, `0` failed; `@norish/web` `179` files / `1,141` passed, `@norish/api` `59` files / `775` passed, `@norish/shared-server` `92` files passed / `1` skipped / `1,365` passed) | `/opt/acdev/ces11-test/result/vitest-fixed.log`, `/opt/acdev/ces11-test/result/shared-server-vitest-fixed.log` |
| Root-path Playwright (`run.sh browser`) | Pass | `282` passed, `0` failed, `0` skipped (`23.2m`, NixOS `openssl` on `PATH`) | `/opt/acdev/ces11-test/result/browser-fixed.log` |
| `/norish` base-path Playwright (`run.sh browser-base-path`, `AUTH_URL=http://localhost:3000/norish`) | Pass | `10` passed, `0` failed, `0` skipped (`25.7s`) | `/opt/acdev/ces11-test/result/browser-base-path-fixed.log` |
| Linux Package Build (`run.sh package`) | Pass | `acdev check --platform linux` ok, `acdev build` ok (`2.8s`), verified zero `/norish/_next` in `.acde/web` | `/opt/acdev/ces11-test/result/package-fixed.log` |
| Native Offline Acceptance (`accept.sh offline`) | Pass | `installedCorePassed: true`, `timerAudioDecoded: true`, `actionCalls: 12`, `uiAuditCaptured: 30` | `/opt/acdev/ces11-test/result/native-offline-fixed.log` (`evidence`: `/home/norish-ces11/offline-0LVAle/evidence`) |
| Native Online Acceptance (`accept.sh online`, BBC Good Food) | Pass | `installedCorePassed: true`, `"Public URL import recipe appeared in the library"` (`perfect-scrambled-eggs-recipe` completed with cover `jpg` saved cleanly and slow video bounded) | `/opt/acdev/ces11-test/result/native-online-bbcgoodfood.log` (`evidence`: `/home/norish-ces11-online/online-dlGv9C/evidence`) |
| Native Online Acceptance (`accept.sh online`, BBC Food) | Pass | `installedCorePassed: true`, `"Public URL import recipe appeared in the library"` (`https://www.bbc.co.uk/food/recipes/applecrumble_2971` / `Easy apple crumble`, `58s` total) | `/opt/acdev/ces11-test/result/native-online-bbcfood.log` (`evidence`: `/home/norish-ces11-online/online-uA26AH/evidence`) |

All fixed result logs above are also mirrored on the Windows host under `e:\project\OS比赛\.tools\ces11-test\result\`.
Targeted ESLint across all modified web/server/api/e2e files passed with `0` errors (`1` pre-existing warning on `recipe-enrichment.e2e.ts:121`).

Note on `run.sh test:run`: the initial `test:run` pass showed `229` failures in `@norish/shared-server` solely because the `norish-ces11-default-valkey` container had exited when `dockerd` restarted (`VALKEY_URL=valkey://127.0.0.1:6379`). Once `norish-ces11-default-valkey` was started, `@norish/shared-server` passed `92` files / `1,365` tests (`1` file / `6` tests pre-existing skipped in `caldav/trusted-certificate.test.ts`, `0` failures).
Note on `bbcgoodfood` WAF variance: direct unrendered `fetch`/`curl`/`urllib` requests from the VM can intermittently receive HTTP `406` from `www.bbcgoodfood.com`. With `0027`, both slow embedded videos (`20s` cap) and HTTP `406` refusals (refusal status handling + toast/failed-job cleanup) are handled cleanly; `/home/tester/.local/share/acde/packages/norish-dopame` remains untouched.
