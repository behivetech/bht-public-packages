import {
  useSafeArea,
  type OverlayRect,
  type SafeAreaInsets,
} from "@behivetech/blocks.core/native";
import { useRef, useState, type RefObject } from "react";
import {
  I18nManager,
  type LayoutChangeEvent,
  type PressableInstance,
  type ViewInstance,
} from "react-native";

/** The gap between the trigger and the menu, in dp: the web's `sideOffset`. */
const GAP = 4;
/** How close the menu comes to an edge of the safe area, in dp. */
const EDGE = 8;

/** A laid-out size, in dp. */
interface MenuSize {
  readonly width: number;
  readonly height: number;
}

/** What the native menu is placed from, all of it in the coordinates of the layer it is drawn in. */
interface MenuPlace {
  /** Where the trigger is. */
  readonly anchor: OverlayRect;
  /** The menu's own size, laid out before it is placed, with no limit of the placement. */
  readonly menu: MenuSize;
  /** The layer the menu is drawn in: the whole window of its `Modal`. */
  readonly layer: MenuSize;
  /** The device's safe-area insets. */
  readonly insets: SafeAreaInsets;
  readonly align: "start" | "center" | "end";
  /** Whether the app is laid out right to left (`I18nManager.isRTL`): `start` is then the trigger's right edge. */
  readonly rightToLeft: boolean;
}

/**
 * Where the native menu sits, as the style that places it: below its trigger, or above it when it does not fit
 * below and there is more room above, as the web's menu flips; lined up with the trigger's start edge, center or
 * end edge (`align`); and moved back inside the safe area, 8 dp from its edges, when it would leave it. It is never
 * taller or wider than the room it has there, so a long menu scrolls and a long label wraps.
 *
 * The offset along the row is `start`: React Native reads it as the edge the layout begins at (the right one in a
 * right-to-left app), while a measured place counts from the left.
 */
const placeMenu = ({
  anchor,
  menu,
  layer,
  insets,
  align,
  rightToLeft,
}: MenuPlace): Readonly<Record<string, number>> => {
  const top = insets.top + EDGE;
  const bottom = layer.height - insets.bottom - EDGE;
  const left = insets.left + EDGE;
  const room = Math.max(layer.width - insets.right - EDGE - left, 0);
  // the width the menu is drawn at: a menu measured wider than the room is held to it
  const width = Math.min(menu.width, room);
  const below = bottom - (anchor.y + anchor.height + GAP);
  const above = anchor.y - GAP - top;
  const side: Readonly<Record<string, number>> =
    menu.height <= below || below >= above
      ? { top: anchor.y + anchor.height + GAP, maxHeight: Math.max(below, 0) }
      : {
          bottom: layer.height - anchor.y + GAP,
          maxHeight: Math.max(above, 0),
        };
  // the menu's left edge for each alignment, counted from the left as the anchor is
  const lined = {
    start: rightToLeft ? anchor.x + anchor.width - width : anchor.x,
    center: anchor.x + (anchor.width - width) / 2,
    end: rightToLeft ? anchor.x : anchor.x + anchor.width - width,
  };
  const x = Math.max(left, Math.min(lined[align], left + room - width));

  return {
    ...side,
    start: rightToLeft ? layer.width - x - width : x,
    maxWidth: room,
  };
};

/** Where the trigger and the layer are once both are measured: the trigger in the layer's own coordinates. */
interface Frame {
  readonly anchor: OverlayRect;
  readonly layer: MenuSize;
}

/** What `useMenuPlace` returns. */
interface MenuPlacing {
  /** The ref of the button around the trigger. */
  readonly opener: RefObject<PressableInstance | null>;
  /** The ref of the view that fills the menu's window. */
  readonly layer: RefObject<ViewInstance | null>;
  /** The layer's `onLayout`: measures the layer and the trigger. */
  readonly measureFrame: () => void;
  /** The menu's `onLayout`: takes the menu's own size from its first layout. */
  readonly measureMenu: (event: LayoutChangeEvent) => void;
  /** The style that places the menu, or `undefined` until it can be placed. */
  readonly place: Readonly<Record<string, number>> | undefined;
}

/**
 * The measuring of the native menu: refs for its opener and its layer, the handlers their layouts call, and the
 * style that places the menu (`placeMenu`), or `undefined` until the trigger, the layer and the menu's own size are
 * all known. The layer fills the menu's window: each time it is laid out (the menu opens, the phone turns) it and
 * the trigger are measured, so the trigger's place is known in the layer's coordinates. The menu's own size is taken
 * from its first layout, while it is unseen; once placed, the room it is given limits it, so a later layout does
 * not move it to the other side. A menu that closes is measured again when it next opens.
 *
 * @param isOpen Whether the menu is open.
 * @param align How the menu lines up with its trigger.
 */
export const useMenuPlace = (
  isOpen: boolean,
  align: MenuPlace["align"],
): MenuPlacing => {
  const insets = useSafeArea();
  const opener = useRef<PressableInstance>(null);
  const layer = useRef<ViewInstance>(null);
  const [frame, setFrame] = useState<Frame>();
  const [menu, setMenu] = useState<MenuSize>();

  // React allows this update while rendering, for state that follows a prop: the trigger may move while it is closed
  if (!isOpen && (frame || menu)) {
    setFrame(undefined);
    setMenu(undefined);
  }

  const measureFrame = () => {
    layer.current?.measureInWindow((x, y, width, height) => {
      // a view that is not laid out yet reports no size: its next layout measures again
      if (width > 0 && height > 0) {
        opener.current?.measureInWindow((triggerX, triggerY, w, h) => {
          setFrame({
            anchor: { x: triggerX - x, y: triggerY - y, width: w, height: h },
            layer: { width, height },
          });
        });
      }
    });
  };
  const measureMenu = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;

    setMenu((current) => current ?? { width, height });
  };

  return {
    opener,
    layer,
    measureFrame,
    measureMenu,
    place:
      frame && menu
        ? placeMenu({
            ...frame,
            menu,
            insets,
            align,
            rightToLeft: I18nManager.isRTL,
          })
        : undefined,
  };
};
