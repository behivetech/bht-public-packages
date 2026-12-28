import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";

/** A stub npm registry for the publish tests; see `startRegistry`. */

/**
 * A stub npm registry on a local port. It serves `GET /<name>` with a
 * packument (`versions`, `time`) from `state.packages`, plus whatever the
 * `pnpm` stub reports as published (read from its file at each request, so
 * the test process can keep serving while a child runs).
 *
 * @param {{ packages?: Record<string, Record<string, string>>, failures?: Record<string, number | "hang">, publishedFile?: string }} state
 *   `packages`: name → version → ISO publish time. `failures`: name → HTTP status, or "hang" to never answer.
 */
export const startRegistry = async (state = {}) => {
  const { packages = {}, failures = {}, publishedFile } = state;
  const requests = [];
  const sockets = new Set();
  const published = () =>
    publishedFile && existsSync(publishedFile)
      ? readFileSync(publishedFile, "utf8")
          .split("\n")
          .filter(Boolean)
          .map((line) => JSON.parse(line))
      : [];
  const server = createServer((req, res) => {
    const name = decodeURIComponent(
      new URL(req.url, "http://x").pathname.slice(1),
    );
    requests.push(name);
    if (failures[name] === "hang") return;
    if (failures[name] !== undefined) {
      res.statusCode = failures[name];
      res.end("{}");
      return;
    }
    const versions = { ...(packages[name] ?? {}) };
    published()
      .filter((entry) => entry.name === name)
      .forEach((entry) => {
        versions[entry.version] = new Date(entry.at).toISOString();
      });
    if (Object.keys(versions).length === 0) {
      res.statusCode = 404;
      res.end("{}");
      return;
    }
    const stamps = Object.values(versions);
    res.setHeader("content-type", "application/json");
    res.end(
      JSON.stringify({
        name,
        versions: Object.fromEntries(Object.keys(versions).map((v) => [v, {}])),
        time: { created: stamps[0], ...versions, modified: stamps.at(-1) },
      }),
    );
  });
  server.on("connection", (socket) => {
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    requests,
    close: () =>
      new Promise((done) => {
        sockets.forEach((socket) => socket.destroy());
        server.close(done);
      }),
  };
};
