# CRM Micro-Frontend

A minimal micro-frontend setup for a CRM, built with **Vite + React** and
[`@originjs/vite-plugin-federation`](https://github.com/originjs/vite-plugin-federation)
(Module Federation for Vite). Frontend-only — there is no backend, every page
uses mock data.

## Structure

```
shell/       host app (port 5000) — sidebar/topbar layout, routing, auth,
             login, profile, settings; loads the remotes below at runtime
customers/   remote — Customers page, exposes CustomersApp (port 5001)
deals/       remote — Deals/pipeline page, exposes DealsApp (port 5002)
dashboard/   remote — Dashboard page, exposes DashboardApp (port 5003)
```

Business-domain pages (Customers, Deals, Dashboard) are independent remotes,
each buildable/deployable on its own. Cross-cutting/account concerns (auth,
layout, profile, settings, notifications) live in the shell, since they apply
across every page rather than belonging to one domain.

Each app keeps its mock data in a `src/constants/` folder and has its own
small `src/styles.css` with shared design tokens (colors, spacing, badges) —
duplicated across apps on purpose, since each micro-frontend is built and
deployed independently.

## Pages

- **Login** (`/login`) — mock auth: any non-empty email/password signs you
  in. Session persists in `localStorage`; logging out clears it.
- **Dashboard** (`/dashboard`) — stat cards, deals-by-stage breakdown, recent
  activity (all mock data from the `dashboard` remote).
- **Customers** (`/customers`) — search, filter by stage, inline stage
  editing, remove.
- **Deals** (`/deals`) — filter by stage, sort by value, advance/remove,
  stage progress bar.
- **Settings** (`/settings`) — dark mode toggle (applies app-wide, including
  inside the Customers/Deals/Dashboard remotes, via a shared `data-theme`
  attribute on `<html>`) and mock notification preference toggles.
- **Profile** (`/profile`) — edit mock user info (not persisted anywhere but
  component state).
- **Notifications** — bell icon in the topbar with a dropdown of mock
  notifications; click to mark read, or mark all read.

All routes except `/login` are behind a mock auth guard (`ProtectedRoute`) —
visiting them signed out redirects to `/login`.

## Why remotes are built, not dev-served

Module Federation relies on a real `remoteEntry.js` manifest that's produced
by `vite build`. So `customers`, `deals`, and `dashboard` are built and served
with `vite preview`, while `shell` runs in normal dev mode and fetches their
remoteEntry files over HTTP.

## Run it

```bash
npm run install:all   # installs dependencies in every app
npm install            # installs root devDependency (concurrently)
npm run dev             # builds + previews the remotes, then starts the shell
```

Then open **http://localhost:5000** and sign in with any email/password.

### Running apps individually

```bash
cd customers && npm install && npm run build && npm run preview   # http://localhost:5001
cd deals      && npm install && npm run build && npm run preview  # http://localhost:5002
cd dashboard  && npm install && npm run build && npm run preview  # http://localhost:5003
cd shell      && npm install && npm run dev                       # http://localhost:5000
```

Remotes must be running before the shell loads, since it fetches their
`remoteEntry.js` on startup.

## Adding another micro-app

1. Copy the `customers/` folder as a template, rename it, expose a new
   component in its `vite.config.js`, and give it its own port.
2. In `shell/vite.config.js`, add an entry under `remotes` pointing at the
   new app's `remoteEntry.js`.
3. In `shell/src/App.jsx`, `lazy(() => import('yourapp/YourComponent'))` and
   add a `<Route>` for it; add an entry to `shell/src/constants/nav.js` for
   the sidebar link.
