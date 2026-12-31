# Contributing to TaskFlow

Thanks for helping improve TaskFlow. This guide covers the repository layout
and the checks to run before opening a pull request.

## Repository layout

| Path | What it is |
| --- | --- |
| `task-management/backend/` | Express + MongoDB API (auth, projects, tasks, releases, decisions, capacity, activity ledger) |
| `task-management/frontend/` | Primary React frontend |
| `task-management/client/` | Earlier React client, kept in the repo |
| `task-management/docs/` | Architecture and release QA notes |
| `screenshots/` | Product screenshots used in the README |

## Backend setup

```bash
cd task-management/backend
npm install
cp .env.example .env   # then fill in your own values; never commit .env
npm run dev            # nodemon server.js
```

## Running backend tests

The backend unit tests cover the pure, deterministic engines (dependency
graph, flow health, release readiness) and need no database or network:

```bash
cd task-management/backend
npm test
```

Please add or extend a `test-*.js` file next to the existing ones whenever
you change a pure utility in `task-management/backend/utils/`, and register
the new file in the `test` script in `task-management/backend/package.json`
so `npm test` runs it.

## Pull requests

- Keep each pull request to one logical change.
- Describe what changed, why, and how you verified it (tests run, screens
  checked).
- Do not commit secrets, `.env` files, or generated build output.
- Update the README or `task-management/docs/` when behaviour or setup
  steps change.
