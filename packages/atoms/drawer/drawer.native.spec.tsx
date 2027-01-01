import { BlockSchemeProvider } from "@behivetech/blocks.core/native";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import {
  AccessibilityInfo,
  Modal as NativeModal,
  StyleSheet,
  Text,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { Drawer } from "./drawer.native";

const animation = () =>
  screen.UNSAFE_getByType(NativeModal).props.animationType;
const open = () =>
  render(
    <Drawer title="Filters" placement="right" onClose={jest.fn()}>
      <Text>Panel</Text>
    </Drawer>,
  );

// The device's reduced-motion answer is kept for the life of the module, so these tests come first and follow
// one another: the first is the only one that sees the setting unknown.
describe("Drawer (native): motion", () => {
  let change: (on: boolean) => void = () => undefined;
  let answer: (on: boolean) => void = () => undefined;

  beforeAll(() => {
    jest.spyOn(AccessibilityInfo, "addEventListener").mockImplementation(((
      _event: string,
      handler: (on: boolean) => void,
    ) => {
      change = handler;

      return { remove: jest.fn() };
    }) as never);
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockReturnValue(
      new Promise<boolean>((resolve) => {
        answer = resolve;
      }),
    );
  });

  it("is presented with no animation until the device has answered, then fades in", async () => {
    const { unmount } = open();

    expect(animation()).toBe("none");
    await act(async () => answer(false));
    expect(animation()).toBe("fade");
    unmount();
  });

  it("is presented with no animation when the device asks for reduced motion, also while it is open", () => {
    const { unmount } = open();

    expect(animation()).toBe("fade");
    act(() => change(true));
    expect(animation()).toBe("none");
    unmount();
    open();
    expect(animation()).toBe("none");
  });
});

describe("Drawer (native)", () => {
  it("is a modal dialog named by its title, with the content inside", () => {
    render(
      <Drawer title="Filters" placement="right" onClose={jest.fn()}>
        <Text>Panel</Text>
      </Drawer>,
    );
    const dialog = screen.getByLabelText("Filters");

    expect(dialog.props.role).toBe("dialog");
    expect(dialog.props.accessibilityViewIsModal).toBe(true);
    expect(screen.getByText("Panel")).toBeTruthy();
  });

  it("is named by the accessibilityLabel it is given, before its title", () => {
    render(
      <Drawer
        title="Filters"
        accessibilityLabel="Narrow the list"
        placement="right"
        onClose={jest.fn()}
      >
        <Text>Panel</Text>
      </Drawer>,
    );
    expect(screen.getByLabelText("Narrow the list").props.role).toBe("dialog");
    expect(screen.queryByLabelText("Filters")).toBeNull();
  });

  it("docks to the edge it is given", () => {
    render(
      <Drawer title="Filters" placement="left" onClose={jest.fn()}>
        <Text>Panel</Text>
      </Drawer>,
    );
    const style = StyleSheet.flatten(
      screen.getByLabelText("Filters").props.style,
    );

    expect(style.alignItems).toBe("flex-start");
  });

  it("closes from the close button, the backdrop and the Android back button", () => {
    const onClose = jest.fn();

    render(
      <Drawer title="Filters" placement="right" onClose={onClose}>
        <Text>Panel</Text>
      </Drawer>,
    );
    fireEvent.press(screen.getByRole("button", { name: "Close" }));
    // the backdrop is hidden from assistive technology, so only the tree finds it
    fireEvent.press(
      screen.UNSAFE_getAllByProps({ importantForAccessibility: "no" })[0],
    );
    screen.UNSAFE_getByType(NativeModal).props.onRequestClose();
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it("draws no header when it has no title", () => {
    render(
      <Drawer placement="bottom" onClose={jest.fn()}>
        <Text>Panel</Text>
      </Drawer>,
    );
    expect(screen.getByLabelText("Dialog")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  });

  it("does not block the screen without a backdrop", () => {
    render(
      <Drawer
        title="Properties"
        placement="right"
        backdrop={false}
        onClose={jest.fn()}
      >
        <Text>Panel</Text>
      </Drawer>,
    );
    const root = screen.getByLabelText("Properties");

    expect(screen.UNSAFE_queryByType(NativeModal)).toBeNull();
    expect(root.props.pointerEvents).toBe("box-none");
    expect(root.props.accessibilityViewIsModal).toBe(false);
  });

  it("takes a padding it is given on the layer the panel sits in", () => {
    render(
      <Drawer
        title="Filters"
        placement="top"
        onClose={jest.fn()}
        style={{ paddingTop: 47 }}
      >
        <Text>Panel</Text>
      </Drawer>,
    );
    expect(
      StyleSheet.flatten(screen.getByLabelText("Filters").props.style),
    ).toMatchObject({ paddingTop: 47 });
  });
});

describe("Drawer (native): labels for translation", () => {
  it("names the close button from closeLabel", () => {
    const onClose = jest.fn();

    render(
      <Drawer
        title="Filters"
        closeLabel="Cerrar"
        placement="right"
        onClose={onClose}
      >
        <Text>Panel</Text>
      </Drawer>,
    );
    fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  });

  it("names a drawer with no title Dialog, or by dialogLabel", () => {
    const { unmount } = render(
      <Drawer placement="left" onClose={jest.fn()}>
        <Text>Panel</Text>
      </Drawer>,
    );

    expect(screen.getByLabelText("Dialog").props.role).toBe("dialog");
    unmount();
    render(
      <Drawer placement="left" dialogLabel="Dialogfeld" onClose={jest.fn()}>
        <Text>Panel</Text>
      </Drawer>,
    );
    expect(screen.getByLabelText("Dialogfeld").props.role).toBe("dialog");
  });
});

describe("Drawer (native): text given straight to the drawer", () => {
  const styleOf = (text: string) =>
    StyleSheet.flatten(screen.getByText(text).props.style) as TextStyle;

  it("draws content and an icon given as text in the on-surface color of the scheme", () => {
    const colors = (["light", "dark"] as const).map((scheme) => {
      const { unmount } = render(
        <BlockSchemeProvider scheme={scheme}>
          <Drawer
            title="Filters"
            icon="⚙"
            placement="right"
            onClose={jest.fn()}
          >
            {"Showing "}
            {12}
            {" results"}
          </Drawer>
        </BlockSchemeProvider>,
      );
      const body = styleOf("Showing 12 results");

      expect(body).toMatchObject({ fontSize: 16, lineHeight: 24 });
      expect(styleOf("⚙").color).toBe(body.color);
      // the color the drawer's own title is drawn in
      expect(styleOf("Filters").color).toBe(body.color);
      unmount();

      return body.color;
    });

    expect(colors).toEqual(["#1b1b1b", "#e2e2e2"]);
  });
});

describe("Drawer (native): the header lines up with padded content", () => {
  /** The value of `key` on the first ancestor of `text` that sets it. */
  const paddingAbove = (text: string, key: "paddingLeft" | "paddingRight") => {
    let node = screen.getByText(text).parent;
    let found: number | undefined;

    while (node && found === undefined) {
      found = (StyleSheet.flatten(node.props.style) as ViewStyle | undefined)?.[
        key
      ] as number | undefined;
      node = node.parent;
    }

    return found;
  };

  it.each([
    ["sm", 12, 4],
    ["md", 20, 12],
    ["lg", 32, 24],
  ] as const)(
    "starts the title where the content starts with padding %s",
    (padding, left, right) => {
      render(
        <Drawer
          title="Filters"
          padding={padding}
          placement="right"
          onClose={jest.fn()}
        >
          <Text>Panel</Text>
        </Drawer>,
      );
      expect(paddingAbove("Panel", "paddingLeft")).toBe(left);
      expect(paddingAbove("Filters", "paddingLeft")).toBe(left);
      // 8 dp less on the right: the close control's 44 dp target holds a 24 dp glyph
      expect(paddingAbove("Filters", "paddingRight")).toBe(right);
    },
  );

  it("keeps the header's own padding with no padding", () => {
    render(
      <Drawer title="Filters" placement="right" onClose={jest.fn()}>
        <Text>Panel</Text>
      </Drawer>,
    );
    expect(paddingAbove("Filters", "paddingLeft")).toBe(24);
    expect(paddingAbove("Filters", "paddingRight")).toBe(16);
  });
});
