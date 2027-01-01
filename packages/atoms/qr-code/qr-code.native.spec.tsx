import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { QR_CODE_MIN_SIZE, QrCode } from "./qr-code.native";
import { layoutQr } from "./qr-layout";

const types = (testID: string) =>
  screen
    .getByTestId(testID)
    .findAll(() => true, { deep: true })
    .map((node) => String(node.type));

describe("QrCode (native)", () => {
  it("is an image named by its label", () => {
    render(<QrCode value="https://example.com/a" label="Open example.com" />);
    expect(screen.getByRole("img", { name: "Open example.com" })).toBeTruthy();
  });

  it("draws a white plate and one path of modules", () => {
    render(<QrCode testID="qr" value="https://example.com/a" label="Code" />);
    expect(types("qr")).toEqual(
      expect.arrayContaining(["RNSVGRect", "RNSVGPath"]),
    );
  });

  it("draws the same grid as the web renderer", () => {
    const { geometry, side } = layoutQr("https://example.com/a", 10, "M", 4);

    render(<QrCode testID="qr" value="https://example.com/a" label="Code" />);
    const path = screen
      .getByTestId("qr")
      .findAll((node) => String(node.type) === "RNSVGPath", { deep: true })[0];

    expect(path?.props.d).toBe(geometry?.path);
    expect(side).toBe((geometry?.moduleCount ?? 0) + 8);
  });

  it("is 16 dp a rem and never smaller than the minimum", () => {
    render(
      <>
        <QrCode testID="big" value="x" label="Big" size={12} />
        <QrCode testID="small" value="x" label="Small" size={2} />
      </>,
    );
    const style = (id: string) =>
      StyleSheet.flatten(screen.getByTestId(id).props.style);

    expect(style("big")).toMatchObject({ width: 192, height: 192 });
    expect(style("small")).toMatchObject({
      width: QR_CODE_MIN_SIZE * 16,
      height: QR_CODE_MIN_SIZE * 16,
    });
  });

  it("draws the dashed invalid box, still labelled, for a value that cannot be encoded", () => {
    render(
      <QrCode
        testID="qr"
        value={"x".repeat(8000)}
        label="Too long to encode"
      />,
    );
    const rects = screen
      .getByTestId("qr")
      .findAll((node) => String(node.type) === "RNSVGRect", { deep: true });

    expect(rects).toHaveLength(1);
    expect(rects[0]?.props.strokeDasharray).toBeDefined();
    expect(
      screen.getByRole("img", { name: "Too long to encode" }),
    ).toBeTruthy();
  });
});
