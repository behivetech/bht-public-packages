# EmptyState

A generic centered placeholder for empty lists, grids, or search results: an optional icon, a description, and an optional action. Modeled on AntD's `Empty` — reusable anywhere something has nothing to show yet.

## Usage

```jsx
import { EmptyState } from "@behivetech/molecules.empty-state";
import { Button } from "@behivetech/atoms.button";

function Example() {
  const onAdd = () => alert("add a block");
  return (
    <EmptyState icon="🧩" description="No blocks yet. Add one to get started.">
      <Button onClick={onAdd}>+ Add Block</Button>
    </EmptyState>
  );
}
```
