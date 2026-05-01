# TypeScript Coding Standards

## Compiler Configuration

The project runs under **strict TypeScript 5.9** with the following flags enabled:

```json
{
  "strict": true,
  "noImplicitOverride": true,
  "noPropertyAccessFromIndexSignature": true,
  "noImplicitReturns": true,
  "noFallthroughCasesInSwitch": true,
  "isolatedModules": true
}
```

Every file added to the project must compile without errors or warnings under these settings.

---

## Naming Conventions

| Construct | Convention | Example |
|---|---|---|
| Class / Component / Interface | `PascalCase` | `LeaveRequestService`, `IEmployee` |
| Enum | `PascalCase` | `LeaveStatus`, `UserRole` |
| Enum member | `SCREAMING_SNAKE_CASE` | `LeaveStatus.PENDING` |
| Constant (module-level) | `SCREAMING_SNAKE_CASE` | `NAV_ITEMS`, `STORAGE_KEY` |
| Variable / function / method | `camelCase` | `currentUser`, `refreshBalance()` |
| Private class member | `camelCase` (no underscore prefix for signals/computed; `_` prefix for raw private arrays in store) | `_leaveRequests` |
| Signal convention | `readonly signalName = signal(...)` | `readonly submitting = signal(false)` |
| Observable convention | `readonly name$` suffix | `leaveRequests$` |
| File name | `kebab-case` | `leave-request.service.ts` |

---

## Interfaces vs. Types

- Use `interface` for object shapes that describe domain entities (e.g., `Employee`, `LeaveRequest`).
- Use `type` for unions, mapped types, or simpler aliases (e.g., `UserRole = 'hr_admin' | 'manager' | 'employee'`).
- All domain interfaces live in `src/app/shared/interfaces/` and follow the naming pattern `<entity>.interface.ts`.
- All enums live in `src/app/shared/enums/` and follow `<name>.enum.ts`.

---

## Immutability

- All injected service references in components/guards must be `private readonly`.
- All `signal()` and `computed()` declarations must be `readonly`.
- Never mutate arrays directly — always produce a new array (`[...arr, newItem]`, `arr.filter(...)`, `arr.map(...)`).
- When writing back to `InMemoryData`, use the provided mutation methods.

---

## Typing Rules

- **No `any`** — use `unknown` when the type is genuinely unknown and narrow it before use.
- **No non-null assertions (`!`)** unless:
  - The nullability is structurally guaranteed and adding a guard would be misleading (e.g., accessing `form.get('field')!` after defining that field in the form group).
  - Always add a brief inline comment explaining the assertion.
- Prefer `??` (nullish coalescing) over `||` for default values.
- Prefer optional chaining (`?.`) over nested `if (x && x.y)` guards.
- Always type function return values explicitly for public and service methods.

---

## Return Types for Service Methods

```typescript
// GOOD — explicit union return type for operations that can fail
createRequest(data: Omit<LeaveRequest, 'id' | 'createdAt' | 'updatedAt'>):
  | { success: true; data: LeaveRequest }
  | { success: false; error: string } { ... }

// BAD — implicit boolean return; error information lost
createRequest(data: ...): boolean { ... }
```

---

## Enums

Use string-valued enums for domain status values. Enums are defined in `@shared/enums/`.

```typescript
export enum LeaveStatus {
  PENDING   = 'pending',
  APPROVED  = 'approved',
  REJECTED  = 'rejected',
  CANCELLED = 'cancelled',
}
```

When consuming enums in templates or comparisons, always reference the enum constant, not the raw string.

---

## Formatting (Prettier)

The project uses Prettier with the following config (in `package.json`):

```json
{
  "printWidth": 100,
  "singleQuote": true,
  "overrides": [{ "files": "*.html", "options": { "parser": "angular" } }]
}
```

- Single quotes in TypeScript files.
- Double quotes inside Angular template attribute values (HTML).
- Max line width: 100 characters.
- All generated code must be Prettier-formatted before committing.

---

## Error Handling

- Functions that perform user-visible operations and can fail must return a discriminated union `{ success: true; data: T } | { success: false; error: string }` rather than throwing.
- `try/catch` is acceptable at service boundaries (e.g., parsing `localStorage` JSON) and infrastructure calls.
- Do not swallow errors silently — at minimum log to `console.error` with context.
