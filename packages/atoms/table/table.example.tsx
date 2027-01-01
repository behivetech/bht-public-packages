import { Table, type TableColumn } from "./table.js";

interface Invoice {
  id: string;
  customer: string;
  amount: number;
  status: "paid" | "overdue";
}

const invoices: Invoice[] = [
  { id: "inv-1", customer: "Acme Co", amount: 240, status: "paid" },
  { id: "inv-2", customer: "Globex", amount: 90, status: "overdue" },
  { id: "inv-3", customer: "Initech", amount: 512, status: "paid" },
];

// Simplest case — dataIndex only, no custom rendering needed.
const basicColumns: TableColumn<Invoice>[] = [
  { key: "customer", title: "Customer", dataIndex: "customer" },
  { key: "amount", title: "Amount", dataIndex: "amount" },
];

export const BasicTable = () => (
  <Table columns={basicColumns} data={invoices} rowKey={(row) => row.id} />
);

// render() for custom cell content — formatting a value and reacting to the row.
const richColumns: TableColumn<Invoice>[] = [
  { key: "customer", title: "Customer", dataIndex: "customer" },
  {
    key: "amount",
    title: "Amount",
    dataIndex: "amount",
    render: (value) => `$${value}`,
  },
  {
    key: "status",
    title: "Status",
    render: (_value, row) =>
      row.status === "overdue" ? "⚠️ overdue" : "✓ paid",
  },
];

export const TableWithCustomCells = () => (
  <Table columns={richColumns} data={invoices} rowKey={(row) => row.id} />
);

export const EmptyTable = () => (
  <Table columns={basicColumns} data={[]} rowKey={(row) => row.id} />
);
