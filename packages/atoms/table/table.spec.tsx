import { render, screen } from "@testing-library/react";
import { Table, type TableColumn } from "./table.js";

interface Person {
  id: string;
  name: string;
  age: number;
}

const people: Person[] = [
  { id: "p1", name: "Ada", age: 36 },
  { id: "p2", name: "Grace", age: 85 },
];

const columns: TableColumn<Person>[] = [
  { key: "name", title: "Name", dataIndex: "name" },
  { key: "age", title: "Age", dataIndex: "age" },
];

describe("Table", () => {
  it("renders a header cell per column", () => {
    render(<Table columns={columns} data={people} rowKey={(p) => p.id} />);
    expect(screen.getByText("Name")).toBeTruthy();
    expect(screen.getByText("Age")).toBeTruthy();
  });

  it("renders a row per data item using dataIndex", () => {
    render(<Table columns={columns} data={people} rowKey={(p) => p.id} />);
    expect(screen.getByText("Ada")).toBeTruthy();
    expect(screen.getByText("36")).toBeTruthy();
    expect(screen.getByText("Grace")).toBeTruthy();
    expect(screen.getByText("85")).toBeTruthy();
  });

  it("uses render over dataIndex when both are given", () => {
    const customColumns: TableColumn<Person>[] = [
      { key: "name", title: "Name", dataIndex: "name" },
      {
        key: "age",
        title: "Age",
        dataIndex: "age",
        render: (value) => `${value} years`,
      },
    ];
    render(
      <Table columns={customColumns} data={people} rowKey={(p) => p.id} />,
    );
    expect(screen.getByText("36 years")).toBeTruthy();
  });

  it("puts a column's className on its header cell and on every body cell (#578)", () => {
    const classed: TableColumn<Person>[] = [
      { key: "name", title: "Name", dataIndex: "name", className: "name-col" },
      { key: "age", title: "Age", dataIndex: "age" },
    ];

    render(<Table columns={classed} data={people} rowKey={(p) => p.id} />);
    const named = screen
      .getAllByRole("columnheader")
      .concat(screen.getAllByRole("cell"))
      .filter((cell) => cell.classList.contains("name-col"));

    expect(named).toHaveLength(1 + people.length);
    expect(screen.getByText("Name").className).toContain(
      "BHT__Table__header-cell",
    );
    expect(screen.getByText("Ada").className).toContain("BHT__Table__cell");
    expect(screen.getByText("36").className).not.toContain("name-col");
  });

  it("gives the head row the row class and every body row the row class and the body-row class", () => {
    render(<Table columns={columns} data={people} rowKey={(p) => p.id} />);
    const [head, ...body] = screen.getAllByRole("row");

    expect(body).toHaveLength(people.length);
    expect(head.className).toContain("BHT__Table__row");
    body.forEach((row) => {
      expect(row.className.split(" ")).toContain("BHT__Table__row");
      expect(row.className).toContain("BHT__Table__body-row");
    });
  });

  it("renders no rows when data is empty", () => {
    render(<Table columns={columns} data={[]} rowKey={(p) => p.id} />);
    expect(screen.queryByText("Ada")).toBeNull();
    expect(screen.getByText("Name")).toBeTruthy();
  });
});
