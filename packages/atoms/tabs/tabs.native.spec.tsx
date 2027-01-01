import { BlockSchemeProvider } from "@behivetech/blocks.core/native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { type ReactNode } from "react";
import { StyleSheet, Text, type TextStyle } from "react-native";
import { Tab, TabList, TabPanel, Tabs } from "./index";

const renderTabs = (onValueChange?: (value: string) => void) =>
  render(
    <Tabs defaultValue="one" onValueChange={onValueChange}>
      <TabList accessibilityLabel="Sections">
        <Tab value="one">One</Tab>
        <Tab value="two">Two</Tab>
      </TabList>
      <TabPanel value="one">
        <Text>First panel</Text>
      </TabPanel>
      <TabPanel value="two">
        <Text>Second panel</Text>
      </TabPanel>
    </Tabs>,
  );

describe("Tabs (native)", () => {
  it("shows the panel of the default tab", () => {
    renderTabs();
    expect(screen.getByText("First panel")).toBeTruthy();
    expect(screen.queryByText("Second panel")).toBeNull();
  });

  it("is a tab list of tabs that say which one is selected", () => {
    renderTabs();
    expect(screen.getByLabelText("Sections").props.role).toBe("tablist");
    expect(
      screen.getByRole("tab", { name: "One" }).props.accessibilityState,
    ).toMatchObject({ selected: true });
    expect(
      screen.getByRole("tab", { name: "Two" }).props.accessibilityState,
    ).toMatchObject({ selected: false });
  });

  it("dims a disabled tab, says so, and does not select it", () => {
    const onValueChange = jest.fn();

    render(
      <Tabs defaultValue="one" onValueChange={onValueChange}>
        <TabList accessibilityLabel="Sections">
          <Tab value="one">One</Tab>
          <Tab value="two" disabled>
            Two
          </Tab>
        </TabList>
      </Tabs>,
    );
    const locked = screen.getByRole("tab", { name: "Two" });

    expect((StyleSheet.flatten(locked.props.style) as TextStyle).opacity).toBe(
      0.45,
    );
    expect(locked.props.accessibilityState).toMatchObject({ disabled: true });
    expect(
      (
        StyleSheet.flatten(
          screen.getByRole("tab", { name: "One" }).props.style,
        ) as TextStyle
      ).opacity,
    ).toBeUndefined();
    fireEvent.press(locked);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("keeps each label on one line in a list that scrolls sideways", () => {
    renderTabs();
    const list = screen.getByLabelText("Sections");

    expect(list.props.horizontal).toBe(true);
    expect(screen.getByText("One").props.numberOfLines).toBe(1);
    expect(screen.getByText("Two").props.numberOfLines).toBe(1);
    // the scroll's content is at least as wide as the list, so a few tabs fill the row
    expect(
      StyleSheet.flatten(list.props.contentContainerStyle as TextStyle),
    ).toMatchObject({ flexGrow: 1 });
  });

  it("gives every tab the same share of the list's width once it is laid out, and calls your onLayout", () => {
    const onLayout = jest.fn();

    render(
      <Tabs defaultValue="one">
        <TabList accessibilityLabel="Sections" onLayout={onLayout}>
          <Tab value="one">One</Tab>
          <Tab value="two">A much longer label</Tab>
          <Tab value="three">Three</Tab>
        </TabList>
      </Tabs>,
    );
    const widthOf = (name: string) =>
      (
        StyleSheet.flatten(
          screen.getByRole("tab", { name }).props.style,
        ) as TextStyle
      ).minWidth;

    expect(widthOf("One")).toBeUndefined();
    fireEvent(screen.getByLabelText("Sections"), "layout", {
      nativeEvent: { layout: { width: 400, height: 48, x: 0, y: 0 } },
    });
    expect(widthOf("One")).toBe(133);
    expect(widthOf("A much longer label")).toBe(133);
    expect(widthOf("Three")).toBe(133);
    expect(onLayout).toHaveBeenCalledTimes(1);
  });

  it("shows another panel and reports the value when a tab is pressed", () => {
    const onValueChange = jest.fn();

    renderTabs(onValueChange);
    fireEvent.press(screen.getByRole("tab", { name: "Two" }));
    expect(screen.getByText("Second panel")).toBeTruthy();
    expect(screen.queryByText("First panel")).toBeNull();
    expect(onValueChange).toHaveBeenCalledWith("two");
    expect(
      screen.getByRole("tab", { name: "Two" }).props.accessibilityState,
    ).toMatchObject({ selected: true });
  });

  it("follows the value when controlled", () => {
    const { rerender } = render(
      <Tabs value="two">
        <TabList>
          <Tab value="one">One</Tab>
          <Tab value="two">Two</Tab>
        </TabList>
        <TabPanel value="one">
          <Text>First panel</Text>
        </TabPanel>
        <TabPanel value="two">
          <Text>Second panel</Text>
        </TabPanel>
      </Tabs>,
    );

    expect(screen.getByText("Second panel")).toBeTruthy();
    rerender(
      <Tabs value="one">
        <TabList>
          <Tab value="one">One</Tab>
          <Tab value="two">Two</Tab>
        </TabList>
        <TabPanel value="one">
          <Text>First panel</Text>
        </TabPanel>
        <TabPanel value="two">
          <Text>Second panel</Text>
        </TabPanel>
      </Tabs>,
    );
    expect(screen.getByText("First panel")).toBeTruthy();
  });

  it("marks the panel that is shown as a tab panel, named by its tab", () => {
    renderTabs();
    const [panel] = screen.UNSAFE_getAllByProps({ role: "tabpanel" });
    const one = screen.getByRole("tab", { name: "One" });
    const two = screen.getByRole("tab", { name: "Two" });

    expect(one.props.nativeID).toEqual(expect.any(String));
    expect(panel.props.accessibilityLabelledBy).toBe(one.props.nativeID);
    expect(two.props.nativeID).not.toBe(one.props.nativeID);
    fireEvent.press(two);
    expect(
      screen.UNSAFE_getAllByProps({ role: "tabpanel" })[0].props
        .accessibilityLabelledBy,
    ).toBe(two.props.nativeID);
  });

  it("names the panels of two sets of tabs apart, when their tabs share a value", () => {
    render(
      <>
        <Tabs defaultValue="one">
          <TabList>
            <Tab value="one">First set</Tab>
          </TabList>
          <TabPanel value="one" testID="first" />
        </Tabs>
        <Tabs defaultValue="one">
          <TabList>
            <Tab value="one">Second set</Tab>
          </TabList>
          <TabPanel value="one" testID="second" />
        </Tabs>
      </>,
    );
    const first = screen.getByTestId("first").props.accessibilityLabelledBy;
    const second = screen.getByTestId("second").props.accessibilityLabelledBy;

    expect(first).toBe(
      screen.getByRole("tab", { name: "First set" }).props.nativeID,
    );
    expect(second).toBe(
      screen.getByRole("tab", { name: "Second set" }).props.nativeID,
    );
    expect(first).not.toBe(second);
  });

  it("is found by the text of its tab, which is its name where a screen reader follows the reference", () => {
    renderTabs();
    expect(screen.getByLabelText("One").props.role).toBe("tabpanel");
  });

  it("keeps an accessibilityLabel on the panel, which is its name on iOS", () => {
    render(
      <Tabs defaultValue="one">
        <TabList>
          <Tab value="one">One</Tab>
        </TabList>
        <TabPanel value="one" testID="panel" accessibilityLabel="Overview" />
      </Tabs>,
    );
    expect(screen.getByTestId("panel").props).toMatchObject({
      role: "tabpanel",
      accessibilityLabel: "Overview",
    });
  });

  it("keeps a nativeID of your own on a tab", () => {
    render(
      <Tabs defaultValue="one">
        <TabList>
          <Tab value="one" nativeID="mine">
            One
          </Tab>
        </TabList>
      </Tabs>,
    );
    expect(screen.getByRole("tab", { name: "One" }).props.nativeID).toBe(
      "mine",
    );
  });

  it("keeps a force-mounted panel mounted, hidden from assistive technology, so its state survives a tab switch", () => {
    render(
      <Tabs defaultValue="one">
        <TabList>
          <Tab value="one">One</Tab>
          <Tab value="two">Two</Tab>
        </TabList>
        <TabPanel value="one" forceMount>
          <Text>First panel</Text>
        </TabPanel>
        <TabPanel value="two" forceMount>
          <Text>Second panel</Text>
        </TabPanel>
      </Tabs>,
    );
    const hidden = screen.getByText("Second panel", {
      includeHiddenElements: true,
    });

    expect(hidden).toBeTruthy();
    expect(screen.queryByText("Second panel")).toBeNull();
    fireEvent.press(screen.getByRole("tab", { name: "Two" }));
    expect(screen.getByText("Second panel")).toBeTruthy();
    expect(screen.queryByText("First panel")).toBeNull();
    expect(
      screen.getByText("First panel", { includeHiddenElements: true }),
    ).toBeTruthy();
  });
});

describe("Tabs (native): a controlled Tabs", () => {
  const tabsWith = (
    value: string | undefined,
    onValueChange: (value: string) => void,
  ) => (
    <Tabs value={value} defaultValue="one" onValueChange={onValueChange}>
      <TabList>
        <Tab value="one">One</Tab>
        <Tab value="two">Two</Tab>
      </TabList>
      <TabPanel value="one">
        <Text>First panel</Text>
      </TabPanel>
      <TabPanel value="two">
        <Text>Second panel</Text>
      </TabPanel>
    </Tabs>
  );

  it("reports a pressed tab and keeps showing the value it is given, with no state of its own", () => {
    const onValueChange = jest.fn();
    const { rerender } = render(tabsWith("one", onValueChange));

    fireEvent.press(screen.getByRole("tab", { name: "Two" }));
    expect(onValueChange).toHaveBeenCalledWith("two");
    // the owner did not change the value: the first panel stays
    expect(screen.getByText("First panel")).toBeTruthy();
    // handed back to the component, it is where it started, not on the tab pressed while it was controlled
    rerender(tabsWith(undefined, onValueChange));
    expect(screen.getByText("First panel")).toBeTruthy();
    expect(screen.queryByText("Second panel")).toBeNull();
  });
});

describe("Tab (native)", () => {
  it("passes the consumer's handlers and hit area on, after the block's own", () => {
    const onPressIn = jest.fn();

    render(
      <Tabs defaultValue="one">
        <TabList>
          <Tab value="one" onPressIn={onPressIn} hitSlop={6}>
            One
          </Tab>
        </TabList>
      </Tabs>,
    );
    const tab = screen.getByRole("tab", { name: "One" });

    fireEvent(tab, "pressIn");
    expect(onPressIn).toHaveBeenCalledTimes(1);
    // the block's own handler ran too: the tab dims while it is pressed
    expect(
      StyleSheet.flatten(screen.getByRole("tab", { name: "One" }).props.style)
        .opacity,
    ).toBe(0.88);
    expect(tab.props.hitSlop).toBe(6);
  });
});

describe("TabPanel (native): text given straight to the panel", () => {
  const panel = (scheme: "light" | "dark", children: ReactNode) => (
    <BlockSchemeProvider scheme={scheme}>
      <Tabs defaultValue="one">
        <TabPanel value="one">{children}</TabPanel>
      </Tabs>
    </BlockSchemeProvider>
  );
  const styleOf = (text: string) =>
    StyleSheet.flatten(screen.getByText(text).props.style) as TextStyle;

  it("is drawn in the on-surface color of the scheme and the body type", () => {
    const colors = (["light", "dark"] as const).map((scheme) => {
      const { unmount } = render(panel(scheme, "Panel text"));
      const style = styleOf("Panel text");

      expect(style).toMatchObject({ fontSize: 16, lineHeight: 24 });
      unmount();

      return style.color;
    });

    expect(colors).toEqual(["#1b1b1b", "#e2e2e2"]);
  });
});
