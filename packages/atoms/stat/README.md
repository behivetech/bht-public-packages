# Stat

A label over a large value, for dashboards and summary rows — with an optional prefix (a currency sign) and suffix (a unit) around the value.

## Usage

```jsx
import { Stat } from '@behivetech/atoms.stat';

<Stat label="Total pages" value={42} />
<Stat label="Revenue" value={1200} prefix="$" />
<Stat label="Uptime" value={99.9} suffix="%" />
```
