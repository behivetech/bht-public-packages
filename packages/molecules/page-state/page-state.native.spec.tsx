import { render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Platform, StyleSheet, Text } from "react-native";
import { PageState } from "./page-state.native";

describe("PageState (native)", () => {
  afterEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  it("shows the title as a heading, with the description and the reference", () => {
    render(
      <PageState
        variant="not-found"
        title="Page not found"
        description="It moved"
        reference="Reference: 7f3a9c"
      />,
    );
    expect(
      screen.getByRole("heading", { name: "Page not found" }),
    ).toBeTruthy();
    expect(screen.getByText("It moved").type).toBe("Text");
    expect(screen.getByText("Reference: 7f3a9c")).toBeTruthy();
  });

  it("wraps a text icon in Text and hides the disc from assistive technology", () => {
    render(<PageState variant="empty" title="Nothing yet" icon="*" />);
    const icon = screen.getByText("*", { includeHiddenElements: true });

    expect(icon.type).toBe("Text");
    expect(screen.queryByText("*")).toBeNull();
  });

  it("renders an icon node and the actions as they are", () => {
    render(
      <PageState
        variant="empty"
        title="Nothing yet"
        icon={<Text>glyph</Text>}
        actions={<Text>Add one</Text>}
      />,
    );
    expect(
      screen.getByText("glyph", { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(screen.getByText("Add one")).toBeTruthy();
  });

  it("is a polite status with a spinner named by the title while loading", () => {
    render(
      <PageState
        variant="loading"
        title="Loading bookings"
        icon="*"
        actions={<Text>Cancel</Text>}
      />,
    );
    expect(
      screen.getByRole("progressbar", { name: "Loading bookings" }),
    ).toBeTruthy();
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.queryByText("*", { includeHiddenElements: true })).toBeNull();
    expect(screen.queryByText("Cancel")).toBeNull();
  });

  it("keeps its spinner centered in the loading column, over the Spinner's own content width", () => {
    render(<PageState variant="loading" title="Loading bookings" />);
    expect(
      StyleSheet.flatten(
        screen.getByRole("progressbar", { name: "Loading bookings" }).props
          .style,
      ).alignSelf,
    ).toBe("center");
  });

  it("announces a loading state on iOS, which does not speak a live region", () => {
    const announce = jest
      .spyOn(AccessibilityInfo, "announceForAccessibility")
      .mockImplementation(() => undefined);

    jest.replaceProperty(Platform, "OS", "ios");
    render(<PageState variant="loading" title="Loading bookings" />);
    expect(announce).toHaveBeenCalledWith("Loading bookings");
  });

  it("does not announce a loading state on Android, where the live region speaks", () => {
    const announce = jest
      .spyOn(AccessibilityInfo, "announceForAccessibility")
      .mockImplementation(() => undefined);

    jest.replaceProperty(Platform, "OS", "android");
    render(<PageState variant="loading" title="Loading bookings" />);
    expect(announce).not.toHaveBeenCalled();
  });

  it("moves the screen reader's focus to the title of an error", () => {
    const focus = jest
      .spyOn(AccessibilityInfo, "sendAccessibilityEvent")
      .mockImplementation(() => undefined);

    render(<PageState variant="error" title="Something broke" />);
    expect(focus).toHaveBeenCalledWith(expect.anything(), "focus");
  });

  it("leaves the focus alone for the other states", () => {
    const focus = jest
      .spyOn(AccessibilityInfo, "sendAccessibilityEvent")
      .mockImplementation(() => undefined);

    render(<PageState variant="empty" title="Nothing yet" />);
    expect(focus).not.toHaveBeenCalled();
  });

  it("tints the disc by variant", () => {
    const disc = (variant: "error" | "empty") => {
      const { unmount } = render(
        <PageState variant={variant} title="Broke" icon="!" />,
      );
      const { backgroundColor } = StyleSheet.flatten(
        screen.getByText("!", { includeHiddenElements: true }).props.style,
      );

      unmount();

      return backgroundColor;
    };

    expect(disc("error")).toBeDefined();
    expect(disc("error")).not.toBe(disc("empty"));
  });

  it("gives an icon element the disc's color, and leaves one that sets its own", () => {
    const Glyph = ({ color }: { color?: string }) => (
      <Text>{String(color)}</Text>
    );
    const { rerender } = render(
      <PageState variant="error" title="Broke" icon={<Glyph />} />,
    );
    const tint = screen.getByText(/^#/, { includeHiddenElements: true }).props
      .children;

    expect(tint).toMatch(/^#/);
    rerender(
      <PageState variant="error" title="Broke" icon={<Glyph color="red" />} />,
    );
    expect(
      screen.getByText("red", { includeHiddenElements: true }),
    ).toBeTruthy();
  });

  it("centers a text icon in the disc at a size that reads", () => {
    render(<PageState variant="error" title="Something went wrong" icon="!" />);
    const style = StyleSheet.flatten(
      screen.getByText("!", { includeHiddenElements: true }).props.style,
    ) as {
      width: number;
      height: number;
      lineHeight: number;
      fontSize: number;
      textAlign: string;
    };

    // the line fills the 64 dp disc, so the glyph sits in its middle, not at its top
    expect(style.height).toBe(64);
    expect(style.lineHeight).toBe(style.height);
    expect(style.textAlign).toBe("center");
    expect(style.fontSize).toBeGreaterThanOrEqual(24);
  });
});
