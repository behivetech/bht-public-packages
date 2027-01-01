import { Button } from "@behivetech/atoms.button";
import { EmptyState } from "./empty-state.js";

export const BasicEmptyState = () => (
  <EmptyState description="No blocks yet." />
);

export const EmptyStateWithIcon = () => (
  <EmptyState icon="🧩" description="No blocks yet. Add one to get started." />
);

export const EmptyStateWithAction = () => (
  <EmptyState icon="🧩" description="No blocks yet. Add one to get started.">
    <Button onClick={() => {}}>+ Add Block</Button>
  </EmptyState>
);
