import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { SidebarLayout } from "./sidebar-layout.js";

describe("SidebarLayout", () => {
  it("renders children", () => {
    render(
      <SidebarLayout sidebar={<nav>Nav</nav>} topbar={<header>Topbar</header>}>
        Hello
      </SidebarLayout>,
    );
    expect(screen.getByText("Hello")).toBeTruthy();
  });

  it("renders the sidebar and topbar content", () => {
    render(
      <SidebarLayout sidebar={<nav>Nav</nav>} topbar={<header>Topbar</header>}>
        Content
      </SidebarLayout>,
    );
    expect(screen.getByText("Nav")).toBeTruthy();
    expect(screen.getByText("Topbar")).toBeTruthy();
  });

  it("puts the topbar on top, then the sidebar, then the content, full width, on a phone (390 px)", () => {
    const stylesheet = readFileSync(
      join(import.meta.dirname, "sidebar-layout.block.css"),
      "utf8",
    ).replace(/\s+/g, " ");
    const phone = stylesheet.slice(
      stylesheet.indexOf("@media (max-width: 40rem)"),
    );

    expect(phone).toContain("grid-template-columns: minmax(0, 1fr);");
    expect(phone).toContain(
      'grid-template-areas: "topbar" "sidebar" "content";',
    );
    expect(phone).not.toContain('"sidebar" "topbar"');
  });

  it("has the topbar first in the source, so the tab order is the phone's visual order", () => {
    render(
      <SidebarLayout sidebar={<nav>Nav</nav>} topbar={<header>Topbar</header>}>
        Content
      </SidebarLayout>,
    );
    const position = (text: string) =>
      screen
        .getByText(text)
        .compareDocumentPosition(screen.getByText("Content"));

    expect(position("Topbar") & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(
      screen
        .getByText("Topbar")
        .compareDocumentPosition(screen.getByText("Nav")) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("applies additional className", () => {
    const { container } = render(
      <SidebarLayout className="custom" sidebar={<nav />} topbar={<header />}>
        Content
      </SidebarLayout>,
    );
    expect((container.firstChild as HTMLElement).className).toContain("custom");
  });
});
