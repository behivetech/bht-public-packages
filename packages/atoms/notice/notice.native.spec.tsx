import { BlockSchemeProvider } from "@behivetech/blocks.core/native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet, Text } from "react-native";
import { Notice } from "./notice.native";

/** An icon stand-in: an element that takes a `color` prop, as an icon made with `createIcon` does. */
const Probe = ({ color }: { color?: string }) => (
  <Text testID="probe">{color ?? "none"}</Text>
);

describe("Notice (native)", () => {
  it("renders the title and the message", () => {
    render(<Notice title="Heads up">Something changed.</Notice>);
    expect(screen.getByText("Heads up")).toBeTruthy();
    expect(screen.getByText("Something changed.").type).toBe("Text");
  });

  it("announces the error tone as an alert and the others as a status", () => {
    render(
      <>
        <Notice testID="bad" tone="error">
          Failed
        </Notice>
        <Notice testID="ok">Saved</Notice>
      </>,
    );
    expect(screen.getByTestId("bad").props).toMatchObject({
      role: "alert",
      accessibilityLiveRegion: "assertive",
    });
    expect(screen.getByTestId("ok").props).toMatchObject({
      role: "status",
      accessibilityLiveRegion: "polite",
    });
  });

  it("lets the caller choose the role, and none renders no role", () => {
    render(
      <>
        <Notice testID="one" tone="error" role="status">
          One
        </Notice>
        <Notice testID="two" role="none">
          Two
        </Notice>
      </>,
    );
    expect(screen.getByTestId("one").props.role).toBe("status");
    expect(screen.getByTestId("two").props.role).toBeUndefined();
    expect(screen.getByTestId("two").props.accessibilityLiveRegion).toBe(
      undefined,
    );
  });

  it("hides the icon from assistive technology", () => {
    render(<Notice icon="i">Text</Notice>);
    expect(
      screen.getByText("i", { includeHiddenElements: true }).props
        .accessibilityElementsHidden,
    ).toBe(true);
  });

  it("gives an icon element the tone's color, unless the icon sets its own", () => {
    const colorOf = (tone: "info" | "error", own?: string) => {
      const view = render(
        <Notice tone={tone} icon={<Probe color={own} />} title="Careful">
          Check the dates.
        </Notice>,
      );
      // the icon is decoration, hidden from assistive technology, so the query has to include hidden elements
      const drawn = screen.getByTestId("probe", { includeHiddenElements: true })
        .props.children as string;

      view.unmount();

      return drawn;
    };
    const info = colorOf("info");
    const error = colorOf("error");

    expect(info).toMatch(/^#/);
    expect(error).toMatch(/^#/);
    expect(error).not.toBe(info);
    expect(colorOf("info", "#123456")).toBe("#123456");
  });

  it("colors the stripe by tone", () => {
    render(
      <>
        <Notice testID="info">A</Notice>
        <Notice testID="bad" tone="error">
          B
        </Notice>
      </>,
    );
    const info = StyleSheet.flatten(screen.getByTestId("info").props.style);
    const bad = StyleSheet.flatten(screen.getByTestId("bad").props.style);

    expect(info.borderLeftWidth).toBe(4);
    expect(bad.borderLeftColor).not.toBe(info.borderLeftColor);
  });

  it("draws the success and warning stripes in the vivid status tokens, in both schemes", () => {
    (["light", "dark"] as const).forEach((scheme) => {
      const { unmount } = render(
        <BlockSchemeProvider scheme={scheme}>
          <Notice testID="good" tone="success">
            A
          </Notice>
          <Notice testID="careful" tone="warning">
            B
          </Notice>
        </BlockSchemeProvider>,
      );
      const stripe = (id: string) =>
        StyleSheet.flatten(screen.getByTestId(id).props.style).borderLeftColor;

      // `--color-success` and `--color-warning`: one vivid tone in both schemes
      expect(stripe("good")).toBe("#48bb78");
      expect(stripe("careful")).toBe("#ed8936");
      unmount();
    });
  });

  it("shows a dismiss button only with onDismiss and a label, and calls it", () => {
    const onDismiss = jest.fn();

    render(
      <>
        <Notice onDismiss={onDismiss}>Unnamed</Notice>
        <Notice onDismiss={onDismiss} dismissLabel="Dismiss">
          Saved
        </Notice>
      </>,
    );
    expect(screen.getAllByRole("button")).toHaveLength(1);
    fireEvent.press(screen.getByRole("button", { name: "Dismiss" }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
