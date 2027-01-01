import { render, screen } from "@testing-library/react-native";
import { StyleSheet, Text, View } from "react-native";
import { Table, type TableColumn } from "./table.native";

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

/** The host elements that carry `role`: a `View` that is not `accessible` is invisible to role queries, so rows, cells and the table are found by their props. */
const byRole = (role: string) =>
  screen
    .UNSAFE_getAllByProps({ role })
    .filter((node) => typeof node.type === "string");

describe("Table (native)", () => {
  it("renders a header cell per column and a row per data item", () => {
    render(<Table columns={columns} data={people} rowKey={(p) => p.id} />);
    expect(screen.getAllByRole("columnheader")).toHaveLength(2);
    expect(byRole("row")).toHaveLength(1 + people.length);
    expect(byRole("cell")).toHaveLength(2 * people.length);
    expect(byRole("table")).toHaveLength(1);
    expect(screen.getByText("Ada")).toBeTruthy();
    expect(screen.getByText("85")).toBeTruthy();
  });

  it("uses render over dataIndex, and a text result is drawn as Text", () => {
    const custom: TableColumn<Person>[] = [
      { key: "name", title: "Name", dataIndex: "name" },
      {
        key: "age",
        title: "Age",
        dataIndex: "age",
        render: (value) => `${value} years`,
      },
    ];

    render(<Table columns={custom} data={people} rowKey={(p) => p.id} />);
    expect(screen.getByText("36 years").type).toBe("Text");
  });

  it("puts an element a column renders inside a View cell", () => {
    const custom: TableColumn<Person>[] = [
      {
        key: "name",
        title: "Name",
        render: (_value, row) => <Text>{`Hi ${row.name}`}</Text>,
      },
    ];

    render(<Table columns={custom} data={people} rowKey={(p) => p.id} />);
    const cell = byRole("cell")[0];

    expect(cell.type).toBe("View");
    expect(screen.getByText("Hi Ada")).toBeTruthy();
    expect(screen.UNSAFE_getAllByType(View).length).toBeGreaterThan(0);
  });

  it("draws text in an array or a fragment in a Text that carries the cell's styles", () => {
    const custom: TableColumn<Person>[] = [
      {
        key: "array",
        title: "Array",
        render: (_value, row) => ["Hi ", row.name],
      },
      {
        key: "fragment",
        title: "Fragment",
        render: (_value, row) => <>{`Age ${row.age}`}</>,
      },
      {
        key: "mixed",
        title: "Mixed",
        render: (_value, row) => (
          <>
            {"Note: "}
            <Text>{row.name}</Text>
          </>
        ),
      },
    ];

    render(<Table columns={custom} data={people} rowKey={(p) => p.id} />);
    const cells = byRole("cell");

    expect(cells.every((cell) => cell.type === "Text")).toBe(true);
    expect(screen.getByText("Hi Ada")).toBeTruthy();
    expect(screen.getByText("Age 36")).toBeTruthy();
    expect(screen.getByText("Note: Ada")).toBeTruthy();
    expect(StyleSheet.flatten(cells[0].props.style).color).toBeTruthy();
  });

  it("lets a Text of the consumer keep its own color inside a text cell", () => {
    const custom: TableColumn<Person>[] = [
      {
        key: "name",
        title: "Name",
        render: (_value, row) => (
          <>
            {"By "}
            <Text style={{ color: "#ff0000" }}>{row.name}</Text>
          </>
        ),
      },
    ];

    render(<Table columns={custom} data={people} rowKey={(p) => p.id} />);
    expect(StyleSheet.flatten(screen.getByText("Ada").props.style).color).toBe(
      "#ff0000",
    );
  });

  it("styles the cells themselves, and the columns share the width", () => {
    render(<Table columns={columns} data={people} rowKey={(p) => p.id} />);
    const header = StyleSheet.flatten(
      screen.getAllByRole("columnheader")[0].props.style,
    );
    const cell = StyleSheet.flatten(byRole("cell")[0].props.style);

    expect(header.backgroundColor).toBeTruthy();
    expect(header.borderBottomWidth).toBe(1);
    expect(cell.paddingHorizontal ?? cell.paddingLeft).toBeTruthy();
    expect(cell.flexGrow).toBe(1);
    expect(cell.flexBasis).toBe(0);
  });

  it("lays the head and every row out as a flex row", () => {
    render(<Table columns={columns} data={people} rowKey={(p) => p.id} />);
    byRole("row").forEach((row) => {
      expect(StyleSheet.flatten(row.props.style).flexDirection).toBe("row");
    });
  });

  it("renders no body rows for empty data, and lets the caller's role win", () => {
    render(
      <Table
        columns={columns}
        data={[]}
        rowKey={(p) => p.id}
        role="grid"
        testID="t"
      />,
    );
    expect(byRole("row")).toHaveLength(1);
    expect(screen.getByTestId("t").props.role).toBe("grid");
  });
});
