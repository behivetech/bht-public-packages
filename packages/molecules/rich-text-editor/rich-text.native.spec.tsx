import { fireEvent, render, screen } from "@testing-library/react-native";
import { Image, Linking, StyleSheet } from "react-native";
import { RichText } from "./rich-text.native";

/** The list markers are hidden from assistive technology, which Testing Library skips by default. */
const HIDDEN = { includeHiddenElements: true };

const style = (element: { props: { style?: unknown } }) =>
  StyleSheet.flatten(element.props.style as never) as Record<string, unknown>;

describe("RichText (native)", () => {
  afterEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  it("draws paragraphs as Text, and headings with the heading role", () => {
    render(<RichText html="<h2>Title</h2><h3>Sub</h3><p>Body</p>" />);
    expect(screen.getByRole("heading", { name: "Title" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Sub" })).toBeTruthy();
    expect(screen.getByText("Body").type).toBe("Text");
  });

  it("gives the two heading levels their own type sizes", () => {
    render(<RichText html="<h2>Title</h2><h3>Sub</h3>" />);
    expect(style(screen.getByText("Title")).fontSize).not.toBe(
      style(screen.getByText("Sub")).fontSize,
    );
  });

  it("nests bold and italic in the paragraph's text", () => {
    render(<RichText html="<p>a <strong>b</strong> <em>c</em></p>" />);
    expect(style(screen.getByText("b")).fontWeight).toBe("700");
    expect(style(screen.getByText("c")).fontStyle).toBe("italic");
    expect(screen.getByText(/a/)).toBeTruthy();
  });

  it("keeps a line break and the text after it in one paragraph", () => {
    render(<RichText html="<p>one<br>two</p>" />);
    expect(screen.getByText(/one\s*two/)).toBeTruthy();
  });

  it("draws bullets and numbers, starting an ordered list where it says", () => {
    render(
      <RichText html='<ul><li><p>apple</p></li></ul><ol start="3"><li><p>x</p></li><li><p>y</p></li></ol>' />,
    );
    expect(screen.getByText("•", HIDDEN)).toBeTruthy();
    expect(screen.getByText("3.", HIDDEN)).toBeTruthy();
    expect(screen.getByText("4.", HIDDEN)).toBeTruthy();
    expect(screen.getByText("apple")).toBeTruthy();
  });

  it("draws a nested list inside its item", () => {
    render(
      <RichText html="<ul><li><p>a</p><ul><li><p>b</p></li></ul></li></ul>" />,
    );
    expect(screen.getAllByText("•", HIDDEN)).toHaveLength(2);
    expect(screen.getByText("b")).toBeTruthy();
  });

  it("draws a quote with its paragraphs in the quote color", () => {
    render(
      <RichText html="<p>plain</p><blockquote><p>quoted</p></blockquote>" />,
    );
    expect(style(screen.getByText("quoted")).color).not.toBe(
      style(screen.getByText("plain")).color,
    );
  });

  it("draws a checklist item as a checkbox named by its text, with its state", () => {
    render(
      <RichText html='<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><label><input type="checkbox" checked disabled></label><div><p>Pack</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox" disabled></label><div><p>Lock up</p></div></li></ul>' />,
    );
    expect(
      screen.getByRole("checkbox", { name: /Pack/, checked: true }),
    ).toBeTruthy();
    expect(
      screen.getByRole("checkbox", { name: /Lock up/, checked: false }),
    ).toBeTruthy();
    expect(screen.getByText("☑", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText("☐", { includeHiddenElements: true })).toBeTruthy();
  });

  it("marks a done item's text as done", () => {
    render(
      <RichText html='<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><label><input type="checkbox" checked></label><div><p>Pack</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Lock up</p></div></li></ul>' />,
    );
    expect(style(screen.getByText("Pack")).textDecorationLine).toBe(
      "line-through",
    );
    expect(
      style(screen.getByText("Lock up")).textDecorationLine,
    ).toBeUndefined();
  });

  it("opens a web link through Linking when it is pressed", () => {
    const open = jest.spyOn(Linking, "openURL").mockResolvedValue(true);

    render(
      <RichText html='<p><a href="https://example.com/a?x=1&amp;y=2">visit</a></p>' />,
    );
    fireEvent.press(screen.getByText("visit"));
    expect(open).toHaveBeenCalledWith("https://example.com/a?x=1&y=2");
  });

  it("hands a pressed link to onLinkPress in place of Linking", () => {
    const open = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    const onLinkPress = jest.fn();

    render(
      <RichText
        html='<p><a href="mailto:a@example.com">mail</a></p>'
        onLinkPress={onLinkPress}
      />,
    );
    fireEvent.press(screen.getByText("mail"));
    expect(onLinkPress).toHaveBeenCalledWith("mailto:a@example.com");
    expect(open).not.toHaveBeenCalled();
  });

  it.each(["javascript:alert(1)", "/relative/path", "data:text/html,x"])(
    "hands a link to %s to onLinkPress, and opens nothing without it",
    (href) => {
      const open = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
      const onLinkPress = jest.fn();
      const html = `<p><a href="${href}">go</a></p>`;
      const { unmount } = render(
        <RichText html={html} onLinkPress={onLinkPress} />,
      );

      fireEvent.press(screen.getByText("go"));
      expect(onLinkPress).toHaveBeenCalledWith(href);
      unmount();
      render(<RichText html={html} />);
      fireEvent.press(screen.getByText("go"));
      expect(open).not.toHaveBeenCalled();
    },
  );

  it("gives a link the link role only when pressing it does something", () => {
    const html =
      '<p><a href="https://example.com">web</a> <a href="/x">path</a> <a>bare</a></p>';

    render(<RichText html={html} />);
    expect(screen.getByText("web").props.role).toBe("link");
    expect(screen.getByText("path").props.role).toBeUndefined();
    expect(screen.getByText("bare").props.role).toBeUndefined();
  });

  it("gives every link with an address the link role when onLinkPress takes them", () => {
    render(
      <RichText
        html='<p><a href="/x">path</a> <a>bare</a></p>'
        onLinkPress={jest.fn()}
      />,
    );
    expect(screen.getByText("path").props.role).toBe("link");
    expect(screen.getByText("bare").props.role).toBeUndefined();
  });

  it("does not raise when the device cannot open a link", async () => {
    jest.spyOn(Linking, "openURL").mockRejectedValue(new Error("no app"));
    render(<RichText html='<p><a href="mailto:a@example.com">mail</a></p>' />);
    fireEvent.press(screen.getByText("mail"));
    await Promise.resolve();
  });

  it("marks a checklist item's checkbox disabled", () => {
    render(
      <RichText html='<ul data-type="taskList"><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Lock up</p></div></li></ul>' />,
    );
    expect(
      screen.getByRole("checkbox", { name: /Lock up/ }).props
        .accessibilityState,
    ).toMatchObject({ checked: false, disabled: true });
  });

  it.each([
    ["with no size", "", 1.5],
    ["wide", ' width="1600" height="900"', 16 / 9],
    ["square", ' width="400" height="400"', 1],
    ["tall", ' width="300" height="600"', 9 / 16],
    ["portrait", ' width="300" height="450"', 2 / 3],
    ["near 3:2", ' width="1500" height="1000"', 1.5],
    ["with a bad size", ' width="0" height="x"', 1.5],
  ])("frames an image %s at the nearest ratio", (_name, size, ratio) => {
    render(
      <RichText
        html={`<img src="https://example.com/a.png" alt="p"${size}>`}
      />,
    );
    expect(style(screen.UNSAFE_getByType(Image)).aspectRatio).toBeCloseTo(
      ratio,
    );
  });

  it("draws a web image with its alt text, and a decorative one with none", () => {
    render(
      <RichText html='<img src="https://example.com/a.png" alt="A cabin"><img src="https://example.com/b.png" alt="">' />,
    );
    expect(screen.getByLabelText("A cabin")).toBeTruthy();
    expect(screen.UNSAFE_getAllByType(Image)).toHaveLength(2);
  });

  it.each(["/uploads/a.png", "javascript:alert(1)", "file:///a.png"])(
    "draws no image for the address %s",
    (src) => {
      render(<RichText html={`<img src="${src}" alt="x">`} />);
      expect(screen.UNSAFE_queryAllByType(Image)).toHaveLength(0);
    },
  );

  it("shows the text of a script as nothing and of an unknown element as its content", () => {
    render(
      <RichText html="<script>steal()</script><section><p>kept</p></section>" />,
    );
    expect(screen.queryByText("steal()")).toBeNull();
    expect(screen.getByText("kept")).toBeTruthy();
  });

  it("wraps loose text between blocks in its own paragraph, and drops the whitespace between blocks", () => {
    render(
      <RichText html={"<p>a</p>\n  loose <strong>text</strong>\n<p>b</p>"} />,
    );
    expect(screen.getByText(/loose/)).toBeTruthy();
    expect(screen.queryAllByText(/^\s+$/)).toHaveLength(0);
    expect(screen.getByText(/^loose/)).toBeTruthy();
  });

  it("renders nothing for an empty document", () => {
    render(<RichText testID="root" html="" />);
    expect(screen.getByTestId("root").children).toHaveLength(0);
  });

  it("stacks its blocks, then applies the style it is given", () => {
    render(<RichText testID="root" html="<p>a</p>" style={{ opacity: 0.5 }} />);
    expect(style(screen.getByTestId("root"))).toMatchObject({
      rowGap: 16,
      opacity: 0.5,
    });
  });
});
