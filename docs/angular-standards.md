# Angular Coding Standards

## General Rules

- Use **Angular 21** APIs exclusively. Do not introduce APIs from older versions.
- All components must be **standalone** (`imports: [...]` array on the decorator). Never use `NgModule`.
- Use `inject()` for all dependency injection. Never use constructor parameter injection in components.
- Use `ChangeDetectionStrategy.OnPush` on every component that benefits from it (i.e., all feature components).

---

## Component Anatomy

```typescript
@Component({
  selector: 'app-my-feature',
  imports: [ /* only what this component uses */ ],
  templateUrl: './my-feature.html',
  styleUrl: './my-feature.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyFeature implements OnInit {
  // 1. Private injected services (readonly)
  private readonly auth = inject(Auth);
  private readonly store = inject(InMemoryData);

  // 2. Public signals (readonly)
  readonly loading = signal(false);
  readonly items = signal<SomeType[]>([]);

  // 3. Computed signals
  readonly filteredItems = computed(() => /* ... */);

  // 4. Derived references from services
  readonly currentUser = this.auth.user;

  // 5. Forms (if any)
  readonly form = this.fb.group({ /* ... */ });

  // 6. Lifecycle
  ngOnInit(): void { /* ... */ }

  // 7. Event handlers (public methods)
  onSubmit(): void { /* ... */ }

  // 8. Private helpers
  private loadData(): void { /* ... */ }
}
```

---

## Selectors

- Feature components: `app-<feature-name>` (e.g., `app-apply-leave`, `app-employee-list`).
- Shared components: `app-<name>` (e.g., `app-confirm-dialog`).

---

## Templates

- Always use the **`@` control flow syntax** (`@if`, `@for`, `@switch`). Never use `*ngIf`, `*ngFor`, `*ngSwitch`.
- Use the `async` pipe for `Observable` bindings from `BehaviorSubject`-backed store streams.
- Use signal reads directly in templates: `{{ someSignal() }}`.
- Prefer `[disabled]="!canSubmit()"` over accessing form state directly in templates.
- Use Angular Material components for all UI elements. Do not introduce third-party component libraries.

### Forbidden in templates
```html
<!-- BAD — legacy structural directives -->
<div *ngIf="condition">...</div>
<li *ngFor="let item of items">...</li>

<!-- GOOD — new control flow -->
@if (condition) { <div>...</div> }
@for (item of items(); track item.id) { <li>...</li> }
```

---

## Routing

- Every feature directory must have its own `<feature>.routes.ts` that exports a `const FEATURE_ROUTES: Routes`.
- Routes are registered in `app.routes.ts` via `loadChildren`.
- Use `withComponentInputBinding()` (already configured) to bind route params to `@Input()` properties.
- Guard protection is always declared at the route level, never inside the component.

### Feature Route Pattern
```typescript
// employees.routes.ts
export const EMPLOYEE_ROUTES: Routes = [
  { path: '', component: EmployeeList },
  { path: 'new', component: EmployeeForm },
  { path: ':id', component: EmployeeDetail, canActivate: [leaveDetailGuard] },
  { path: ':id/edit', component: EmployeeForm },
];
```

---

## Guards

- All guards are **functional** (`CanActivateFn`). Class-based guards are forbidden.
- Guards must use `inject()` internally.
- Return `true`, `false`, or `router.createUrlTree(['/some-path'])` — never `UrlTree` constructed manually.

---

## Services

- Services providing data access or business logic are decorated with `@Injectable({ providedIn: 'root' })`.
- Services must not contain component-level state (no `signal()` in services — that belongs in `InMemoryData` or `Auth`).
- Feature services (e.g., `LeaveRequestService`) inject and delegate to `InMemoryData`.
- The `InMemoryData` service is the **only** place that owns and mutates collections.

---

## Forms

- Use **Reactive Forms** (`FormBuilder`, `ReactiveFormsModule`) only. Template-driven forms (`FormsModule`, `ngModel`) are forbidden.
- Always provide validators at control definition time.
- Use `form.getRawValue()` when reading form values for submission (captures disabled controls too).
- Use `Validators.required` for mandatory fields.

---

## Angular Material Usage

- Import only the specific Material modules used within each component's `imports` array.
- Do not import `MatXModule` barrel imports at app level.
- Snackbar feedback: use `MatSnackBar` for all user-facing success/error notifications.
- Dialogs: use the shared `ConfirmDialog` component (`app/shared/confirm-dialog/`) for all confirmation prompts.

---

## Path Aliases

The following `tsconfig.json` paths are configured. Always prefer aliases over deep relative paths.

| Alias | Resolves to |
|---|---|
| `@shared/*` | `src/app/shared/*` |
| `@core/*` | `src/app/core/*` |
| `@store/*` | `src/app/store/*` |
| `@features/*` | `src/app/features/*` |

```typescript
// GOOD
import { Auth } from '@core/services/auth';
import { LeaveRequest } from '@shared/interfaces/leave-request.interface';

// BAD (deep relative)
import { Auth } from '../../../core/services/auth';
```
