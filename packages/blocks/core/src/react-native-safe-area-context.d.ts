/**
 * The one export of `react-native-safe-area-context` the runtime reads, declared so the package type-checks and
 * builds without the library installed (it is an optional peer dependency). A consumer's own copy of the library
 * is used in its program; this file is not published.
 */
declare module "react-native-safe-area-context" {
  import type { Context } from "react";

  export const SafeAreaInsetsContext: Context<{
    top: number;
    right: number;
    bottom: number;
    left: number;
  } | null>;
}
