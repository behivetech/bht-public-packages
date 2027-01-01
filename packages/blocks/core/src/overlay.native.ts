import {
  createContext,
  createElement,
  Fragment,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { Dimensions, I18nManager, Modal, View } from "react-native";
import { BlockBrandContext, BlockSchemeContext } from "./block-scheme.js";
import {
  createOverlayStore,
  mountHost,
  nextOverlayId,
  placeBeside,
  subscribeToTopHost,
  topHost,
  type OverlayAnchor,
  type OverlayRect,
  type OverlayStore,
} from "./overlay-store.js";
import { useSafeArea } from "./safe-area.native.js";
import { warnInDevelopment } from "./warn.js";

/*
 * The overlay layer of native: where a toast and a tooltip are drawn, above everything else on screen. React
 * Native has no fixed positioning and no portal, and its `Modal` is a window of its own above the app, so a
 * host keeps the content the portals hand it and draws it in a layer over what is beside it: one host at the
 * root of the app, and one inside every `Modal` the registry opens. A portal draws in the host on top.
 */

/** How many windows deep an element is (0 in the app's own, one more inside each `OverlayWindow`), and whether its window is shown. */
const WindowContext = createContext({ depth: 0, visible: true });

const FILL = {
  position: "absolute",
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
} as const;

/**
 * The layer itself: the last element of the view it covers, and above the ones before it whatever they set.
 * `zIndex` orders overlapping views of one parent on iOS, and Android draws a view with an `elevation` over
 * one with less, whatever their order and `zIndex`, so the layer takes both. It has no background, so the
 * elevation casts no shadow.
 */
const ON_TOP = 1000;
const LAYER = { ...FILL, zIndex: ON_TOP, elevation: ON_TOP } as const;

/** What a host element of React Native gives through its ref, as far as the layer reads it. */
interface Measurable {
  measureInWindow: (
    callback: (x: number, y: number, width: number, height: number) => void,
  ) => void;
}

/** The whole window: where a layer is taken to be until it has been measured. */
const windowRect = (): OverlayRect => ({
  x: 0,
  y: 0,
  ...Dimensions.get("window"),
});

const sameRect = (one: OverlayRect, other: OverlayRect): boolean =>
  one.x === other.x &&
  one.y === other.y &&
  one.width === other.width &&
  one.height === other.height;

/**
 * The layer of one host: every entry of its store, over what the host sits beside. It takes no touch itself,
 * so what is under it stays usable. Anchored content is placed from where the layer is in the window, which is
 * the whole window at the root of an app and of a `Modal`; a layer anywhere else is measured and the content
 * moves to its place. `placeBeside` writes that place for the direction the app is laid out in.
 */
const Layer = ({ store }: { store: OverlayStore }) => {
  const entries = useSyncExternalStore(
    store.subscribe,
    store.entries,
    store.entries,
  );
  const view = useRef<Measurable | null>(null);
  const [frame, setFrame] = useState(windowRect);
  const measure = () => {
    view.current?.measureInWindow((x, y, width, height) => {
      const next = { x, y, width, height };

      // a view that is not laid out yet reports no size: keep the place it was taken to be in
      if (width > 0 && height > 0) {
        setFrame((current) => (sameRect(current, next) ? current : next));
      }
    });
  };

  return entries.length === 0
    ? null
    : createElement(
        View,
        {
          ref: (node: Measurable | null) => {
            view.current = node;
          },
          style: LAYER,
          pointerEvents: "box-none",
          collapsable: false,
          onLayout: measure,
        },
        entries.map(({ id, node, anchor }) =>
          anchor
            ? createElement(
                View,
                {
                  key: id,
                  style: placeBeside(anchor, frame, I18nManager.isRTL),
                  pointerEvents: "box-none",
                },
                node,
              )
            : createElement(Fragment, { key: id }, node),
        ),
      );
};

/** The props of `OverlayHost`. */
export interface OverlayHostProps {
  /** What the layer is drawn over: the app. Leave it out to place the host as an element of its own, after what it covers. */
  children?: ReactNode;
}

/**
 * The layer a native `Toast` and `Tooltip` draw in, above everything else on screen. Mount it once, around the
 * app:
 *
 * ```tsx
 * <OverlayHost>
 *   <App />
 * </OverlayHost>
 * ```
 *
 * It adds no view around its children, so the app's layout is unchanged, and the layer itself exists only while
 * something is shown in it. The layer covers the view the host is in, so mount it where that view fills the
 * screen (the root). With no children it is the layer alone: put `<OverlayHost />` last inside the view it is
 * to cover, which is how a renderer gives a window of its own (`OverlayWindow`) a layer inside its dialog.
 *
 * @param props `children`, which the layer is drawn over.
 */
export const OverlayHost = ({ children }: OverlayHostProps): ReactNode => {
  const { depth, visible } = useContext(WindowContext);
  const [store] = useState(createOverlayStore);

  // A layout effect, so it runs before the portals' passive effects of the same commit. Only while its window is
  // shown: iOS keeps a closing `Modal`'s content until it is gone, and what is shown then belongs in the one below.
  useLayoutEffect(
    () => (visible ? mountHost(store, depth) : undefined),
    [store, depth, visible],
  );

  return createElement(
    Fragment,
    null,
    children,
    createElement(Layer, { store }),
  );
};

/** The props of `OverlayPortal`. */
export interface OverlayPortalProps {
  /** What to draw in the layer: elements, as inside a `View` (React Native draws text only inside a `Text`). */
  children?: ReactNode;
  /**
   * A place in the window to sit beside, as `measureInWindow` reports it, and the side to sit on: the content
   * is placed against that edge, and its own margin is the gap. Above and below, it is level with the place's
   * start edge, or with its end edge when that leaves it more room; beside, with the place's top. It is never
   * wider than the room from there to the edge of the layer, so a long text wraps before it leaves the screen;
   * it is not moved to another side when it has no room on the one asked for. Without an anchor the content
   * fills the layer.
   */
  anchor?: OverlayAnchor;
  /** Keeps content that fills the layer inside the device's safe area: clear of the notch, the status bar and the home indicator. */
  safeArea?: boolean;
}

/**
 * Draws its children in the `OverlayHost` layer on top, above everything else on screen, in place of where
 * this element sits: nothing clips them, nothing is painted over them, and they take no room in the layout
 * around this element. The host on top is the one in the window on top (a dialog that is open, else the app),
 * so what is shown while a dialog is open is drawn over the dialog, and moves back when it closes. The host
 * renders the children, so they read the React contexts above the host, not the ones above this element; only
 * the color scheme and the brand set where the portal sits (`BlockSchemeProvider`) are carried over.
 *
 * With no host to draw in, content that fills the layer is drawn where the portal sits, over its parent, and
 * anchored content is not drawn at all (development says so): an app mounts `OverlayHost` at its root.
 *
 * @param props The content, and where it sits.
 */
export const OverlayPortal = ({
  children,
  anchor,
  safeArea = false,
}: OverlayPortalProps): ReactNode => {
  const target = useSyncExternalStore(subscribeToTopHost, topHost, topHost);
  const scheme = useContext(BlockSchemeContext);
  const brand = useContext(BlockBrandContext);
  const insets = useSafeArea();
  const [id] = useState(nextOverlayId);
  const content = createElement(
    BlockSchemeContext.Provider,
    { value: scheme },
    createElement(BlockBrandContext.Provider, { value: brand }, children),
  );
  const node = anchor
    ? content
    : createElement(
        View,
        {
          style: safeArea
            ? {
                position: "absolute",
                top: insets.top,
                right: insets.right,
                bottom: insets.bottom,
                left: insets.left,
              }
            : FILL,
          pointerEvents: "box-none",
        },
        content,
      );
  const isLost = target === undefined && anchor !== undefined;

  useEffect(() => {
    // every render: the host draws what this element would have drawn
    target?.set({ id, node, anchor });
  });
  useEffect(() => () => target?.remove(id), [target, id]);
  useEffect(() => {
    // the host read during render can be one commit behind: ask the store again
    if (isLost && topHost() === undefined) {
      warnInDevelopment(
        () =>
          "an OverlayPortal with an anchor has no OverlayHost to draw in, so its content is not shown: wrap the app in <OverlayHost> (from @behivetech/blocks.core/native)",
      );
    }
  }, [isLost]);

  return target === undefined && anchor === undefined ? node : null;
};

/** The props of `OverlayWindow`: the ones of React Native's `Modal` that the registry's dialogs and sheets set. */
export interface OverlayWindowProps {
  /** Whether the window is shown; a `Modal` that is not shown renders nothing */
  visible?: boolean;
  /** Whether what is under the window shows through where the content does not cover it */
  transparent?: boolean;
  /** Android: whether the window draws under the status bar */
  statusBarTranslucent?: boolean;
  /** How the window appears */
  animationType?: "none" | "slide" | "fade";
  /** Called for the Android back button, and for a dismiss gesture on iOS */
  onRequestClose?: () => void;
  /** The content of the window */
  children?: ReactNode;
}

/**
 * React Native's `Modal` for a renderer that opens a window (a dialog, a drawer, a sheet): it tells the hosts
 * inside it that they are one window further up, so the host on top is the innermost window's, whatever order
 * the windows mounted in, and whether the window is shown (`visible` is not false, nor its parent's). A `Modal`
 * is a native window above the app's, so a toast drawn in the app's own layer would be under it: put
 * `<OverlayHost />` last inside the view that fills the window, and what is shown while the window is open is
 * drawn there. Inside the view that carries `accessibilityViewIsModal` where there is one, or VoiceOver, which
 * leaves that view's siblings out, cannot reach it.
 *
 * @param props The props of `Modal` it passes on, and the content.
 */
export const OverlayWindow = ({
  children,
  ...modal
}: OverlayWindowProps): ReactNode => {
  const parent = useContext(WindowContext);
  const depth = parent.depth + 1;
  const visible = parent.visible && modal.visible !== false;
  const inside = useMemo(() => ({ depth, visible }), [depth, visible]);

  return createElement(
    Modal,
    modal,
    createElement(WindowContext.Provider, { value: inside }, children),
  );
};
