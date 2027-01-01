import { runBlock } from "./block-command.js";

try {
  process.exitCode = await runBlock(process.argv.slice(2), process.cwd());
} catch (error) {
  // a folder that is not there, or a file that cannot be read: one line, not a stack trace
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 2;
}
