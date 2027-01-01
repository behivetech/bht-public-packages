// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { useContext, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SafeAreaInsetsContext } from "./__fixtures__/react-native-safe-area-context.js";
import {
  I18nManager,
  setMeasuredRect,
  setModalDismissing,
  setWindow,
} from "./__fixtures__/react-native.js";
import {
  BlockBrandContext,
  BlockSchemeContext,
  BlockSchemeProvider,
} from "./block-scheme.js";
import { OverlayHost, OverlayPortal, OverlayWindow } from "./overlay.native.js";

const NOTCH = { top: 47, right: 0, bottom: 34, left: 0 };
const ANCHOR = { x: 100, y: 200, width: 40, height: 48 };

/**
 * A view (the stand-in's `div`) above the element that holds `text`: the nearest one, or the one `depth` views
 * further up.
 */
const viewAbove = (text: string, depth = 0): HTMLElement => {
  const found: HTMLElement[] = [];
  let element: HTMLElement | null = screen.getByText(text);

  while (element) {
    if (element.hasAttribute("data-view")) {
      found.push(element);
    }
    element = element.parentElement;
  }
  const view = found[depth];

  if (!view) {
    throw new Error(`"${text}" has ${found.length} views above it`);
  }

  return view;
};

/** Whether `text` is drawn after `other` in the document, which is above it for views of one parent. */
const isAfter = (text: string, other: string): boolean =>
  Boolean(
    screen.getByText(other).compareDocumentPosition(screen.getByText(text)) &
    Node.DOCUMENT_POSITION_FOLLOWING,
  );

/** The four offsets of a view, top first. */
const offsets = ({ style }: HTMLElement): string[] => [
  style.top,
  style.right,
  style.bottom,
  style.left,
];
const WHOLE = ["0px", "0px", "0px", "0px"];

/** The style a view was given, whole: the properties a browser does not have (`start`, `elevation`) too. */
const styleOf = (view: HTMLElement): Record<string, unknown> =>
  JSON.parse(view.dataset.style ?? "{}") as Record<string, unknown>;

const Scheme = () => <span>{`scheme: ${useContext(BlockSchemeContext)}`}</span>;

afterEach(() => {
  cleanup();
  setMeasuredRect(undefined);
  setModalDismissing(false);
  setWindow({ width: 390, height: 844 });
  I18nManager.isRTL = false;
  vi.restoreAllMocks();
});

describe("OverlayHost and OverlayPortal", () => {
  it("draws a portal's content in the host's layer, after the app, and nothing where the portal sits", () => {
    render(
      <OverlayHost>
        <div data-testid="screen">
          <OverlayPortal>
            <span>toast</span>
          </OverlayPortal>
          <span>app</span>
        </div>
      </OverlayHost>,
    );
    const content = viewAbove("toast");
    const layer = viewAbove("toast", 1);

    expect(screen.getByTestId("screen").textContent).toBe("app");
    expect(isAfter("toast", "app")).toBe(true);
    // the content fills the layer, and neither takes a touch that is not on something drawn in it
    expect(offsets(content)).toEqual(WHOLE);
    expect(offsets(layer)).toEqual(WHOLE);
    expect(layer.style.position).toBe("absolute");
    expect(content.dataset.pointerEvents).toBe("box-none");
    expect(layer.dataset.pointerEvents).toBe("box-none");
  });

  it("puts the layer above the views before it on both platforms: a z-index, and an elevation for Android", () => {
    render(
      <OverlayHost>
        <OverlayPortal>
          <span>toast</span>
        </OverlayPortal>
      </OverlayHost>,
    );

    // Android draws a sibling with an elevation over one with none, whatever their order
    expect(styleOf(viewAbove("toast", 1))).toMatchObject({
      zIndex: 1000,
      elevation: 1000,
    });
  });

  it("adds no view around the app, and no layer while nothing is shown", () => {
    const { container } = render(
      <OverlayHost>
        <span>app</span>
      </OverlayHost>,
    );

    expect(container.innerHTML).toBe("<span>app</span>");
  });

  it("follows the portal: what it renders next replaces what the layer shows, and unmounting it removes it", () => {
    const Screen = ({ text }: { text?: string }) => (
      <OverlayHost>
        {text === undefined ? null : (
          <OverlayPortal>
            <span>{text}</span>
          </OverlayPortal>
        )}
      </OverlayHost>
    );
    const { container, rerender } = render(<Screen text="saved" />);

    rerender(<Screen text="saved twice" />);
    expect(screen.queryByText("saved")).toBeNull();
    expect(screen.getByText("saved twice")).toBeTruthy();
    rerender(<Screen />);
    expect(container.innerHTML).toBe("");
  });

  it("keeps the state of what it draws while the portal renders again", () => {
    const Counter = () => {
      const [count, setCount] = useState(0);

      return (
        <button onClick={() => setCount(count + 1)}>{`count ${count}`}</button>
      );
    };
    const Screen = ({ label }: { label: string }) => (
      <OverlayHost>
        <OverlayPortal>
          <span>{label}</span>
          <Counter />
        </OverlayPortal>
      </OverlayHost>
    );
    const { rerender } = render(<Screen label="one" />);

    act(() => screen.getByRole("button").click());
    rerender(<Screen label="two" />);
    expect(screen.getByRole("button").textContent).toBe("count 1");
  });

  it("places anchored content beside its anchor, in the window the layer fills", () => {
    render(
      <OverlayHost>
        <OverlayPortal anchor={{ ...ANCHOR, side: "top" }}>
          <span>tip above</span>
        </OverlayPortal>
        <OverlayPortal anchor={{ ...ANCHOR, side: "right" }}>
          <span>tip beside</span>
        </OverlayPortal>
      </OverlayHost>,
    );
    const above = viewAbove("tip above");
    const beside = viewAbove("tip beside");

    // a 390 by 844 window: the tip's bottom edge is the anchor's top, level with its start edge, and it has
    // the room from there to the edge of the window
    expect(styleOf(above)).toEqual({
      position: "absolute",
      start: 100,
      maxWidth: 290,
      bottom: 644,
    });
    expect(styleOf(beside)).toEqual({
      position: "absolute",
      top: 200,
      start: 140,
      maxWidth: 250,
    });
    expect(above.dataset.pointerEvents).toBe("box-none");
  });

  it("places anchored content for an app that is laid out right to left", () => {
    I18nManager.isRTL = true;
    render(
      <OverlayHost>
        <OverlayPortal anchor={{ ...ANCHOR, x: 250, side: "top" }}>
          <span>tip</span>
        </OverlayPortal>
      </OverlayHost>,
    );

    // the anchor's start edge is its right one, 100 dp from the right of the window
    expect(styleOf(viewAbove("tip"))).toEqual({
      position: "absolute",
      start: 100,
      maxWidth: 290,
      bottom: 644,
    });
  });

  it("moves anchored content once the layer has been measured somewhere else in the window", () => {
    setMeasuredRect([20, 60, 350, 700]);
    render(
      <OverlayHost>
        <OverlayPortal anchor={{ ...ANCHOR, side: "top" }}>
          <span>tip</span>
        </OverlayPortal>
      </OverlayHost>,
    );
    expect(styleOf(viewAbove("tip"))).toEqual({
      position: "absolute",
      start: 80,
      maxWidth: 270,
      bottom: 560,
    });
  });

  it("keeps the window as the layer's place when a measure reports no size", () => {
    setMeasuredRect([0, 0, 0, 0]);
    render(
      <OverlayHost>
        <OverlayPortal anchor={{ ...ANCHOR, side: "bottom" }}>
          <span>tip</span>
        </OverlayPortal>
      </OverlayHost>,
    );

    expect(viewAbove("tip").style.top).toBe("248px");
  });

  it("keeps content that fills the layer inside the safe area when asked to", () => {
    render(
      <SafeAreaInsetsContext.Provider value={NOTCH}>
        <OverlayHost>
          <OverlayPortal safeArea>
            <span>toast</span>
          </OverlayPortal>
          <OverlayPortal>
            <span>scrim</span>
          </OverlayPortal>
        </OverlayHost>
      </SafeAreaInsetsContext.Provider>,
    );
    const safe = viewAbove("toast");
    const whole = viewAbove("scrim");

    expect(offsets(safe)).toEqual(["47px", "0px", "34px", "0px"]);
    expect(offsets(whole)).toEqual(WHOLE);
  });

  it("gives what it draws the color scheme forced where the portal sits, not the host's", () => {
    render(
      <OverlayHost>
        <BlockSchemeProvider scheme="dark">
          <OverlayPortal>
            <Scheme />
          </OverlayPortal>
        </BlockSchemeProvider>
      </OverlayHost>,
    );

    expect(screen.getByText("scheme: dark")).toBeTruthy();
  });

  it("gives what it draws the brand set where the portal sits, a nested one included, and none under brand null", () => {
    const outer = { brand: "outer", colors: { light: {}, dark: {} } };
    const inner = { brand: "inner", colors: { light: {}, dark: {} } };
    const Brand = ({ id }: { id: string }) => (
      <span>{`${id}: ${useContext(BlockBrandContext)?.brand ?? "none"}`}</span>
    );

    render(
      <OverlayHost>
        <BlockSchemeProvider brand={outer}>
          <OverlayPortal>
            <Brand id="outer" />
          </OverlayPortal>
          <BlockSchemeProvider brand={inner}>
            <OverlayPortal>
              <Brand id="inner" />
            </OverlayPortal>
          </BlockSchemeProvider>
          <BlockSchemeProvider brand={null}>
            <OverlayPortal>
              <Brand id="off" />
            </OverlayPortal>
          </BlockSchemeProvider>
        </BlockSchemeProvider>
      </OverlayHost>,
    );

    expect(screen.getByText("outer: outer")).toBeTruthy();
    expect(screen.getByText("inner: inner")).toBeTruthy();
    expect(screen.getByText("off: none")).toBeTruthy();
  });
});

describe("OverlayPortal with no host", () => {
  it("draws content that fills the layer where the portal sits, over its parent", () => {
    render(
      <div data-testid="screen">
        <span>app</span>
        <OverlayPortal safeArea>
          <span>toast</span>
        </OverlayPortal>
      </div>,
    );
    const content = viewAbove("toast");

    expect(screen.getByTestId("screen").contains(content)).toBe(true);
    expect(content.style.position).toBe("absolute");
    expect(offsets(content)).toEqual(WHOLE);
    expect(content.dataset.pointerEvents).toBe("box-none");
  });

  it("does not draw anchored content, and says why in development", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    render(
      <OverlayPortal anchor={{ ...ANCHOR, side: "top" }}>
        <span>tip</span>
      </OverlayPortal>,
    );
    expect(screen.queryByText("tip")).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("wrap the app in <OverlayHost>");
  });
});

describe("OverlayWindow", () => {
  const App = ({ dialog, sheet }: { dialog: boolean; sheet?: boolean }) => (
    <OverlayHost>
      <span>app</span>
      <OverlayPortal>
        <span>saved</span>
      </OverlayPortal>
      <OverlayWindow visible={dialog} animationType="fade">
        <span>dialog</span>
        <OverlayPortal anchor={{ ...ANCHOR, side: "top" }}>
          <span>tip in the dialog</span>
        </OverlayPortal>
        <OverlayWindow visible={sheet === true}>
          <span>sheet</span>
          <OverlayHost />
        </OverlayWindow>
        <OverlayHost />
      </OverlayWindow>
    </OverlayHost>
  );
  /** The stand-in `Modal` (a window) that holds `text`, or `null` for what is drawn in the app's own window. */
  const windowOf = (text: string) =>
    screen.getByText(text).closest("[data-modal]");

  it("passes the modal's props on and draws its content", () => {
    render(<App dialog />);
    expect(windowOf("dialog")?.getAttribute("data-animation")).toBe("fade");
  });

  it("draws a toast in the window on top, above its content, and back in the app when the window closes", () => {
    const { rerender } = render(<App dialog={false} />);

    expect(windowOf("saved")).toBeNull();
    expect(isAfter("saved", "app")).toBe(true);
    rerender(<App dialog />);
    expect(windowOf("saved")).toBe(windowOf("dialog"));
    expect(isAfter("saved", "dialog")).toBe(true);
    expect(screen.getAllByText("saved")).toHaveLength(1);
    rerender(<App dialog sheet />);
    expect(windowOf("saved")).toBe(windowOf("sheet"));
    rerender(<App dialog />);
    expect(windowOf("saved")).toBe(windowOf("dialog"));
    rerender(<App dialog={false} />);
    expect(windowOf("saved")).toBeNull();
    expect(screen.getAllByText("saved")).toHaveLength(1);
  });

  it("draws what is shown as a window closes in the window below, while iOS still draws the closing one", () => {
    // a toast shown from a sheet's choice: the sheet is told to close, and iOS keeps its content until it is gone
    setModalDismissing(true);
    const { rerender } = render(<App dialog sheet />);

    rerender(<App dialog sheet={false} />);
    expect(windowOf("sheet")).not.toBeNull();
    expect(windowOf("saved")).toBe(windowOf("dialog"));
    rerender(<App dialog={false} sheet={false} />);
    expect(windowOf("saved")).toBeNull();
  });

  it("draws in the innermost window when a dialog and a sheet inside it mount in one render", () => {
    // the dialog's host mounts after the sheet's, which is inside it: the depth decides, not the order
    render(<App dialog sheet />);
    expect(windowOf("saved")).toBe(windowOf("sheet"));
    expect(windowOf("tip in the dialog")).toBe(windowOf("sheet"));
  });

  it("draws what a dialog shows in the dialog's own layer", () => {
    render(<App dialog />);
    expect(windowOf("tip in the dialog")).toBe(windowOf("dialog"));
    expect(isAfter("tip in the dialog", "dialog")).toBe(true);
  });

  it("draws a toast that is mounted outside every host in the window on top", () => {
    render(
      <>
        <OverlayPortal>
          <span>saved</span>
        </OverlayPortal>
        <OverlayWindow>
          <span>dialog</span>
          <OverlayHost />
        </OverlayWindow>
      </>,
    );

    expect(windowOf("saved")).toBe(windowOf("dialog"));
  });

  it("leaves a toast in the app's layer under a window that has no host of its own", () => {
    render(
      <OverlayHost>
        <OverlayPortal>
          <span>saved</span>
        </OverlayPortal>
        <OverlayWindow>
          <span>dialog</span>
        </OverlayWindow>
      </OverlayHost>,
    );

    expect(windowOf("saved")).toBeNull();
  });
});
