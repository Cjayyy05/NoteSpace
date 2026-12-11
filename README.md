# NoteSpace

NoteSpace is a clean, modern full-stack note management workspace built with **Vue 3**, **Vite**, **Tailwind CSS**, **Node.js**, **Express**, and **SQLite**.

## Live Demo

- **Production URL**: [https://notespace-production-f020d320.up.railway.app](https://notespace-production-f020d320.up.railway.app)
- **Health Check**: [`/api/health`](https://notespace-production-f020d320.up.railway.app/api/health)
- **Public Workspace Notice**: Deployed with a fresh SQLite database on a persistent Railway volume. No sign-in is required — all visitors share the same public demo workspace (protected by per-IP rate limiting and a `200`-note cap). Please do not store personal or sensitive information in the live demo.

## Features

- **Minimal Paper-Inspired Workspace**: Editorial serif titles (`Newsreader`), warm archival paper Light Mode, warm obsidian-folio Dark Mode (with `localStorage` persistence), and monochrome NoteSpace branding + SVG favicon.
- **Collapsible Sidebar & Responsive Layout**: Smoothly collapsible desktop sidebar (`Ctrl+B` / `Cmd+B` or toolbar toggle) and clean master-detail navigation on mobile.
- **Tactile Paper Animations (Reduced-Motion Friendly)**:
  - Fresh sheet of paper slide-in when creating a new note.
  - Animated confirmation modal and jagged paper-tearing exit upon confirmed deletion.
  - Responsive tactile button hover/press feedback and smooth transitions for switching notes, list reordering, dialogs, and toast notifications.
  - Full `prefers-reduced-motion` support across CSS and JS transitions.
- **Practical Note Organization**:
  - Instant search across note titles and content with `Ctrl+K` / `Cmd+K` (or `/`) keyboard shortcut that auto-expands a collapsed sidebar.
  - Persistent note pinning/unpinning (`SQLite`) keeping pinned notes at the top of the unified **All Notes** list.
  - Sort by **Last modified**, **Date created**, or **Title (A–Z)** (persisted in `localStorage`).
  - One-click **Duplicate note** and **Download as `.txt`** plain-text export from the editor actions menu.
- **Full CRUD Persistence**: Create, view, edit, and delete text-based notes persisted in a local SQLite database with WAL mode and automatic schema migration.
- **Safe Editing & Deletion**:
  - Confirmation modal before permanently deleting a note.
  - Unsaved changes indicator, `Discard` action, unsaved-navigation guard, and `Ctrl+S` / `Cmd+S` save shortcut.
  - Live word and character counters (`tabular-nums`) with creation and last-updated timestamps.
- **Production-Ready API & Demo Protections**:
  - Consistent JSON envelopes and structured error responses (`400`, `403`, `404`, `413`, `429`, `500`, `503`).
  - Per-IP rate limiting, workspace note cap, payload size limits, strict security headers (including CSP), and Docker / Docker Compose support with persistent SQLite volumes.

## Tech Stack

- **Frontend**: Vue 3 (Composition API, JavaScript), Vite, Tailwind CSS v4, `tw-animate-css`
- **Backend**: Node.js (`>= 22.5.0`), Express 5, SQLite (`node:sqlite` with WAL mode)
- **Containerization**: Multi-stage `node:22-alpine` Docker image & Docker Compose

## Project Structure

```text
notespace/
├── Dockerfile                # Multi-stage production build (Vue bundle + Node/Express runtime)
├── docker-compose.yml        # One-command container setup with persistent SQLite volume
├── .dockerignore             # Excludes dev data, tests, and local node_modules from image context
├── .env.example              # Documented production & local environment configuration
├── package.json              # Root scripts for running, testing, and building the full stack
├── scripts/
│   └── dev.mjs               # Zero-dependency dev runner for API + Vite client
├── server/
│   ├── data/                 # Local SQLite database file (created automatically, gitignored)
│   ├── tests/                # Backend API, persistence, migration, and abuse-protection tests
│   └── src/
│       ├── index.js          # HTTP server entry point, timeouts & graceful WAL shutdown
│       ├── app.js            # Express application factory, CSP/headers, CORS & SPA serving
│       ├── db/database.js    # SQLite WAL initialization, schema migration & health ping
│       ├── routes/           # Express REST routes (/api/notes)
│       ├── controllers/      # Async HTTP handlers
│       ├── services/         # Validation, note capacity guard & SQLite queries
│       ├── middleware/       # Rate limiter, 404 handler & centralized JSON error handler
│       └── utils/AppError.js # Structured application error class
└── client/
    ├── public/
    │   ├── favicon.svg       # Monochrome NoteSpace SVG favicon
    │   └── theme-init.js     # CSP-safe pre-mount dark mode initializer (no inline script)
    ├── tests/                # Vitest unit & Vue component tests
    ├── vite.config.js        # Vite + Tailwind v4 + /api dev proxy
    └── src/
        ├── App.vue           # Responsive workspace coordinator & collapsible sidebar
        ├── style.css         # OKLCH light/dark paper tokens & Tailwind v4 + tw-animate-css
        ├── styles/           # Tactile paper-physics keyframes & reduced-motion rules
        ├── composables/      # useNotes (CRUD & sheet motion) & useTheme (light/dark persistence)
        ├── services/         # Async fetch API client
        ├── utils/            # Timestamp, excerpt, word-count & .txt export helpers
        └── components/       # BrandLogo, PaperButton, ThemeToggle, AppSidebar, NoteListItem,
                              # NoteEditor, PaperTearEffect, EmptyState, ConfirmDialog, DropdownMenu, ToastNotice
```

## REST API Reference

| Method | Endpoint | Description | Success Status |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Service and SQLite connectivity health check | `200 OK` |
| `GET` | `/api/notes` | List all notes ordered by `isPinned DESC, updatedAt DESC` | `200 OK` |
| `GET` | `/api/notes/:id` | Fetch a single note by ID | `200 OK` |
| `POST` | `/api/notes` | Create a new note (`{ title, content }`) | `201 Created` |
| `PUT` | `/api/notes/:id` | Update an existing note (`{ title, content }`) | `200 OK` |
| `PATCH` | `/api/notes/:id/pin` | Pin or unpin a note (`{ isPinned: boolean }`) | `200 OK` |
| `POST` | `/api/notes/:id/duplicate` | Duplicate an existing note as an unpinned copy | `201 Created` |
| `DELETE` | `/api/notes/:id` | Permanently delete a note | `200 OK` |

### Error Response Format

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Title cannot be empty.",
    "details": [
      { "field": "title", "message": "Title cannot be empty." }
    ]
  }
}
```

## Running with Docker (Recommended)

The production container builds the Vue frontend in a dedicated builder stage, installs only production server dependencies, and runs as the non-root `node` user on Alpine Linux. SQLite data is stored in a named Docker volume (`notespace_data` mounted at `/app/data`), so notes survive container restarts, `docker compose down`, and image rebuilds.

### Prerequisites

- **Docker** and **Docker Compose** (e.g. Docker Desktop or Docker Engine + Compose plugin)

### Quick Start with Docker Compose

```bash
docker compose up --build
```

Open [http://localhost:3001](http://localhost:3001) in your browser.

To run in detached mode:

```bash
docker compose up -d --build
```

Useful lifecycle commands:

```bash
# Check container health and status
docker compose ps

# Follow server logs
docker compose logs -f

# Restart container (SQLite notes persist in the notespace_data volume)
docker compose restart

# Stop and remove container while preserving the SQLite volume
docker compose down

# Stop and permanently wipe the SQLite volume (fresh workspace)
docker compose down -v
```

To expose NoteSpace on a different host port (for example `8080`):

```bash
HOST_PORT=8080 docker compose up -d --build
```

### Standalone Docker CLI

```bash
docker build -t notespace .
docker run -d \
  --name notespace \
  --init \
  -p 3001:3001 \
  -v notespace_data:/app/data \
  notespace
```

## Getting Started Locally (Without Docker)

### Prerequisites

- **Node.js `>= 22.5.0`** (uses built-in `node:sqlite`)
- **npm**

### Install Dependencies

```bash
npm run install:all
```

### Run in Development Mode

Starts both the Express API (`http://localhost:3001`) and Vite dev server (`http://localhost:5173`):

```bash
npm run dev
```

### Run Automated Tests

Runs both the backend integration tests (`node:test` using isolated temporary/in-memory SQLite databases) and the frontend unit/component tests (`vitest` + `@vue/test-utils`):

```bash
npm test
```

You can also run each suite individually:

```bash
npm run test:server
npm run test:client
```

### Build & Run Production Bundle Locally

```bash
npm run build
NODE_ENV=production npm start
```

On Windows PowerShell:

```powershell
npm run build
$env:NODE_ENV="production"; npm start
```

## Production Configuration & Environment Variables

All runtime settings have safe defaults and can be configured via environment variables (see [`.env.example`](./.env.example)):

| Variable | Default | Description |
| --- | --- | --- |
| `NODE_ENV` | `development` (`production` in Docker) | Enables static SPA serving and same-origin CORS lockdown in `production`. |
| `HOST` | `0.0.0.0` | Network interface to bind. |
| `PORT` | `3001` | HTTP listening port. |
| `DB_PATH` | `server/data/notespace.sqlite` (`/app/data/notespace.sqlite` in Docker) | Path to the SQLite database file (should point to a persistent volume in production). |
| `TRUST_PROXY` | `false` (`0` in local Compose; set `1` in cloud hosting) | Configures Express `trust proxy` so per-IP rate limiting and `HSTS` read real client IPs behind a reverse proxy. |
| `CORS_ORIGIN` | `http://localhost:5173` in dev; disabled (same-origin only) in prod | Optional comma-separated list of allowed cross-origin frontends. |
| `MAX_NOTES` | `200` | Maximum total notes allowed in the workspace to prevent storage exhaustion (`0` disables the cap). |
| `RATE_LIMIT_ENABLED` | `true` | Enables/disables per-IP API rate limiting (`false` to disable). |
| `RATE_LIMIT_WINDOW_MS` | `60000` | Sliding/fixed rate-limit window duration in milliseconds. |
| `RATE_LIMIT_MAX` | `120` | Maximum `/api/notes` requests per IP per window. |
| `WRITE_RATE_LIMIT_MAX` | `30` | Maximum write requests (`POST`, `PUT`, `PATCH`, `DELETE`) per IP per window. |

## Security & Public Demo Abuse Protection

Because NoteSpace is designed as a frictionless public assessment demo without user authentication, lightweight server-side safeguards are enabled by default:

- **Per-IP Rate Limiting**: Zero-dependency in-memory limiter on `/api/notes` (`120` total requests/min and `30` write mutations/min per IP, returning `429 RATE_LIMIT_EXCEEDED` with `Retry-After` and `X-RateLimit-*` headers). `/api/health` is exempt so platform health checks are never throttled, and the in-memory store is size-bounded and periodically pruned.
- **Storage & Payload Bounds**: Enforces a configurable `MAX_NOTES` cap (`200` notes by default, returning `403 NOTE_LIMIT_REACHED`), `256kb` JSON request body limit, `200`-character title cap, `100,000`-character content cap, and parameterized SQLite prepared statements.
- **Security Headers & CSP**: Disables `x-powered-by` and sends `Content-Security-Policy` (with `script-src 'self'` enabled by moving theme initialization to `client/public/theme-init.js`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`, and conditional `Strict-Transport-Security` over HTTPS.
- **Container & Shutdown Hygiene**: Runs as non-root `USER node` (UID `1000`) in local Docker / Docker Compose (while Railway uses `RAILWAY_RUN_UID=0` as a runtime workaround for its root-mounted volume), includes a built-in Docker `HEALTHCHECK` against `/api/health` (verifying SQLite connectivity), enforces production HTTP timeouts, and checkpoints the SQLite WAL (`PRAGMA wal_checkpoint(TRUNCATE)`) on graceful `SIGTERM`/`SIGINT` shutdown.

## Deploying on Railway (Production Setup)

NoteSpace is deployed on **Railway** directly from the public GitHub repository (`Cjayyy05/NoteSpace`) using the existing multi-stage [`Dockerfile`](./Dockerfile) and an attached persistent volume for SQLite.

### Configuration Summary

1. **Repository & Build**: Create a Railway project from `Cjayyy05/NoteSpace` (Railway automatically detects the root `Dockerfile`) and keep **1 replica** (SQLite volumes attach to a single container instance).
2. **Persistent Volume**: Attach a Railway Volume mounted at `/app/data` so `notespace.sqlite` (and its WAL sidecar files) persist across container restarts and redeployments.
3. **Environment Variables**:
   - `NODE_ENV=production`
   - `DB_PATH=/app/data/notespace.sqlite`
   - `TRUST_PROXY=1` (enables accurate client IP rate limiting and HTTPS `HSTS` behind Railway's reverse proxy)
   - `RAILWAY_RUN_UID=0` (runtime workaround for Railway volume permissions — see below)
4. **Networking & Healthcheck**: Generate a public HTTPS domain targeting Railway's default port `8080` (`server/src/index.js` automatically binds to `process.env.PORT || 3001`, so it honors Railway's injected port `8080` while keeping `3001` as the local Docker default) and set the Healthcheck Path to `/api/health`.

### SQLite Volume Permission Issue & Resolution

- **Issue**: The existing `Dockerfile` switches to non-root `USER node` (UID `1000`) for container hardening, whereas Railway mounts persistent volumes owned by `root` (UID `0`). Without adjustment, the container cannot create or write `/app/data/notespace.sqlite` inside the mounted volume.
- **Resolution & Local vs. Railway Distinction**:
  - **Local Docker / Docker Compose**: Runs strictly as non-root `USER node` (UID `1000`), writing to `/app/data` via the pre-chowned directory and named Docker volume.
  - **Railway Production Workaround**: Sets `RAILWAY_RUN_UID=0` in Railway's service environment variables so the container runs as UID `0` at runtime and can write to Railway's root-mounted `/app/data` volume without modifying the `Dockerfile`.

### Division of Work (Deployment & Verification)

- **Manual (Developer)**: Authorized the Railway GitHub App exclusively for the `NoteSpace` repository, configured the Railway service, persistent volume (`/app/data`), environment variables, and HTTPS domain (port `8080`) manually through the Railway dashboard, and manually verified live end-to-end functionality and SQLite note persistence across a redeployment.
- **AI-Assisted**: Audited the codebase to ensure no local databases or credentials were tracked, initialized and published the public GitHub repository, identified the Railway non-root volume permission constraint, provided the Railway configuration guide, ran the local automated test suite, and updated documentation.

## Testing & Verification

All automated tests run against isolated in-memory (`:memory:`) or temporary SQLite databases and never touch local development data:

- **Backend Integration Suite (`npm run test:server` — `node --test`)**: **9 / 9 passed**
  - `/api/health` and security headers (`x-powered-by` disabled, CSP, `X-Frame-Options`, `X-Content-Type-Options`)
  - Full CRUD lifecycle with whitespace preservation, input validation (`400`), invalid JSON/IDs, and `404` handling
  - SQLite persistence across server restarts and idempotent legacy schema migration (`is_pinned`)
  - Pinning without modifying `updatedAt`, note duplication with `200`-character title capping
  - `MAX_NOTES` workspace cap, per-IP write rate limiting with `TRUST_PROXY`, and dot-prefixed SPA `res.sendFile` safety
- **Frontend Unit & Component Suite (`npm run test:client` — `vitest`)**: **13 / 13 passed** across 3 test files
  - `exportNote.test.js` (3): cross-OS filename sanitization (including Windows reserved names), plain-text formatting, Blob download cleanup
  - `useNotes.test.js` (6): pinned-first sorting, instant search, empty-title validation, seamless `_clientKey`/`sheetKey` draft-to-saved handoff, pinning with unsaved edits, unsaved-changes guard, duplication, and reduced-motion deletion
  - `components.test.js` (4): single right-hand pin button on pinned cards, unified **All Notes** sidebar rendering, `ConfirmDialog` confirm/cancel/`Escape`, and `useTheme` + `ThemeToggle` persistence
- **Live Production Verification**: Verified live HTTPS deployment at [`/api/health`](https://notespace-production-f020d320.up.railway.app/api/health) (`200 OK`, `database: "connected"`), full interactive UI features, and SQLite note persistence across a Railway redeployment.

## Known Limitations

- **Shared Public Workspace**: NoteSpace intentionally omits user authentication for frictionless demo evaluation. Every visitor shares the same public workspace, so it is not intended for private or sensitive notes.
- **Single-Instance SQLite**: Because SQLite writes to an attached block volume, the service must run as a single replica rather than horizontally scaled instances.
- **In-Memory Rate Limiter**: Per-IP rate-limit counters are stored in process memory and reset whenever the container restarts or redeploys.
- **Plain-Text Scope**: Notes are intentionally plain text only (no Markdown preview, rich-text formatting, file attachments, or nested folders).
- **Railway Runtime UID Workaround**: Local Docker / Docker Compose runs as non-root `USER node`, whereas the Railway deployment sets `RAILWAY_RUN_UID=0` as a root runtime workaround to write to Railway's root-mounted `/app/data` volume without modifying the `Dockerfile`.

## Development Process

NoteSpace was built iteratively with AI assistance paired with manual design review, manual testing, and manual production deployment (detailed phase logs are in [`DEV_NOTES.md`](./DEV_NOTES.md)). Below are three genuine examples from our development conversations:

### 1. Paper-Inspired Visual Design & Tactile Animations

- **Actual Prompt**:
  > "I've tried the application and like the split-pane layout, but the interface feels a little plain and generic. Use the Impeccable design skill to refine the existing interface. [...] Make the sidebar collapsible with a smooth transition. Replace the existing top-left icon with the attached monochrome logo. Remove the \"Personal Workspace\" wording and keep only the NoteSpace name. [...] Add light and dark mode. When creating a note, animate it like a fresh sheet of paper sliding into the workspace. When deleting a note, show an animated confirmation pop-up. Once confirmed and successfully deleted, use a paper-tearing or crumpling animation. [...] I want NoteSpace to have a minimal, premium, paper-inspired identity rather than looking like a generic CRUD application. Keep the animations natural and responsive without making the application feel slow. Respect reduced-motion preferences and make sure the design works well on desktop and mobile."
- **AI Output**: Created an OKLCH Light ("warm archival paper") and Dark ("obsidian folio") palette in `client/src/style.css`, paired `Newsreader`, `Plus Jakarta Sans`, and `JetBrains Mono`, and implemented `BrandLogo.vue`, `PaperButton.vue`, `ThemeToggle.vue`, `PaperTearEffect.vue`, `client/src/styles/animations.css`, and a `prefers-reduced-motion` guard in `useNotes.js`.
- **Modifications & Verification**: Browser verification caught two issues: (1) a stale Vite CSS graph after installing `tw-animate-css` (resolved by restarting the dev server and confirming live compiled keyframes/tokens), and (2) `PaperButton`'s internal `inline-flex` overriding `hidden` / `md:hidden` on mobile `390×844` (fixed by wrapping responsive-only controls in explicit visibility containers in `AppSidebar.vue` and `NoteEditor.vue`). Re-verified on desktop (`1280×800`) and mobile (`390×844`) in Light and Dark modes with zero console errors or horizontal overflow.
- **Reasoning**: Delivered a distinctive, tactile writing interface without introducing heavy UI libraries, while keeping motion subtle, fast, and accessible for users who prefer reduced motion.

### 2. Sidebar Design Feedback & Subsequent Refinements

- **Actual Prompt**:
  > "I've tried the new features, but I feel the sidebar looks a little cluttered. Merge the Pinned and Notes sections into a single All Notes list. Keep pinned notes at the top and use a small pin icon to distinguish them. Give every note a consistent card design, similar to the current selected note card. When a note is selected, use a clearly distinguishable background and border colour so users can immediately identify which note is active. Add subtle hover effects and smooth selection transitions. Keep the spacing consistent and ensure the selected state is clearly visible in both light and dark mode."
- **AI Output**: Merged the two sections into a single **All Notes** `<TransitionGroup name="note-list">` (`visibleNotesOrdered`, keeping pinned notes sorted at the top), introduced consistent `.note-card` surfaces with `8px` spacing and dedicated OKLCH active-card tokens (`--card-bg`, `--card-active-bg`, `--card-active-border`, plus a left ink bar), and following subsequent feedback removed a redundant inline pin icon, fixed the pin button at the rightmost edge, and truncated card titles/previews to a single line with ellipsis.
- **Modifications & Verification**: Verified uniform spacing, active contrast, and pinned-first ordering in Light and Dark modes across desktop and mobile viewports, and added component tests in `client/tests/components.test.js` covering unified **All Notes** rendering and single pin-icon display.
- **Reasoning**: Consolidating into one `<TransitionGroup>` reduced visual clutter and allowed Vue's FLIP `.note-list-move` transition to glide cards smoothly when pinning or unpinning, while stronger active-card contrast and uniform card heights improved scanability.

### 3. Card-Jumping Rendering Bug Discovered During Manual Testing

- **Actual Prompt**:
  > "When I create a new note, enter some content and save it, the newly created card in the sidebar briefly jumps down by one card position before moving back up. Investigate and fix this rendering issue so the transition from an unsaved draft to a saved note feels seamless, without flickering or unnecessary movement. Check whether the jumping is caused by Vue's TransitionGroup, temporary draft IDs, reactive state updates or sorting behaviour. Fix the underlying cause rather than disabling the animations."
- **AI Output**: Traced the root cause in `AppSidebar.vue` and `useNotes.js`: the unsaved draft card rendered inside a separate `<Transition name="note-switch">` outside the saved notes `<TransitionGroup>`, so on save the newly created `<NoteListItem>` mounted below the exiting draft card during its `130ms` leave transition (while `sheetKey` changed from `create-N` to `note-ID`, briefly remounting the editor sheet). Refactored the sidebar to model the active draft as a virtual item inside the same `<TransitionGroup>` (`sidebarItems`) with a stable `_clientKey` (`draft-N`) inherited by the saved note, preserved `sheetKey` across save, and added `position: absolute; left: 0; right: 0;` to `.note-list-leave-active`.
- **Modifications & Verification**: Verified in the browser by sampling card `y` coordinates across 12 rapid intervals during save (confirming `0 px` vertical jump both at index 0 and below a pinned note) and added a regression test in `client/tests/useNotes.test.js` asserting stable `_clientKey` and `sheetKey` handoff on save.
- **Reasoning**: Fixing key identity and transition ownership eliminated the underlying DOM churn and layout shift rather than masking the jump with CSS timing tweaks.
