import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  getDialog,
  renderGallery,
  stubImageLoading,
} from "./test-support/gallery-fixtures.js";

stubImageLoading();

describe("Gallery swipe", () => {
  // The hook times a gesture with performance.now(), which a spec can drive.
  const swipe = (dx: number, { dy = 0, ms = 10, pointerId = 1 } = {}) => {
    const stage = getDialog().querySelector("[aria-busy]") as HTMLElement;
    const now = vi.spyOn(performance, "now").mockReturnValueOnce(0);
    const down = { clientX: 200, clientY: 200, pointerId, isPrimary: true };
    const end = { ...down, clientX: 200 + dx, clientY: 200 + dy };

    fireEvent.pointerDown(stage, down);
    now.mockReturnValue(ms);
    fireEvent.pointerMove(stage, end);
    fireEvent.pointerUp(stage, end);
    now.mockRestore();
  };

  const openAt = async (name: string) => {
    renderGallery();
    await userEvent.click(screen.getByRole("button", { name }));
  };

  it("goes to the next image on a left swipe past 50px", async () => {
    await openAt("Kitchen");
    swipe(-80, { ms: 1000 });
    expect(getDialog()).toHaveAccessibleName("Image 3 of 4");
  });

  it("goes to the previous image on a right swipe past 50px", async () => {
    await openAt("Kitchen");
    swipe(80, { ms: 1000 });
    expect(getDialog()).toHaveAccessibleName("Image 1 of 4");
  });

  it("does not move on a short, slow drag", async () => {
    await openAt("Kitchen");
    swipe(-30, { ms: 1000 });
    expect(getDialog()).toHaveAccessibleName("Image 2 of 4");
  });

  it("moves on a short, fast flick", async () => {
    await openAt("Kitchen");
    swipe(-30, { ms: 50 });
    expect(getDialog()).toHaveAccessibleName("Image 3 of 4");
  });

  it("ignores a mostly vertical drag", async () => {
    await openAt("Kitchen");
    swipe(-80, { dy: 120, ms: 1000 });
    expect(getDialog()).toHaveAccessibleName("Image 2 of 4");
  });

  it("does not move past the first or last image", async () => {
    await openAt("Living room");
    swipe(80, { ms: 1000 });
    expect(getDialog()).toHaveAccessibleName("Image 1 of 4");
  });

  it("ignores a pointer that is not the primary one", async () => {
    await openAt("Kitchen");
    const stage = getDialog().querySelector("[aria-busy]") as HTMLElement;
    fireEvent.pointerDown(stage, {
      clientX: 200,
      pointerId: 2,
      isPrimary: false,
    });
    fireEvent.pointerUp(stage, {
      clientX: 100,
      pointerId: 2,
      isPrimary: false,
    });
    expect(getDialog()).toHaveAccessibleName("Image 2 of 4");
  });

  // A mouse let go where the stage never hears it: the next move comes with no button held.
  const dragWithMissedRelease = (dx: number) => {
    const stage = getDialog().querySelector("[aria-busy]") as HTMLElement;
    const now = vi.spyOn(performance, "now").mockReturnValueOnce(0);
    const mouse = { pointerId: 1, isPrimary: true, pointerType: "mouse" };

    fireEvent.pointerDown(stage, {
      ...mouse,
      clientX: 200,
      clientY: 200,
      buttons: 1,
    });
    now.mockReturnValue(1000);
    fireEvent.pointerMove(stage, {
      ...mouse,
      clientX: 200 + dx,
      clientY: 200,
      buttons: 1,
    });
    fireEvent.pointerMove(stage, {
      ...mouse,
      clientX: 200 + dx,
      clientY: 200,
      buttons: 0,
    });
    now.mockRestore();

    return stage.firstElementChild as HTMLElement;
  };

  it("takes a mouse move with no button held as the missed release, in both directions", async () => {
    await openAt("Living room");
    dragWithMissedRelease(-80);
    expect(getDialog()).toHaveAccessibleName("Image 2 of 4");
    dragWithMissedRelease(80);
    expect(getDialog()).toHaveAccessibleName("Image 1 of 4");
  });

  it("leaves nothing following the pointer once the button is up", async () => {
    await openAt("Kitchen");
    const track = dragWithMissedRelease(-30);
    expect(track.style.getPropertyValue("--gallery-drag")).toBe("0px");
    const stage = getDialog().querySelector("[aria-busy]") as HTMLElement;
    fireEvent.pointerMove(stage, {
      pointerId: 1,
      isPrimary: true,
      pointerType: "mouse",
      clientX: 100,
      clientY: 200,
      buttons: 0,
    });
    expect(track.style.getPropertyValue("--gallery-drag")).toBe("0px");
    expect(getDialog()).toHaveAccessibleName("Image 2 of 4");
  });

  it("ends the gesture when the browser takes the pointer capture away", async () => {
    await openAt("Kitchen");
    const stage = getDialog().querySelector("[aria-busy]") as HTMLElement;
    const down = { pointerId: 1, isPrimary: true, clientX: 200, clientY: 200 };
    fireEvent.pointerDown(stage, down);
    fireEvent.lostPointerCapture(stage, down);
    fireEvent.pointerUp(stage, { ...down, clientX: 100 });
    expect(getDialog()).toHaveAccessibleName("Image 2 of 4");
  });

  it("never starts a native drag on the stage", async () => {
    await openAt("Kitchen");
    const stage = getDialog().querySelector("[aria-busy]") as HTMLElement;
    expect(fireEvent.dragStart(stage)).toBe(false);
  });
});
