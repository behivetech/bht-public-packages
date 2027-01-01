import { useBlock, type StylesFor } from "@behivetech/blocks.core/native";
import { useMemo } from "react";
import {
  FlatList,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { GalleryLightbox } from "./gallery-lightbox.native";
import { DEFAULT_LABELS } from "./gallery-labels";
import { GalleryThumbnail } from "./gallery-thumbnail.native";
import {
  type GalleryBreakpoint,
  type GalleryColumns,
  type GalleryImage,
  type GalleryLabels,
  type GalleryRenderImage,
} from "./gallery-types";
import { DEFAULT_COLUMNS, resolveColumns } from "./masonry";
import { useLightbox } from "./use-lightbox";
import { gallery } from "./gallery.block.native";

export interface GalleryProps extends Omit<ViewProps, "style" | "children"> {
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** The images, in the order the grid and the lightbox follow. An empty array renders nothing */
  images: GalleryImage[];
  /**
   * Columns: a number for every width, or `{ xs, md, lg }` for a window narrower than 768 dp, from 768 dp and
   * from 1024 dp (any you omit keep the default). Up to 8. Defaults to `{ xs: 2, md: 3, lg: 4 }`.
   */
  columns?: GalleryColumns;
  /**
   * Draws each image, in the grid (`context: "thumbnail"`) and the lightbox (`"lightbox"`); `sizes` is an
   * empty string on native. Render a React Native `Image` (or a component that renders one) that fills its
   * parent. Without it the gallery draws its own `Image`, with a placeholder while it loads and a message when
   * it fails; an image you draw yourself reports neither, so handle both there.
   */
  renderImage?: GalleryRenderImage;
  /** Called with `true` and the opened index when the lightbox opens, and with `false` and the index showing when it closes */
  onOpenChange?: (open: boolean, index: number) => void;
  /** Replaces any of the built-in English texts, for translation */
  labels?: Partial<GalleryLabels>;
  /**
   * Lets the grid scroll on its own. Off by default, so a gallery sits inside a screen's `ScrollView` as any
   * other view does, and draws all of its tiles there (a few rows at a time). On, the gallery is the scroller:
   * give it a height (`style={{ flex: 1 }}`), and it keeps only the rows near the window mounted, which is what
   * a long gallery needs. Do not turn it on inside a `ScrollView` that scrolls the same way.
   */
  scrollEnabled?: boolean;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof gallery>;
}

/** The window width in dp from which each breakpoint's column count applies, widest first: `lg` and `md`, as in the block. */
const BREAKPOINT_WIDTHS: readonly (readonly [GalleryBreakpoint, number])[] = [
  ["lg", 1024],
  ["md", 768],
];

/** A tile's key: its source and its place, so a new source in the same place is a new tile that loads afresh. */
const keyOf = (image: GalleryImage, index: number) => `${image.src}:${index}`;

/**
 * The React Native renderer of Gallery: a grid of square thumbnails that opens a lightbox in a fullscreen
 * `Modal`. Native has no CSS grid and no masonry, so every tile is a square cropped to fill it (the web keeps
 * each image's ratio) and the columns follow the window width. The tiles are the rows of a `FlatList`, in
 * `images[]` order, so a long gallery mounts its rows a few at a time, and only those near the window when it
 * scrolls on its own (`scrollEnabled`). The captions show in the lightbox only. The lightbox pages through the images
 * with a horizontal swipe and with its Previous and Next buttons; there is no arrow-key navigation or focus
 * return on native, and the web's `className` and `...rest` of a `div` are those of a `View`.
 *
 * Safe area: the lightbox is a fullscreen `Modal`, which keeps its top bar below the status bar and its steps
 * above the home indicator by itself (the insets of `react-native-safe-area-context`, when the app has it and
 * its provider).
 */
export const Gallery = ({
  images,
  columns = DEFAULT_COLUMNS,
  renderImage,
  onOpenChange,
  labels,
  scrollEnabled = false,
  style,
  styles,
  ...rest
}: GalleryProps) => {
  const counts = resolveColumns(columns);
  const [rootProps, childProps] = useBlock(gallery, {}, { style, styles });
  const lightbox = useLightbox({ onOpenChange });
  const { width } = useWindowDimensions();
  const breakpoint =
    BREAKPOINT_WIDTHS.find(([, minimum]) => width >= minimum)?.[0] ?? "xs";
  const mergedLabels = useMemo(
    () => ({ ...DEFAULT_LABELS, ...labels }),
    [labels],
  );
  const { openIndex } = lightbox;
  const columnCount = counts[breakpoint];

  return images.length > 0 ? (
    <View {...rest} {...rootProps}>
      <FlatList
        {...childProps("list")}
        role="list"
        // a list cannot change its column count while it is mounted: a new count is a new list
        key={columnCount}
        numColumns={columnCount}
        data={images}
        keyExtractor={keyOf}
        scrollEnabled={scrollEnabled}
        renderItem={({ item, index }) => (
          <GalleryThumbnail
            image={item}
            index={index}
            columns={columnCount}
            labels={mergedLabels}
            renderImage={renderImage}
            onOpen={lightbox.open}
          />
        )}
      />
      {openIndex !== null && images[openIndex] ? (
        <GalleryLightbox
          images={images}
          index={openIndex}
          labels={mergedLabels}
          renderImage={renderImage}
          onIndexChange={lightbox.changeIndex}
          onClose={lightbox.close}
        />
      ) : null}
    </View>
  ) : null;
};
