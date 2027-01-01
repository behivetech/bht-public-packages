import { createElement, useEffect, type ReactNode } from "react";

/**
 * A stand-in for the `react-native` exports the runtime reads (`vitest.config.ts` aliases the package to this
 * file), with switches for what a device reports: its color scheme, its window and reduced motion.
 */
let device: "light" | "dark" | null | undefined = "light";

/** Sets what `useColorScheme()` reports, as the device would. */
export const setDeviceScheme = (
  scheme: "light" | "dark" | null | undefined,
): void => {
  device = scheme;
};

export const useColorScheme = (): "light" | "dark" | null | undefined => device;

type Window = { width: number; height: number };
type Subscription = { remove: () => void };

let window: Window = { width: 390, height: 844 };
const dimensionListeners = new Set<(event: { window: Window }) => void>();

/** Sets the window the device reports and tells the listeners, as a rotation or a resize would. */
export const setWindow = (next: Partial<Window>): void => {
  window = { ...window, ...next };
  dimensionListeners.forEach((listener) => listener({ window }));
};

export const Dimensions = {
  get: (): Window => window,
  addEventListener: (
    _type: "change",
    handler: (event: { window: Window }) => void,
  ): Subscription => {
    dimensionListeners.add(handler);

    return { remove: () => dimensionListeners.delete(handler) };
  },
};

let reduced = false;
const motionListeners = new Set<(enabled: boolean) => void>();

/** Sets the reduced-motion accessibility setting and tells the listeners. */
export const setReduceMotion = (enabled: boolean): void => {
  reduced = enabled;
  motionListeners.forEach((listener) => listener(enabled));
};

export const AccessibilityInfo = {
  isReduceMotionEnabled: (): Promise<boolean> => Promise.resolve(reduced),
  addEventListener: (
    _type: "reduceMotionChanged",
    handler: (enabled: boolean) => void,
  ): Subscription => {
    motionListeners.add(handler);

    return { remove: () => motionListeners.delete(handler) };
  },
};

/** The direction the app is laid out in; a test sets `isRTL` and sets it back. */
export const I18nManager = { isRTL: false };

type MeasuredRect = readonly [
  x: number,
  y: number,
  width: number,
  height: number,
];
type Measurable = {
  measureInWindow: (callback: (...rect: MeasuredRect) => void) => void;
};

let measured: MeasuredRect | undefined;

/**
 * Sets what `measureInWindow` reports for every `View`, or `undefined` for a view that never answers (what
 * React Native's own jest mock does).
 */
export const setMeasuredRect = (rect: MeasuredRect | undefined): void => {
  measured = rect;
};

interface ViewProps {
  children?: ReactNode;
  style?: object;
  pointerEvents?: string;
  collapsable?: boolean;
  onLayout?: () => void;
  ref?: (node: Measurable | null) => void;
}

/**
 * `View` as a `div` that carries its style, so a test reads where the runtime placed it; it is laid out as it
 * mounts. The style is also written whole in `data-style`, for the properties a browser does not have
 * (`start`, `end`, `elevation`).
 */
export const View = ({
  children,
  style,
  pointerEvents,
  onLayout,
  ref,
}: ViewProps): ReactNode => {
  useEffect(() => {
    ref?.({
      measureInWindow: (callback) => {
        if (measured) {
          callback(...measured);
        }
      },
    });
    onLayout?.();

    return () => ref?.(null);
    // a stand-in is laid out once, as it mounts
  }, []);

  return createElement(
    "div",
    {
      "data-view": "",
      "data-pointer-events": pointerEvents,
      "data-style": JSON.stringify(style),
      style,
    },
    children,
  );
};

interface ModalProps {
  children?: ReactNode;
  visible?: boolean;
  animationType?: string;
}

let dismissing = false;

/** Makes a `Modal` that is not visible keep its content, as iOS does until its dismiss animation has ended. */
export const setModalDismissing = (on: boolean): void => {
  dismissing = on;
};

/** `Modal` as a `div` that renders nothing while it is not visible, as React Native's does (see `setModalDismissing`). */
export const Modal = ({
  children,
  visible = true,
  animationType,
}: ModalProps): ReactNode =>
  visible || dismissing
    ? createElement(
        "div",
        { "data-modal": "", "data-animation": animationType },
        children,
      )
    : null;
