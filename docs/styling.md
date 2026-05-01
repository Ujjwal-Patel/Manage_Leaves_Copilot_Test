# Styling Standards

## Overview

Styles are split between:
- **Global styles**: `src/styles.scss` — Angular Material theme configuration, CSS resets, and global utility classes.
- **Component styles**: `<component>.scss` co-located with each component — component-scoped styles only.

---

## Angular Material Theme

The project uses the Angular Material design system. Key points:

- The theme is configured in `src/styles.scss`.
- Use Material's design tokens and CSS custom properties where possible.
- Do not hardcode colors that exist in the Material palette — use `var(--mat-*)` variables or theme mixins.
- Dark/light mode handling should go through Material theming, not separate CSS files.

---

## SCSS Conventions

### Nesting
- Maximum nesting depth: **3 levels**.
- Nest only when the relationship is genuinely structural (e.g., a child element inside a host class).
- Do not nest unrelated rules for organisational purposes.

```scss
// GOOD
.form-card {
  padding: 24px;

  .form-actions {
    display: flex;
    gap: 8px;
  }
}

// BAD — 4+ levels
.page {
  .section {
    .card {
      .header {
        .title { font-size: 16px; } // ❌ too deep
      }
    }
  }
}
```

### Variables and Custom Properties
- Prefer Angular Material CSS custom properties over hardcoded values.
- Use SCSS variables only for values not available through Material tokens.

### Spacing
- Use multiples of `4px` or `8px` for all spacing (margin, padding, gap).
- Use `rem` units for typography sizes; `px` is acceptable for borders, outlines, and very small layout values.

---

## Component Styles

- Component styles are **view-encapsulated** (Angular default).
- Do not use `::ng-deep` unless targeting a third-party component that cannot be configured any other way. If used, add a comment explaining why.
- Do not use `:host` for layout concerns that belong in the parent.
- Prefer flexbox and CSS grid over absolute positioning.

### Host Element Layout
```scss
// In component SCSS: make the host a flex container if needed
:host {
  display: block; // or flex, grid — set explicitly
}
```

---

## Class Naming

- Use **BEM** (Block__Element--Modifier) for all custom class names.
- Do not use single-word, overly generic class names like `.container`, `.wrapper`, `.content`.

```html
<!-- GOOD -->
<div class="leave-card">
  <div class="leave-card__header">
    <span class="leave-card__status leave-card__status--approved">Approved</span>
  </div>
</div>

<!-- BAD -->
<div class="card">
  <div class="header">
    <span class="status approved">Approved</span>
  </div>
</div>
```

---

## Angular Material Component Customisation

- Use the `appearance="outline"` form field appearance consistently across all `mat-form-field` elements.
- For data tables, use `mat-table` with `matSort` and `matPaginator` where applicable.
- Cards should use `mat-card` with appropriate `mat-card-header`, `mat-card-content`, `mat-card-actions` sub-components.

---

## Responsive Design

- The sidenav layout is handled by `mat-sidenav-container` in `app.html`.
- Feature views should be responsive to a minimum viewport width of **360px**.
- Use `flex-wrap: wrap` and `min-width` constraints rather than fixed grid breakpoints.
- Avoid pixel-fixed widths on cards or form elements; prefer `max-width` with `100%` width.
