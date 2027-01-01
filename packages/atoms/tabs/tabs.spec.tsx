import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Tab, TabList, TabPanel, Tabs } from "./index.js";

const renderTabs = (onValueChange?: (value: string) => void) =>
  render(
    <Tabs defaultValue="one" onValueChange={onValueChange}>
      <TabList aria-label="Sections">
        <Tab value="one">One</Tab>
        <Tab value="two">Two</Tab>
      </TabList>
      <TabPanel value="one">First panel</TabPanel>
      <TabPanel value="two">Second panel</TabPanel>
    </Tabs>,
  );

describe("Tabs", () => {
  it("shows the panel of the default tab", () => {
    renderTabs();
    expect(screen.getByText("First panel")).toBeTruthy();
    expect(screen.queryByText("Second panel")).toBeNull();
  });

  it("is a tab panel named by its tab", () => {
    renderTabs();
    const panel = screen.getByRole("tabpanel", { name: "One" });

    expect(panel.textContent).toBe("First panel");
    // one `role` attribute, the block's, with the value Radix gives
    expect(panel.getAttribute("role")).toBe("tabpanel");
    expect(panel.getAttribute("aria-labelledby")).toBe(
      screen.getByRole("tab", { name: "One" }).id,
    );
  });

  it("marks the selected tab with the selected modifier", () => {
    renderTabs();
    expect(screen.getByRole("tab", { name: "One" }).className).toContain(
      "--selected",
    );
    expect(screen.getByRole("tab", { name: "Two" }).className).not.toContain(
      "--selected",
    );
  });

  it("marks a disabled tab with the disabled modifier and does not select it", async () => {
    const onValueChange = vi.fn();

    render(
      <Tabs defaultValue="one" onValueChange={onValueChange}>
        <TabList aria-label="Sections">
          <Tab value="one">One</Tab>
          <Tab value="two" disabled>
            Two
          </Tab>
        </TabList>
        <TabPanel value="one">First panel</TabPanel>
        <TabPanel value="two">Second panel</TabPanel>
      </Tabs>,
    );
    const locked = screen.getByRole("tab", { name: "Two" });

    expect(locked.className).toContain("BHT__Tab--disabled");
    expect(screen.getByRole("tab", { name: "One" }).className).not.toContain(
      "BHT__Tab--disabled",
    );
    await userEvent.click(locked);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("shows another panel and reports the value when a tab is chosen", async () => {
    const onValueChange = vi.fn();

    renderTabs(onValueChange);
    await userEvent.click(screen.getByRole("tab", { name: "Two" }));
    expect(screen.getByText("Second panel")).toBeTruthy();
    expect(onValueChange).toHaveBeenCalledWith("two");
  });

  it("moves to the next tab with the right arrow key", async () => {
    renderTabs();
    screen.getByRole("tab", { name: "One" }).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(
      screen.getByRole("tab", { name: "Two" }).getAttribute("aria-selected"),
    ).toBe("true");
  });

  it("follows the value when controlled", () => {
    const { rerender } = render(
      <Tabs value="two">
        <TabList aria-label="Sections">
          <Tab value="one">One</Tab>
          <Tab value="two">Two</Tab>
        </TabList>
        <TabPanel value="one">First panel</TabPanel>
        <TabPanel value="two">Second panel</TabPanel>
      </Tabs>,
    );

    expect(screen.getByText("Second panel")).toBeTruthy();

    rerender(
      <Tabs value="one">
        <TabList aria-label="Sections">
          <Tab value="one">One</Tab>
          <Tab value="two">Two</Tab>
        </TabList>
        <TabPanel value="one">First panel</TabPanel>
        <TabPanel value="two">Second panel</TabPanel>
      </Tabs>,
    );
    expect(screen.getByText("First panel")).toBeTruthy();
  });

  it("keeps a force-mounted panel in the page, hidden, so its state survives a tab switch", async () => {
    render(
      <Tabs defaultValue="one">
        <TabList aria-label="Sections">
          <Tab value="one">One</Tab>
          <Tab value="two">Two</Tab>
        </TabList>
        <TabPanel value="one" forceMount>
          First panel
        </TabPanel>
        <TabPanel value="two" forceMount>
          Second panel
        </TabPanel>
      </Tabs>,
    );

    expect(screen.getByText("Second panel").hasAttribute("hidden")).toBe(true);
    await userEvent.click(screen.getByRole("tab", { name: "Two" }));
    expect(screen.getByText("First panel").hasAttribute("hidden")).toBe(true);
    expect(screen.getByText("Second panel").hasAttribute("hidden")).toBe(false);
  });
});
