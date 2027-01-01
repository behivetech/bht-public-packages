import Module from "node:module";
import { SafeAreaInsetsContext } from "./react-native-safe-area-context.js";

/** Node's own loader, which every real `require` goes through. */
export const nodeLoader = Module as unknown as {
  _load: (request: string, ...rest: unknown[]) => unknown;
};

const load = nodeLoader._load;

/*
 * The safe-area library is an optional peer and is not installed here. `safe-area.native.ts` loads it with a real
 * `require`, which Vite's `resolve.alias` and `vi.doMock` do not reach, so Node's loader answers with the stand-in.
 */
nodeLoader._load = (request, ...rest) =>
  request === "react-native-safe-area-context"
    ? { SafeAreaInsetsContext }
    : load.call(nodeLoader, request, ...rest);
