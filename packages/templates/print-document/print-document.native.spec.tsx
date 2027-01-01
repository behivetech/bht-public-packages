import { fireEvent, render, screen } from "@testing-library/react-native";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { PrintDocument } from "./print-document.native";

const sections = [
  { id: "intro", title: "Introduction", content: "Welcome to camp." },
  {
    id: "rules",
    title: "Rules",
    content: (
      <View>
        <Text>Be kind.</Text>
      </View>
    ),
  },
];

describe("PrintDocument (native)", () => {
  it("renders the cover, the contents and every section in order", () => {
    render(
      <PrintDocument
        cover="Camp handbook"
        toc="Contents"
        sections={sections}
      />,
    );

    expect(screen.getByText("Camp handbook")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Contents" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "1. Introduction" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "2. Rules" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Introduction" })).toBeTruthy();
    expect(screen.getByText("Be kind.")).toBeTruthy();
  });

  it("draws a cover given as text as the document's title, larger than the contents heading", () => {
    render(
      <PrintDocument
        cover="Camp handbook"
        toc="Contents"
        sections={sections}
      />,
    );
    const size = (name: string) =>
      StyleSheet.flatten(screen.getByRole("heading", { name }).props.style)
        .fontSize;

    expect(size("Camp handbook")).toBeGreaterThan(size("Contents"));
  });

  it("draws a string as the content of a section in a Text", () => {
    render(<PrintDocument sections={sections} />);

    expect(screen.getByText("Welcome to camp.")).toBeTruthy();
  });

  it("draws strings in a fragment or an array in a Text too", () => {
    render(
      <PrintDocument
        cover={<>Camp {"handbook"}</>}
        sections={[{ id: "a", title: "A", content: ["First ", "second"] }]}
      />,
    );

    expect(screen.getByText("Camp handbook")).toBeTruthy();
    expect(screen.getByText("First second")).toBeTruthy();
  });

  it("has no contents page without a toc heading or without sections", () => {
    const { rerender } = render(<PrintDocument sections={sections} />);

    expect(screen.queryByRole("link")).toBeNull();
    rerender(<PrintDocument toc="Contents" sections={[]} />);
    expect(screen.queryByText("Contents")).toBeNull();
  });

  it("scrolls to a section when its contents entry is pressed", () => {
    render(<PrintDocument toc="Contents" sections={sections} />);
    const scrollTo = jest.fn();
    const scroller = screen.UNSAFE_getByType(ScrollView);

    scroller.instance.scrollTo = scrollTo;
    fireEvent(screen.getByRole("heading", { name: "Rules" }), "layout", {
      nativeEvent: { layout: { x: 0, y: 480, width: 300, height: 100 } },
    });
    fireEvent.press(screen.getByRole("link", { name: "2. Rules" }));

    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ y: 480 }));
  });
});

describe("PrintDocument (native): a contents entry", () => {
  it("is a link 44 dp tall, with room of its own in a list with no gap", () => {
    render(<PrintDocument toc="Contents" sections={sections} />);
    const entry = screen.getByRole("link", { name: "1. Introduction" });
    const style = StyleSheet.flatten(entry.props.style);
    const list = StyleSheet.flatten(
      screen.UNSAFE_getByProps({ role: "list" }).props.style,
    );

    expect(entry.props.role).toBe("link");
    // one 24 dp line and 10 dp above and below
    expect(style).toMatchObject({
      minHeight: 44,
      paddingTop: 10,
      paddingBottom: 10,
      lineHeight: 24,
    });
    expect(list).toMatchObject({ rowGap: 0, columnGap: 0 });
  });

  it("draws the focus ring of the registry's links while it has focus", () => {
    render(<PrintDocument toc="Contents" sections={sections} />);
    const entry = () => screen.getByRole("link", { name: "1. Introduction" });

    expect(
      StyleSheet.flatten(entry().props.style).outlineWidth,
    ).toBeUndefined();
    fireEvent(entry(), "focus");
    expect(StyleSheet.flatten(entry().props.style)).toMatchObject({
      outlineWidth: 3,
      textDecorationLine: "underline",
    });
    fireEvent(entry(), "blur");
    expect(
      StyleSheet.flatten(entry().props.style).outlineWidth,
    ).toBeUndefined();
  });
});
