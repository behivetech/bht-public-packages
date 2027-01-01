import {
  act,
  fireEvent,
  isHiddenFromAccessibility,
  render,
  screen,
} from "@testing-library/react-native";
import { Dimensions, FlatList, Image, StyleSheet, Text } from "react-native";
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
  {
    src: "https://example.com/b.jpg",
    alt: "Ridge",
    width: 300,
    height: 400,
    caption: "The ridge at dawn",
  },
  { src: "https://example.com/c.jpg", alt: "Cabin", width: 400, height: 400 },
];

const windowOf = (width: number) =>
  jest
    .spyOn(Dimensions, "get")
    .mockReturnValue({ width, height: 800, scale: 2, fontScale: 1 });

/** The host elements that carry `role`: a `View` that is not `accessible` is invisible to role queries. */
const byRole = (role: string) =>
  screen
    .UNSAFE_getAllByProps({ role })
    .filter((node) => typeof node.type === "string");
const queryByRole = (role: string) =>
  screen
    .UNSAFE_queryAllByProps({ role })
    .filter((node) => typeof node.type === "string");

const open = (name: string) =>
  fireEvent.press(screen.getByRole("button", { name }));

describe("Gallery (native)", () => {
  beforeEach(() => {
    // the list mounts its later rows on a timer: with the clock held, each test sees the first rows only, every time
    jest.useFakeTimers();
    windowOf(390);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("renders nothing for an empty list", () => {
    render(<Gallery images={[]} testID="gallery" />);

    expect(screen.queryByTestId("gallery")).toBeNull();
  });

  it("draws one button per image, named by its alt, in order", () => {
    render(<Gallery images={IMAGES} />);
    const names = screen
      .getAllByRole("button")
      .map((button) => button.props.accessibilityLabel);

    expect(names).toEqual(["Lake", "Ridge", "Cabin"]);
    expect(byRole("listitem")).toHaveLength(3);
  });

  it("draws the thumbnails from the image sources", () => {
    render(<Gallery images={IMAGES} />);
    const sources = screen
      .UNSAFE_getAllByType(Image)
      .map((image) => image.props.source.uri);

    expect(sources).toEqual(IMAGES.map((image) => image.src));
  });

  describe("columns", () => {
    const tileWidth = () =>
      StyleSheet.flatten(byRole("listitem")[0].props.style).width;

    it("uses the xs count on a phone, the md count from 768 dp and the lg count from 1024 dp", () => {
      const columns = { xs: 2, md: 3, lg: 4 };

      windowOf(390);
      const { unmount } = render(<Gallery images={IMAGES} columns={columns} />);
      expect(tileWidth()).toBe("50%");
      unmount();
      windowOf(800);
      const second = render(<Gallery images={IMAGES} columns={columns} />);
      expect(tileWidth()).toBe("33.3333%");
      second.unmount();
      windowOf(1200);
      render(<Gallery images={IMAGES} columns={columns} />);
      expect(tileWidth()).toBe("25%");
    });

    it("takes one count for every width", () => {
      render(<Gallery images={IMAGES} columns={1} />);

      expect(tileWidth()).toBe("100%");
    });
  });

  describe("the list of tiles", () => {
    const MANY = 120;
    const many: GalleryImage[] = Array.from({ length: MANY }, (_, index) => ({
      src: `https://example.com/${index}.jpg`,
      alt: `Photo ${index + 1}`,
      width: 400,
      height: 400,
    }));
    const list = () => screen.UNSAFE_getByType(FlatList);

    it("is a FlatList with one column per tile of a row, announced as a list", () => {
      render(<Gallery images={IMAGES} columns={3} />);

      expect(list().props.numColumns).toBe(3);
      expect(list().props.role).toBe("list");
      expect(list().props.data).toBe(IMAGES);
    });

    it("mounts the first rows of a long gallery, not every tile", () => {
      render(<Gallery images={many} columns={2} />);
      const mounted = screen.getAllByRole("button").length;

      expect(mounted).toBeGreaterThan(0);
      expect(mounted).toBeLessThan(MANY);
      // whole rows only
      expect(mounted % 2).toBe(0);
      expect(screen.getByRole("button", { name: "Photo 1" })).toBeTruthy();
      expect(
        screen.queryByRole("button", { name: `Photo ${MANY}` }),
      ).toBeNull();
    });

    it("sits still inside a screen's ScrollView by default, and scrolls on its own when asked", () => {
      const { unmount } = render(<Gallery images={IMAGES} />);

      expect(list().props.scrollEnabled).toBe(false);
      unmount();
      render(<Gallery images={IMAGES} scrollEnabled />);
      expect(list().props.scrollEnabled).toBe(true);
    });

    it("is a new list when the column count changes, which a mounted list cannot do", () => {
      const { rerender } = render(<Gallery images={IMAGES} columns={2} />);
      const two = list();

      expect(two.props.numColumns).toBe(2);
      rerender(<Gallery images={IMAGES} columns={3} />);
      expect(list().props.numColumns).toBe(3);
      expect(list()).not.toBe(two);
      expect(screen.getAllByRole("button")).toHaveLength(IMAGES.length);
    });

    it("still opens the lightbox on the pressed tile", () => {
      render(<Gallery images={many} columns={2} />);
      open("Photo 3");
      expect(screen.getByText(`3 of ${MANY}`)).toBeTruthy();
    });
  });

  describe("lightbox", () => {
    it("opens on the pressed image, with a counter, its caption and the dialog name", () => {
      const onOpenChange = jest.fn();

      render(<Gallery images={IMAGES} onOpenChange={onOpenChange} />);
      open("Ridge");

      expect(byRole("dialog")[0].props.accessibilityLabel).toBe("Image 2 of 3");
      expect(screen.getByText("The ridge at dawn")).toBeTruthy();
      expect(onOpenChange).toHaveBeenCalledWith(true, 1);
    });

    it("steps to the next and previous image, and does not wrap", () => {
      render(<Gallery images={IMAGES} />);
      open("Lake");

      expect(
        screen.getByRole("button", { name: "Previous image" }).props
          .accessibilityState.disabled,
      ).toBe(true);
      fireEvent.press(screen.getByRole("button", { name: "Next image" }));
      expect(byRole("dialog")[0].props.accessibilityLabel).toBe("Image 2 of 3");
      fireEvent.press(screen.getByRole("button", { name: "Next image" }));
      expect(byRole("dialog")[0].props.accessibilityLabel).toBe("Image 3 of 3");
      expect(
        screen.getByRole("button", { name: "Next image" }).props
          .accessibilityState.disabled,
      ).toBe(true);
      fireEvent.press(screen.getByRole("button", { name: "Previous image" }));
      expect(byRole("dialog")[0].props.accessibilityLabel).toBe("Image 2 of 3");
    });

    describe("swipe", () => {
      /** The pager of the open lightbox, measured at a width, and a swipe that ends on a page. */
      const pagerAt = (width: number) => {
        const pager = pagerList();

        fireEvent(pager, "layout", {
          nativeEvent: { layout: { x: 0, y: 0, width, height: 600 } },
        });

        return {
          pager,
          swipeTo: (page: number) =>
            fireEvent(pager, "momentumScrollEnd", {
              nativeEvent: { contentOffset: { x: page * width, y: 0 } },
            }),
        };
      };

      it("pages to the next image on a swipe, and the counter and the steps follow", () => {
        const onOpenChange = jest.fn();

        render(<Gallery images={IMAGES} onOpenChange={onOpenChange} />);
        open("Lake");
        const { swipeTo } = pagerAt(358);

        swipeTo(1);
        expect(byRole("dialog")[0].props.accessibilityLabel).toBe(
          "Image 2 of 3",
        );
        expect(screen.getByText("Image 2 of 3")).toBeTruthy();
        expect(screen.getByText("The ridge at dawn")).toBeTruthy();
        expect(
          screen.getByRole("button", { name: "Previous image" }).props
            .accessibilityState.disabled,
        ).toBe(false);
        swipeTo(2);
        expect(
          screen.getByRole("button", { name: "Next image" }).props
            .accessibilityState.disabled,
        ).toBe(true);
        fireEvent.press(screen.getByRole("button", { name: "Close" }));
        expect(onOpenChange).toHaveBeenLastCalledWith(false, 2);
      });

      it("follows a drag let go on a page, which ends with no momentum, and waits for the pager to land otherwise", () => {
        render(<Gallery images={IMAGES} />);
        open("Lake");
        const { pager } = pagerAt(358);
        const letGoAt = (x: number) =>
          fireEvent(pager, "scrollEndDrag", {
            nativeEvent: { contentOffset: { x, y: 0 } },
          });

        // let go past the middle of the next page: the pager snaps on, so nothing is reported yet
        letGoAt(215);
        expect(screen.getByText("Image 1 of 3")).toBeTruthy();
        letGoAt(358);
        expect(screen.getByText("Image 2 of 3")).toBeTruthy();
      });

      it("keeps the image showing in view when the phone turns, once its pages have the new width", () => {
        render(<Gallery images={IMAGES} />);
        open("Cabin");
        const { pager } = pagerAt(358);
        const scrollToOffset = jest.spyOn(
          pager.instance as FlatList,
          "scrollToOffset",
        );

        fireEvent(pager, "layout", {
          nativeEvent: { layout: { x: 0, y: 0, width: 800, height: 358 } },
        });
        expect(pagerList().props.getItemLayout(null, 2).offset).toBe(1600);
        expect(scrollToOffset).toHaveBeenLastCalledWith({
          offset: 1600,
          animated: false,
        });
      });

      it("opens on the pressed image's page", () => {
        render(<Gallery images={IMAGES} />);
        open("Cabin");

        expect(pagerList().props.initialScrollIndex).toBe(2);
      });

      it("lets a screen reader read only the page showing", () => {
        render(<Gallery images={IMAGES} />);
        open("Lake");
        pagerAt(358).swipeTo(1);

        expect(
          byRole("img")
            .filter((image) => !isHiddenFromAccessibility(image))
            .map((image) => image.props.accessibilityLabel),
        ).toEqual(["Ridge"]);
      });
    });

    it("closes with the close button and reports the image that was showing", () => {
      const onOpenChange = jest.fn();

      render(<Gallery images={IMAGES} onOpenChange={onOpenChange} />);
      open("Lake");
      fireEvent.press(screen.getByRole("button", { name: "Next image" }));
      fireEvent.press(screen.getByRole("button", { name: "Close" }));

      expect(queryByRole("dialog")).toHaveLength(0);
      expect(onOpenChange).toHaveBeenLastCalledWith(false, 1);
    });

    it("translates the texts it draws from `labels`", () => {
      render(
        <Gallery
          images={IMAGES}
          labels={{
            close: "Fermer",
            next: "Suivante",
            previous: "Précédente",
            image: "Photo",
            counter: "{current} sur {total}",
          }}
        />,
      );
      open("Lake");

      expect(byRole("dialog")[0].props.accessibilityLabel).toBe(
        "Photo 1 sur 3",
      );
      expect(screen.getByRole("button", { name: "Fermer" })).toBeTruthy();
      expect(screen.getByRole("button", { name: "Suivante" })).toBeTruthy();
    });
  });

  describe("loading and failure", () => {
    it("names a failed thumbnail with its message and shows the message", () => {
      render(<Gallery images={IMAGES} />);
      fireEvent(screen.UNSAFE_getAllByType(Image)[0], "error");

      expect(screen.getByText("Image unavailable")).toBeTruthy();
      expect(
        screen.getByRole("button", { name: "Lake, Image unavailable" }),
      ).toBeTruthy();
      // the label wraps inside the tile and ends in an ellipsis past two lines
      expect(screen.getByText("Image unavailable").props.numberOfLines).toBe(2);
    });

    it("shows a spinner in the lightbox until the image loads, then removes it", () => {
      render(<Gallery images={IMAGES} />);
      open("Lake");
      expect(
        screen.getByRole("progressbar", { name: "Loading image" }),
      ).toBeTruthy();

      const bitmap = byRole("img")[0];

      act(() => fireEvent(bitmap, "load"));
      expect(screen.queryByRole("progressbar")).toBeNull();
    });

    it("shows a message in the lightbox when the image fails", () => {
      render(<Gallery images={IMAGES} />);
      open("Lake");
      fireEvent(byRole("img")[0], "error");

      expect(screen.getByText("This image could not be loaded.")).toBeTruthy();
    });

    it("starts the next image's load over", () => {
      render(<Gallery images={IMAGES} />);
      open("Lake");
      fireEvent(byRole("img")[0], "load");
      fireEvent.press(screen.getByRole("button", { name: "Next image" }));

      expect(screen.getByRole("progressbar")).toBeTruthy();
    });
  });

  it("draws a new image after the images change, not the old image's failure", () => {
    const { rerender } = render(<Gallery images={IMAGES} />);

    open("Lake");
    fireEvent(byRole("img")[0], "error");
    expect(screen.getByText("This image could not be loaded.")).toBeTruthy();
    rerender(
      <Gallery
        images={[
          {
            src: "https://example.com/new.jpg",
            alt: "Lake",
            width: 400,
            height: 300,
          },
          ...IMAGES.slice(1),
        ]}
      />,
    );

    expect(screen.queryByText("This image could not be loaded.")).toBeNull();
    // the page showing draws the new source (the pager also holds the next page)
    expect(byRole("img")[0]?.props.source).toEqual({
      uri: "https://example.com/new.jpg",
    });
  });

  describe("renderImage", () => {
    it("draws every image through it, with no spinner of the gallery's own", () => {
      const renderImage = jest.fn((image: GalleryImage) => (
        <Text>{`custom ${image.alt}`}</Text>
      ));

      render(<Gallery images={IMAGES} renderImage={renderImage} />);
      expect(screen.getByText("custom Lake")).toBeTruthy();
      expect(renderImage).toHaveBeenCalledWith(IMAGES[0], {
        context: "thumbnail",
        sizes: "",
      });

      open("Lake");
      expect(renderImage).toHaveBeenCalledWith(IMAGES[0], {
        context: "lightbox",
        sizes: "",
      });
      expect(screen.queryByRole("progressbar")).toBeNull();
    });
  });
});
