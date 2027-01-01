import { fireEvent, render, screen } from "@testing-library/react";
import { Avatar, getInitials } from "./avatar.js";

describe("getInitials", () => {
  it("takes the first letters of the first two words", () => {
    expect(getInitials("camp greenwood summer")).toBe("CG");
  });

  it("handles one word and blank names", () => {
    expect(getInitials("Acme")).toBe("A");
    expect(getInitials("   ")).toBe("");
  });
});

describe("Avatar", () => {
  it("shows the initials of the name", () => {
    render(<Avatar name="Ada Lovelace" />);
    expect(screen.getByText("AL")).toBeTruthy();
  });

  it("is hidden from assistive technology without alt", () => {
    const { container } = render(<Avatar name="Ada Lovelace" />);
    expect(container.firstElementChild?.getAttribute("aria-hidden")).toBe(
      "true",
    );
  });

  it("is an image with an accessible name when alt is given", () => {
    render(<Avatar name="Ada Lovelace" alt="Ada Lovelace" />);
    expect(screen.getByRole("img", { name: "Ada Lovelace" })).toBeTruthy();
  });

  it("shows the picture when src is given", () => {
    const { container } = render(<Avatar name="Ada" src="/ada.png" />);
    expect(container.querySelector("img")?.getAttribute("src")).toBe(
      "/ada.png",
    );
  });

  it("falls back to the initials when the picture fails to load", () => {
    const { container } = render(<Avatar name="Ada Lovelace" src="/bad.png" />);
    fireEvent.error(container.querySelector("img") as HTMLImageElement);
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText("AL")).toBeTruthy();
  });

  it("shows the fallback when there is no name and no picture", () => {
    render(<Avatar fallback="?" />);
    expect(screen.getByText("?")).toBeTruthy();
  });

  it("applies the size and shape modifiers and the additional className", () => {
    const { container } = render(
      <Avatar name="Ada" size="lg" shape="square" className="custom" />,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain("lg");
    expect(root.className).toContain("square");
    expect(root.className).toContain("custom");
  });
});
