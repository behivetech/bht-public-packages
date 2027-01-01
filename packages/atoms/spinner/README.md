# Spinner

A loading spinner with size variants and accessible labeling.

A pure CSS animated loading indicator. Uses `role="status"` and `aria-label` so screen readers announce the loading state without visual output.

## Usage

```tsx
import { Spinner } from "@behivetech/atoms.spinner";

<Spinner size="md" label="Loading..." />;
```

## Examples

### Small

```jsx
<Spinner size="sm" />
```

### Medium (default)

```jsx
<Spinner size="md" />
```

### Large

```jsx
<Spinner size="lg" />
```

### Custom Label

```jsx
<Spinner size="md" label="Saving your changes..." />
```

## Accessibility

- `role="status"` announces loading state to screen readers
- `aria-label` carries the human-readable label (defaults to "Loading...")
- The visible circle is `aria-hidden="true"` to avoid redundant announcements
