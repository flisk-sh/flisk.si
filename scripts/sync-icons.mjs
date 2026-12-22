// The product and kind icons come from flisk-sh/flisk-emoji (its docs/adr/0001). Never edit or copy them here by hand.
//   node scripts/sync-icons.mjs <flisk-emoji folder> [new icon name...]   copy every icon again, and add the new names
//   node scripts/sync-icons.mjs <flisk-emoji folder> --check              fail when a copy is different, or not in flisk-emoji
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const [emoji, ...rest] = process.argv.slice(2);
if (!emoji || !existsSync(join(emoji, "apps"))) throw new Error("usage: node scripts/sync-icons.mjs <flisk-emoji folder> [--check | new icon name...]");
const check = rest.includes("--check");
const icons = fileURLToPath(new URL("../assets/icons/", import.meta.url));
const names = new Set([...readdirSync(icons).filter((f) => f.endsWith(".svg")).map((f) => f.slice(0, -4)), ...rest.filter((n) => n !== "--check")]);
const bad = [];
let changed = 0;
for (const name of [...names].sort()) {
  const from = ["apps", "kinds"].map((d) => join(emoji, d, `${name}.svg`)).find((f) => existsSync(f));
  if (!from) { bad.push(`${name}.svg is not in flisk-emoji: add it there first`); continue; }
  const to = join(icons, `${name}.svg`), want = readFileSync(from, "utf8");
  if (existsSync(to) && readFileSync(to, "utf8") === want) continue;
  if (check) bad.push(`${name}.svg differs from flisk-emoji: run node scripts/sync-icons.mjs <flisk-emoji folder>`);
  else { writeFileSync(to, want); changed++; }
}
if (bad.length) { console.error(bad.join("\n")); process.exit(1); }
console.log(`${names.size} icons, ${check ? "all the same as flisk-emoji" : `${changed} changed`}`);
