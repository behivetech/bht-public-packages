/**
 * The `react-native` exports the runtime reads, declared so the package type-checks and builds without
 * React Native installed (it is an optional peer dependency). A consumer's own `react-native` types are
 * used in its program; this file is not published.
 */
declare module "react-native" {
  import type { ComponentType, ReactNode } from "react";

  export const useColorScheme: () => "light" | "dark" | null | undefined;

  /** What a host element gives through its ref, as far as the runtime reads it. */
  interface Measurable {
    measureInWindow: (
      callback: (x: number, y: number, width: number, height: number) => void,
    ) => void;
  }

  export const View: ComponentType<{
    children?: ReactNode;
    style?: object;
    pointerEvents?: "auto" | "none" | "box-none" | "box-only";
    collapsable?: boolean;
    onLayout?: () => void;
    ref?: (node: Measurable | null) => void;
  }>;

  export const Modal: ComponentType<{
    children?: ReactNode;
    visible?: boolean;
    transparent?: boolean;
    statusBarTranslucent?: boolean;
    animationType?: "none" | "slide" | "fade";
    onRequestClose?: () => void;
  }>;

  /** The direction the app is laid out in. */
  export const I18nManager: { isRTL: boolean };

  export const Dimensions: {
    get: (dimension: "window") => { width: number; height: number };
    addEventListener: (
      type: "change",
      handler: (dimensions: {
        window: { width: number; height: number };
      }) => void,
    ) => { remove: () => void } | undefined;
  };

  export const AccessibilityInfo: {
    isReduceMotionEnabled: () => Promise<boolean>;
    addEventListener: (
      type: "reduceMotionChanged",
      handler: (enabled: boolean) => void,
    ) => { remove: () => void } | undefined;
  };

  /*
   * The props of the components the `./native` helpers retype `NativeProps` as. Only a member each: the
   * helpers cast, and a consumer's own `react-native` types replace these in its program.
   */
  export interface ViewProps {
    testID?: string;
  }
  export interface TextProps {
    testID?: string;
  }
  export interface PressableProps {
    testID?: string;
  }
  export interface ScrollViewProps {
    testID?: string;
  }
  export interface TextInputProps {
    testID?: string;
  }
}
