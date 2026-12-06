import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "../..");

function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, "");
}

describe("Anti-AI-Slop & Visual Discipline Audit", () => {
  it("enforces natural-dye craft palette, Fraunces + Fragment Mono, and zero AI-slop CSS", () => {
    const css = stripComments(fs.readFileSync(path.join(ROOT_DIR, "src", "web", "style.css"), "utf8"));

    assert.ok(css.includes("#F2EDE2"));
    assert.ok(css.includes("#1D3557"));
    assert.ok(css.includes("#8B2626"));
    assert.ok(css.includes("#B8860B"));
    assert.ok(css.includes("#5C3317"));
    assert.ok(css.includes("Fraunces"));
    assert.ok(css.includes("Fragment Mono"));
    assert.ok(css.includes("tabular-nums"));
    assert.ok(css.includes("@media print"));

    assert.equal(/box-shadow/i.test(css), false, "box-shadow forbidden");
    assert.equal(/backdrop-filter/i.test(css), false, "backdrop-filter forbidden");
    assert.equal(/linear-gradient|radial-gradient|conic-gradient/i.test(css), false, "gradients forbidden");
    assert.equal(/border-radius:\s+[1-9]/i.test(css), false, "rounded corners forbidden");
  });

  it("forbids AI cliché buzzwords in index.html and README.md", () => {
    const html = fs.readFileSync(path.join(ROOT_DIR, "index.html"), "utf8");
    const readmePath = path.join(ROOT_DIR, "README.md");
    const docs = [html, fs.existsSync(readmePath) ? fs.readFileSync(readmePath, "utf8") : ""];
    const banned = [
      "revolusioner",
      "transformasi digital",
      "solusi terpadu",
      "seamlessly",
      "unleash",
      "supercharge",
      "next-gen",
    ];
    for (const d of docs) {
      const low = d.toLowerCase();
      for (const word of banned) {
        assert.equal(low.includes(word), false, `Banned cliché "${word}" found`);
      }
    }
  });
});
