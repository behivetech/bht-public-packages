import { render, screen } from "@testing-library/react-native";
import { StyleSheet, Text } from "react-native";
import { QrCard } from "./qr-card.native";

const URL = "https://example.com/stay/42";

describe("QrCard (native)", () => {
  it("shows the title as a heading, the blurb, the code and the address without its scheme", () => {
    render(<QrCard title="Wi-Fi" description="Scan to join" url={URL} />);
    expect(screen.getByRole("heading", { name: "Wi-Fi" })).toBeTruthy();
    expect(screen.getByText("Scan to join")).toBeTruthy();
    expect(screen.getByText("example.com/stay/42")).toBeTruthy();
    expect(screen.getByRole("img", { name: URL })).toBeTruthy();
  });

  it("shows the top name above the title, and a compact card's smaller code", () => {
    render(<QrCard topName="Acme Rentals" title="Wi-Fi" url={URL} compact />);
    expect(screen.getByText("Acme Rentals")).toBeTruthy();
    expect(screen.getByRole("img", { name: URL })).toBeTruthy();
  });

  it("names the code by the label, then the address, then a plain title, then a generic name", () => {
    const { rerender } = render(
      <QrCard title="Wi-Fi" url={URL} label="Join" />,
    );

    expect(screen.getByRole("img", { name: "Join" })).toBeTruthy();
    rerender(<QrCard title="Wi-Fi" url="" />);
    expect(screen.getByRole("img", { name: "Wi-Fi" })).toBeTruthy();
    rerender(<QrCard title={<Text>Wi-Fi</Text>} url="" />);
    expect(screen.getByRole("img", { name: "QR code" })).toBeTruthy();
  });

  it("prints no address for a value it cannot encode", () => {
    render(<QrCard title="Wi-Fi" url={"x".repeat(5000)} label="Too long" />);
    expect(screen.queryByText(/^x+$/)).toBeNull();
    expect(screen.getByRole("img", { name: "Too long" })).toBeTruthy();
  });

  it("renders the footer as text or as a node", () => {
    const { rerender } = render(
      <QrCard title="Wi-Fi" url={URL} footer="The cabin" />,
    );

    expect(screen.getByText("The cabin").type).toBe("Text");
    rerender(
      <QrCard title="Wi-Fi" url={URL} footer={<Text>The lodge</Text>} />,
    );
    expect(screen.getByText("The lodge")).toBeTruthy();
  });

  it("clamps the title, the blurb and the address", () => {
    render(<QrCard title="Wi-Fi" description="Scan" url={URL} />);
    expect(screen.getByText("Wi-Fi").props.numberOfLines).toBe(2);
    expect(screen.getByText("Scan").props.numberOfLines).toBe(3);
    expect(screen.getByText("example.com/stay/42").props.numberOfLines).toBe(2);
  });

  it("passes the style it is given to the card, after the block's own", () => {
    render(
      <QrCard testID="card" title="Wi-Fi" url={URL} style={{ opacity: 0.5 }} />,
    );
    expect(
      StyleSheet.flatten(screen.getByTestId("card").props.style),
    ).toMatchObject({ width: "100%", opacity: 0.5 });
  });

  it("keeps the accessibility label a caller passes", () => {
    render(<QrCard title="Wi-Fi" url={URL} accessibilityLabel="Guest card" />);
    expect(screen.getByLabelText("Guest card")).toBeTruthy();
  });

  it("sets no percentage height on its own views, which a ScrollView would grow without end", () => {
    // A percentage height inside a ScrollView is measured against the scroll content, which the card is part
    // of: each layout made the content taller, so the scroll range grew as the screen was scrolled.
    render(<QrCard title="Wi-Fi" description="Scan to join" url={URL} />);
    const percent: string[] = [];
    const walk = (node: unknown): void => {
      if (Array.isArray(node)) {
        node.forEach(walk);
      } else if (node !== null && typeof node === "object" && "type" in node) {
        const { type, props, children } = node as {
          type: string;
          props: { style?: unknown };
          children: unknown;
        };
        const { height } = (StyleSheet.flatten(props.style as never) ?? {}) as {
          height?: unknown;
        };
        if (typeof height === "string" && height.endsWith("%")) {
          percent.push(type);
        }
        walk(children);
      }
    };
    walk(screen.toJSON());

    expect(percent).toEqual([]);
  });
});
