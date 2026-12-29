import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";

/**
 * Tarballs for the publish tests. `makeTar` is a pure function with no free
 * names, so the `pnpm` stub (a separate process) embeds its source.
 */

/**
 * A gzipped ustar archive.
 *
 * @param {{ name: string, content?: string, type?: string }[]} entries
 * @param {(buffer: Buffer) => Buffer} gzip
 * @returns {Buffer}
 */
export const makeTar = (entries, gzip) => {
  const parts = [];
  for (const { name, content = "", type = "0", prefix = "" } of entries) {
    const body = Buffer.from(content);
    const header = Buffer.alloc(512);
    header.write(name, 0, 100);
    header.write("0000644\0", 100);
    header.write("0000000\0", 108);
    header.write("0000000\0", 116);
    header.write(`${body.length.toString(8).padStart(11, "0")}\0`, 124);
    header.write("00000000000\0", 136);
    header.write("        ", 148);
    header.write(type, 156);
    header.write(prefix, 345, 155);
    header.write("ustar\0", 257);
    header.write("00", 263);
    let sum = 0;
    for (const byte of header) sum += byte;
    header.write(`${sum.toString(8).padStart(6, "0")}\0 `, 148);
    parts.push(header, body, Buffer.alloc((512 - (body.length % 512)) % 512));
  }
  parts.push(Buffer.alloc(1024));
  return gzip(Buffer.concat(parts));
};

/** A tarball with `package/package.json` (from `manifest`) and a README, like a real pack. */
export const packageTarball = (manifest, extra = []) =>
  makeTar(
    [
      { name: "package/package.json", content: JSON.stringify(manifest) },
      { name: "package/README.md", content: "readme\n" },
      ...extra,
    ],
    gzipSync,
  );

/** The `package/package.json` of a tarball, parsed (the first entry of that name). */
export const readPackageJson = (bytes) => {
  const tar = gunzipSync(bytes);
  for (let offset = 0; offset + 512 <= tar.length;) {
    const header = tar.subarray(offset, offset + 512);
    const name = header.toString("utf8", 0, 100).split("\0")[0];
    const size = Number.parseInt(header.toString("utf8", 124, 136), 8);
    if (name === "package/package.json") {
      return JSON.parse(
        tar.subarray(offset + 512, offset + 512 + size).toString(),
      );
    }
    offset += 512 + Math.ceil(size / 512) * 512;
  }
  return undefined;
};

/**
 * Replaces one packed tarball in a test workspace with `bytes` and rewrites
 * the manifest's integrity to match, so the integrity check passes and the
 * check of what is inside the file is what trips.
 *
 * @param {string} root the workspace root
 * @param {string} name the package's name
 * @param {Buffer} bytes
 */
export const replaceTarball = (root, name, bytes) => {
  const manifestFile = join(root, ".publish", "pack", "manifest.json");
  const manifest = JSON.parse(readFileSync(manifestFile, "utf8"));
  const entry = manifest.packages.find((item) => item.name === name);
  writeFileSync(join(root, ".publish", "pack", entry.file), bytes);
  entry.integrity = `sha512-${createHash("sha512").update(bytes).digest("base64")}`;
  writeFileSync(manifestFile, JSON.stringify(manifest));
};
