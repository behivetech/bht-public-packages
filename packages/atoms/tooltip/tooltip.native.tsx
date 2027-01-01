import {
  assignRef,
  OverlayPortal,
  useBlock,
  type OverlayRect,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import {
  isValidElement,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ElementType,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  Text,
  type GestureResponderEvent,
} from "react-native";
import { tooltip } from "./tooltip.block.native";
import type { TooltipSide } from "./tooltip";

// The type the web renderer owns, re-exported so the native entry declares the same name. A native file's
// import of its own stem means the web file in the native declarations (`emitNativeDeclarations`).
export type { TooltipSide } from "./tooltip";

/** How long a tooltip stays on screen after the long press that showed it, in ms. */
const VISIBLE_MS = 3000;
/** How long an element that takes no `onLongPress` is held before the tooltip shows, in ms: React Native's own long press. */
const HOLD_MS = 500;

const SIDE_KEYS = {
  top: "sideTop",
  right: "sideRight",
  bottom: "sideBottom",
  left: "sideLeft",
} as const;

export interface TooltipProps {
  /** Text shown in the tooltip. It is also announced as the trigger's hint, so an icon-only control still needs its own `accessibilityLabel` */
  label: string;
  /** Which side of the trigger to place the tooltip on; defaults to "top" */
  side?: TooltipSide;
  /** The element the tooltip describes, rendered as it is: it is given `onLongPress`, which shows the tooltip after its own, and a `ref`, which is how the tooltip finds it on screen */
  children: ReactElement;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof tooltip>;
}

/** What the trigger gives through its ref, as far as the tooltip reads it. */
interface Measurable {
  measureInWindow?: (
    callback: (x: number, y: number, width: number, height: number) => void,
  ) => void;
}

type PressHandler = (event: GestureResponderEvent) => void;

interface TriggerProps {
  disabled?: boolean;
  accessibilityHint?: string;
  ref?: Ref<Measurable>;
  onLongPress?: PressHandler;
  onStartShouldSetResponder?: (event: GestureResponderEvent) => boolean;
  onResponderGrant?: PressHandler;
  onResponderRelease?: PressHandler;
  onResponderTerminate?: PressHandler;
}

/**
 * Where a press landed in the window: a place with no size, for a trigger that cannot be measured. A press
 * that comes with no event (a test that fires `longPress` bare) lands at the window's corner.
 */
const pointOf = (event?: GestureResponderEvent): OverlayRect => ({
  x: event?.nativeEvent?.pageX ?? 0,
  y: event?.nativeEvent?.pageY ?? 0,
  width: 0,
  height: 0,
});

/**
 * The React Native renderer of Tooltip: the same block, with the same `label` and `side` props. There is no
 * hover on a phone, so the tooltip shows on a long press of the trigger, for a few seconds, and a screen
 * reader hears it as the trigger's hint and when it appears. There is no `className`, so restyle it with
 * `styles`; it has no arrow and no animation.
 *
 * The trigger is your own element, with no wrapper around it, so its layout is what it is without the
 * tooltip: it is given `onLongPress` (a `Pressable`, a `Text` and the registry's controls take it), the
 * responder handlers that time the hold for an element that does not (a `View`, an `Avatar`), and a `ref`.
 * A disabled trigger is the one exception: it is wrapped in a group that takes the long press for it.
 *
 * The tooltip is drawn in the app's `OverlayHost` (`@behivetech/blocks.core/native`), above everything else in
 * the window, against the side of the trigger: no ancestor clips it and no sibling paints over it. Above and
 * below, it is level with the trigger's start edge, or with its end edge when that leaves it more room (a
 * control in the far corner of the screen), and a long label wraps before it reaches the edge of the screen;
 * it does not move to another side when the one asked for has no room. Inside a dialog it is drawn in the
 * dialog's own layer. An app that mounts no `OverlayHost` shows no tooltip (development says so); the hint and
 * the announcement still reach a screen reader.
 */
export const Tooltip = ({
  label,
  side = "top",
  children,
  styles,
}: TooltipProps) => {
  // where the trigger is in the window while the tooltip shows; a new place each time it is shown
  const [anchor, setAnchor] = useState<OverlayRect>();
  const trigger = useRef<Measurable | null>(null);
  // the hold of an element that takes no `onLongPress`, while it is being timed
  const hold = useRef<ReturnType<typeof setTimeout>>(undefined);
  // when the tooltip was last shown, so one hold that is reported twice shows it once
  const shownAt = useRef(Number.NEGATIVE_INFINITY);
  const [, childProps] = useBlock(
    tooltip,
    { [SIDE_KEYS[side]]: true },
    { styles },
  );

  useEffect(() => {
    let hide: ReturnType<typeof setTimeout> | undefined;

    if (anchor) {
      hide = setTimeout(() => setAnchor(undefined), VISIBLE_MS);
    }

    return () => clearTimeout(hide);
  }, [anchor]);

  // a hold that is still being timed when the tooltip unmounts has nothing left to show
  useEffect(() => () => clearTimeout(hold.current), []);

  /**
   * Shows the tooltip. An element that takes both `onLongPress` and the responder handlers (a `Text`) reports
   * one hold twice, a moment apart: the second report is left out. Two long presses are never that close,
   * because each takes as long as the gap that is asked for.
   */
  const show = (touch: OverlayRect) => {
    const now = Date.now();
    const node = trigger.current;

    if (now - shownAt.current >= HOLD_MS) {
      shownAt.current = now;
      // a live region speaks on Android, and an announcement on top of it would speak twice; iOS has no live
      // regions, so it is told
      if (Platform.OS === "ios") {
        AccessibilityInfo.announceForAccessibility(label);
      }
      // Where the press landed, until the trigger says where it is. A device answers at once, in the same
      // update; an element that passes its ref to no view, and a test renderer (which lays nothing out), never do.
      setAnchor(touch);
      node?.measureInWindow?.((x, y, width, height) => {
        // a view that is not laid out reports no size: the press is the better place
        if (width > 0 && height > 0) {
          setAnchor({ x, y, width, height });
        }
      });
    }
  };
  const release = () => clearTimeout(hold.current);

  // the trigger, when it is an element: its type is rendered again below, with its own props and the handlers
  // that show the tooltip
  const child = isValidElement<TriggerProps>(children) ? children : undefined;
  const own = child?.props;
  const Trigger = child?.type as ElementType<TriggerProps> | undefined;
  const ownRef = own?.ref;
  // one callback while the trigger's own ref is the same, so a render does not detach and attach the ref again
  const setTrigger = useCallback(
    (node: Measurable | null) => {
      trigger.current = node;

      const cleanup = assignRef(ownRef, node);

      // a cleanup of its own, so the trigger's runs: React calls a ref that returns one with no `null`
      return () => {
        trigger.current = null;

        if (cleanup) {
          cleanup();
        } else {
          assignRef(ownRef, null);
        }
      };
    },
    [ownRef],
  );
  const startHold = (event: GestureResponderEvent) => {
    const touch = pointOf(event);

    own?.onResponderGrant?.(event);
    clearTimeout(hold.current);
    hold.current = setTimeout(() => show(touch), HOLD_MS);
  };
  // what is rendered in the trigger's place: the child itself, unless it is an element the tooltip can show on
  let element: ReactNode = children;

  if (own?.disabled === true) {
    // a disabled trigger takes no press, so a group around it takes the long press and carries the hint
    element = (
      <Pressable
        {...childProps("disabledTrigger")}
        ref={(node: Measurable | null) => {
          trigger.current = node;
        }}
        accessibilityHint={label}
        onLongPress={(event) => show(pointOf(event))}
      >
        {children}
      </Pressable>
    );
  } else if (own !== undefined && Trigger !== undefined) {
    // an enabled trigger is rendered as it is, with the handlers that show the tooltip added to its own
    element = (
      <Trigger
        {...own}
        ref={setTrigger}
        accessibilityHint={own.accessibilityHint ?? label}
        onLongPress={(event) => {
          own.onLongPress?.(event);
          show(pointOf(event));
        }}
        // An element that takes no `onLongPress` (a `View`, an `Avatar`) is held through the responder system;
        // a `Pressable` sets these four itself, so there they do nothing.
        onStartShouldSetResponder={(event) =>
          own.onStartShouldSetResponder?.(event) ?? true
        }
        onResponderGrant={startHold}
        onResponderRelease={(event) => {
          own.onResponderRelease?.(event);
          release();
        }}
        onResponderTerminate={(event) => {
          own.onResponderTerminate?.(event);
          release();
        }}
      />
    );
  }

  return (
    <>
      {element}
      {anchor && (
        <OverlayPortal anchor={{ ...anchor, side }}>
          <Text
            {...childProps("content")}
            role="tooltip"
            accessibilityLiveRegion="polite"
          >
            {label}
          </Text>
        </OverlayPortal>
      )}
    </>
  );
};
