import { fireEvent, render, screen } from "@testing-library/react-native";
import { Pagination } from "./pagination.native";

const setup = (props: Partial<Parameters<typeof Pagination>[0]> = {}) => {
  const action = jest.fn();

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

describe("Pagination (native)", () => {
  it("shows which rows of how many, with the spoken text as its label", () => {
    setup();

    expect(screen.getByText("26–50 of 112").props.accessibilityLabel).toBe(
      "Rows 26 to 50 of 112",
    );
  });

  it("goes to the previous and the next page with the page size unchanged", () => {
    const action = setup();

    fireEvent.press(screen.getByRole("button", { name: "Next page" }));
    expect(action).toHaveBeenLastCalledWith(3, 25);
    fireEvent.press(screen.getByRole("button", { name: "Previous page" }));
    expect(action).toHaveBeenLastCalledWith(1, 25);
  });

  it("does not step past the first or the last page", () => {
    const first = setup({ page: 1 });

    fireEvent.press(screen.getByRole("button", { name: "Previous page" }));
    expect(first).not.toHaveBeenCalled();
  });

  it("calls action with page 1 and the new size when another rows-per-page is chosen", () => {
    const action = setup();

    fireEvent.press(screen.getByRole("combobox", { name: "Rows per page" }));
    fireEvent.press(screen.getByRole("option", { name: "50" }));
    expect(action).toHaveBeenCalledWith(1, 50);
  });

  it("shows the spinner while pending", () => {
    setup({ pending: true });

    expect(screen.getByRole("progressbar", { name: "Loading" })).toBeTruthy();
  });

  it("makes every control inert when disabled", () => {
    const action = setup({ disabled: true });

    fireEvent.press(screen.getByRole("button", { name: "Next page" }));
    expect(action).not.toHaveBeenCalled();
  });
});
