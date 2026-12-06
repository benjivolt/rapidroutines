// Stamps the public pages' links to /css/site.css, /js/site.js and /js/site3d/site3d.js with a
// short content hash, so browsers fetch a new copy whenever a file changes.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const assets = ["css/site.css", "js/site.js", "js/site3d/site3d.js"];
const hash = (file) => createHash("sha256").update(readFileSync(join(root, file))).digest("hex").slice(0, 10);
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

for (const page of readdirSync(root).filter((f) => f.endsWith(".html"))) {
  const path = join(root, page);
  const before = readFileSync(path, "utf8");
  let after = before;
  for (const asset of assets) {
    const re = new RegExp(`/${escape(asset)}(?:\\?v=[0-9a-z]+)?"`, "g");
    after = after.replace(re, `/${asset}?v=${hash(asset)}"`);
  }
  if (after !== before) {
    writeFileSync(path, after);
    console.log(`stamped ${page}`);
  }
}
