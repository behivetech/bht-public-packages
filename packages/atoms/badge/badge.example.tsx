import { Badge } from "./badge.js";

export const DefaultBadge = () => <Badge variant="default">Default</Badge>;
export const PrimaryBadge = () => <Badge variant="primary">Primary</Badge>;
export const SuccessBadge = () => <Badge variant="success">Success</Badge>;
export const WarningBadge = () => <Badge variant="warning">Warning</Badge>;
export const ErrorBadge = () => <Badge variant="error">Error</Badge>;
export const InfoBadge = () => <Badge variant="info">Info</Badge>;
export const SmallBadge = () => (
  <Badge variant="primary" size="sm">
    New
  </Badge>
);
