import type { Plugin } from "tsup";

export declare const CLIENT_DIRECTIVE: string;
export declare function entryNames(
  entry: string | string[] | Record<string, string> | undefined,
): string[];
export declare function isClientEntry(
  client: boolean | string[],
  name: string,
): boolean;
export declare function checkClientDirective(options: {
  dir: string;
  client: boolean | string[];
  entries?: string[];
}): void;
export declare function clientEntryPlugin(names: string[]): Plugin;
