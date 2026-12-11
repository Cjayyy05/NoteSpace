# NoteSpace

NoteSpace is a clean, modern full-stack note management workspace built with **Vue 3**, **Vite**, **Tailwind CSS**, **Node.js**, **Express**, and **SQLite**.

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
- **Container & Shutdown Hygiene**: Runs as non-root `USER node`, includes a built-in Docker `HEALTHCHECK` against `/api/health` (verifying SQLite connectivity), enforces production HTTP timeouts, and checkpoints the SQLite WAL (`PRAGMA wal_checkpoint(TRUNCATE)`) on graceful `SIGTERM`/`SIGINT` shutdown.

## Recommended Hosting (Persistent SQLite)

Because NoteSpace uses a single-file SQLite database, avoid serverless or ephemeral-filesystem platforms (where restarts wipe local files) and deploy as a **single container instance attached to a persistent block volume**:

1. **Fly.io (Recommended — Best Value & Docker-Native)**
   - **Why**: Deploys directly from this repository's `Dockerfile`, provides automatic HTTPS and free shared IPv4/IPv6, supports attached persistent **Fly Volumes** (`$0.15/GB/month`) with daily snapshots (first 10 GB free), and bills compute per second.
   - **Estimated cost**: ~**$2.50 – $4.50/month** (`shared-cpu-1x` with 256–512 MB RAM + 1–3 GB volume).
   - **Key settings**: Mount a single volume at `/app/data`, keep `min_machines_running = 1` with **1 machine** (SQLite volumes attach to one machine), and set `DB_PATH=/app/data/notespace.sqlite` and `TRUST_PROXY=1`.
2. **Railway (Great Alternative — Easiest GitHub Deploy)**
   - **Why**: Zero-config GitHub + Dockerfile deployment with attached persistent volumes (`$0.15/GB/month`, up to 5 GB on Hobby) and automatic HTTPS.
   - **Estimated cost**: **$5/month** Hobby plan (includes `$5` usage credit, which easily covers a lightweight Node + SQLite demo).
   - **Key settings**: Attach a volume at `/app/data`, set `DB_PATH=/app/data/notespace.sqlite` and `TRUST_PROXY=1`.
3. **Render (Predictable Flat-Rate Alternative)**
   - **Why**: Simple Docker web service with managed Persistent Disks and automatic GitHub redeploys.
   - **Estimated cost**: **$7/month** Starter instance (512 MB RAM) + persistent disk storage (`$0.25/GB/month`).

## Development Process

NoteSpace was built iteratively with verification at every phase (detailed prompt-driven decisions, bugs caught, and fixes are logged in [`DEV_NOTES.md`](./DEV_NOTES.md)):

1. **Full-Stack Foundation**: Layered Express 5 + `node:sqlite` (WAL mode) API behind a testable `createApp()` factory paired with a responsive Vue 3 + Tailwind CSS v4 workspace.
2. **Editorial Design & Tactile Motion**: Warm archival-paper Light Mode and obsidian-folio Dark Mode using OKLCH custom tokens, monochrome branding, collapsible sidebar, and reduced-motion-safe paper animations (fresh sheet creation & jagged paper-tear deletion).
3. **Practical Note Management**: Instant title/content search (`Ctrl+K`), idempotent SQLite schema migration for pinning (`PATCH /api/notes/:id/pin`), sorting (`localStorage`), server-side duplication, and cross-OS `.txt` export.
4. **Reliability, Accessibility & Automated Testing**: Eliminated sidebar card jump on save via unified virtual-draft key handoff, improved keyboard focus management, and added backend (`node:test`) and frontend (`vitest` + `@vue/test-utils`) suites.
5. **Production Hardening & Dockerization**: Added dependency-free rate limiting, workspace note caps, strict CSP (extracting `theme-init.js`), SQLite WAL graceful checkpointing, multi-stage Alpine `Dockerfile`, and `docker-compose.yml` with persistent volume verification.
