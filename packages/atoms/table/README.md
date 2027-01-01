# Table

A bare data table: describe `columns` once (a `title` plus a `dataIndex` or a custom `render`), pass `data`, get a `<table>` back. No sorting, pagination or empty state — add those around it.

## Usage

```jsx
import { Table } from "@behivetech/atoms.table";

function Example() {
  const columns = [
    { key: "name", title: "Name", dataIndex: "name" },
    { key: "status", title: "Status", dataIndex: "status" },
  ];
  const data = [
    { id: "1", name: "Hero banner", status: "Published" },
    { id: "2", name: "Pricing table", status: "Draft" },
  ];
  return <Table columns={columns} data={data} rowKey={(row) => row.id} />;
}
```

## On React Native

The native `Table` is a `View` of flex rows whose columns share the width equally. A cell whose content holds text (a string or number, alone or in an array or fragment) is a `Text` with the cell's look, so a `Text` of yours inside keeps its own color; a `render` that returns only elements gets a `View` with the cell's box, and the text you draw inside styles itself. The web's row hover layer and the missing border under the last row are not drawn, and a column's `className` is ignored: restyle with `styles`.
