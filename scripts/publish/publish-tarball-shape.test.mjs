import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { gzipSync } from "node:zlib";
import {
  BUTTON,
  CARD,
  CHAIN,
  CORE,
  PUBLISHED,
  STAGE,
  closeAll,
  make,
  pack,
  run,
  virtualClock,
} from "./test-stage-setup.mjs";
import { assertTarballManifest } from "./tarball-check.mjs";
import { makeTar } from "./test-tar.mjs";

// The reader accepts the one shape `pnpm pack` writes (ustar, files and directories under package/, zeros after the end) and refuses every archive that another reader could read differently.
after(closeAll);

const CTX = { registry: "https://registry.test/" };
const ENTRY = { name: "@x/y", version: "1.0.0" };
const MANIFEST = JSON.stringify(ENTRY);
const MANIFEST_FILE = { name: "package/package.json", content: MANIFEST };
const EVIL = {
  name: "evil/package.json",
  content: JSON.stringify({ name: "@evil/y", version: "1.0.0" }),
};
const identity = (buffer) => buffer;
const plain = (entries) => makeTar(entries, identity);
/** The archive without its two closing zero blocks. */
const open = (entries) => plain(entries).subarray(0, -1024);
const check = (bytes) => assertTarballManifest(CTX, ENTRY, bytes);
const zip = (buffer) => gzipSync(buffer);
const pax = (record) => ({
  name: "PaxHeader/x",
  type: "x",
  content: `${record.length + 4} ${record}\n`,
});

describe("a tarball in the plain shape", () => {
  it("passes, with files, directories and a long path in the ustar prefix", () => {
    const folder = "d".repeat(60);
    check(
      zip(
        plain([
          { name: "package/", type: "5" },
          MANIFEST_FILE,
          { name: "package/src/", type: "5" },
          {
            name: "file-with-a-long-name.js",
            prefix: `package/src/${folder}/${folder}`,
            content: "x",
          },
        ]),
      ),
    );
  });
});

describe("an archive that can be read more than one way is refused", () => {
  const REFUSED = [
    [
      "a directory with content",
      zip(
        plain([
          MANIFEST_FILE,
          { name: "package/src/", type: "5", content: "hidden" },
        ]),
      ),
      /a directory with content/,
    ],
    [
      "a package.json in other letter case",
      zip(
        plain([
          MANIFEST_FILE,
          { name: "package/Package.json", content: EVIL.content },
        ]),
      ),
      /other letter case/,
    ],
    [
      "a second top folder",
      zip(plain([MANIFEST_FILE, EVIL])),
      /plainly under package/,
    ],
    [
      "two path records in one pax header",
      zip(plain([pax("path=evil/a\npath=package/a"), MANIFEST_FILE])),
      /not a file or a directory/,
    ],
    [
      "a pax size record",
      zip(plain([pax("size=0"), MANIFEST_FILE])),
      /not a file or a directory/,
    ],
    [
      "a global pax header with a path",
      zip(
        plain([
          { name: "pax_global_header", type: "g", content: "13 path=a/b\n" },
          MANIFEST_FILE,
        ]),
      ),
      /not a file or a directory/,
    ],
    [
      "a GNU long name",
      zip(
        plain([
          { name: "././@LongLink", type: "L", content: "x\0" },
          MANIFEST_FILE,
        ]),
      ),
      /not a file or a directory/,
    ],
    [
      "an entry after a single null block",
      zip(
        Buffer.concat([
          open([MANIFEST_FILE]),
          Buffer.alloc(512),
          open([EVIL]),
          Buffer.alloc(1024),
        ]),
      ),
      /data after the end/,
    ],
    [
      "a second gzip member",
      Buffer.concat([zip(plain([MANIFEST_FILE])), zip(plain([EVIL]))]),
      /data after the end/,
    ],
    ["an archive with no end", zip(open([MANIFEST_FILE])), /no end of archive/],
    [
      "a path with ..",
      zip(plain([MANIFEST_FILE, { name: "package/../x", content: "" }])),
      /plainly under package/,
    ],
    [
      "an absolute path",
      zip(plain([MANIFEST_FILE, { name: "/package/x", content: "" }])),
      /plainly under package/,
    ],
    [
      "a path with a backslash",
      zip(plain([MANIFEST_FILE, { name: "package\\x", content: "" }])),
      /plainly under package/,
    ],
    [
      "an empty segment",
      zip(plain([MANIFEST_FILE, { name: "package//x", content: "" }])),
      /plainly under package/,
    ],
    [
      "a folder that is not package",
      zip(plain([MANIFEST_FILE, { name: "package2/x", content: "" }])),
      /plainly under package/,
    ],
    [
      "a hard link",
      zip(plain([MANIFEST_FILE, { name: "package/x", type: "1" }])),
      /not a file or a directory/,
    ],
    [
      "a checksum that does not match",
      zip(
        (() => {
          const tar = plain([MANIFEST_FILE]);
          tar[10] = 0x41;
          return tar;
        })(),
      ),
      /bad header checksum/,
    ],
    [
      "a header that is not ustar",
      zip(
        (() => {
          const tar = plain([MANIFEST_FILE]);
          tar.write("gnu", 257);
          return tar;
        })(),
      ),
      /bad header checksum|not a ustar header/,
    ],
    [
      "more entries than the limit",
      zip(
        plain([
          MANIFEST_FILE,
          ...Array.from({ length: 100_001 }, () => ({ name: "package/a" })),
        ]),
      ),
      /too many entries/,
    ],
  ];
  REFUSED.forEach(([what, bytes, message]) => {
    it(`refuses ${what}`, () => {
      assert.throws(() => check(bytes), message);
    });
  });
});

describe("a staged version found by a later look", () => {
  it("ends the run as failed, naming it, though this run did not stage it", async () => {
    const s = await make({ packages: CHAIN, published: PUBLISHED });
    const clock = virtualClock(s);
    await pack(s, clock);
    const also = { after: CORE, entry: { name: BUTTON, version: "1.1.0" } };
    const { error } = await run(
      s,
      clock,
      { ...STAGE, batch: 1 },
      { env: { STUB_STAGE_ALSO: JSON.stringify(also) } },
    );
    assert.match(error?.message ?? "", /^Check or reject before approving: /);
    assert.ok(error.message.includes(BUTTON));
    assert.equal(error.message.includes(CARD), false);
    const names = s.stub.readStaged().map((entry) => entry.name);
    assert.deepEqual(names, [CORE, BUTTON, CARD]);
  });
});
