import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

type Listener = (reduced: boolean) => void;

/** The device's reduced-motion setting, once an answer or a change event has told it; `undefined` until then. */
let known: boolean | undefined;
/** Counts the change events, so a read that began before one can tell its answer is older. */
let changes = 0;
let subscribed = false;
const listeners = new Set<Listener>();

const publish = (reduced: boolean) => {
  known = reduced;
  listeners.forEach((listener) => listener(reduced));
};

/** One subscription for every hook, for the life of the app: it keeps `known` current between mounts. */
const subscribe = () => {
  if (!subscribed) {
    subscribed = true;
    AccessibilityInfo.addEventListener("reduceMotionChanged", (reduced) => {
      changes += 1;
      publish(reduced);
    });
  }
};

/** Asks the device. A change event that arrives before the answer is newer, and wins over it. */
const read = () => {
  const startedAt = changes;

  AccessibilityInfo.isReduceMotionEnabled()
    .then((reduced) => {
      if (changes === startedAt) {
        publish(reduced);
      }
    })
    // the setting could not be read: it stays unknown, and the next mount asks again
    .catch(() => undefined);
};

/**
 * Whether to skip animation because the device asks for less motion. It is `true` until the device has
 * answered, so a component that mounts before the answer (the first one of the app) does not animate and
 * then turn out to have been asked not to; once the answer is known, every later mount starts with it, and
 * a change while the component is mounted re-renders it.
 *
 * It is a hook: call it on every render, never in a condition.
 *
 * @returns `true` while motion should be reduced or the setting is not yet known
 */
export const useReducedMotion = (): boolean => {
  const [reduced, setReduced] = useState(known ?? true);

  useEffect(() => {
    subscribe();
    listeners.add(setReduced);
    // the answer may have arrived between the first render and this effect
    setReduced(known ?? true);

    if (known === undefined) {
      read();
    }

    return () => {
      listeners.delete(setReduced);
    };
  }, []);

  return reduced;
};
