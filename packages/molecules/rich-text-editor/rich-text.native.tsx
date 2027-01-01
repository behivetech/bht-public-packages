import { useBlock, type StylesFor } from "@behivetech/blocks.core/native";
import { useMemo, type ReactNode } from "react";
import {
  Image,
  Linking,
  Text,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { richText } from "./rich-text.block.native";
import {
  parseRichText,
  type RichTextElementNode,
  type RichTextNode,
} from "./rich-text-html";

export interface RichTextProps extends Omit<ViewProps, "style" | "children"> {
  /** Stored HTML to render: what `RichTextEditor` produces (paragraphs, headings 2 and 3, bold, italic, lists, the checklist, quotes, links, images and line breaks). Anything else is shown as its text. */
  html: string;
  /** Called with the address of a link that was pressed, in place of opening it. It receives every address, unchecked: the stored HTML can hold any scheme (`javascript:`, `intent:` and the like), so vet the address (an allow-list of schemes) before you open it. By default only `https:`, `http:`, `mailto:` and `tel:` links open through React Native's `Linking`; any other address does nothing. */
  onLinkPress?: (href: string) => void;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof richText>;
}

/** The block's `useBlock` call, which the renderers take the types of its child styles from. */
const useRichTextBlock = (
  style: StyleProp<ViewStyle>,
  styles: StylesFor<typeof richText> | undefined,
) => useBlock(richText, {}, { style, styles });
type ChildProps = ReturnType<typeof useRichTextBlock>[1];
type ChildName = Parameters<ChildProps>[0];
type Tone = "paragraph" | "paragraphQuote" | "paragraphDone";

/** What the node renderers share: the block's styles by child, and what a pressed link does. */
interface Context {
  child: ChildProps;
  /** The press handler of a link, or nothing when pressing it does nothing. */
  press: (href: string) => (() => void) | undefined;
  /** The `styles` override of the component, for the blocks of the images it draws. */
  styles: StylesFor<typeof richText> | undefined;
}

const SAFE_LINK = /^(?:https?:|mailto:|tel:)/i;
const WEB_IMAGE = /^https?:\/\//i;
const INLINE_TAGS = new Set([
  "strong",
  "b",
  "em",
  "i",
  "a",
  "br",
  "span",
  "label",
]);
const HEADING_CHILDREN = { h2: "heading2", h3: "heading3" } as const;
/** The child that styles an inline element which only changes the text's look. */
const MARK_CHILDREN = new Map<string, ChildName>([
  ["strong", "strong"],
  ["b", "strong"],
  ["em", "em"],
  ["i", "em"],
]);
const RADIX = 10;
const BULLET = "•";
const CHECKED_BOX = "☑";
const UNCHECKED_BOX = "☐";
const FIRST_NUMBER = 1;

const isElement = (
  node: RichTextNode,
): node is Extract<RichTextNode, { type: "element" }> =>
  node.type === "element";

const isInline = (node: RichTextNode): boolean =>
  node.type === "text" || INLINE_TAGS.has(node.tag);

/** The whitespace at the ends of a run is markup layout (a newline before a block), not text. */
const trimEdges = (run: RichTextNode[]): RichTextNode[] =>
  run.map((node, index) => {
    let result = node;

    if (node.type === "text") {
      let { text } = node;

      if (index === 0) {
        text = text.trimStart();
      }
      if (index === run.length - 1) {
        text = text.trimEnd();
      }
      result = { ...node, text };
    }

    return result;
  });

const hasWords = (nodes: RichTextNode[]): boolean =>
  nodes.some((node) => node.type !== "text" || node.text.trim() !== "");

/** The inline content of a paragraph, heading or run: text, with bold, italic, links and line breaks nested in it. */
const renderInline = (
  nodes: RichTextNode[],
  context: Context,
  path: string,
): ReactNode[] =>
  nodes.map((node, index) => {
    const key = `${path}.${index}`;
    const mark =
      node.type === "element" ? MARK_CHILDREN.get(node.tag) : undefined;
    let result: ReactNode = null;

    if (node.type === "text") {
      result = node.text;
    } else if (node.tag === "br") {
      result = "\n";
    } else if (node.tag === "a") {
      const href = node.attrs.href ?? "";

      const onPress = context.press(href);

      result = (
        <Text
          key={key}
          {...context.child("link")}
          role={onPress ? "link" : undefined}
          onPress={onPress}
        >
          {renderInline(node.children, context, key)}
        </Text>
      );
    } else if (mark !== undefined) {
      result = (
        <Text key={key} {...context.child(mark)}>
          {renderInline(node.children, context, key)}
        </Text>
      );
    } else {
      result = renderInline(node.children, context, key);
    }

    return result;
  });

/** The aspect ratios an image frame can take besides the 3 to 2 of the block's own, by the variant that sets them. */
const IMAGE_RATIOS = [
  ["ratio_1_1", 1],
  ["ratio_4_3", 4 / 3],
  ["ratio_16_9", 16 / 9],
  ["ratio_3_4", 3 / 4],
  ["ratio_2_3", 2 / 3],
  ["ratio_9_16", 9 / 16],
] as const;
const DEFAULT_RATIO = 3 / 2;

/** The variant of the frame nearest the ratio of the stored `width` and `height`, or none for the default 3 to 2. */
const getRatioVariant = (width: number, height: number) => {
  const wanted = width / height;
  const distance = (ratio: number) => Math.abs(Math.log(ratio / wanted));
  let best: (typeof IMAGE_RATIOS)[number][0] | undefined;
  let bestDistance = distance(DEFAULT_RATIO);

  for (const [variant, ratio] of IMAGE_RATIOS) {
    if (distance(ratio) < bestDistance) {
      best = variant;
      bestDistance = distance(ratio);
    }
  }

  return best;
};

const toSize = (value: string | undefined): number => {
  const size = Number.parseInt(value ?? "", RADIX);

  return Number.isNaN(size) || size <= 0 ? 0 : size;
};

interface RichTextImageProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  styles: StylesFor<typeof richText> | undefined;
}

/**
 * One image, in a frame of its own: a remote image has no size until it loads, so the frame takes the ratio of
 * the stored `width` and `height` (the nearest of a few, so the style stays the block's own) and 3 to 2 without.
 */
const RichTextImage = ({
  src,
  alt,
  width,
  height,
  styles,
}: RichTextImageProps) => {
  const variant =
    width > 0 && height > 0 ? getRatioVariant(width, height) : undefined;
  const [, childProps] = useBlock(
    richText,
    variant ? { [variant]: true } : {},
    { styles },
  );

  return (
    <Image
      {...childProps("image")}
      source={{ uri: src }}
      alt={alt}
      accessible={alt !== ""}
      resizeMode="contain"
    />
  );
};

const renderImage = (node: RichTextNode, context: Context, key: string) => {
  const attrs = isElement(node) ? node.attrs : {};
  const src = attrs.src ?? "";

  return WEB_IMAGE.test(src) ? (
    <RichTextImage
      key={key}
      src={src}
      alt={attrs.alt ?? ""}
      width={toSize(attrs.width)}
      height={toSize(attrs.height)}
      styles={context.styles}
    />
  ) : null;
};

const getListStart = (node: RichTextNode): number => {
  const start = isElement(node)
    ? Number.parseInt(node.attrs.start ?? "", RADIX)
    : NaN;

  return Number.isNaN(start) ? FIRST_NUMBER : start;
};

/** One list item: its marker beside its blocks. A checklist item is a checkbox, named by its text. */
const renderItem = (
  item: RichTextElementNode,
  marker: string,
  context: Context,
  path: string,
): ReactNode => {
  const isTask = item.attrs["data-type"] === "taskItem";
  const isDone = item.attrs["data-checked"] === "true";
  // A checklist item holds its checkbox in a `label` (drawn here as the marker) and its text in a `div`.
  const content = isTask
    ? item.children.filter((node) => !isElement(node) || node.tag !== "label")
    : item.children;
  const tone: Tone = isTask && isDone ? "paragraphDone" : "paragraph";
  const checkable = isTask
    ? {
        accessible: true,
        role: "checkbox" as const,
        // a stored list is read, not edited, so its checkboxes cannot be changed
        accessibilityState: { checked: isDone, disabled: true },
      }
    : {};

  return (
    <View key={path} {...context.child("item")} {...checkable}>
      <Text
        {...context.child("marker")}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {marker}
      </Text>
      <View {...context.child("itemBody")}>
        {renderBlocks(content, context, tone, path)}
      </View>
    </View>
  );
};

const renderList = (
  node: RichTextElementNode,
  context: Context,
  path: string,
) => {
  const isTaskList = node.attrs["data-type"] === "taskList";
  const start = getListStart(node);
  const items = node.children.filter(
    (child): child is RichTextElementNode =>
      isElement(child) && child.tag === "li",
  );

  return (
    <View key={path} {...context.child("list")}>
      {items.map((item, index) => {
        let marker = BULLET;

        if (isTaskList) {
          marker =
            item.attrs["data-checked"] === "true" ? CHECKED_BOX : UNCHECKED_BOX;
        } else if (node.tag === "ol") {
          marker = `${start + index}.`;
        }

        return renderItem(item, marker, context, `${path}.${index}`);
      })}
    </View>
  );
};

/** A block element: a paragraph, a heading, a list, a quote or an image. */
const renderBlock = (
  node: RichTextElementNode,
  context: Context,
  tone: Tone,
  path: string,
): ReactNode => {
  let result: ReactNode = null;

  if (node.tag === "p") {
    result = (
      <Text key={path} {...context.child(tone)}>
        {renderInline(node.children, context, path)}
      </Text>
    );
  } else if (node.tag === "h2" || node.tag === "h3") {
    result = (
      <Text
        key={path}
        {...context.child(HEADING_CHILDREN[node.tag])}
        role="heading"
      >
        {renderInline(node.children, context, path)}
      </Text>
    );
  } else if (node.tag === "ul" || node.tag === "ol") {
    result = renderList(node, context, path);
  } else if (node.tag === "blockquote") {
    result = (
      <View key={path} {...context.child("quote")}>
        {renderBlocks(node.children, context, "paragraphQuote", path)}
      </View>
    );
  } else if (node.tag === "img") {
    result = renderImage(node, context, path);
  } else {
    result = renderBlocks(node.children, context, tone, path);
  }

  return result;
};

/**
 * Hoisted, because it and `renderItem` and `renderBlock` call each other.
 *
 * Blocks and the loose text between them: a run of inline nodes with words in it is one paragraph, and a
 * block element is drawn by its own renderer. Whitespace between two blocks is dropped.
 */
function renderBlocks(
  nodes: RichTextNode[],
  context: Context,
  tone: Tone,
  path: string,
): ReactNode[] {
  const out: ReactNode[] = [];
  let run: RichTextNode[] = [];

  const flush = (at: number) => {
    if (hasWords(run)) {
      out.push(
        <Text key={`${path}.run${at}`} {...context.child(tone)}>
          {renderInline(trimEdges(run), context, `${path}.run${at}`)}
        </Text>,
      );
    }
    run = [];
  };

  nodes.forEach((node, index) => {
    if (isInline(node)) {
      run.push(node);
    } else if (isElement(node)) {
      flush(index);
      out.push(renderBlock(node, context, tone, `${path}.${index}`));
    }
  });
  flush(nodes.length);

  return out;
}

/**
 * What pressing a link does: `onLinkPress` gets every link that has an address, and without it `Linking` opens the
 * ones whose scheme is safe (web, mail, phone).
 */
const getPress =
  (onLinkPress: ((href: string) => void) | undefined): Context["press"] =>
  (href) => {
    let press: (() => void) | undefined;

    if (href !== "" && onLinkPress) {
      press = () => onLinkPress(href);
    } else if (SAFE_LINK.test(href)) {
      // a refused address (no app to open it) is not an error of the text's
      press = () => {
        Linking.openURL(href).catch(() => undefined);
      };
    }

    return press;
  };

/**
 * The React Native renderer of RichText: the same block as the web one, drawing the HTML `RichTextEditor`
 * stores with React Native's `Text`, `View` and `Image`. A link is pressable and has the link role; `onLinkPress`
 * gets every link that has an address, and without it `Linking` opens web, mail and phone ones. A checklist item
 * is a read-only checkbox named by its text, and an image is shown from an `https:` or `http:` address in a frame of the
 * ratio its stored width and height give (3 to 2 without them). A link inside a paragraph is part of the
 * paragraph's text, so a screen reader reaches it through the paragraph's links, not as an item of its own. The HTML
 * is read as text and elements, never run, but sanitize it on save all the same.
 */
export const RichText = ({
  html,
  onLinkPress,
  style,
  styles,
  ...rest
}: RichTextProps) => {
  const [rootProps, childProps] = useRichTextBlock(style, styles);
  const nodes = useMemo(() => parseRichText(html), [html]);
  const context: Context = {
    child: childProps,
    press: getPress(onLinkPress),
    styles,
  };

  return (
    <View {...rest} {...rootProps}>
      {renderBlocks(nodes, context, "paragraph", "n")}
    </View>
  );
};
