import { main } from "./publish-updated.mjs";

// The command, as the publish tests run it as a child process. The one thing it adds to publish-updated.mjs is the
// registry its stub listens on: the real command only ever publishes to npmjs, and no setting or variable changes that.
await main(process.argv.slice(2), { registry: process.env.BHT_TEST_REGISTRY });
