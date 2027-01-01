import { Stat } from "./stat.js";

export const BasicStat = () => <Stat label="Total Pages" value={42} />;

export const StatWithPrefix = () => (
  <Stat label="Revenue" value={1200} prefix="$" />
);

export const StatWithSuffix = () => (
  <Stat label="Uptime" value={99.9} suffix="%" />
);

export const StatWithPrefixAndSuffix = () => (
  <Stat label="Response Time" value={120} suffix="ms" />
);
