import { useBlock, type StylesFor } from "@behivetech/blocks.core/native";
import { ImageIcon } from "@behivetech/icons.image";
import { Image, Pressable, Text, View } from "react-native";
import { galleryThumbnail } from "./gallery-thumbnail.block.native";
import {
  type GalleryImage,
  type GalleryLabels,
  type GalleryRenderImage,
} from "./gallery-types";
import { useImageLoad } from "./use-image-load";

/** The variant of the thumbnail block for each column count (the tile's share of the row), 1 to 8; every name is written out for `pnpm check:blocks`. */
const COLUMN_VARIANTS = [
  "cols_1",
  "cols_2",
  "cols_3",
  "cols_4",
  "cols_5",
  "cols_6",
  "cols_7",
  "cols_8",
] as const;

export interface GalleryThumbnailProps {
  image: GalleryImage;
  /** Position in `images[]`, passed back to `onOpen` */
  index: number;
  /** How many tiles share a row: 1 to 8 */
  columns: number;
  labels: GalleryLabels;
  /** Draws the image; without it the tile draws a React Native `Image` and shows `unavailable` when it fails */
  renderImage?: GalleryRenderImage;
  onOpen: (index: number) => void;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof galleryThumbnail>;
}

/**
 * One native tile: a square button named by the image alt that opens the lightbox. Key it by the image's
 * source, so a new source starts loading afresh.
 */
export const GalleryThumbnail = ({
  image,
  index,
  columns,
  labels,
  renderImage,
  onOpen,
  styles,
}: GalleryThumbnailProps) => {
  const { status, onLoad, onError } = useImageLoad();
  // a `renderImage` of the app's own draws an element this tile cannot hear the load of
  const isError = renderImage === undefined && status === "error";
  const [rootProps, childProps] = useBlock(
    galleryThumbnail,
    { [COLUMN_VARIANTS[columns - 1] ?? COLUMN_VARIANTS[0]]: true },
    { styles },
  );

  return (
    <View {...rootProps} role="listitem">
      <Pressable
        {...childProps("button")}
        role="button"
        // A failed tile shows its own text; the name carries it (WCAG 2.5.3).
        accessibilityLabel={
          isError ? `${image.alt}, ${labels.unavailable}` : image.alt
        }
        onPress={() => onOpen(index)}
      >
        <View {...childProps("media")}>
          {isError ? (
            <View {...childProps("unavailable")}>
              <ImageIcon size="lg" />
              {/* wraps inside the tile, and a label longer than two lines ends in an ellipsis */}
              <Text {...childProps("unavailableLabel")} numberOfLines={2}>
                {labels.unavailable}
              </Text>
            </View>
          ) : null}
          {renderImage === undefined && !isError ? (
            <Image
              {...childProps("image")}
              source={{ uri: image.src }}
              resizeMode="cover"
              accessible={false}
              onLoad={onLoad}
              onError={onError}
            />
          ) : null}
          {renderImage
            ? renderImage(image, {
                context: "thumbnail",
                sizes: "",
              })
            : null}
        </View>
      </Pressable>
    </View>
  );
};
