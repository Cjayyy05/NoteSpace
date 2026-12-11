# NoteSpace

NoteSpace is a full-stack, paper-inspired note management workspace built with **Vue 3**, **Vite**, **Tailwind CSS**, **Node.js**, **Express 5**, and **SQLite**.

- **Live Demo**: [https://notespace-production-f020d320.up.railway.app](https://notespace-production-f020d320.up.railway.app)
- **Health Check**: [`/api/health`](https://notespace-production-f020d320.up.railway.app/api/health)
- **Notice**: The live deployment uses a fresh SQLite database on a persistent Railway volume. No login is required — all visitors share the same public demo workspace (rate-limited and capped at 200 notes). Please do not enter personal or sensitive information.

## Screenshots

### Desktop — Light Mode
![NoteSpace Desktop Light Mode](docs/screenshots/light-mode.png)

### Desktop — Dark Mode
![NoteSpace Desktop Dark Mode](docs/screenshots/dark-mode.png)

### Mobile Responsive View
<img src="docs/screenshots/mobile-view.png" alt="NoteSpace Mobile View" width="320" />

## Features

- **Clean Workspace & Theming**: Warm paper Light Mode and dark folio Dark Mode (saved in `localStorage` with flash-free theme loading), monochrome NoteSpace branding and favicon, a collapsible desktop sidebar (`Ctrl+B` / `Cmd+B`), and responsive mobile navigation.
- **Smooth, Accessible Animations**: Fresh-sheet slide-in on note creation, confirmation dialog and paper-tear exit on deletion, smooth note/list transitions, and full `prefers-reduced-motion` support in CSS and JavaScript.
- **Note Organisation & Editing**:
  - Instant search across titles and content (`Ctrl+K` / `Cmd+K` or `/`, which also expands a collapsed sidebar).
  - Persistent pinning (`SQLite`) keeping pinned notes at the top of a single **All Notes** list.
  - Sorting by **Last modified**, **Date created**, or **Title (A–Z)** (saved in `localStorage`).
  - Server-side **Duplicate note**, plain-text **Download as `.txt`**, unsaved-changes warnings, `Ctrl+S` / `Cmd+S` save shortcut, and live word/character counts.
- **Persistent Backend & Safeguards**: REST API backed by SQLite (WAL mode with automatic schema migration), consistent JSON error responses, security headers/CSP, per-IP rate limiting, and Docker / Docker Compose support.

## Architecture & Tech Stack

```mermaid
flowchart LR
    Client["Browser (Vue 3 + Vite SPA)"] -->|HTTPS / REST API| Express

    subgraph Container["Docker Container (node:22-alpine)"]
        Express["Express 5 Server (API, CSP & Rate Limiter)"]
        Static["Built Vue 3 Assets (client/dist)"]
        SQLite["SQLite Engine (node:sqlite, WAL)"]

        Express -->|Serves SPA| Static
        Express -->|Prepared Statements| SQLite
    end

    SQLite -->|Reads & Writes /app/data/notespace.sqlite| Volume[("Persistent Volume (/app/data)")]
```

- **Frontend**: Vue 3 (Composition API, JavaScript), Vite, Tailwind CSS v4, `tw-animate-css`
- **Backend**: Node.js (`>= 22.5.0`), Express 5, built-in `node:sqlite` (`DatabaseSync` in WAL mode)
- **Containerisation & Hosting**: Multi-stage `node:22-alpine` Docker image, Docker Compose, deployed on Railway with a persistent volume

### Project Structure

```text
notespace/
├── Dockerfile                # Multi-stage build (Vue bundle + Node/Express runtime)
├── docker-compose.yml        # Local container setup with persistent SQLite volume
├── .dockerignore             # Excludes local DBs, tests, and node_modules from image
├── .env.example              # Documented environment variable defaults
├── package.json              # Root scripts for dev, build, start, and tests
├── docs/screenshots/         # README screenshots (light, dark, mobile)
├── scripts/dev.mjs           # Zero-dependency dev runner for Express + Vite
├── server/
│   ├── data/                 # Local SQLite database (auto-created, gitignored)
│   ├── tests/                # Backend API, migration, persistence & limit tests
│   └── src/
│       ├── index.js          # HTTP server entry point, timeouts & graceful WAL shutdown
│       ├── app.js            # Express app factory, CSP/headers, CORS & SPA serving
│       ├── db/database.js    # SQLite WAL setup, automatic migration & health ping
│       ├── routes/           # /api/notes routes
│       ├── controllers/      # Async route handlers
│       ├── services/         # Validation, note cap & parameterized SQLite queries
│       ├── middleware/       # Per-IP rate limiter, 404 & JSON error handler
│       └── utils/AppError.js # Structured error class
└── client/
    ├── public/               # favicon.svg & CSP-safe theme-init.js
    ├── tests/                # Vitest unit & Vue component tests
    └── src/
        ├── App.vue           # Responsive workspace & collapsible sidebar
        ├── style.css         # Light/dark colour tokens & Tailwind v4 setup
        ├── styles/           # Paper animation keyframes & reduced-motion rules
        ├── composables/      # useNotes (CRUD, sorting, search, sheet motion) & useTheme
        ├── services/         # Async fetch API client
        ├── utils/            # Formatters & .txt export helpers
        └── components/       # Reusable UI components (AppSidebar, NoteEditor, PaperButton, etc.)
```

## Getting Started

First, clone the repository:

```bash
git clone https://github.com/Cjayyy05/NoteSpace.git
cd NoteSpace
```

### Option 1: Docker Compose (Recommended)

Requires **Docker** and **Docker Compose**. The container builds the frontend, installs production server dependencies only, runs as non-root `USER node` (UID `1000`), and stores SQLite data in the `notespace_data` volume mounted at `/app/data`.

```bash
docker compose up --build
```

Open [http://localhost:3001](http://localhost:3001). Useful commands:

```bash
docker compose up -d --build          # Run in the background
HOST_PORT=8080 docker compose up -d   # Expose on a custom host port
docker compose ps                     # Check container health
docker compose restart                # Restart (notes persist in volume)
docker compose down                   # Stop & remove container (keeps volume)
docker compose down -v                # Stop & wipe SQLite volume (fresh workspace)
```

Standalone Docker CLI:

```bash
docker build -t notespace .
docker run -d --name notespace --init -p 3001:3001 -v notespace_data:/app/data notespace
```

### Option 2: Local Development (Without Docker)

Requires **Node.js `>= 22.5.0`** (for built-in `node:sqlite`) and **npm**.

```bash
npm run install:all   # Install server and client dependencies
npm run dev           # Start Express API (:3001) + Vite dev server (:5173)
npm test              # Run all backend and frontend automated tests
```

Build and run the production bundle locally:

```bash
npm run build
NODE_ENV=production npm start
```

On Windows PowerShell:

```powershell
npm run build
$env:NODE_ENV="production"; npm start
```

### Environment Variables

All settings have safe defaults (see [`.env.example`](./.env.example)):

| Variable | Default | Description |
| --- | --- | --- |
| `NODE_ENV` | `development` (`production` in Docker) | Enables static SPA serving and same-origin CORS lockdown in `production`. |
| `HOST` | `0.0.0.0` | Network interface to bind. |
| `PORT` | `3001` | HTTP listening port (honors platform-injected `PORT`, e.g. `8080` on Railway). |
| `DB_PATH` | `server/data/notespace.sqlite` (`/app/data/notespace.sqlite` in Docker) | SQLite database file path. |
| `TRUST_PROXY` | `false` (`0` in Compose; `1` on Railway) | Enables accurate client IP detection and HTTPS `HSTS` behind a reverse proxy. |
| `CORS_ORIGIN` | `http://localhost:5173` in dev; disabled in prod | Optional comma-separated list of allowed cross-origin frontends. |
| `MAX_NOTES` | `200` | Maximum workspace notes before returning `403 NOTE_LIMIT_REACHED` (`0` disables). |
| `RATE_LIMIT_ENABLED` | `true` | Toggles per-IP `/api/notes` rate limiting (`/api/health` is always exempt). |
| `RATE_LIMIT_WINDOW_MS` | `60000` | Rate-limit window in milliseconds. |
| `RATE_LIMIT_MAX` | `120` | Max `/api/notes` requests per IP per window. |
| `WRITE_RATE_LIMIT_MAX` | `30` | Max write requests (`POST`, `PUT`, `PATCH`, `DELETE`) per IP per window. |

## REST API Reference

| Method | Endpoint | Description | Success Status |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Service and SQLite connectivity check | `200 OK` |
| `GET` | `/api/notes` | List notes ordered by `isPinned DESC, updatedAt DESC` | `200 OK` |
| `GET` | `/api/notes/:id` | Fetch a single note by ID | `200 OK` |
| `POST` | `/api/notes` | Create a note (`{ title, content }`) | `201 Created` |
| `PUT` | `/api/notes/:id` | Update a note (`{ title, content }`) | `200 OK` |
| `PATCH` | `/api/notes/:id/pin` | Pin or unpin a note (`{ isPinned: boolean }`) | `200 OK` |
| `POST` | `/api/notes/:id/duplicate` | Duplicate a note as an unpinned copy | `201 Created` |
| `DELETE` | `/api/notes/:id` | Permanently delete a note | `200 OK` |

Errors return a consistent JSON structure (`400`, `403`, `404`, `413`, `429`, `500`, `503`):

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

## Production Deployment (Railway) & Security

NoteSpace is deployed on **Railway** directly from `Cjayyy05/NoteSpace` using the existing [`Dockerfile`](./Dockerfile) with **1 replica** (required for single-file SQLite volumes):

1. **Persistent Volume**: Mounted at `/app/data` so `notespace.sqlite` and its WAL files survive restarts and redeployments.
2. **Environment Variables**: `NODE_ENV=production`, `DB_PATH=/app/data/notespace.sqlite`, `TRUST_PROXY=1`, and `RAILWAY_RUN_UID=0`.
3. **Networking & Healthcheck**: Public HTTPS domain targeting Railway's default port `8080` (bound automatically via `process.env.PORT || 3001`) with Healthcheck Path `/api/health`.

### SQLite Volume Permission Issue & Resolution

- **Issue**: The `Dockerfile` runs as non-root `USER node` (UID `1000`), while Railway mounts persistent volumes owned by `root` (UID `0`), preventing SQLite from creating `/app/data/notespace.sqlite`.
- **Resolution & Security Trade-Off**:
  - **Local Docker / Docker Compose** runs strictly as non-root `USER node` (UID `1000`) using the pre-chowned `/app/data` directory and named Docker volume.
  - **Railway Production** sets `RAILWAY_RUN_UID=0` as a runtime workaround so the process can write to Railway's root-mounted volume without modifying the `Dockerfile`. Running as root reduces container process isolation compared to local Docker — a pragmatic trade-off for this demo that could be hardened in the future with an entrypoint script that `chown`s `/app/data` and drops privileges via `su-exec`.

### Public Demo Safeguards

- **Abuse & Payload Limits**: In-memory per-IP rate limiting (`429 RATE_LIMIT_EXCEEDED` with `Retry-After` and `X-RateLimit-*` headers), `MAX_NOTES` cap (`200`), `256kb` JSON body limit, `200`-char title cap, `100,000`-char content cap, and parameterized SQLite queries.
- **Security Headers & Graceful Shutdown**: Disables `x-powered-by`, sends strict `Content-Security-Policy` (`script-src 'self'` via external `theme-init.js`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `COOP`, and conditional `HSTS` over HTTPS; checkpoints SQLite WAL (`PRAGMA wal_checkpoint(TRUNCATE)`) on `SIGINT`/`SIGTERM`.

### Deployment & Verification Scope

- **Manual (Developer)**: Authorised Railway solely for `Cjayyy05/NoteSpace`, configured the Railway service, persistent volume (`/app/data`), environment variables, and HTTPS domain (port `8080`) manually in the Railway dashboard, and manually verified live features and SQLite persistence across a redeployment.
- **AI-Assisted**: Audited repository hygiene (no local DBs or credentials committed), published the GitHub repo, identified the Railway volume permission issue, provided setup guidance, ran the automated test suite, and updated documentation.

## Testing & Verification

Run the full test suite with `npm test` (**22 / 22 passed**):

- **Backend Integration (`npm run test:server` — `node --test`)**: **9 / 9 passed**
  - Uses **isolated SQLite databases** (`:memory:` and temporary files in `os.tmpdir()`) so tests never modify or depend on local development data.
  - Covers `/api/health` + security headers, full CRUD with whitespace preservation, `400`/`404` validation, persistence across server restarts, legacy `is_pinned` schema migration, pinning without altering `updatedAt`, duplication with 200-char title capping, `MAX_NOTES` enforcement, per-IP write rate limiting with `TRUST_PROXY`, and dot-prefixed SPA `res.sendFile` safety.
- **Frontend Unit & Component (`npm run test:client` — `vitest`)**: **13 / 13 passed** across 3 files
  - `exportNote.test.js` (3): cross-OS filename sanitization (including Windows reserved names), `.txt` formatting, Blob cleanup.
  - `useNotes.test.js` (6): pinned-first sorting, search, empty-title validation, seamless `_clientKey`/`sheetKey` draft-to-saved handoff, pinning with unsaved edits, unsaved-changes guard, duplication, and reduced-motion deletion.
  - `components.test.js` (4): single pin button on pinned cards, unified **All Notes** rendering, `ConfirmDialog` confirm/cancel/`Escape`, and theme persistence.
- **Live Verification**: Confirmed `200 OK` on [`/api/health`](https://notespace-production-f020d320.up.railway.app/api/health) (`database: "connected"`), interactive UI flows, and SQLite note persistence across a Railway redeployment.

## Development Process

NoteSpace was developed iteratively with AI assistance guided by hands-on engineering decisions, manual UI/UX testing, and manual production deployment (full phase notes are in [`DEV_NOTES.md`](./DEV_NOTES.md)). Below are three representative examples from our development conversations:

### 1. Production Readiness, Abuse Protection & Persistent Docker Setup

- **Actual Prompt**:
  > "Add Docker and Docker Compose support with persistent SQLite storage. Make sure the application is easy to run locally and that the database survives container restarts. Prepare the production configuration and check for dependency vulnerabilities, exposed secrets and unnecessary files. Since this will be a public assessment demo, consider basic protection against abuse without introducing unnecessary authentication or complexity. Test the Docker setup and recommend a reliable, affordable hosting platform that supports persistent SQLite storage."
- **AI Output**: Built a 3-stage Alpine `Dockerfile` (`node:22-alpine`, non-root `USER node`, `/api/health` `HEALTHCHECK`), `docker-compose.yml` with a named volume at `/app/data`, `.dockerignore`, and `.env.example`. Added dependency-free per-IP rate limiting (`server/src/middleware/rateLimit.js`), a `MAX_NOTES` workspace cap, strict CSP (extracting `client/public/theme-init.js`), HTTP timeouts, and `PRAGMA wal_checkpoint(TRUNCATE)` on graceful shutdown.
- **Modifications & Verification**: Audited `npm audit` (0 runtime vulnerabilities) and repo hygiene, verified persistence across `docker compose restart` and full container recreation (`down` / `up`), and caught a dot-directory `res.sendFile` failure in `server/src/app.js` (fixed with `{ root: clientDistDir }` and covered in `server/tests/notes.api.test.js`, **9 / 9 passed**). In live deployment, I manually configured Railway with a `/app/data` volume and verified persistence across a redeployment, using `RAILWAY_RUN_UID=0` to resolve Railway's root-mounted volume permissions without altering the `Dockerfile`.
- **Technical Reasoning**: Containerising with a persistent volume kept SQLite durable across rebuilds while avoiding external database overhead. Lightweight rate limiting and note caps mitigated public-demo abuse without adding authentication friction, and isolating production hardening from the core schema kept the backend simple to maintain.

### 2. Frontend Engineering, Reusable Components & Accessible Motion

- **Actual Prompt**:
  > "When creating a note, animate it like a fresh sheet of paper sliding into the workspace. When deleting a note, show an animated confirmation pop-up. Once confirmed and successfully deleted, use a paper-tearing or crumpling animation. Make buttons feel responsive through subtle hover, press and click animations. Add smooth transitions when switching notes, opening dialogs and displaying notifications. Make good use of reusable Vue components, Vue transitions and CSS animation libraries where appropriate. Keep the animations natural and responsive without making the application feel slow. Respect reduced-motion preferences and make sure the design works well on desktop and mobile."
- **AI Output**: Structured reusable presentation and motion primitives (`PaperButton.vue`, `ThemeToggle.vue`, `ConfirmDialog.vue`, `PaperTearEffect.vue`, and `client/src/styles/animations.css`) atop an OKLCH Light/Dark token system, pairing Vue `<Transition>` / `<TransitionGroup>` with `tw-animate-css` and both CSS and JS `prefers-reduced-motion` guards.
- **Modifications & Verification**: Desktop (`1280×800`) and mobile (`390×844`) testing caught `PaperButton`'s internal `inline-flex` overriding `hidden`/`md:hidden` on mobile (fixed with explicit responsive wrapper containers) and a stacking-context overlap between the editor dropdown and `.paper-enter-create` (fixed with `relative z-20` on the header). Later manual UX reviews also streamlined the sidebar into a unified **All Notes** list with consistent card heights and touch-accessible actions, verified in `client/tests/components.test.js` (**4 / 4 passed**).
- **Technical Reasoning**: Encapsulating tactile feedback and transitions into small reusable Vue components kept styling consistent without adopting a heavy UI library, while gating the 470 ms paper-tear animation behind `prefers-reduced-motion` preserved speed and accessibility.

### 3. Root-Cause Debugging of the Sidebar Card-Jumping Issue

- **Actual Prompt**:
  > "When I create a new note, enter some content and save it, the newly created card in the sidebar briefly jumps down by one card position before moving back up. Investigate and fix this rendering issue so the transition from an unsaved draft to a saved note feels seamless, without flickering or unnecessary movement. Check whether the jumping is caused by Vue's TransitionGroup, temporary draft IDs, reactive state updates or sorting behaviour. Fix the underlying cause rather than disabling the animations."
- **AI Output**: Traced the bug to two separate transition trees: the unsaved draft card rendered in a standalone `<Transition name="note-switch">` outside the saved notes `<TransitionGroup>`, so on save the new `<NoteListItem>` mounted below the exiting draft during its `130ms` leave transition (while `sheetKey` changed from `create-N` to `note-ID`, briefly remounting the editor sheet). Refactored `useNotes.js` and `AppSidebar.vue` to model the active draft as a virtual item inside the same `<TransitionGroup>` (`sidebarItems`) with a stable `_clientKey` (`draft-N`) inherited by the saved note, preserved `sheetKey` across save, and added `position: absolute; left: 0; right: 0;` to `.note-list-leave-active`.
- **Modifications & Verification**: Sampled card `y` coordinates across 12 rapid intervals during save in the browser (`0 px` vertical shift both at index 0 and below a pinned note) and added a regression test in `client/tests/useNotes.test.js` (**6 / 6 passed**) asserting stable `_clientKey` and `sheetKey` handoff on save.
- **Technical Reasoning**: Solving key identity and transition ownership at the reactive state layer eliminated DOM churn and layout shift while preserving smooth FLIP list animations, and the automated regression test helps prevent regressions.

## Known Limitations

- **Shared Public Workspace**: Intentionally omits authentication for frictionless demo access; all visitors view and edit the same workspace.
- **Single-Instance SQLite**: SQLite writes to an attached volume, so the deployment must run as a single container instance rather than multiple replicas.
- **In-Memory Rate Limiter**: Per-IP counters live in process memory and reset on container restart or redeployment.
- **Plain-Text Scope**: Intentionally plain text only (no Markdown rendering, rich text, attachments, or folders).
- **Railway Root Runtime Trade-Off**: Local Docker / Docker Compose runs as non-root `USER node`, whereas Railway uses `RAILWAY_RUN_UID=0` to write to its root-mounted `/app/data` volume without modifying the `Dockerfile` (trading away non-root container isolation on Railway).
