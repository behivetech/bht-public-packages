import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";

const DRAWER = "@behivetech/atoms.drawer";
const LINKS = [{ href: "/guide", label: "Guide" }];
/** Each test imports a fresh module graph, which takes seconds when many test tasks share the machine. */
const SLOW_IMPORT_TIMEOUT = 20_000;
/** The Drawer chunk resolves through a fresh module graph after the click: under a loaded run that takes longer than findBy's 1 s default. */
const DIALOG_TIMEOUT = 10_000;

/** The header with a fresh module graph, so each test decides when the Drawer's chunk arrives. */
const loadHeader = async () => {
  vi.resetModules();
  const { SiteHeader } = await import("./site-header.js");

  return () =>
    render(
      <SiteHeader
        brand={<a href="/">Home</a>}
        links={LINKS}
        menuLabel="Menu"
      />,
    );
};

afterEach(() => {
  vi.doUnmock(DRAWER);
});

describe("SiteHeader while the Drawer loads", () => {
  it(
    "keeps the menu button collapsed until the Drawer's code has arrived",
    async () => {
      let arrive: () => void = () => undefined;
      const pending = new Promise<void>((resolve) => {
        arrive = resolve;
      });
      vi.doMock(DRAWER, async () => {
        await pending;
        return {
          Drawer: ({ title }: { title: string }) => (
            <div role="dialog" aria-label={title} />
          ),
        };
      });
      const renderHeader = await loadHeader();
      renderHeader();
      const button = screen.getByRole("button", { name: "Menu" });

      await userEvent.click(button);
      expect(button).toHaveAttribute("aria-expanded", "false");
      expect(screen.queryByRole("dialog")).toBeNull();

      await act(async () => {
        arrive();
        await pending;
      });

      expect(
        await screen.findByRole(
          "dialog",
          { name: "Menu" },
          { timeout: DIALOG_TIMEOUT },
        ),
      ).toBeTruthy();
      expect(button).toHaveAttribute("aria-expanded", "true");
    },
    SLOW_IMPORT_TIMEOUT,
  );

  it(
    "stays closed when the Drawer's code fails to load, and opens on the next tap",
    async () => {
      vi.doMock(DRAWER, () => {
        throw new Error("Loading chunk failed");
      });
      const renderHeader = await loadHeader();
      renderHeader();
      const button = screen.getByRole("button", { name: "Menu" });

      fireEvent.click(button);
      await act(async () => {
        await Promise.resolve();
      });
      expect(button).toHaveAttribute("aria-expanded", "false");

      vi.resetModules();
      vi.doMock(DRAWER, () => ({
        Drawer: ({ title }: { title: string }) => (
          <div role="dialog" aria-label={title} />
        ),
      }));
      await userEvent.click(button);

      expect(
        await screen.findByRole(
          "dialog",
          { name: "Menu" },
          { timeout: DIALOG_TIMEOUT },
        ),
      ).toBeTruthy();
    },
    SLOW_IMPORT_TIMEOUT,
  );
});
