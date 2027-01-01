import { render } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { Stat } from "./stat.js";

describe("Stat", () => {
  it("renders label and value", () => {
    const { getByText } = render(<Stat label="Total Pages" value={42} />);
    expect(getByText("Total Pages")).toBeTruthy();
    expect(getByText("42")).toBeTruthy();
  });

  it("renders prefix when provided", () => {
    const { getByText } = render(
      <Stat label="Revenue" value={1200} prefix="$" />,
    );
    expect(getByText("$")).toBeTruthy();
  });

  it("renders suffix when provided", () => {
    const { getByText } = render(
      <Stat label="Uptime" value={99.9} suffix="%" />,
    );
    expect(getByText("%")).toBeTruthy();
  });

  it("omits prefix and suffix wrappers when not provided", () => {
    const { container } = render(<Stat label="Count" value={5} />);
    expect(container.querySelector(".Stat__prefix")).toBeNull();
    expect(container.querySelector(".Stat__suffix")).toBeNull();
  });
});
