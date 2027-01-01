/** How serious a finding is: an error fails the build, a warning fails it under `--strict`, info is only listed (contract 7.4, D17). */
export type Level = "error" | "warning" | "info";

/** One result of an accessibility check: the check, where in the definition, and what is wrong. */
export interface Finding {
  /** The check's id, e.g. `a11y/contrast-text` (contract 7.4). */
  readonly id: string;
  readonly level: Level;
  /** The key path of the node in the definition, as in a `BuildError`. */
  readonly path: string;
  readonly message: string;
}

/** A finding as a line of the build output: `<file>: <path>: <id>: <message>`. */
export const lineOf = (file: string, finding: Finding): string =>
  `${file}: ${finding.path}: ${finding.id}: ${finding.message}`;

/** The failure of a build whose accessibility checks found errors (or warnings, under `--strict`): one line per finding. */
export class A11yError extends Error {
  readonly findings: readonly Finding[];

  constructor(file: string, findings: readonly Finding[]) {
    super(findings.map((finding) => lineOf(file, finding)).join("\n"));
    this.name = "A11yError";
    this.findings = findings;
  }
}

/** The findings with the platform they were measured on added to each message: `(on the web)`, `(on native)`. */
export const onPlatform = (
  findings: readonly Finding[],
  platform: string,
): Finding[] =>
  findings.map((finding) => ({
    ...finding,
    message: `${finding.message} (on ${platform})`,
  }));
