# HRFlow — Agent Instructions

This file is the entry point for AI coding agents working on the **HRFlow** leave management application. All detailed coding standards are split into focused documents in the `/docs` directory. **Read the relevant docs before generating or modifying any code.**

---

## Quick Reference

| Topic | Document |
|---|---|
| Project structure, tech stack, data flow, routing, auth | [docs/architecture.md](../docs/architecture.md) |
| Angular 21 component/guard/service/routing patterns | [docs/angular-standards.md](../docs/angular-standards.md) |
| TypeScript strict mode, naming, typing, formatting | [docs/typescript-standards.md](../docs/typescript-standards.md) |
| Signals, InMemoryData store, observables, auth state | [docs/state-management.md](../docs/state-management.md) |
| File/folder naming, feature scaffolding checklist | [docs/file-structure.md](../docs/file-structure.md) |
| SCSS, Angular Material, BEM, responsive design | [docs/styling.md](../docs/styling.md) |

---

## Hard Rules — Read Before Doing Anything

1. **Standalone components only.** Never use or create `NgModule`.
2. **Zoneless change detection.** Always use `signal()` / `computed()` for reactive state. Never rely on mutable properties alone.
3. **Inject via `inject()`.** Never use constructor parameter injection in components or guards.
4. **`ChangeDetectionStrategy.OnPush`** on all feature components.
5. **`@` control flow only** in templates (`@if`, `@for`, `@switch`). No legacy `*ngIf` / `*ngFor`.
6. **Reactive Forms only.** No `ngModel` / template-driven forms.
7. **No `any`.** Use `unknown` and narrow it. Avoid non-null assertions except where structurally safe.
8. **`InMemoryData` is the single store.** Never maintain parallel collections or duplicate state in services.
9. **Functional guards only.** No class-based `CanActivate` implementations.
10. **Preserve `// ⚠️ BUG-xx` comments** in `auth.ts`. These are intentional planted bugs — do not fix them unless explicitly asked.
11. **Path aliases over deep relative imports.** Use `@shared/*`, `@core/*`, `@store/*`, `@features/*`.
12. **Prettier formatting** with `singleQuote: true`, `printWidth: 100`.

---

## Project Domain Summary

HRFlow manages employee leave for three roles: **hr_admin**, **manager**, and **employee**.

Core domain entities:
- `User` — authentication credentials and role
- `Employee` — HR profile linked to a `User`
- `Department` — organisational unit
- `LeaveType` — configurable leave category (Annual, Sick, etc.)
- `LeavePolicy` — rules per leave type (max days, carry-forward, etc.)
- `LeaveBalance` — per-employee, per-type, per-year allocation and usage
- `LeaveRequest` — a leave application with status lifecycle: `pending → approved | rejected | cancelled`
- `LeaveApproval` — audit record of an approval/rejection action
- `PublicHoliday` — non-working dates excluded from working-days calculation

---

## Development Workflow

```bash
npm start          # Serve on http://localhost:4200
npm test           # Run Vitest tests
npm run build      # Production build
npm run setup:env  # Initialise environment (scripts/setup-env.sh)
```
