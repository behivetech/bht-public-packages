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
import { Modal } from "./modal.native";

const animation = () =>
  screen.UNSAFE_getByType(NativeModal).props.animationType;
const open = () =>
  render(
    <Modal title="Settings" onClose={jest.fn()}>
      <Text>Body</Text>
    </Modal>,
  );

// The device's reduced-motion answer is kept for the life of the module, so these tests come first and follow
// one another: the first is the only one that sees the setting unknown.
describe("Modal (native): motion", () => {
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

  it("is presented with a fade on the first render once the device has said it allows motion", () => {
    act(() => change(false));
    open();
    expect(animation()).toBe("fade");
  });
});

describe("Modal (native)", () => {
  it("is a modal dialog named by its title", () => {
    render(
      <Modal title="Settings" onClose={jest.fn()}>
        <Text>Body</Text>
      </Modal>,
    );
    const dialog = screen.getByLabelText("Settings");

    expect(dialog.props.role).toBe("dialog");
    expect(dialog.props.accessibilityViewIsModal).toBe(true);
    expect(screen.getByText("Body")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Settings" })).toBeTruthy();
  });

  it("is named by the accessibilityLabel it is given, before its title", () => {
    render(
      <Modal
        title="Settings"
        accessibilityLabel="Edit profile"
        onClose={jest.fn()}
      >
        <Text>Body</Text>
      </Modal>,
    );
    expect(screen.getByLabelText("Edit profile").props.role).toBe("dialog");
    expect(screen.queryByLabelText("Settings")).toBeNull();
  });

  it("names a dialog with no title Dialog, or by the label it is given", () => {
    const { unmount } = render(
      <Modal onClose={jest.fn()}>
        <Text>Body</Text>
      </Modal>,
    );

    expect(screen.getByLabelText("Dialog").props.role).toBe("dialog");
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
    unmount();
    render(
      <Modal accessibilityLabel="Photo" onClose={jest.fn()}>
        <Text>Body</Text>
      </Modal>,
    );
    expect(screen.getByLabelText("Photo").props.role).toBe("dialog");
  });

  it("names a dialog whose title is a node by reference, and by the label it is given", () => {
    const { unmount } = render(
      <Modal title={<Text>Settings</Text>} onClose={jest.fn()}>
        <Text>Body</Text>
      </Modal>,
    );
    const dialog = screen.UNSAFE_getAllByProps({ role: "dialog" })[0];

    expect(dialog.props.accessibilityLabelledBy).toBeTruthy();
    expect(dialog.props.accessibilityLabel).toBeUndefined();
    unmount();
    render(
      <Modal
        title={<Text>Settings</Text>}
        accessibilityLabel="Edit profile"
        onClose={jest.fn()}
      >
        <Text>Body</Text>
      </Modal>,
    );
    expect(screen.getByLabelText("Edit profile").props.role).toBe("dialog");
  });

  it("closes from the close button, with the label it is given", () => {
    const onClose = jest.fn();

    render(
      <Modal title="Settings" closeLabel="Fermer" onClose={onClose}>
        <Text>Body</Text>
      </Modal>,
    );
    fireEvent.press(screen.getByRole("button", { name: "Fermer" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes from a press on the backdrop", () => {
    const onClose = jest.fn();

    render(
      <Modal title="Settings" onClose={onClose}>
        <Text>Body</Text>
      </Modal>,
    );
    // the backdrop is hidden from assistive technology, so only the tree finds it
    fireEvent.press(
      screen.UNSAFE_getAllByProps({ importantForAccessibility: "no" })[0],
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes from the Android back button", () => {
    const onClose = jest.fn();

    render(
      <Modal title="Settings" onClose={onClose}>
        <Text>Body</Text>
      </Modal>,
    );
    screen.UNSAFE_getByType(NativeModal).props.onRequestClose();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("keeps the footer below the content", () => {
    render(
      <Modal title="Settings" onClose={jest.fn()} footer={<Text>Save</Text>}>
        <Text>Body</Text>
      </Modal>,
    );
    expect(screen.getByText("Save")).toBeTruthy();
  });

  it("always has a close button when it is fullscreen, with or without a title, and its title is not a heading", () => {
    const onClose = jest.fn();

    render(
      <Modal size="fullscreen" onClose={onClose}>
        <Text>Photo</Text>
      </Modal>,
    );
    fireEvent.press(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Photo")).toBeTruthy();
  });

  it("does not make a fullscreen title a heading", () => {
    render(
      <Modal size="fullscreen" title="Gallery" onClose={jest.fn()}>
        <Text>Photo</Text>
      </Modal>,
    );
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.getByText("Gallery")).toBeTruthy();
  });

  it("takes a padding it is given on the layer the panel sits in", () => {
    render(
      <Modal title="Settings" onClose={jest.fn()} style={{ paddingTop: 47 }}>
        <Text>Body</Text>
      </Modal>,
    );
    expect(
      StyleSheet.flatten(screen.getByLabelText("Settings").props.style),
    ).toMatchObject({ paddingTop: 47 });
  });
});

describe("Modal (native): names and role for translation and confirmation", () => {
  it("names a dialog with no title by dialogLabel", () => {
    render(
      <Modal dialogLabel="Dialogfeld" onClose={jest.fn()}>
        <Text>Body</Text>
      </Modal>,
    );
    expect(screen.getByLabelText("Dialogfeld").props.role).toBe("dialog");
    expect(screen.queryByLabelText("Dialog")).toBeNull();
  });

  it("is an alertdialog when it is given that role, and a dialog otherwise", () => {
    render(
      <Modal title="Delete this page?" role="alertdialog" onClose={jest.fn()}>
        <Text>Body</Text>
      </Modal>,
    );
    expect(screen.getByLabelText("Delete this page?").props.role).toBe(
      "alertdialog",
    );
  });
});

describe("Modal (native): text given straight to the dialog", () => {
  const colorOf = (text: string) =>
    (StyleSheet.flatten(screen.getByText(text).props.style) as TextStyle).color;

  it("draws content, a footer and an icon given as text in the on-surface color of the scheme", () => {
    const colors = (["light", "dark"] as const).map((scheme) => {
      const { unmount } = render(
        <BlockSchemeProvider scheme={scheme}>
          <Modal title="Settings" icon="⚙" footer="Saved" onClose={jest.fn()}>
            Body text
          </Modal>
        </BlockSchemeProvider>,
      );
      const body = colorOf("Body text");

      expect(colorOf("Saved")).toBe(body);
      expect(colorOf("⚙")).toBe(body);
      // the color the dialog's own title is drawn in
      expect(colorOf("Settings")).toBe(body);
      expect(
        StyleSheet.flatten(screen.getByText("Body text").props.style),
      ).toMatchObject({ fontSize: 16, lineHeight: 24 });
      unmount();

      return body;
    });

    expect(colors).toEqual(["#1b1b1b", "#e2e2e2"]);
  });

  it("draws the text content of a fullscreen modal too", () => {
    render(
      <Modal size="fullscreen" onClose={jest.fn()}>
        {"Photo "}
        {3}
      </Modal>,
    );
    expect(colorOf("Photo 3")).toBe("#1b1b1b");
  });
});

describe("Modal (native): the header lines up with padded content", () => {
  /** The flat style of the first ancestor of `text` that sets `key`. */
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
        <Modal title="Settings" padding={padding} onClose={jest.fn()}>
          <Text>Body</Text>
        </Modal>,
      );
      expect(paddingAbove("Body", "paddingLeft")).toBe(left);
      expect(paddingAbove("Settings", "paddingLeft")).toBe(left);
      // 8 dp less on the right: the close control's 44 dp target holds a 24 dp glyph
      expect(paddingAbove("Settings", "paddingRight")).toBe(right);
    },
  );

  it("keeps the top bar's own padding with no padding, and when it is fullscreen", () => {
    const { unmount } = render(
      <Modal title="Settings" onClose={jest.fn()}>
        <Text>Body</Text>
      </Modal>,
    );

    expect(paddingAbove("Settings", "paddingLeft")).toBe(24);
    expect(paddingAbove("Settings", "paddingRight")).toBe(16);
    unmount();
    render(
      <Modal size="fullscreen" title="Gallery" padding="lg" onClose={jest.fn()}>
        <Text>Photo</Text>
      </Modal>,
    );
    expect(paddingAbove("Gallery", "paddingLeft")).toBe(24);
    expect(paddingAbove("Gallery", "paddingRight")).toBe(16);
  });
});
