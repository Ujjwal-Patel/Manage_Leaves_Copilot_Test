# State Management

## Overview

This project uses **no external state library** (no NgRx, no Akita, no Zustand). State is managed through two complementary mechanisms:

1. **Angular Signals** — for component-local and auth state.
2. **`InMemoryData` service** — the single central store for all domain data, backed by `BehaviorSubject`s for reactive streams.

---

## InMemoryData — The Central Store

**Location**: `src/app/store/in-memory-data.ts`

`InMemoryData` is a root-level singleton (`providedIn: 'root'`) that holds all domain collections as private arrays. It exposes:

- **Getter properties** for read access (`get employees(): Employee[]`).
- **Mutation methods** for writes (`addEmployee`, `updateEmployee`, `removeEmployee`).
- **`BehaviorSubject`-backed observables** for collections that components subscribe to (`employees$`, `leaveRequests$`, `leaveBalances$`).

### Rules for InMemoryData

1. **Only `InMemoryData` mutates its own data.** Feature services must delegate all writes through its mutation methods — never push to internal arrays from outside.
2. **Always call `subject.next()`** inside mutation methods to notify subscribers.
3. **Reads are synchronous** — use the getter directly for one-time reads.
4. **Reactive reads** — use the `$` observable when the component needs to react to changes over time.

```typescript
// GOOD — reading via getter (one-time query)
const employee = this.store.employees.find(e => e.id === targetId);

// GOOD — subscribing for live updates
this.store.leaveRequests$.subscribe(requests => this.requests.set(requests));

// BAD — directly mutating internal collection
this.store.employees.push(newEmployee); // ❌ bypasses BehaviorSubject notification
```

---

## Angular Signals (Component State)

All component state is managed via `signal()` and `computed()`. The app uses **zoneless change detection**, so signals are the only mechanism that triggers view updates.

### Signal Conventions

| Signal type | Use case | Example |
|---|---|---|
| `signal<T>(initial)` | Mutable reactive state | `readonly submitting = signal(false)` |
| `computed(() => ...)` | Derived values, no side-effects | `readonly canSubmit = computed(() => this.form.valid && ...)` |
| `service.signal.asReadonly()` | Expose service signal without allowing external mutation | `readonly user = this.currentUser.asReadonly()` |

### Rules for Signals

- Declare all signals as `readonly` class members.
- Use `signal.set(value)` for full replacement, `signal.update(fn)` for derived updates.
- Never call `signal.set()` inside `computed()` — computed functions must be pure.
- Prefer `computed()` over manual subscriptions that set other signals.

```typescript
// GOOD — pure computed
readonly isFormReady = computed(
  () => this.form.valid && this.workingDays() > 0
);

// BAD — computed with side-effect
readonly isFormReady = computed(() => {
  const valid = this.form.valid;
  this.someOtherSignal.set(valid); // ❌ side effect inside computed
  return valid;
});
```

---

## Auth State

**Location**: `src/app/core/services/auth.ts`

The `Auth` service owns all authentication state through signals:

| Signal / Computed | Type | Description |
|---|---|---|
| `user` | `Signal<AuthUser \| null>` | Currently logged-in user (read-only) |
| `isLoggedIn` | `Signal<boolean>` | Derived: user is not null |
| `userRole` | `Signal<UserRole \| null>` | Derived: user's role |
| `isHrAdmin` | `Signal<boolean>` | Derived: role is `hr_admin` |
| `isManager` | `Signal<boolean>` | Derived: role is `manager` |

Components must read auth state from the `Auth` service signals — never from `localStorage` directly.

---

## Observable / Signal Interop

Some parts of the store use `BehaviorSubject` observables. When connecting them to component signals:

```typescript
// Pattern: subscribe and update a signal from an observable
ngOnInit(): void {
  this.store.leaveRequests$.subscribe(requests => {
    this.allRequests.set(requests);
  });
}
```

Do not use `toSignal()` from `@angular/core/rxjs-interop` unless the context warrants it. The manual subscription pattern is preferred for clarity in this codebase.

---

## Seed Data

**Location**: `src/app/store/seed.ts`

The `Seed` service populates `InMemoryData` with fixture users, employees, departments, leave types, policies, balances, and requests on application startup. It is called once in `App.ngOnInit()`. Do not call `Seed.seed()` from anywhere else.
