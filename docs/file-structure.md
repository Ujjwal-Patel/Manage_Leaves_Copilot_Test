# File & Folder Structure Conventions

## Directory Layout

```
src/
  app/
    core/
      guards/         ← Functional route guards
      services/       ← Singleton application-scoped services (auth, etc.)
    features/
      <feature>/
        <feature>.routes.ts       ← Feature route definitions
        <feature>.ts              ← Feature-level service (if needed)
        <view>/
          <view>.ts               ← Component class
          <view>.html             ← Component template
          <view>.scss             ← Component styles
    shared/
      <component>/    ← Reusable standalone components
      enums/          ← Shared string enums
      interfaces/     ← Shared TypeScript interfaces
    store/
      in-memory-data.ts   ← Central data store
      seed.ts             ← Fixture/seed data
  styles.scss             ← Global styles (Angular Material theme)
  main.ts                 ← Application bootstrap
  index.html              ← HTML shell

docs/               ← Agent and developer instructions (this directory)
scripts/            ← Shell helper scripts
public/             ← Static assets
```

---

## File Naming Rules

| Artifact | Pattern | Example |
|---|---|---|
| Component | `<name>.ts` | `employee-list.ts` |
| Component template | `<name>.html` | `employee-list.html` |
| Component styles | `<name>.scss` | `employee-list.scss` |
| Feature service | `<feature>.ts` | `leave-request.ts` |
| Route file | `<feature>.routes.ts` | `employees.routes.ts` |
| Interface | `<entity>.interface.ts` | `leave-request.interface.ts` |
| Enum | `<name>.enum.ts` | `leave-status.enum.ts` |
| Guard | `<name>-guard.ts` | `auth-guard.ts` |

All file names use **kebab-case**. Do not use underscores or camelCase in file names.

---

## Class Naming Rules

Angular classes **omit framework suffixes** (no `Component`, `Service`, `Guard` suffix). This is the Angular 17+ convention used throughout this project.

| Artifact | Naming | Example |
|---|---|---|
| Component class | `PascalCase` noun/phrase | `ApplyLeave`, `EmployeeList` |
| Service class | `PascalCase` noun | `Auth`, `LeaveRequestService`, `InMemoryData` |
| Route guard | `camelCase` exported function | `authGuard`, `roleGuard` |
| Interface | `PascalCase` noun (no `I` prefix) | `Employee`, `LeaveRequest` |
| Enum | `PascalCase` noun | `LeaveStatus`, `UserRole` |

---

## Feature Module Structure

Each feature directory must follow this exact layout:

```
features/
  <feature>/
    <feature>.routes.ts     ← REQUIRED: exports FEATURE_ROUTES constant
    <feature>.ts            ← OPTIONAL: feature-level service
    <view-1>/
      <view-1>.ts
      <view-1>.html
      <view-1>.scss
    <view-2>/
      ...
```

### Example: `leave-requests` feature

```
leave-requests/
  leave-requests.routes.ts
  leave-request.ts            ← LeaveRequestService
  apply-leave/
    apply-leave.ts
    apply-leave.html
    apply-leave.scss
  approval-queue/
    approval-queue.ts
    ...
  leave-detail/
    leave-detail.ts
    ...
  my-leaves/
    my-leaves.ts
    ...
```

---

## Shared Interfaces

All domain interfaces are in `src/app/shared/interfaces/`. Current interface files:

| File | Exported types |
|---|---|
| `department.interface.ts` | `Department` |
| `employee.interface.ts` | `Employee` |
| `leave-approval.interface.ts` | `LeaveApproval` |
| `leave-balance.interface.ts` | `LeaveBalance` |
| `leave-policy.interface.ts` | `LeavePolicy` |
| `leave-request.interface.ts` | `LeaveRequest`, `LeaveRequestStatus` |
| `leave-type.interface.ts` | `LeaveType` |
| `public-holiday.interface.ts` | `PublicHoliday` |
| `user.interface.ts` | `User`, `AuthUser`, `UserRole` |

When adding a new domain entity, create a new `<entity>.interface.ts` file in this directory and add a corresponding entry to `InMemoryData`.

---

## Adding a New Feature — Checklist

1. Create `src/app/features/<feature>/` directory.
2. Create `<feature>.routes.ts` exporting `FEATURE_ROUTES: Routes`.
3. Add a lazy `loadChildren` entry in `app.routes.ts`.
4. Create a feature service `<feature>.ts` if shared logic is needed.
5. Create view sub-directories with `.ts`, `.html`, `.scss` triplets.
6. Add any required interfaces to `src/app/shared/interfaces/`.
7. Protect routes with `authGuard` / `roleGuard` as appropriate.
