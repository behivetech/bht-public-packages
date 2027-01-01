import {
  holdsText,
  useBlock,
  useReducedMotion,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import { useRef, type ReactNode } from "react";
import {
  ScrollView,
  Text,
  View,
  type LayoutChangeEvent,
  type ScrollViewInstance,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { printDocument } from "./print-document.block.native";
import type { PrintDocumentSection } from "./print-document";

// The type the web renderer owns, re-exported so the native entry declares the same name. A native file's
// import of its own stem means the web file in the native declarations (`emitNativeDeclarations`).
export type { PrintDocumentSection } from "./print-document";

export interface PrintDocumentProps extends Omit<
  ScrollViewProps,
  "style" | "children" | "contentContainerStyle"
> {
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof printDocument>;
  /** The cover page content. Omit it for a document without a cover */
  cover?: ReactNode;
  /** The heading of the contents page, which lists every section in order with no page numbers; pressing an entry scrolls to its section. Omit it for no contents page */
  toc?: string;
  /** The sections in reading order, one after another */
  sections: PrintDocumentSection[];
}

/**
 * The React Native renderer of PrintDocument: the same cover, contents and sections on a plain scrollable view,
 * in sheets drawn in the scheme of the device. Everything that is for paper is web only and is left out: the
 * page breaks, the `@page` size and margins, the running title (so there is no `runningTitle` prop), and the
 * print look, since a native screen is never printed. A string given as the cover is the document's title, a
 * heading larger than the contents heading; a string given as a section's content is drawn in a `Text`; any other
 * node is rendered as it is.
 */
export const PrintDocument = ({
  cover,
  toc,
  sections,
  style,
  styles,
  ...rest
}: PrintDocumentProps) => {
  const [rootProps, childProps] = useBlock(
    printDocument,
    {},
    { style, styles },
  );
  const scrollRef = useRef<ScrollViewInstance>(null);
  // where each section starts, from its layout; the sheets are direct children of the scroll content
  const offsets = useRef<Record<string, number>>({});
  const reducedMotion = useReducedMotion();

  const remember = (id: string) => (event: LayoutChangeEvent) => {
    offsets.current[id] = event.nativeEvent.layout.y;
  };
  const jumpTo = (id: string) =>
    scrollRef.current?.scrollTo({
      y: offsets.current[id] ?? 0,
      animated: !reducedMotion,
    });
  const body = (content: ReactNode) =>
    holdsText(content) ? (
      <Text {...childProps("body")}>{content}</Text>
    ) : (
      content
    );

  return (
    <ScrollView ref={scrollRef} {...rest} {...rootProps}>
      {cover ? (
        <View {...childProps("cover")}>
          {holdsText(cover) ? (
            <Text {...childProps("title")} role="heading">
              {cover}
            </Text>
          ) : (
            cover
          )}
        </View>
      ) : null}
      {toc && sections.length > 0 ? (
        <View {...childProps("toc")} role="navigation" accessibilityLabel={toc}>
          <Text {...childProps("tocHeading")} role="heading">
            {toc}
          </Text>
          <View {...childProps("tocList")} role="list">
            {sections.map(({ id, title }, index) => (
              <View key={id} {...childProps("tocItem")} role="listitem">
                <Text
                  {...childProps("tocLink")}
                  role="link"
                  onPress={() => jumpTo(id)}
                >
                  {`${index + 1}. ${title}`}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}
      {sections.map(({ id, title, content }) => (
        <View key={id} {...childProps("section")} onLayout={remember(id)}>
          <Text {...childProps("sectionTitle")} role="heading">
            {title}
          </Text>
          {body(content)}
        </View>
      ))}
    </ScrollView>
  );
};
