import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Dimensions, StyleSheet, Text } from "react-native";
import { SiteHeader, type SiteHeaderLink } from "./site-header.native";

const LINKS: SiteHeaderLink[] = [
  { href: "/stay", label: "Stay", current: true },
  { href: "/events", label: "Events" },
];

const windowOf = (width: number) =>
  jest
    .spyOn(Dimensions, "get")
    .mockReturnValue({ width, height: 800, scale: 2, fontScale: 1 });

const renderHeader = (props = {}) =>
  render(
    <SiteHeader
      brand="The BEhive"
      links={LINKS}
      menuLabel="Main menu"
      {...props}
    />,
  );

/** The host elements that carry `role`: a `View` that is not `accessible` is invisible to role queries. */
const byRole = (role: string) =>
  screen
    .UNSAFE_getAllByProps({ role })
    .filter((node) => typeof node.type === "string");
const queryByRole = (role: string) =>
  screen
    .UNSAFE_queryAllByProps({ role })
    .filter((node) => typeof node.type === "string");

describe("SiteHeader (native)", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("on a wide window", () => {
    beforeEach(() => {
      windowOf(1280);
    });

    it("draws the links in the bar, with no menu button", () => {
      renderHeader();

      expect(byRole("navigation")[0]).toBeTruthy();
      expect(screen.getByRole("link", { name: "Stay" })).toBeTruthy();
      expect(screen.queryByRole("button", { name: "Main menu" })).toBeNull();
    });

    it("announces the current link as selected", () => {
      renderHeader();

      expect(
        screen.getByRole("link", { name: "Stay", selected: true }),
      ).toBeTruthy();
      expect(
        screen.getByRole("link", { name: "Events", selected: false }),
      ).toBeTruthy();
    });

    it("reports a pressed link to onLinkPress", () => {
      const onLinkPress = jest.fn();

      renderHeader({ onLinkPress });
      fireEvent.press(screen.getByRole("link", { name: "Events" }));

      expect(onLinkPress).toHaveBeenCalledWith(LINKS[1]);
    });
  });

  describe("on a narrow window", () => {
    beforeEach(() => {
      windowOf(390);
    });

    it("draws a menu button instead of the links", () => {
      renderHeader();

      expect(
        screen.getByRole("button", { name: "Main menu", expanded: false }),
      ).toBeTruthy();
      expect(screen.queryByRole("link", { name: "Stay" })).toBeNull();
    });

    it("keeps a long brand on one line that gives way to the menu button", () => {
      render(
        <SiteHeader
          brand="The BEhive lake house retreat and event center"
          links={LINKS}
          menuLabel="Main menu"
        />,
      );
      const brand = screen.getByText(
        "The BEhive lake house retreat and event center",
      );

      // one line, cut with an ellipsis, and allowed to shrink: the menu button keeps its place in the bar
      expect(brand.props.numberOfLines).toBe(1);
      expect(StyleSheet.flatten(brand.props.style)).toMatchObject({
        flexShrink: 1,
        minWidth: 0,
      });
      expect(screen.getByRole("button", { name: "Main menu" })).toBeTruthy();
    });

    it("opens the links in a drawer, and closes it when one is pressed", () => {
      const onLinkPress = jest.fn();

      renderHeader({ onLinkPress });
      fireEvent.press(screen.getByRole("button", { name: "Main menu" }));
      expect(byRole("dialog")).toHaveLength(1);
      expect(
        screen.getByRole("button", { name: "Main menu", expanded: true }),
      ).toBeTruthy();

      fireEvent.press(screen.getByRole("link", { name: "Events" }));
      expect(onLinkPress).toHaveBeenCalledWith(LINKS[1]);
      expect(queryByRole("dialog")).toHaveLength(0);
    });

    it("does not reopen the menu when the window turns wide and back", () => {
      jest.restoreAllMocks();
      const resize = (width: number) =>
        act(() =>
          Dimensions.set({
            window: { width, height: 800, scale: 2, fontScale: 1 },
          }),
        );

      resize(390);
      renderHeader();
      fireEvent.press(screen.getByRole("button", { name: "Main menu" }));
      expect(byRole("dialog")).toHaveLength(1);
      resize(1280);
      resize(390);

      expect(queryByRole("dialog")).toHaveLength(0);
    });

    it("closes the drawer with its close button", () => {
      renderHeader();
      fireEvent.press(screen.getByRole("button", { name: "Main menu" }));
      fireEvent.press(screen.getByRole("button", { name: "Close" }));

      expect(queryByRole("dialog")).toHaveLength(0);
    });
  });

  it("draws a string brand in a Text and an element brand as it is, with the actions", () => {
    windowOf(1280);
    const { unmount } = renderHeader({ actions: "Book now" });
    expect(screen.getByText("The BEhive")).toBeTruthy();
    expect(screen.getByText("Book now")).toBeTruthy();
    unmount();
    renderHeader({
      brand: <Text>Logo</Text>,
      actions: <Text>Action</Text>,
    });
    expect(screen.getByText("Logo")).toBeTruthy();
    expect(screen.getByText("Action")).toBeTruthy();
  });

  it("is a banner", () => {
    windowOf(1280);
    renderHeader();

    expect(byRole("banner")[0]).toBeTruthy();
  });
});
