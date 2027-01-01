import { Button } from "@behivetech/atoms.button";
import { Modal } from "@behivetech/atoms.modal";
import {
  useBlock,
  useReducedMotion,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import { ArrowLeftIcon } from "@behivetech/icons.arrow-left";
import { ArrowRightIcon } from "@behivetech/icons.arrow-right";
import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  FlatList,
  Platform,
  Text,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { galleryLightbox } from "./gallery-lightbox.block.native";
import { GalleryLightboxStage } from "./gallery-lightbox-stage.native";
import {
  type GalleryImage,
  type GalleryLabels,
  type GalleryRenderImage,
} from "./gallery-types";

export interface GalleryLightboxProps {
  /** Every image of the gallery, in order: the pager pages through them */
  images: GalleryImage[];
  /** The position in `images[]` of the image showing */
  index: number;
  labels: GalleryLabels;
  /** Draws the image; without it the lightbox draws a React Native `Image` */
  renderImage?: GalleryRenderImage;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof galleryLightbox>;
}

/**
 * The native lightbox: a fullscreen `Modal` with a counter title, Close, the images in a horizontal pager with
 * the caption of the one showing, and Previous and Next. A swipe pages to the next or the previous image and
 * the counter follows; Previous and Next scroll the pager, without animating while the device asks for reduced
 * motion. It does not wrap: Previous is disabled on the first image and Next on the last. Only the page showing
 * is read by a screen reader. The counter ("Image 4 of 12") is a polite live region on Android and is announced
 * on iOS, so each step is heard. There is no arrow-key navigation or focus return on native.
 */
export const GalleryLightbox = ({
  images,
  index,
  labels,
  renderImage,
  onIndexChange,
  onClose,
  styles,
}: GalleryLightboxProps) => {
  const [rootProps, childProps] = useBlock(galleryLightbox, {}, { styles });
  const total = images.length;
  const image = images[index];
  const counter = labels.counter
    .replace("{current}", String(index + 1))
    .replace("{total}", String(total));
  const name = `${labels.image} ${counter}`;
  const hasOpened = useRef(false);
  const reducedMotion = useReducedMotion();
  const pager = useRef<FlatList<GalleryImage>>(null);
  // the page the pager shows, so a step that came from a swipe does not scroll it again
  const shownPage = useRef(index);
  // a page is as wide as the pager: the window's width until the pager has been measured
  const { width: windowWidth } = useWindowDimensions();
  const [measuredWidth, setMeasuredWidth] = useState(0);
  const pageWidth = measuredWidth > 0 ? measuredWidth : windowWidth;
  // the page width the pager was last scrolled for
  const shownWidth = useRef(pageWidth);

  // The dialog's own name is read as it opens; later steps are announced here. React Native speaks a live
  // region on Android only, so iOS is told through `announceForAccessibility`.
  useEffect(() => {
    if (hasOpened.current && Platform.OS === "ios") {
      AccessibilityInfo.announceForAccessibility(name);
    }
    hasOpened.current = true;
  }, [name]);

  // Scrolls the pager to the image showing: after a step from Previous or Next, and after the pages took a new
  // width (the phone turned), which moves every page. After the render, so the pages already have that width:
  // Android clamps an offset past the end of what is laid out.
  useEffect(() => {
    const turned = shownWidth.current !== pageWidth;

    if (pageWidth > 0 && (turned || shownPage.current !== index)) {
      pager.current?.scrollToOffset({
        offset: index * pageWidth,
        animated: !turned && !reducedMotion,
      });
    }
    shownPage.current = index;
    shownWidth.current = pageWidth;
  }, [index, pageWidth, reducedMotion]);

  const measure = (event: LayoutChangeEvent) => {
    const { width } = event.nativeEvent.layout;

    if (width > 0) {
      setMeasuredWidth(width);
    }
  };
  // A drag let go on a page ends with no momentum event, so it settles here; let go anywhere else, the pager
  // snaps on and its momentum end settles it, so a page is never reported before the pager has landed on it.
  const settleDrag = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const pages = event.nativeEvent.contentOffset.x / pageWidth;

    if (Math.abs(pages - Math.round(pages)) * pageWidth < 1) {
      settle(event);
    }
  };
  const settle = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (pageWidth > 0) {
      const page = Math.min(
        total - 1,
        Math.max(0, Math.round(event.nativeEvent.contentOffset.x / pageWidth)),
      );

      shownPage.current = page;
      if (page !== index) {
        onIndexChange(page);
      }
    }
  };

  return (
    <Modal
      size="fullscreen"
      closeLabel={labels.close}
      title={counter}
      accessibilityLabel={name}
      onClose={onClose}
    >
      <View {...rootProps}>
        <FlatList
          {...childProps("pages")}
          ref={pager}
          data={images}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={index}
          // the image showing and the next, so a swipe forward finds it loading already
          initialNumToRender={2}
          windowSize={3}
          keyExtractor={(item, position) => `${item.src}:${position}`}
          getItemLayout={(_, position) => ({
            length: pageWidth,
            offset: pageWidth * position,
            index: position,
          })}
          onLayout={measure}
          onScrollEndDrag={settleDrag}
          onMomentumScrollEnd={settle}
          renderItem={({ item, index: position }) => (
            // only the page showing is read: the others are off screen
            <View
              accessibilityElementsHidden={position !== index}
              importantForAccessibility={
                position === index ? "auto" : "no-hide-descendants"
              }
            >
              <GalleryLightboxStage
                image={item}
                labels={labels}
                renderImage={renderImage}
                width={pageWidth}
              />
            </View>
          )}
        />
        {image?.caption ? (
          <Text {...childProps("caption")}>{image.caption}</Text>
        ) : null}
        <View {...childProps("steps")}>
          <Button
            {...childProps("previous")}
            variant="secondary"
            size="lg"
            iconOnly
            accessibilityLabel={labels.previous}
            disabled={index <= 0}
            onPress={() => onIndexChange(index - 1)}
          >
            <ArrowLeftIcon />
          </Button>
          <Button
            {...childProps("next")}
            variant="secondary"
            size="lg"
            iconOnly
            accessibilityLabel={labels.next}
            disabled={index >= total - 1}
            onPress={() => onIndexChange(index + 1)}
          >
            <ArrowRightIcon />
          </Button>
        </View>
        <Text
          {...childProps("visuallyHidden")}
          accessibilityLiveRegion="polite"
        >
          {name}
        </Text>
      </View>
    </Modal>
  );
};
