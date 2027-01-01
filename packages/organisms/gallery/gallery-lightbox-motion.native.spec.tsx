import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Dimensions, FlatList } from "react-native";
import { Gallery } from "./gallery.native";
import { type GalleryImage } from "./gallery-types";

/** The open lightbox's pager: the horizontal list (the grid of tiles is a `FlatList` too). */
const pagerList = () => {
  const pager = screen
    .UNSAFE_getAllByType(FlatList)
    .find((list) => list.props.horizontal === true);

  if (pager === undefined) {
    throw new Error("no open lightbox pager");
  }

  return pager;
};

const IMAGES: GalleryImage[] = [
  { src: "https://example.com/a.jpg", alt: "Lake", width: 400, height: 300 },
  { src: "https://example.com/b.jpg", alt: "Ridge", width: 300, height: 400 },
];

// The device's reduced-motion answer is kept for the life of the module, so this file drives it from the start
// through the change event, as the Modal's motion spec does.
describe("Gallery lightbox (native): motion of the pager", () => {
  let change: (on: boolean) => void = () => undefined;

  beforeAll(() => {
    jest.spyOn(AccessibilityInfo, "addEventListener").mockImplementation(((
      _event: string,
      handler: (on: boolean) => void,
    ) => {
      change = handler;

      return { remove: () => undefined };
    }) as never);
    // the device never answers the first question: the change event is the only answer
    jest
      .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
      .mockReturnValue(new Promise<boolean>(() => undefined));
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 390, height: 844, scale: 3, fontScale: 1 });
  });

  afterAll(() => {
    jest.restoreAllMocks();
  });

  /** Opens the first image, measures the pager and watches how it is scrolled. */
  const openPager = () => {
    const view = render(<Gallery images={IMAGES} />);

    fireEvent.press(screen.getByRole("button", { name: "Lake" }));
    const pager = pagerList();

    fireEvent(pager, "layout", {
      nativeEvent: { layout: { x: 0, y: 0, width: 358, height: 600 } },
    });

    return {
      view,
      scrollToOffset: jest.spyOn(pager.instance as FlatList, "scrollToOffset"),
    };
  };

  it("scrolls to the next page with no animation while the device asks for reduced motion", () => {
    act(() => change(true));
    const { view, scrollToOffset } = openPager();

    fireEvent.press(screen.getByRole("button", { name: "Next image" }));
    expect(scrollToOffset).toHaveBeenLastCalledWith({
      offset: 358,
      animated: false,
    });
    view.unmount();
  });

  it("animates the scroll once the device allows motion", () => {
    act(() => change(false));
    const { scrollToOffset } = openPager();

    fireEvent.press(screen.getByRole("button", { name: "Next image" }));
    expect(scrollToOffset).toHaveBeenLastCalledWith({
      offset: 358,
      animated: true,
    });
  });
});
