# STILLTHERE

STILLTHERE tracks civic issues beyond their official status. The official status and evidence assessment are stored independently.

## Run locally

- `npm install` installs dependencies.
- `npm run dev` starts the Express API and Vite frontend together. The frontend proxies `/api` requests to `http://127.0.0.1:3001`.
- `npm run dev:api` or `npm run dev:web` starts either development server independently.
- `npm test` runs the API and persistence tests.
- `npm run build` type-checks and builds the frontend.
- `npm run lint` runs Oxlint.
- `npm start` starts the Node server. Run `npm run build` first to have it serve the production frontend and API together.
- Set `PORT` and `HOST` when deploying; production defaults to `0.0.0.0`, while local development binds to `127.0.0.1`.

## Persistence

Issues are stored as JSON in `server/data/issues.json` by default. Set `DATA_DIR` to use another directory. The store creates the directory and seeds fictional demonstration records only when the file does not exist; later server starts preserve saved reports. The default data directory is ignored by Git.

Evidence images are stored as files in `DATA_DIR/uploads` (or `server/data/uploads` by default); issue JSON contains only image metadata and references. `POST /api/issues/:id/evidence?side=before|after` accepts JPEG, PNG, and WebP files up to 8 MB and validates their file signatures. Each issue keeps one current image per side; replacing an image records a timeline event. `GET /api/evidence/:evidenceId` serves only evidence currently associated with a saved issue.

Seed issues are explicitly labelled `DEMO DATA` in the UI and have `isDemoData: true`. Potential recurring issues are counted by duplicate category and normalized location.

## Source structure

- `src/components/` reusable interface components
- `src/layouts/` shared page layout and navigation
- `src/pages/` dashboard, issue list, create, detail, and edit screens
- `src/types/` shared TypeScript models
- `src/services/` API client and typed data services
- `src/hooks/` reusable React state and effects
- `src/styles/` shared design tokens and styling foundations
- `server/` Express API, validation, and JSON storage service
