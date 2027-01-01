import { render, screen } from "@testing-library/react-native";
import { StyleSheet, Text } from "react-native";
import { PageHeader } from "./page-header.native";

describe("PageHeader (native)", () => {
  it("renders the title as the heading", () => {
    render(<PageHeader title="Bookings" />);
    expect(screen.getByRole("heading", { name: "Bookings" })).toBeTruthy();
  });

  it("renders the description, the back control and the actions", () => {
    render(
      <PageHeader
        title="Bookings"
        description="Every stay"
        back={<Text>Back</Text>}
        actions={<Text>New booking</Text>}
      />,
    );
    expect(screen.getByText("Every stay")).toBeTruthy();
    expect(screen.getByText("Back")).toBeTruthy();
    expect(screen.getByText("New booking")).toBeTruthy();
  });

  it("wraps text and numbers in Text, in every slot", () => {
    render(
      <PageHeader
        title="Bookings"
        description={12}
        back="Back"
        actions="Add"
      />,
    );
    expect(screen.getByText("12").type).toBe("Text");
    expect(screen.getByText("Back").type).toBe("Text");
    expect(screen.getByText("Add").type).toBe("Text");
  });

  it("renders no back control or actions when none are given", () => {
    render(<PageHeader title="Bookings" />);
    expect(screen.queryByText("Back")).toBeNull();
    expect(screen.queryByText("New booking")).toBeNull();
  });

  it("stacks in a column, then applies the style it is given", () => {
    render(
      <PageHeader testID="root" title="Bookings" style={{ opacity: 0.5 }} />,
    );
    expect(
      StyleSheet.flatten(screen.getByTestId("root").props.style),
    ).toMatchObject({ flexDirection: "column", opacity: 0.5 });
  });

  it("keeps the accessibility label a caller passes", () => {
    render(<PageHeader title="Bookings" accessibilityLabel="Page top" />);
    expect(screen.getByLabelText("Page top")).toBeTruthy();
  });
});
