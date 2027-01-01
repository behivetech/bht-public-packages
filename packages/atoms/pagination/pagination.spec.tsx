import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Pagination } from "./pagination.js";
import { readPagination } from "./pagination-model.js";

const setup = (props: Partial<Parameters<typeof Pagination>[0]> = {}) => {
  const action = vi.fn();

  render(
    <Pagination
      total={112}
      page={2}
      pageSize={25}
      action={action}
      {...props}
    />,
  );

  return action;
};

describe("Pagination", () => {
  it("is a navigation landmark named Pagination, or the label given", () => {
    const { unmount } = render(
      <Pagination total={10} page={1} pageSize={25} action={vi.fn()} />,
    );

    expect(screen.getByRole("navigation", { name: "Pagination" })).toBeTruthy();
    unmount();
    render(
      <Pagination
        total={10}
        page={1}
        pageSize={25}
        action={vi.fn()}
        label="Epics pages"
      />,
    );
    expect(
      screen.getByRole("navigation", { name: "Epics pages" }),
    ).toBeTruthy();
  });

  it("shows which rows of how many, and says it in words to a screen reader", () => {
    setup();

    expect(screen.getByText("26–50 of 112")).toBeTruthy();
    expect(screen.getByText("Rows 26 to 50 of 112")).toBeTruthy();
  });

  it("ends the last page at the total", () => {
    setup({ page: 5 });

    expect(screen.getByText("101–112 of 112")).toBeTruthy();
  });

  it("goes to the previous and the next page with the page size unchanged", async () => {
    const action = setup();

    await userEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(action).toHaveBeenLastCalledWith(3, 25);
    await userEvent.click(
      screen.getByRole("button", { name: "Previous page" }),
    );
    expect(action).toHaveBeenLastCalledWith(1, 25);
  });

  it("disables previous on the first page and next on the last", () => {
    const { unmount } = render(
      <Pagination total={112} page={1} pageSize={25} action={vi.fn()} />,
    );

    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: "Previous page" })
        .disabled,
    ).toBe(true);
    unmount();
    render(<Pagination total={112} page={5} pageSize={25} action={vi.fn()} />);
    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: "Next page" })
        .disabled,
    ).toBe(true);
  });

  it("moves focus to the other step when a step reaches the end, so focus is not lost", async () => {
    const action = setup({ page: 4 });
    const next = screen.getByRole("button", { name: "Next page" });

    next.focus();
    await userEvent.click(next);
    expect(action).toHaveBeenCalledWith(5, 25);
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Previous page" }),
    );
  });

  it("calls action with page 1 and the new size when another rows-per-page is chosen", async () => {
    const action = setup();

    await userEvent.click(
      screen.getByRole("combobox", { name: "Rows per page" }),
    );
    await userEvent.click(await screen.findByRole("option", { name: "50" }));
    expect(action).toHaveBeenCalledWith(1, 50);
  });

  it("shows the spinner while pending and keeps the buttons usable", async () => {
    const action = setup({ pending: true });

    expect(screen.getByRole("status", { name: "Loading" })).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(action).toHaveBeenCalledWith(3, 25);
  });

  it("shows no spinner when it is not pending", () => {
    setup();

    expect(screen.queryByRole("status")).toBeNull();
  });

  it("makes everything inert when disabled", () => {
    setup({ disabled: true });

    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: "Next page" })
        .disabled,
    ).toBe(true);
    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: "Previous page" })
        .disabled,
    ).toBe(true);
    expect(
      screen
        .getByRole("combobox", { name: "Rows per page" })
        .hasAttribute("disabled"),
    ).toBe(true);
  });

  it("takes its texts from labels, and the rest stay English", () => {
    setup({
      labels: {
        next: "Siguiente",
        rangeSpoken: (from, to, total) => `Filas ${from} a ${to} de ${total}`,
      },
    });

    expect(screen.getByRole("button", { name: "Siguiente" })).toBeTruthy();
    expect(screen.getByText("Filas 26 a 50 de 112")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Previous page" })).toBeTruthy();
  });

  it("adds a page size that is not among the options, so the choice shows the size in use", () => {
    setup({ pageSize: 30 });

    expect(
      screen.getByRole("combobox", { name: "Rows per page" }).textContent,
    ).toContain("30");
  });
});

describe("readPagination", () => {
  it("holds a page past the end to the last page and a page below 1 to the first", () => {
    expect(readPagination(112, 99, 25, [25]).atLast).toBe(true);
    expect(readPagination(112, 99, 25, [25]).from).toBe(101);
    expect(readPagination(112, 0, 25, [25]).atFirst).toBe(true);
  });

  it("has one page, both steps at an end, and no rows, for an empty list", () => {
    expect(readPagination(0, 1, 25, [25])).toMatchObject({
      from: 0,
      to: 0,
      lastPage: 1,
      atFirst: true,
      atLast: true,
    });
  });
});
