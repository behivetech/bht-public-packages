import { Spinner } from "@behivetech/atoms.spinner";
import { useBlock, type StylesFor } from "@behivetech/blocks.core/native";
import { ImageIcon } from "@behivetech/icons.image";
import { Image, Text, View } from "react-native";
import { galleryLightboxStage } from "./gallery-lightbox-stage.block.native";
import {
  type GalleryImage,
  type GalleryLabels,
  type GalleryRenderImage,
} from "./gallery-types";
import { useImageLoad } from "./use-image-load";

export interface GalleryLightboxStageProps {
  image: GalleryImage;
  labels: GalleryLabels;
  /** Draws the image; without it the stage draws a React Native `Image`, with a spinner while it loads and a message when it fails */
  renderImage?: GalleryRenderImage;
  /** The width of one page of the lightbox's pager, measured on the device; without it the stage takes the room it is given */
  width?: number;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof galleryLightboxStage>;
}

/**
 * The lightbox's image area. While the image loads it shows a placeholder and a spinner; a failed image shows a
 * message. Each page of the lightbox's pager is a stage of its own, keyed by the image's position, so a bitmap
 * is never left on screen under another image's counter.
 */
export const GalleryLightboxStage = ({
  image,
  labels,
  renderImage,
  width,
  styles,
}: GalleryLightboxStageProps) => {
  const [rootProps, childProps] = useBlock(
    galleryLightboxStage,
    {},
    { style: width === undefined ? undefined : { width }, styles },
  );
  const { status, onLoad, onError } = useImageLoad();
  // a `renderImage` of the app's own draws an element this stage cannot hear the load of
  const isTracked = renderImage === undefined;
  const isLoading = isTracked && status === "loading";
  const isError = isTracked && status === "error";

  return (
    <View {...rootProps}>
      <View {...childProps("track")}>
        <View {...childProps("image")}>
          {isLoading ? (
            <View {...childProps("placeholder")}>
              <View {...childProps("placeholderFill")} />
            </View>
          ) : null}
          {isError ? (
            <View {...childProps("failed")}>
              <ImageIcon size="lg" />
              <Text {...childProps("failedLabel")}>{labels.failed}</Text>
            </View>
          ) : null}
          {isTracked && !isError ? (
            <Image
              {...childProps("bitmap")}
              source={{ uri: image.src }}
              resizeMode="contain"
              accessibilityLabel={image.alt}
              role="img"
              onLoad={onLoad}
              onError={onError}
            />
          ) : null}
          {renderImage
            ? renderImage(image, {
                context: "lightbox",
                sizes: "",
              })
            : null}
        </View>
        {isLoading ? (
          <Spinner
            {...childProps("spinner")}
            size="lg"
            label={labels.loading}
          />
        ) : null}
      </View>
    </View>
  );
};
