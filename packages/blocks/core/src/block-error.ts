/** Thrown when a definition or a call breaks the contract at run time; the message names the path. */
export class BlockError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BlockError";
  }
}
