import { createContext } from "react";

/**
 * A stand-in for the one export of `react-native-safe-area-context` the runtime reads (`require-safe-area.ts`
 * answers the package's `require` with it): the context the library's `SafeAreaProvider` fills, `null` outside one.
 */
export const SafeAreaInsetsContext = createContext<{
  top: number;
  right: number;
  bottom: number;
  left: number;
} | null>(null);
