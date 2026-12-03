// december-third-dispatch — entry for make.fun news-image-20261203.
// "The World in One Day", Thursday 3 December 2026.
// The poster is drawn by hand in poster.html and rendered once to
// entry.png at build time. This program only places that finished PNG at
// /output/entry.png (or $MAKEFUN_OUTPUT_DIR/entry.png) and refuses to
// ship it unless it is a well-formed PNG inside the competition limits,
// so the grader's two runs always receive identical bytes.
//
// Run locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const LIMIT_BYTES = 1024 * 1024;
const LIMIT_SIDE = 1024;
// A PNG opens with its 8-byte signature; a whole PNG closes with the
// 12-byte IEND chunk: length 0, the letters "IEND", CRC 0xAE426082.
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const IEND_TRAILER = Buffer.concat([
  Buffer.alloc(4),
  Buffer.from("IEND"),
  Buffer.from([0xae, 0x42, 0x60, 0x82]),
]);

function reject(reason: string): never {
  throw new Error(`entry.png rejected: ${reason}`);
}

function checkPng(path: string): void {
  const bytes = readFileSync(path);
  if (bytes.length > LIMIT_BYTES) {
    reject(`is ${bytes.length} bytes, over the 1 MiB limit`);
  }
  // The smallest well-formed PNG (signature + IHDR + IEND) is 45 bytes.
  if (bytes.length < 45 || !bytes.subarray(0, 8).equals(PNG_SIGNATURE)) {
    reject("does not start with the PNG signature");
  }
  if (bytes.toString("ascii", 12, 16) !== "IHDR") {
    reject("has no IHDR chunk where a PNG must");
  }
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  if (width > LIMIT_SIDE || height > LIMIT_SIDE) {
    reject(`is ${width}x${height}, over the 1024x1024 limit`);
  }
  if (!bytes.subarray(bytes.length - 12).equals(IEND_TRAILER)) {
    reject("is missing its IEND trailer, so it is truncated");
  }
  console.log(`entry.png OK: ${bytes.length} bytes, ${width}x${height}`);
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
const dest = join(outDir, "entry.png");
copyFileSync(new URL("./entry.png", import.meta.url), dest);
checkPng(dest);
console.log(`wrote ${dest}`);
