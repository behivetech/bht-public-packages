import {
  OverlayPortal,
  useBlock,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import { useCallback, useEffect, useState } from "react";
import { AccessibilityInfo, Platform, Text, View } from "react-native";
import { toast } from "./toast.block.native";
import { toastItem } from "./toast-item.block.native";
import type { ToastAction, ToastMessage } from "./toast";

// The types the web renderer owns, re-exported so the native entry declares the same names. A native file's
// import of its own stem means the web file in the native declarations (`emitNativeDeclarations`).
export type { ToastAction, ToastMessage, ToastVariant } from "./toast";

type ToastEvent =
  { type: "show"; message: ToastMessage } | { type: "dismiss"; id: string };

type Listener = (event: ToastEvent) => void;

/** The mounted `Toast` components. React Native has no `window` to carry events, so `showToast` calls them directly. */
const listeners = new Set<Listener>();
let lastId = 0;

const emit = (event: ToastEvent) => {
  listeners.forEach((listener) => listener(event));
};

/**
 * Queues a toast on any mounted `Toast` component. Callable from anywhere with no React context required.
 *
 * @returns the toast's id, which `dismissToast` takes to remove it early
 */
export function showToast(message: Omit<ToastMessage, "id">): string {
  lastId += 1;
  const id = `toast-${lastId}`;

  emit({ type: "show", message: { id, ...message } });

  return id;
}

/**
 * Removes a toast before it expires, for a message that stopped being true (an error toast after the retry
 * succeeded). Does nothing for an id that has already expired.
 *
 * @param id The id `showToast` returned
 */
export function dismissToast(id: string): void {
  emit({ type: "dismiss", id });
}

export interface ToastProps {
  /** How long a toast stays visible before auto-dismissing, in ms. Defaults to 5000. */
  duration?: number;
  /** Accessible name of each toast's dismiss control, for translation; defaults to "Dismiss" */
  dismissLabel?: string;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof toast>;
  /** An override block for each toast made with `defineBlock`, typed to its children and variants; it wins over the block's own styles. */
  itemStyles?: StylesFor<typeof toastItem>;
}

interface ToastLifeProps {
  message: ToastMessage;
  duration: number;
  onDismiss: (id: string) => void;
}

/**
 * The life of one toast: iOS is told about it once, and it expires after `duration`. It renders nothing and
 * stays where `Toast` is mounted, so the announcement and the time do not start again when the toast's row
 * moves to the layer of another window (a dialog that opens or closes while the toast is up). Android speaks
 * the row's live region, which can speak again when the row is drawn in the other window.
 */
const ToastLife = ({ message, duration, onDismiss }: ToastLifeProps) => {
  const { id, title, description } = message;

  useEffect(() => {
    // a live region speaks on Android, and an announcement on top of it would speak twice; iOS has no
    // live regions, so it is told
    if (Platform.OS === "ios") {
      AccessibilityInfo.announceForAccessibility(
        description === undefined ? title : `${title}. ${description}`,
      );
    }
    const timer = setTimeout(() => onDismiss(id), duration);

    return () => clearTimeout(timer);
  }, [id, title, description, duration, onDismiss]);

  return null;
};

interface ToastRowProps {
  message: ToastMessage;
  dismissLabel: string;
  onDismiss: (id: string) => void;
  styles?: StylesFor<typeof toastItem>;
}

/** One toast as it is drawn: an alert or a status, with its action and its dismiss control. */
const ToastRow = ({
  message,
  dismissLabel,
  onDismiss,
  styles,
}: ToastRowProps) => {
  const { id, title, description, variant = "info", action } = message;
  const [rootProps, childProps] = useBlock(
    toastItem,
    {
      success: variant === "success",
      warning: variant === "warning",
      error: variant === "error",
    },
    { styles },
  );
  const urgent = variant === "error" || variant === "warning";

  const runAction = (toastAction: ToastAction) => {
    toastAction.onClick();
    onDismiss(id);
  };

  return (
    <View
      {...rootProps}
      role={urgent ? "alert" : "status"}
      accessibilityLiveRegion={urgent ? "assertive" : "polite"}
    >
      <Text {...childProps("title")}>{title}</Text>
      {description !== undefined && (
        <Text {...childProps("description")}>{description}</Text>
      )}
      {action !== undefined && (
        <Text
          {...childProps("action")}
          accessibilityHint={action.altText}
          onPress={() => runAction(action)}
        >
          {action.label}
        </Text>
      )}
      <Text
        {...childProps("close")}
        accessibilityLabel={dismissLabel}
        onPress={() => onDismiss(id)}
      >
        {"×"}
      </Text>
    </View>
  );
};

/**
 * The React Native renderer of Toast: the same block as the web one, with the same `duration` and `dismissLabel` props. Mount it
 * once, anywhere inside the app's `OverlayHost` (`@behivetech/blocks.core/native`, around the app). It listens
 * for `showToast()` calls and renders each as a toast that announces itself (an alert for an error or a
 * warning, a status otherwise), dismisses itself after `duration`, and closes on its dismiss control. There is
 * no swipe, and toasts appear with no animation, so reduced motion has nothing to reduce.
 *
 * The toasts are drawn in the overlay layer of the window on top, above everything else, so one shown while a
 * dialog, a drawer or a sheet is open is on screen, and one that is up when a window opens or closes moves
 * with it and keeps its time. The viewport passes touches through and sits 16 dp inside the safe area, above
 * the home indicator (the insets of `react-native-safe-area-context`, when the app has it and its provider).
 * Without an `OverlayHost` it is drawn over the view that holds `Toast`, as before, under any open window.
 * Android speaks a toast through its live region, and iOS through an announcement. The layer of an open dialog,
 * drawer or sheet is inside the view VoiceOver stays in, so a screen reader reaches a toast and its controls while
 * the window is open.
 */
export const Toast = ({
  duration = 5000,
  dismissLabel = "Dismiss",
  styles,
  itemStyles,
}: ToastProps) => {
  const [messages, setMessages] = useState<ToastMessage[]>([]);
  const [, childProps] = useBlock(toast, {}, { styles });

  const dismiss = useCallback((id: string) => {
    setMessages((current) => current.filter((message) => message.id !== id));
  }, []);

  useEffect(() => {
    const listener: Listener = (event) => {
      if (event.type === "show") {
        setMessages((current) => [...current, event.message]);
      } else {
        dismiss(event.id);
      }
    };

    listeners.add(listener);

    return () => {
      listeners.delete(listener);
    };
  }, [dismiss]);

  return (
    <>
      {messages.map((message) => (
        <ToastLife
          key={message.id}
          message={message}
          duration={duration}
          onDismiss={dismiss}
        />
      ))}
      {messages.length > 0 && (
        <OverlayPortal safeArea>
          <View {...childProps("viewport")} pointerEvents="box-none">
            {messages.map((message) => (
              <ToastRow
                key={message.id}
                message={message}
                dismissLabel={dismissLabel}
                onDismiss={dismiss}
                styles={itemStyles}
              />
            ))}
          </View>
        </OverlayPortal>
      )}
    </>
  );
};
