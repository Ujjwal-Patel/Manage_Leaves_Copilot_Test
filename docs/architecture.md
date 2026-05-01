# Project Architecture

## Overview

**HRFlow** is an Angular 21 single-page application for managing employee leave requests. It uses a completely in-browser, in-memory data store (no backend/REST API calls). Session persistence is handled via `localStorage`.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Angular 21 (standalone components, zoneless) |
| UI Library | Angular Material 21 + Angular CDK |
| Charting | Chart.js 4 + ng2-charts 10 |
| State | Angular Signals + RxJS BehaviorSubjects |
| Store | `InMemoryData` service (in-process) |
| Date utilities | date-fns 4 |
| ID generation | uuid v14 |
| Build tool | Angular CLI 21 / @angular/build |
| Test runner | Vitest 4 |
| TypeScript | 5.9 strict mode |

---

## Folder Structure

```
src/
  app/
    core/               # Guards and singleton services (auth)
      guards/
      services/
    features/           # Feature modules (lazy-loaded)
      auth/
      departments/
      employees/
      leave-balance/
      leave-requests/
    shared/             # Reusable interfaces, enums, components
      confirm-dialog/
      enums/
      interfaces/
    store/              # In-memory data store + seed data
      in-memory-data.ts
      seed.ts
  styles.scss           # Global SCSS
  main.ts               # Bootstrap
```

---

## Application Bootstrap

- `main.ts` bootstraps `App` using `bootstrapApplication` with `appConfig`.
- `appConfig` (`app/app.config.ts`) provides:
  - `provideBrowserGlobalErrorListeners()`
  - `provideZonelessChangeDetection()` — **ZoneJS is NOT used**
  - `provideRouter(routes, withComponentInputBinding())`
  - `provideAnimationsAsync()`
- `Seed.seed()` is called on `App.ngOnInit()` to populate `InMemoryData` with fixture data.

---

## Routing Architecture

- All routes are defined in `app.routes.ts`.
- Feature routes are **lazy-loaded** via `loadChildren`.
- Standalone components are loaded via `loadComponent`.
- Route access is controlled by two functional guards:
  - `authGuard` — redirects to `/auth/login` if not logged in.
  - `roleGuard` — redirects to `/unauthorized` if the user's role is not in `route.data.roles`.

### Role → Route Access Matrix

| Route | Roles |
|---|---|
| `/employees` | `hr_admin`, `manager` |
| `/departments` | `hr_admin` |
| `/leave-balance` | all authenticated |
| `/leave-requests` | all authenticated |

---

## Data Flow

```
Seed.seed()
    └──▶ InMemoryData  (writable store, BehaviorSubject-backed)
              └──▶ Feature Services  (e.g., LeaveRequestService, Auth)
                        └──▶ Components  (signals + async pipe)
```

- **Reads**: Feature services query arrays from `InMemoryData` and return plain values or observables.
- **Writes**: Feature services mutate `InMemoryData` via its typed writer methods (`addX`, `updateX`, `removeX`) which also fire `BehaviorSubject.next()`.
- **Auth state**: Managed exclusively by the `Auth` service via Angular Signals. The session is persisted to `localStorage` under the key `hrflow_token`.

---

## Authentication

- `Auth` service (`core/services/auth.ts`) is the single source of truth for the logged-in user.
- Exposes read-only signals: `user`, `isLoggedIn`, `userRole`, `isHrAdmin`, `isManager`.
- Session is restored from `localStorage` on construction (with expiry check).
- Session expires after **8 hours**.
- ⚠️ Known planted bugs exist in `auth.ts` for training purposes — do **not** remove the `// ⚠️ BUG-xx` comments.

---

## Change Detection

The app uses `provideZonelessChangeDetection()`. This means:

- **No `NgZone`** is patched.
- Change detection is triggered only by **signal writes** or **explicit `ChangeDetectorRef.markForCheck()`** calls.
- Always use `signal()` / `computed()` for reactive state in components.
- Never rely on mutable class properties alone to trigger re-renders.
