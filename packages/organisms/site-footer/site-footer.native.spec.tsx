import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet, Text } from "react-native";
import { SiteFooter, type SiteFooterGroup } from "./site-footer.native";

const GROUPS: SiteFooterGroup[] = [
  {
    title: "Visit",
    links: [
      { label: "Stay", href: "/stay" },
      { label: "Events", href: "/events" },
    ],
  },
  { title: "Empty", links: [] },
];

// `color.primary` in the light scheme, which the tests render in.
const PRIMARY_LIGHT = "#64558f";

describe("SiteFooter (native)", () => {
  it("draws each group with a heading and its links", () => {
    render(<SiteFooter groups={GROUPS} />);

    expect(screen.getByRole("heading", { name: "Visit" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Stay" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Events" })).toBeTruthy();
  });

  it("lines the text of its links up under the heading: the list takes back the links' inline padding", () => {
    render(<SiteFooter groups={GROUPS} />);
    const list = StyleSheet.flatten(
      screen.UNSAFE_getAllByProps({ role: "list" })[0]?.props.style,
    );
    const link = StyleSheet.flatten(
      screen.getByRole("link", { name: "Stay" }).props.style,
    );

    expect(link.paddingLeft).toBeGreaterThan(0);
    expect(list).toMatchObject({
      marginLeft: -link.paddingLeft,
      marginRight: -link.paddingRight,
    });
  });

  it("draws its links in the link color and its group title in the label color", () => {
    render(<SiteFooter groups={GROUPS} />);
    const linkText = StyleSheet.flatten(screen.getByText("Stay").props.style);
    const headingText = StyleSheet.flatten(
      screen.getByRole("heading", { name: "Visit" }).props.style,
    );

    expect(linkText.color).toBe(PRIMARY_LIGHT);
    expect(headingText.color).not.toBe(linkText.color);
  });

  it("draws no heading for a group without links", () => {
    render(<SiteFooter groups={GROUPS} />);

    expect(screen.queryByRole("heading", { name: "Empty" })).toBeNull();
  });

  it("reports a pressed link to onLinkPress", () => {
    const onLinkPress = jest.fn();

    render(<SiteFooter groups={GROUPS} onLinkPress={onLinkPress} />);
    fireEvent.press(screen.getByRole("link", { name: "Events" }));

    expect(onLinkPress).toHaveBeenCalledWith({
      label: "Events",
      href: "/events",
    });
  });

  it("draws the brand, the free content and the legal line when they are text", () => {
    render(
      <SiteFooter brand="The BEhive" legal="© 2026 BEhive Tech">
        {"Reach us any time"}
      </SiteFooter>,
    );

    expect(screen.getByText("The BEhive")).toBeTruthy();
    expect(screen.getByText("Reach us any time")).toBeTruthy();
    expect(screen.getByText("© 2026 BEhive Tech")).toBeTruthy();
  });

  it("draws text in a fragment or an array in a Text, and elements as they are", () => {
    render(
      <SiteFooter brand={<>Hive {"Tech"}</>} legal={["Rights ", "reserved"]}>
        <Text>Contact</Text>
      </SiteFooter>,
    );

    expect(screen.getByText("Hive Tech")).toBeTruthy();
    expect(screen.getByText("Rights reserved")).toBeTruthy();
    expect(screen.getByText("Contact")).toBeTruthy();
  });

  it("draws nothing for the lead or the legal row when they are empty", () => {
    render(<SiteFooter groups={GROUPS} />);

    expect(screen.queryByText("The BEhive")).toBeNull();
  });

  it("is a content info landmark", () => {
    render(<SiteFooter />);

    expect(
      screen.UNSAFE_getAllByProps({ role: "contentinfo" })[0],
    ).toBeTruthy();
  });
});
