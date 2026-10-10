# CRM Micro-Frontend

A CRM built as micro-frontends with **Vite + React** and
[`@originjs/vite-plugin-federation`](https://github.com/originjs/vite-plugin-federation).
It is frontend-only: data lives in the browser's `localStorage` and starts out
seeded with demo data.

## Structure

```
packages/crm-core/  @crm/core — shared data layer, domain logic, design tokens,
                    UI primitives (Modal, Field, StatCard, charts…), formatters, CSV
shell/       host (5000) — layout, routing, auth, global search, notifications,
             toasts, profile, settings; mounts the remotes below at runtime
customers/   remote (5001) — customer list, detail drawer, notes, tasks
deals/       remote (5002) — kanban board + table, deal editor
dashboard/   remote (5003) — live KPIs, pipeline, tasks, activity
reports/     remote (5004) — revenue, win rate, forecast, rep performance
e2e/         Playwright smoke tests across all apps
```

This is an npm workspaces monorepo, so a single `npm install` at the root
installs everything.

## Run it

```bash
npm install
npm run dev        # remotes: build --watch + preview; shell: vite dev
```

Open **http://localhost:5000** and sign in with any email and password.
When you edit a remote, it rebuilds automatically; reload the page to see the
change.

| Script | What it does |
| --- | --- |
| `npm run dev` | Everything, with rebuild-on-save for the remotes |
| `npm run build` | Production build of every workspace |
| `npm run preview` | Serve all production builds |
| `npm test` | Unit tests for `@crm/core` (Vitest) |
| `npm run test:e2e` | Build, then run the Playwright tests (uses Edge locally; set `PW_CHANNEL=chrome` for Chrome) |
| `npm run lint` | ESLint (React + hooks rules) |

### Why remotes are built, not dev-served

Module Federation needs a real `remoteEntry.js`, and only `vite build`
produces it. So each remote runs `vite build --watch` next to `vite preview`
(`npm run start -w <remote>`), while the shell runs in normal dev mode.

### Pointing at deployed remotes

Remote URLs come from env vars. Copy `shell/.env.example` to
`shell/.env.local` and set `VITE_REMOTE_CUSTOMERS`, `VITE_REMOTE_DEALS`, etc.
**Settings → System status** shows each remote's URL and whether it is
reachable.

## How the apps fit together

**Shell ↔ remote contract.** Each remote's default export receives three props:

| Prop | Meaning |
| --- | --- |
| `navigate(path)` | Navigate anywhere in the shell (e.g. `/deals?id=d1`) |
| `query` | The URL's search params as a plain object |
| `setQuery(obj)` | Replace the search params (so UI state can be linked to) |

Run standalone, a remote gets the same props from `useStandaloneRouting()`.
Remotes never import `react-router`.

**Deep links.** These URLs open specific UI state:

- `/customers?id=…`, `/customers?new=1`, `/customers?status=Churned`
- `/deals?id=…`, `/deals?new=1&customerId=…`, `/deals?stage=Won`

**Shared data.** Each app bundles its own copy of `@crm/core`, so module state
is *not* shared between apps. The core keeps them consistent another way:
every write goes to `localStorage` and fires a `crm:data-changed` window event,
and every copy listens for it. Create a deal in Deals and the Dashboard,
Reports, sidebar badge and notifications update at once. This also works
across browser tabs, via the `storage` event.

**Domain rules** live in `@crm/core/api.js`, so they behave the same in every
app:

- each change is written to the activity log
- moving a deal to Won or Lost sets `closedAt`, and reopening it clears it
- winning a deal makes its customer Active
- deleting a customer also deletes its deals, tasks and notes

**Toasts.** `notify(message)` from any remote shows a toast rendered by the
shell. Run standalone, the message goes to the console instead.

**Failure isolation.** Each remote is wrapped in an error boundary. If one
can't load, its page shows "X is unavailable" with Retry and Reload buttons,
and the rest of the app keeps working (an e2e test covers this).

**Styling.** `@crm/core/ui.css` holds the design tokens and base components,
so every app ships identical rules. App styles are prefixed (`cu-`, `dl-`,
`db-`, `rp-`, `shell-`) so they can't collide. Dark mode is a `data-theme`
attribute on `<html>`; the theme can be Light, Dark or follow the system.

## Features

- **Customers:** search, filters (status, owner, tag), sortable columns,
  pagination, bulk status change and delete, CSV export, validation
  (including duplicate names), and a detail drawer with deals, notes, tasks
  and an activity timeline.
- **Deals:** drag-and-drop kanban board (with a keyboard-friendly stage
  picker) or a sortable table, KPIs (pipeline, weighted forecast, won this
  month, win rate), filters, overdue highlighting, CSV export.
- **Dashboard:** live KPIs with period-over-period change, pipeline by stage,
  six-month revenue, my tasks, deals closing soon, recent activity.
- **Reports:**
  - period picker
  - won revenue, win rate, average deal size and sales cycle
  - won vs lost by month, pipeline funnel, four-month forecast, customers by status
  - revenue by customer, rep performance
  - CSV export and print layout
- **Shell:**
  - Ctrl/⌘+K global search across customers, deals, pages and actions
  - notifications built from real activity and due tasks
  - toasts and sidebar badges
  - loading skeletons
  - responsive layout with a mobile menu
  - persisted profile
  - JSON export and demo-data reset in Settings
  - login returns you to the page you asked for

## Adding another micro-app

1. Copy `reports/` and rename it. Expose the component in its
   `vite.config.js`, pick a port, and add it to the root `workspaces`.
2. Add a remote to `shell/vite.config.js` (`DEFAULT_REMOTES`) and to
   `shell/.env.example`.
3. Add an entry to `shell/src/remotes/registry.js`. The route, sidebar link,
   search entry and status check all come from that entry.
4. Build the UI with `@crm/core` so it shares data and looks consistent.
