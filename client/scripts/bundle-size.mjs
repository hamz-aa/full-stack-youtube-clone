// Lists the built JS/CSS files by gzip size and fails when the files needed on
// first load exceed a budget. Run after `npm run build`.
import { readdirSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join } from "node:path";

const dist = new URL("../dist/", import.meta.url).pathname.replace(
  /^\/(\w:)/,
  "$1"
);
const BUDGET_KB = 120; // gzip, entry JS + CSS referenced by index.html

const files = readdirSync(join(dist, "assets"))
  .filter((f) => /\.(js|css)$/.test(f))
  .map((f) => {
    const buf = readFileSync(join(dist, "assets", f));
    return { f, raw: buf.length, gz: gzipSync(buf).length };
  })
  .sort((a, b) => b.gz - a.gz);

const kb = (n) => (n / 1024).toFixed(1).padStart(7);
console.log("  gzip KB     raw KB  file");
for (const x of files.slice(0, 10))
  console.log(`${kb(x.gz)} ${kb(x.raw)}  ${x.f}`);

const html = readFileSync(join(dist, "index.html"), "utf8");
const initial = files.filter((x) => html.includes(x.f));
const total = initial.reduce((n, x) => n + x.gz, 0);
console.log(
  `\nInitial load (from index.html): ${(total / 1024).toFixed(1)} KB gzip, budget ${BUDGET_KB} KB`
);
if (total / 1024 > BUDGET_KB) {
  console.error("Over budget");
  process.exit(1);
}
