import { render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { Stat } from "./stat.native";

describe("Stat (native)", () => {
  it("renders the label and the value in Text", () => {
    render(<Stat label="Revenue" value={42} />);
    expect(screen.getByText("Revenue").type).toBe("Text");
    expect(screen.getByText("42").type).toBe("Text");
  });

  it("renders a prefix and a suffix, whatever node they are", () => {
    render(
      <Stat label="Speed" value="9" prefix="$" suffix={<Text>ms</Text>} />,
    );
    expect(screen.getByText("$").type).toBe("Text");
    expect(screen.getByText("ms")).toBeTruthy();
  });

  it("renders a numeric 0 affix inside Text", () => {
    render(<Stat label="Speed" value="9" prefix={0} suffix={0} />);
    expect(screen.getAllByText("0")).toHaveLength(2);
    screen.getAllByText("0").forEach((node) => expect(node.type).toBe("Text"));
  });

  it("renders neither without them", () => {
    render(<Stat label="Speed" value="9" />);
    expect(screen.queryByText("$")).toBeNull();
  });
});
