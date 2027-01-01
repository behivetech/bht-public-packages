import { useEffect, useState } from "react";
import { AccessibilityInfo, Dimensions } from "react-native";
import {
  environmentOf,
  reached,
  widthOf,
  type Environment,
} from "./native-plan.js";
import type { NativePayload } from "./native-types.js";
import type { AnyBlock } from "./types.js";

/** What `useEnvironment` reads from the device for the rules of one block. */
export interface DeviceReading {
  /** A width that reaches the same breakpoints as the window, in dp: it changes only when a breakpoint is crossed. */
  readonly width: number;
  readonly reducedMotion: boolean;
}

/**
 * The window width and the reduced-motion setting for a block's `media` rules (contract 5.6). It subscribes
 * only to what the block's rules wait on, and keeps how many breakpoints the window reaches rather than the
 * width, so a resize that crosses none re-renders nothing. A block with no `media` rule reads nothing.
 *
 * It is a hook: it must be called on every render, never conditionally (what it subscribes to is decided inside).
 *
 * @param payload The block's native payload, or `undefined` for a block with no native styles.
 */
export const useEnvironment = (
  payload: NativePayload<AnyBlock> | undefined,
): DeviceReading => {
  const needs: Environment = environmentOf(payload);
  const [count, setCount] = useState(() =>
    needs.width ? reached(Dimensions.get("window").width) : 0,
  );
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    let subscription: { remove: () => void } | undefined;

    if (needs.width) {
      setCount(reached(Dimensions.get("window").width));
      subscription = Dimensions.addEventListener("change", ({ window }) =>
        setCount(reached(window.width)),
      );
    }

    return () => subscription?.remove();
  }, [needs.width]);

  useEffect(() => {
    let subscription: { remove: () => void } | undefined;
    let mounted = true;
    // the setting's first answer is a promise: a change event that arrives before it is newer, and wins
    let changed = false;

    if (needs.reducedMotion) {
      AccessibilityInfo.isReduceMotionEnabled()
        .then((on) => {
          if (mounted && !changed) {
            setReducedMotion(on);
          }
        })
        // the setting could not be read: keep the default (motion is not reduced)
        .catch(() => undefined);
      subscription = AccessibilityInfo.addEventListener(
        "reduceMotionChanged",
        (on) => {
          changed = true;
          setReducedMotion(on);
        },
      );
    }

    return () => {
      mounted = false;
      subscription?.remove();
    };
  }, [needs.reducedMotion]);

  return { width: widthOf(count), reducedMotion };
};
