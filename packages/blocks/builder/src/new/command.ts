import { resolve } from "node:path";
import { blocksConfigOf } from "../blocks-config.js";
import { scaffoldBlock } from "./scaffold.js";

const USAGE =
  "Usage: block new <name> [folder] [--prefix <Prefix>] [--client]\n  name    the component in kebab-case: status-chip\n  folder  where to make the component's folder (default: the current folder)";

/** The options of `block new`, and the words that are not options in order. */
const parse = (
  args: readonly string[],
): { words: string[]; prefix?: string; client: boolean; error?: string } => {
  const words: string[] = [];
  const rest = [...args];
  let prefix: string | undefined;
  let client = false;
  let error: string | undefined;

  for (let arg = rest.shift(); arg !== undefined; arg = rest.shift()) {
    if (arg === "--client") {
      client = true;
    } else if (arg.startsWith("--prefix=")) {
      prefix = arg.slice("--prefix=".length);
    } else if (arg === "--prefix") {
      prefix = rest.shift();
      error =
        prefix === undefined || prefix.startsWith("-")
          ? "--prefix needs a value"
          : error;
    } else if (arg.startsWith("-")) {
      error = `block new has no option ${arg}`;
    } else {
      words.push(arg);
    }
  }

  return { words, prefix, client, error };
};

/**
 * Runs `block new` in `cwd`; returns the exit code: 0 when the component was written, 2 when an argument is wrong or
 * a file is already there (nothing is written then).
 */
export const runNew = (args: readonly string[], cwd: string): number => {
  const { words, prefix, client, error } = parse(args);
  let code = 0;

  if (error || words.length < 1 || words.length > 2) {
    console.error(`${error ?? USAGE}\n${error ? USAGE : ""}`.trim());
    code = 2;
  } else {
    const [name = "", folder = "."] = words;

    try {
      const parent = resolve(cwd, folder);
      const written = scaffoldBlock({
        name,
        parent,
        prefix,
        client,
        // the package the component lands in decides, as it does for `block build`
        native:
          blocksConfigOf(resolve(parent, name, `${name}.block.ts`)).native !==
          false,
      });

      console.log(
        `${written.map((path) => `wrote ${path}`).join("\n")}\nNext: block build writes the generated ${name}.block.css, ${name}.block.web.ts${written.some((path) => path.endsWith(".native.tsx")) ? ` and ${name}.block.native.ts` : ""}; block lint checks the conventions.`,
      );
    } catch (failure) {
      console.error(
        failure instanceof Error ? failure.message : String(failure),
      );
      code = 2;
    }
  }

  return code;
};
