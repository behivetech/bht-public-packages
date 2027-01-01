import { Button } from "./button.js";

export const PrimaryButton = () => <Button variant="primary">Primary</Button>;
export const SecondaryButton = () => (
  <Button variant="secondary">Secondary</Button>
);
export const GhostButton = () => <Button variant="ghost">Ghost</Button>;
export const DangerButton = () => <Button variant="danger">Danger</Button>;
export const SmallButton = () => <Button size="sm">Small</Button>;
export const WideButton = () => <Button width="wide">Accept</Button>;
export const StartAlignedButton = () => (
  <Button align="start" width="wide">
    Start
  </Button>
);
export const LargeButton = () => <Button size="lg">Large</Button>;
export const LoadingButton = () => <Button loading>Loading</Button>;
export const DisabledButton = () => <Button disabled>Disabled</Button>;
export const IconOnlyButton = () => (
  <Button iconOnly aria-label="Delete" variant="danger">
    ✕
  </Button>
);
