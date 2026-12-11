# NoteSpace — Development Notes & Decision Log

This log records actual implementation decisions, prompts, verification findings, and fixes made during development so they can be documented accurately in the final `README.md` Development Process section.

---

## Phase 1 — Initial Full-Stack Workspace Implementation

### 1. Architecture & Dependency Decisions

- **SQLite Driver (`node:sqlite` vs native npm packages)**
  - **Context**: Running on Windows with Node.js v26.8.2; the assessment emphasises keeping dependencies minimal and architecture maintainable, with Docker support planned next.
  - **Decision**: Used Node's built-in `node:sqlite` (`DatabaseSync`) with WAL mode (`PRAGMA journal_mode = WAL`) and parameterized prepared statements instead of `better-sqlite3` or `sqlite3`.
  - **Reasoning**: Eliminates `node-gyp` / C++ native compilation failures on Windows and simplifies future Docker builds while still writing to a standard SQLite file (`server/data/notespace.sqlite`).
  - **Trade-off**: Requires Node.js `>= 22.5.0` (declared in `package.json` `engines`).

- **Express App Factory (`createApp`) & Layered Separation**
  - **Decision**: Split backend into `db/database.js`, `services/notes.service.js`, `controllers/notes.controller.js`, `routes/notes.routes.js`, and `middleware/errorHandler.js`, wired via a `createApp({ dbPath })` factory separate from `index.js`.
  - **Reasoning**: Keeps each module single-purpose and readable while allowing future automated tests to instantiate isolated in-memory (`:memory:`) or temp-file SQLite databases without binding a fixed port.
  - **Express 5**: Used Express 5 (`^5.1.0`) for native `async/await` error forwarding without third-party wrapper libraries.

- **Tailwind CSS v4 + Zero Extra UI Dependencies**
  - **Decision**: Used `@tailwindcss/vite` (Tailwind v4) with inline SVGs instead of extra icon/component libraries, and a Vue 3 Composition API composable (`useNotes.js`) to isolate reactive CRUD state from presentation components.
  - **Reasoning**: Keeps the production bundle lean (~38 kB JS / ~6 kB CSS gzipped) and avoids framework bloat while delivering a responsive master-detail desktop/mobile workspace.

---

### 2. Genuine Issues Caught & Fixed During Review and Local Verification

1. **HTML Entities Inside JS String Binding & Double Unsaved-Changes Guard (`client/src/App.vue`)**
   - **What happened**: During code review of `App.vue` before first run, the delete modal message bound `&ldquo;${noteToDelete.title}&rdquo;` inside a JS template literal (which Vue escapes and renders literally instead of curly quotes). Separately, `handleBackToList()` called `selectNote()` inside `runWithUnsavedGuard()`, which would re-evaluate `isDirty` while the draft was still dirty and re-trigger the unsaved-changes dialog.
   - **Fix**: Replaced HTML entities with literal Unicode quotation marks (`“...”`) and updated `handleBackToList()` to call `discardChanges()` directly after confirmation.
   - **Verification**: Confirmed in live browser testing that the delete modal rendered `“API Design Notes”` cleanly without raw entities.

2. **Cross-Platform Dev Launcher Failure on Windows Paths with Spaces (`scripts/dev.mjs`)**
   - **What happened**: Running `node scripts/dev.mjs` initially spawned `npm.cmd` with `shell: true` and `--prefix <fullPath>`. Because the workspace path contained spaces (`C:\Users\<user-with-spaces>\...`), `cmd.exe` split the path into tokens and Node.js emitted `[DEP0190]` deprecation warnings.
   - **Fix**: Updated `scripts/dev.mjs` to spawn `process.execPath` directly (`node --watch src/index.js` and `node .../vite/bin/vite.js`) with explicit `cwd` and `shell: false`.
   - **Verification**: Re-ran `node scripts/dev.mjs`; both Express (`:3001`) and Vite (`:5173`) started cleanly with zero warnings.

3. **UI Polish & Mobile Accessibility Findings from Browser Verification (`NoteEditor.vue`, `ToastNotice.vue`)**
   - **What happened**: Automated end-to-end browser verification across desktop (`1280×800`) and mobile (`390×844`) passed all CRUD and persistence checks with 0 console/network errors, but surfaced three UI details:
     1. Bottom-right toast (`bottom-4`) temporarily overlapped the `Ctrl + S` shortcut hint in the editor footer.
     2. The `•` metadata separator stayed at the end of line 1 when timestamps wrapped on narrow mobile widths.
     3. The toolbar Delete button hid its text label on mobile (`hidden sm:inline`) without an `aria-label`.
   - **Fix**: Raised toast offset to `bottom-12 right-5`, stacked metadata cleanly on mobile (`flex-col sm:flex-row`) with `hidden sm:inline` on the bullet, and added `:aria-label="Delete ${note.title}"` + `title="Delete note"` to the editor Delete button.

---

### 3. Verification Summary (Phase 1)

- **Frontend Production Build**: `npm --prefix client run build` succeeded cleanly.
- **REST API & Persistence Checks** (automated Node script against real Express + SQLite file):
  - Verified `GET /api/health`, `GET /api/notes`, `GET /api/notes/:id`, `POST /api/notes`, `PUT /api/notes/:id`, `DELETE /api/notes/:id`.
  - Verified validation errors (`400 VALIDATION_ERROR` on empty title or non-string content), malformed JSON (`400 INVALID_JSON`), invalid IDs (`400 INVALID_ID`), and missing records (`404 NOTE_NOT_FOUND`).
  - Verified SQLite persistence across a full server and database restart, plus production static client serving.
- **End-to-End Browser Verification**:
  - Verified create, empty-title validation, edit, page-reload persistence, delete modal cancel & confirm flows, and mobile master-detail navigation (`390×844`) with 0 console errors and 0 failed network requests.

---

## Phase 2 — Paper-Inspired Visual Identity, Dark Mode & Tactile Motion

### 1. Design Direction & Architectural Decisions

- **Applying Impeccable Design Principles (Editorial Craft over Generic CRUD)**
  - **Context**: Initial review noted the split-pane structure worked well, but the default Inter + Tailwind slate/indigo look felt plain and generic. The local `impeccable` skill package was not installed in this environment, so its core principles (deliberate typography pairing, tinted OKLCH neutrals, restrained monochrome branding, meaningful motion choreography, contrast, and reduced-motion safety) were applied directly.
  - **Typography (`Newsreader` + `Plus Jakarta Sans` + `JetBrains Mono`)**: Paired an editorial serif (`Newsreader`) for note titles and empty-state headings with a crisp geometric sans (`Plus Jakarta Sans`) for UI controls and body prose, and `JetBrains Mono` (`tabular-nums`) for timestamps, word/character counts, and keyboard shortcuts.
  - **Warm Paper & Obsidian Folio OKLCH Palette (Light & Dark Modes)**: Replaced generic cold slate/indigo with CSS custom properties in OKLCH (`--bg-desk`, `--bg-sidebar`, `--bg-paper`, `--bg-elevated`, `--ink-*`, and muted semantic tones) plus `@custom-variant dark (&:where(.dark, .dark *))`. Light mode contrasts a warm stone desk against an elevated archival cotton paper sheet; Dark mode uses a warm obsidian-folio charcoal desk and dark graphite paper surface with inverted monochrome accents. Added a pre-mount theme script in `index.html` + `useTheme.js` composable to persist theme choice in `localStorage` and avoid FOUC.
  - **Minimal Monochrome Brand & Favicon**: Recreated the attached monochrome orbital-sheet-and-sparkle logo as a reusable `currentColor` SVG component (`BrandLogo.vue`) so it adapts seamlessly between light and dark modes, removed the `"Personal Workspace"` subtitle, and added the matching monochrome SVG favicon at `client/public/favicon.svg`.
  - **Collapsible Sidebar**: Added a desktop collapse/expand toggle (persisted in `localStorage` and bound to `Ctrl+B` / `Cmd+B`) with a smooth `280ms cubic-bezier(0.22, 1, 0.36, 1)` width/opacity transition and a fixed-width inner container so list content never wraps during collapse. When collapsed, the editor toolbar reveals compact Expand, BrandLogo, ThemeToggle, and `+` New Note controls.
  - **Reusable Components & Paper-Physics Motion (`tw-animate-css` + Vue `<Transition>` + `animations.css`)**:
    - Built `PaperButton.vue` (reusable tactile button with hover lift, active press feedback, loading state, and semantic variants) and `ThemeToggle.vue` (spin-fade sun/moon transition).
    - **Create Note**: Keyed `<article>` sheet with `.paper-enter-create` (`420ms`) simulating a fresh cotton sheet sliding and settling onto the desk.
    - **Switch Notes & List Reordering**: Vue `<Transition name="note-switch" mode="out-in">` for fast editorial crossfades and `<TransitionGroup name="note-list">` for smooth sidebar glides and crumple-out exits.
    - **Delete Confirmation & Paper-Tear Effect**: Animated `ConfirmDialog.vue` modal (`dialog-backdrop` + `dialog-panel` transitions). Once confirmed and deleted by the backend API, `PaperTearEffect.vue` renders a snapshot of the deleted sheet split along a jagged polygon seam (`.paper-tear-half-left` / `.paper-tear-half-right`, `470ms`) before settling onto the next note or empty state.
    - **Reduced Motion**: Global `@media (prefers-reduced-motion: reduce)` CSS rules plus `prefersReducedMotion()` JS guard in `useNotes.js` skip the 470ms tear delay for instant, comfortable transitions.

---

### 2. Genuine Issues Caught & Fixed During Phase 2 Verification

1. **Stale Vite Dev Server CSS Graph After Installing `tw-animate-css`**
   - **What happened**: During the first Phase 2 browser verification run, all interactive flows passed with 0 errors, yet both Light and Dark modes rendered plain `#ffffff` with unstyled modals and missing keyframes. Inspecting the freshly built `client/dist/assets/index-*.css` confirmed all `:root`/`.dark` tokens, paper animations, and `prefers-reduced-motion` rules *were* present in the build — the running Vite dev server had cached a broken `@tailwindcss/vite` CSS graph when `style.css` imported `tw-animate-css` a few seconds before `npm install` finished.
   - **Fix**: Restarted the dev server so Vite re-optimized dependencies after the lockfile change.
   - **Verification**: Follow-up browser inspection confirmed the live `<style>` tag contained all `:root`/`.dark` variables, `.paper-enter-create`, `.paper-tear-half-left`/`.paper-tear-half-right`, and `@media (prefers-reduced-motion: reduce)` rules, and visually verified both Light and Dark modes including mid-tear animation capture.

2. **Tailwind v4 Class-Order Conflict (`inline-flex` in `PaperButton` Overriding `hidden` / `md:hidden`)**
   - **What happened**: Browser verification at `390×844` flagged that the desktop `"Collapse sidebar"` button remained visible in the mobile sidebar header, because `PaperButton.vue` applied `inline-flex` internally which took precedence over `hidden` / `md:hidden` passed via fallthrough attributes.
   - **Fix**: Wrapped responsive-only `PaperButton` and `ThemeToggle` instances in explicit visibility wrapper containers (`<div class="hidden md:flex">` and `<div class="md:hidden flex">`) in `AppSidebar.vue` and `NoteEditor.vue`.
   - **Verification**: Re-verified in browser at both `1280×800` and `390×844`: `collapseVisibleOnMobileList: false`, `collapseVisibleOnMobileEditor: false`, `mobileBackVisible: false` on desktop, and zero horizontal overflow.

---

### 3. Verification Summary (Phase 2)

- **Production Build**: `npm --prefix client run build` succeeded cleanly (`44.91 kB` JS / `8.11 kB` CSS gzipped).
- **End-to-End Browser Re-Verification (`1280×800` & `390×844`, Light & Dark)**:
  - Passed all 6 checks: live CSS tokens & keyframes, Light Mode paper palette & monochrome branding/favicon, fresh-sheet create & edit CRUD, Dark Mode palette & `localStorage` persistence across reload, animated dark delete modal & jagged paper-tear animation, and mobile responsive layout with zero overflow and 0 console/network errors.

---

## Phase 3 — Practical Note Management (Search, Pinning, Sorting, Duplicate & Export)

### 1. Implementation Decisions

- **Safe, Idempotent SQLite Schema Migration (`server/src/db/database.js`)**
  - **Decision**: Added `is_pinned INTEGER NOT NULL DEFAULT 0 CHECK(is_pinned IN (0, 1))` to the `notes` schema, plus a startup `migrateSchema(db)` routine that inspects `PRAGMA table_info(notes)` and runs `ALTER TABLE notes ADD COLUMN is_pinned ...` only if missing, along with a composite index `(is_pinned DESC, updated_at DESC)`.
  - **Reasoning**: Existing SQLite databases from earlier versions upgrade cleanly on startup without dropping tables or risking existing user notes.

- **Dedicated Pin & Duplicate REST Endpoints (`PATCH /api/notes/:id/pin`, `POST /api/notes/:id/duplicate`)**
  - **Decision**: Kept pin toggling on a dedicated `PATCH /api/notes/:id/pin` endpoint that updates only `is_pinned` without modifying `updated_at`, and added `POST /api/notes/:id/duplicate` on the backend.
  - **Reasoning**: Pinning or unpinning a note should neither discard unsaved draft text in the editor nor falsely alter its "Last modified" timestamp. Handling duplication server-side also safely enforces the 200-character title cap when appending ` (Copy)` and ensures duplicates start unpinned (`is_pinned = 0`).

- **Uncluttered UI Integration & Reusable Popover (`DropdownMenu.vue`)**
  - **Decision**: Built a reusable `DropdownMenu.vue` popover component (click-outside + `Escape` close, smooth `.menu-pop` transition) used for both the sidebar **Sort** selector (`Last modified`, `Date created`, `Title (A–Z)`, persisted in `localStorage`) and the editor **More Actions (`⋯`)** menu (`Duplicate note`, `Download as .txt`).
  - **Search & Keyboard Shortcut (`Ctrl+K` / `Cmd+K`, `/`)**: Instant client-side filtering across both `title` and `content`, keeping pinned notes separated in a dedicated `"Pinned"` section above `"Notes"`. Pressing `Ctrl+K` / `Cmd+K` automatically expands the desktop sidebar if collapsed (or navigates back to the mobile list pane via the unsaved-changes guard) before focusing and selecting `#notes-search-input`.
  - **Plain-Text `.txt` Export (`client/src/utils/exportNote.js`)**: Exports the live sheet content as UTF-8 plain text with cross-OS filename sanitization (stripping illegal Windows/POSIX filename characters and falling back to `untitled-note.txt`).

---

### 2. Genuine Issues Caught & Fixed During Phase 3 Verification

1. **Dropdown Menu Occluded by `.paper-enter-create` Transform Stacking Context (`NoteEditor.vue`)**
   - **What happened**: During live browser verification, opening the `⋯` (`More note actions`) menu immediately after duplicating a note (within the `420ms` `.paper-enter-create` animation window) caused `article.paper-sheet` to paint over the menu because its CSS `transform` / `will-change: transform` created a stacking context above the unpositioned editor `<header>`.
   - **Fix**: Added `relative z-20` to the editor `<header>` (and `relative z-10` to the sidebar sort row).
   - **Verification**: Re-tested opening `⋯` immediately during active `.paper-enter-create`; both `"Duplicate note"` and `"Download as .txt"` rendered cleanly above the animated sheet and executed with zero occlusion.

2. **Mobile `390px` Editor Header Crowding (`NoteEditor.vue`)**
   - **What happened**: At `390×844`, displaying `< Notes`, `"Saved"` pill, Theme toggle, Pin, `⋯` More, Delete icon, and `"Save Changes"` on one row caused the Theme toggle to overlap the `"Saved"` pill and `"Save Changes"` to wrap onto two lines.
   - **Fix**: Used a compact single-line `"Save"` label on `< sm` (`whitespace-nowrap`), moved the duplicate mobile editor Theme toggle and `< sm` Delete action neatly into the `⋯` (`More note actions`) menu while keeping direct `Delete` on `sm+` and direct `ThemeToggle` in the mobile sidebar header.
   - **Verification**: Measured bounding boxes at `390×844` in both Light and Dark modes: clean `"Saved"` state has a `98.34px` gap, dirty `"Unsaved"` state (with `"Discard"` visible) has a `10.42px` gap with zero overlap, `"Save"` stays single-line, and all 4 mobile menu items render unobstructed.

---

### 3. Verification Summary (Phase 3)

- **Backend Migration & API Checks** (automated Node verification script): Verified legacy Phase-1 SQLite upgrade with existing note preserved intact, `PATCH /api/notes/:id/pin` without mutating `updatedAt`, `400 VALIDATION_ERROR` on non-boolean `isPinned`, `POST /api/notes/:id/duplicate` starting unpinned, 200-char duplicate title truncation safety, and pinned-first ordering (6/6 passed).
- **Frontend Production Build**: `npm --prefix client run build` succeeded cleanly (`49.46 kB` JS / `8.44 kB` CSS gzipped).
- **End-to-End Browser Verification (`1280×800` & `390×844`, Light & Dark)**: Verified `Ctrl+K` (including auto-expanding a collapsed sidebar), instant title/content search & empty search state, pin/unpin separation & SQLite reload persistence, all 3 sort modes, duplication, `.txt` download content & filename, z-index fix during paper animation, and clean `390px` mobile header spacing with 0 console errors and 0 failed network requests.

### 4. Follow-Up Sidebar Simplification & Card Polish

- **Unified `All Notes` List (Merged Pinned & Notes Sections)**
  - **Feedback**: Separate `"Pinned"` and `"Notes"` sub-headers + dividers made the sidebar feel cluttered and fragmented.
  - **Decision**: Merged both sections into a single `<TransitionGroup name="note-list">` (`visibleNotesOrdered` = pinned notes first, then unpinned notes, both respecting the active sort order) with a compact inline pin icon on pinned cards. Using one unified `<TransitionGroup>` also enables Vue's FLIP `.note-list-move` animation to smoothly glide cards to and from the top on pin/unpin.
- **Consistent Paper Cards & Clear Active Contrast (Light & Dark)**
  - **Decision**: Gave every note a consistent `.note-card` surface with `8px` (`space-y-2`) vertical spacing, subtle hover elevation (`-1px` lift + shadow transition), and dedicated OKLCH tokens (`--card-bg`, `--card-border`, `--card-active-bg`, `--card-active-border`) so the active note card stands out immediately via a tinted surface, higher-contrast border, and animated left ink bar in both Light and Dark modes.
  - **Verification**: Verified on desktop (`1280×800`) and mobile (`390×844`) in Light and Dark modes (0 console/network errors, `8px` uniform card gaps, zero horizontal overflow, pinned-first sorting preserved).

---

## Phase 4 — Bug Fixes, Code Reliability Audit & Automated Testing

### 1. Root-Cause Bug Fixes

- **Eliminated Sidebar Card Jump on Saving a New Note (`useNotes.js`, `AppSidebar.vue`, `NoteListItem.vue`, `animations.css`)**
  - **Root Cause**: The unsaved Draft card was previously rendered inside a separate `<Transition name="note-switch">` *outside* the saved notes `<TransitionGroup>`. On save, the newly created `<NoteListItem>` mounted immediately below the exiting Draft card while the Draft card remained in normal document flow for `130ms`, causing the saved card to appear one slot down before snapping upward once the Draft exited. Additionally, changing `sheetKey` from `create-N` to `note-ID` caused `<NoteEditor>` to remount the sheet briefly on save.
  - **Fix**: Modeled the active draft as a virtual item inside the same unified `<TransitionGroup>` (`sidebarItems`), placed at its exact natural slot right below pinned notes and assigned a stable `_clientKey` (`draft-N`). On save, the returned note inherits that `_clientKey` and keeps the existing `sheetKey`, allowing Vue to reuse the exact same card and sheet DOM nodes in place. Also set `position: absolute; left: 0; right: 0;` on `.note-list-leave-active` so deletions and draft cancellations glide remaining cards cleanly.
  - **Verification**: Sampled card count and `y` coordinates across 12 rapid intervals during save in the browser: card count never spiked and `y` stayed locked at `196.5px` (index 0) and `300.84px` (index 1 below a pinned note) — **0 px jump**.

- **Removed Duplicate Pin Icon on Pinned Cards (`NoteListItem.vue`)**
  - **Fix**: Removed the secondary inline pin icon beside the `<h3>` title and retained the single right-hand pin button at full crisp visibility (`opacity-100`, `aria-pressed="true"`) when pinned.

### 2. Code Review & Hardening Improvements

- **Security & Server Hygiene (`server/src/app.js`, `server/src/index.js`)**: Disabled `x-powered-by`, added baseline security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`), supported comma-separated `CORS_ORIGIN`, and guarded `SIGINT`/`SIGTERM` against duplicate shutdown execution.
- **Cross-OS Export Safety (`client/src/utils/exportNote.js`)**: Added a Windows reserved device-name guard (`CON`, `PRN`, `AUX`, `NUL`, `COM1–9`, `LPT1–9` → suffixed `-note.txt`).
- **Concurrency & Dead Code Cleanup (`client/src/composables/useNotes.js`)**: Added an in-flight `pinningIds` guard against rapid double-click pin races and removed unused exports/parameters (`downloadSavedNote`, `orderedBeforeDelete`).
- **Keyboard Accessibility (`ConfirmDialog.vue`, `DropdownMenu.vue`, `NoteListItem.vue`)**:
  - `ConfirmDialog`: Moves focus onto `Cancel` on open, restores focus to the trigger element on close, and uses `{ immediate: true }` on its `open` watcher (caught directly by the new Vitest test!).
  - `DropdownMenu`: Supports `ArrowDown`/`ArrowUp` between menu items and returns focus to the trigger on `Escape`.
  - `NoteListItem`: Guards `Enter`/`Space` with `event.target === event.currentTarget` so activating nested Pin/Delete buttons does not also trigger card selection.

### 3. Automated Test Suite & Verification Results (Isolated DB)

- **Backend Integration Suite (`server/tests/notes.api.test.js` via `node --test`) — 6/6 Passed**:
  - Uses isolated `:memory:` and `os.tmpdir()` SQLite databases (never touches `server/data/notespace.sqlite`).
  - Covers health & security headers, full CRUD with whitespace preservation, validation/malformed JSON/invalid ID/404 handling, persistence across server restarts, legacy schema migration (`ALTER TABLE notes ADD COLUMN is_pinned`), pinning without mutating `updatedAt`, and duplication including 200-char title capping.
- **Frontend Unit & Component Suite (`client/tests/` via Vitest + `@vue/test-utils` + `happy-dom`) — 13/13 Passed**:
  - `exportNote.test.js` (3 tests): filename sanitization (including Windows reserved names), plain-text formatting, Blob download & URL cleanup.
  - `useNotes.test.js` (6 tests): sorting with pinned-first invariant, instant title/content search, empty-title validation & seamless `_clientKey`/`sheetKey` draft-to-saved handoff regression test, pinning without losing unsaved edits, unsaved-changes guard, duplication, and `prefers-reduced-motion` delete behavior.
  - `components.test.js` (4 tests): single right-hand pin icon on `NoteListItem`, unified `All Notes` rendering in `AppSidebar`, `ConfirmDialog` confirm/cancel/`Escape`, and `useTheme` + `ThemeToggle` Light/Dark `localStorage` persistence.
- **Isolated-DB Production Browser Verification (`http://localhost:3199` on throwaway SQLite file)**:
  - Verified **0 px** card jump on save (unpinned & below pinned), single pin icon on pinned cards, keyboard navigation (`Ctrl+K`, `Ctrl+B`, `Ctrl+S`, `Enter`, `ArrowDown`, `Escape`, dialog focus), dark mode + paper-tear animation, `@media (prefers-reduced-motion: reduce)` rules in production CSS, and mobile `390×844` layout with **0 console errors** and **0 failed network requests**.

---

## Phase 5 — Production Hardening, Abuse Protection & Docker Containerization

### 1. Security Audit & Codebase Hygiene

- **Dependency Vulnerability Audit**:
  - `server`: **0 vulnerabilities** (`npm audit` clean).
  - `client` production runtime (`npm audit --omit=dev`): **0 vulnerabilities**.
  - `client` devDependencies: 5 moderate advisories strictly in test-only transitive dependencies (`@vue/test-utils@2.6.0` -> `js-beautify` -> `glob` / `editorconfig` -> `minimatch`), completely excluded from the production bundle and final Docker runtime image.
- **Secrets & Repo Hygiene**:
  - Verified zero hardcoded secrets, API keys, tokens, or committed `.env` files across the codebase.
  - Scrubbed a local machine username path from an earlier Phase 1 note in `DEV_NOTES.md`, tightened `.gitignore` for SQLite sidecar files (`*.sqlite-journal`, `*.db-wal`, `*.db-shm`) and `.env.*` (tracking `.env.example`), and added `.dockerignore` so local SQLite data and dev artifacts are never copied into Docker images.

### 2. Public Assessment Demo Protections & Production Config

- **Dependency-Free Per-IP Rate Limiting (`server/src/middleware/rateLimit.js`, `server/src/app.js`)**:
  - Added an in-memory fixed-window limiter with bounded Map capacity (`10,000` entries), automatic `.unref()` cleanup, standard `X-RateLimit-*` / `Retry-After` headers, and `429 RATE_LIMIT_EXCEEDED` JSON responses (`120 req/min` general API, `30 req/min` write mutations; `/api/health` exempt; configurable via env vars and `TRUST_PROXY`).
- **Workspace Note Cap (`server/src/services/notes.service.js`)**:
  - Enforced a configurable `MAX_NOTES` limit (`200` by default) across both `POST /api/notes` and `POST /api/notes/:id/duplicate` returning `403 NOTE_LIMIT_REACHED`, protecting SQLite volume capacity without adding login friction.
- **Strict CSP & Hardened Headers (`server/src/app.js`, `client/public/theme-init.js`, `client/index.html`)**:
  - Moved the pre-mount dark-mode initializer from an inline `<script>` to `client/public/theme-init.js`, allowing `Content-Security-Policy` with `script-src 'self'` (no `unsafe-inline` scripts), plus `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`, conditional `HSTS` over HTTPS, and same-origin CORS lockdown in production when `CORS_ORIGIN` is unset.
- **Production Server & SQLite Durability (`server/src/index.js`, `server/src/db/database.js`)**:
  - Bound to `0.0.0.0`, configured production HTTP timeouts (`keepAliveTimeout`, `headersTimeout`, `requestTimeout`), added `PRAGMA busy_timeout = 5000` + `PRAGMA synchronous = NORMAL`, added a live `SELECT 1` database check to `/api/health`, and ran `PRAGMA wal_checkpoint(TRUNCATE)` + `server.closeIdleConnections()` during graceful `SIGINT`/`SIGTERM` shutdown.

### 3. Docker Setup & Genuine Issue Caught During Verification

- **Multi-Stage Alpine Image (`Dockerfile`, `docker-compose.yml`, `.dockerignore`)**:
  - 3-stage `node:22-alpine` build (`client-builder`, `server-deps` with `--omit=dev`, non-root `USER node` `runtime`), built-in Node `fetch` `HEALTHCHECK`, `init: true`, `no-new-privileges:true`, and named volume `notespace_data:/app/data`.
- **Dot-Directory `res.sendFile` Bug Caught & Fixed (`server/src/app.js`)**:
  - **What happened**: Testing production SPA serving locally when the repository lived under a hidden dot-prefixed directory (`.gemini`) caused Express's `res.sendFile(path.join(clientDistDir, 'index.html'))` to fail with `NotFoundError` because `send` blocks paths containing dot segments unless `{ root }` is specified.
  - **Fix**: Switched to `res.sendFile('index.html', { root: clientDistDir })` and added an automated regression test covering dot-prefixed `clientDistDir` paths.

### 4. Verification Summary (Phase 5)

- **Automated Test Suites**: Backend **9/9 passed** (`node --test`), Frontend **13/13 passed** (`vitest`), plus clean production Vite build (`dist/index.html` 0.91 kB, CSS 8.66 kB gzip, JS 49.55 kB gzip).
- **End-to-End Docker Compose Verification (`HOST_PORT=3099`, Docker Engine 29.7.2)**:
  - Verified multi-stage build (`238MB` image), non-root container user (`uid=1000(node)`), `healthy` Docker healthcheck, `/api/health` + strict CSP headers, SPA `index.html` (`Cache-Control: no-cache`) & `/theme-init.js`, clean empty initial volume, note creation + pinning, persistence across `docker compose restart`, and persistence across full container recreation (`docker compose down` + `docker compose up -d`), followed by clean teardown (`docker compose down -v`).
