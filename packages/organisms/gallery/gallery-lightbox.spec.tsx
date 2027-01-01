import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  getDialog,
  renderGallery,
  stubImageLoading,
} from "./test-support/gallery-fixtures.js";

stubImageLoading();

describe("Gallery lightbox", () => {
  const open = async (name = "Living room") => {
    await userEvent.click(screen.getByRole("button", { name }));
  };

  it("opens a dialog named by position, with the image and caption", async () => {
    renderGallery();
    await open();
    const dialog = getDialog();
    expect(dialog).toHaveAccessibleName("Image 1 of 4");
    expect(dialog).toHaveAccessibleDescription("Living room with the mural");
    expect(
      within(dialog).getByRole("img", { name: "Living room" }),
    ).toBeInTheDocument();
  });

  it("opens at the tapped image", async () => {
    renderGallery();
    await open("Garden");
    expect(getDialog()).toHaveAccessibleName("Image 3 of 4");
  });

  it("names the Close, Previous and Next buttons", async () => {
    renderGallery();
    await open("Kitchen");
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Previous image" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Next image" }),
    ).toBeInTheDocument();
  });

  it("announces each change through a polite live region", async () => {
    renderGallery();
    await open();
    expect(getDialog().querySelector('[aria-live="polite"]')).toHaveTextContent(
      "Image 1 of 4",
    );
  });

  it("starts with focus on Close", async () => {
    renderGallery();
    await open();
    expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
  });

  it("goes to the next image on ArrowRight and back on ArrowLeft", async () => {
    renderGallery();
    await open();
    await userEvent.keyboard("{ArrowRight}");
    expect(getDialog()).toHaveAccessibleName("Image 2 of 4");
    await userEvent.keyboard("{ArrowLeft}");
    expect(getDialog()).toHaveAccessibleName("Image 1 of 4");
  });

  it("jumps to the ends on Home and End", async () => {
    renderGallery();
    await open("Kitchen");
    await userEvent.keyboard("{End}");
    expect(getDialog()).toHaveAccessibleName("Image 4 of 4");
    await userEvent.keyboard("{Home}");
    expect(getDialog()).toHaveAccessibleName("Image 1 of 4");
  });

  it("does not wrap: Previous is disabled on the first image and Next on the last", async () => {
    renderGallery();
    await open();
    expect(
      screen.getByRole("button", { name: "Previous image" }),
    ).toBeDisabled();
    await userEvent.keyboard("{ArrowLeft}");
    expect(getDialog()).toHaveAccessibleName("Image 1 of 4");

    await userEvent.keyboard("{End}");
    expect(screen.getByRole("button", { name: "Next image" })).toBeDisabled();
    await userEvent.keyboard("{ArrowRight}");
    expect(getDialog()).toHaveAccessibleName("Image 4 of 4");
  });

  it("moves focus to the other arrow when the focused one becomes disabled", async () => {
    renderGallery();
    await open("Kitchen");
    const previous = screen.getByRole("button", { name: "Previous image" });
    previous.focus();
    await userEvent.keyboard("{Enter}");
    expect(getDialog()).toHaveAccessibleName("Image 1 of 4");
    expect(screen.getByRole("button", { name: "Next image" })).toHaveFocus();
  });

  it("closes on Escape and returns focus to the thumbnail", async () => {
    renderGallery();
    await open("Kitchen");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Kitchen" })).toHaveFocus();
  });

  it("returns focus to the thumbnail showing at close, not the one opened", async () => {
    renderGallery();
    await open("Living room");
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.getByRole("button", { name: "Garden" })).toHaveFocus();
  });

  it("reports open and close with the index through onOpenChange", async () => {
    const onOpenChange = vi.fn();
    renderGallery({ onOpenChange });
    await open("Kitchen");
    expect(onOpenChange).toHaveBeenLastCalledWith(true, 1);
    await userEvent.keyboard("{ArrowRight}{Escape}");
    expect(onOpenChange).toHaveBeenLastCalledWith(false, 2);
  });

  it("shows a spinner and aria-busy until the image loads", async () => {
    renderGallery();
    await open();
    const dialog = getDialog();
    expect(
      within(dialog).getByRole("status", { name: "Loading image" }),
    ).toBeInTheDocument();
    expect(dialog.querySelector('[aria-busy="true"]')).not.toBeNull();

    fireEvent.load(within(dialog).getByRole("img", { name: "Living room" }));
    expect(within(dialog).queryByRole("status")).toBeNull();
    expect(dialog.querySelector('[aria-busy="true"]')).toBeNull();
  });

  it("never leaves the previous image on screen while the next loads", async () => {
    renderGallery();
    await open();
    const first = within(getDialog()).getByRole("img", { name: "Living room" });
    fireEvent.load(first);

    await userEvent.keyboard("{ArrowRight}");
    const dialog = getDialog();
    const second = within(dialog).getByRole("img", { name: "Kitchen" });
    expect(second).not.toBe(first);
    expect(first.isConnected).toBe(false);
    // A placeholder of the new image's own shape stands in until it loads.
    expect(
      dialog.querySelector("svg[class*=placeholder]")?.getAttribute("viewBox"),
    ).toBe("0 0 800 1200");

    fireEvent.load(second);
    expect(dialog.querySelector("svg[class*=placeholder]")).toBeNull();
  });

  it("explains a failed image and keeps navigation working", async () => {
    renderGallery();
    await open();
    fireEvent.error(
      within(getDialog()).getByRole("img", { name: "Living room" }),
    );
    expect(
      screen.getByText("This image could not be loaded."),
    ).toBeInTheDocument();
    await userEvent.keyboard("{ArrowRight}");
    expect(getDialog()).toHaveAccessibleName("Image 2 of 4");
  });

  it("takes translated labels", async () => {
    renderGallery({
      labels: {
        close: "Cerrar",
        counter: "{current} de {total}",
        image: "Imagen",
      },
    });
    await open();
    expect(getDialog()).toHaveAccessibleName("Imagen 1 de 4");
    expect(screen.getByRole("button", { name: "Cerrar" })).toBeInTheDocument();
  });
});
