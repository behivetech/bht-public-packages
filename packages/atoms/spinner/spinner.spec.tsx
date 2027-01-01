import React from "react";
import { render, screen } from "@testing-library/react";
import { Spinner } from "./spinner";

describe("Spinner", () => {
  it("renders with default aria label", () => {
    render(<Spinner />);
    expect(screen.getByRole("status")).toBeTruthy();
    expect(screen.getByLabelText("Loading...")).toBeTruthy();
  });

  it("renders with custom aria label", () => {
    render(<Spinner label="Saving changes" />);
    expect(screen.getByLabelText("Saving changes")).toBeTruthy();
  });

  it("applies size modifier class", () => {
    const { container } = render(<Spinner size="lg" />);
    expect(container.firstChild?.className).toMatch(/Spinner--lg/);
  });
});
