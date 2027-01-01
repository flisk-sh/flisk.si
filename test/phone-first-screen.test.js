import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const css = readFileSync(join(process.cwd(), "assets/site.css"), "utf8");

describe("the first screen on a phone (docs/adr/0017)", () => {
  it("keeps the examples in one row, so the apps are on the first screen", () => {
    expect(css).toMatch(/\.tries \{ flex-wrap: nowrap;[^}]*overflow-x: auto;/);
  });

  it("does not squeeze the name under the header links", () => {
    expect(css).toMatch(/\.brand \{[^}]*flex: none;/);
  });
});
