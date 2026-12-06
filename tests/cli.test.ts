import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "../..");
const BIN_PATH = path.join(ROOT_DIR, "bin", "suri.mjs");

describe("SURI CLI (bin/suri.mjs)", () => {
  it("prints version and lists built-in Nusantara examples", () => {
    const ver = execFileSync("node", [BIN_PATH, "versi"], { encoding: "utf8" });
    assert.match(ver, /suri-weave v1\.0\.0/);

    const list = execFileSync("node", [BIN_PATH, "contoh"], { encoding: "utf8" });
    assert.match(list, /01-songket-siak-pucuk-rebung/);
    assert.match(list, /05-uji-cacat-float/);
  });

  it("checks valid .suri file cleanly (exit 0) and detects defective float file (exit 1)", () => {
    const ex1 = path.join(ROOT_DIR, "examples", "01-songket-siak-pucuk-rebung.suri");
    const okOut = execFileSync("node", [BIN_PATH, "periksa", ex1], { encoding: "utf8" });
    assert.match(okOut, /Status\s*:\s*AMAN/);

    const ex5 = path.join(ROOT_DIR, "examples", "05-uji-cacat-float.suri");
    const badRes = spawnSync("node", [BIN_PATH, "periksa", ex5], { encoding: "utf8" });
    assert.equal(badRes.status, 1);
    assert.match(badRes.stdout, /SUR-W001/);
  });

  it("runs faktorisasi, gramasi, ekspor-wif, impor-wif, and kartu-a4 commands", () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "suri-cli-"));
    const ex1 = path.join(ROOT_DIR, "examples", "01-songket-siak-pucuk-rebung.suri");
    const wifOut = path.join(tmpDir, "siak.wif");
    const suriOut = path.join(tmpDir, "siak-reimport.suri");
    const cardOut = path.join(tmpDir, "kartu-siak.html");

    const factOut = execFileSync("node", [BIN_PATH, "faktorisasi", ex1], { encoding: "utf8" });
    assert.match(factOut, /Jumlah Gun Minimum\s*:\s*8/);

    const gramOut = execFileSync("node", [BIN_PATH, "gramasi", ex1, "--lebar", "110", "--panjang", "200"], {
      encoding: "utf8",
    });
    assert.match(gramOut, /Total\s*:\s*[0-9]+\s*gram/);

    execFileSync("node", [BIN_PATH, "ekspor-wif", ex1, "-o", wifOut], { encoding: "utf8" });
    execFileSync("node", [BIN_PATH, "impor-wif", wifOut, "-o", suriOut], { encoding: "utf8" });
    execFileSync("node", [BIN_PATH, "kartu-a4", ex1, "-o", cardOut], { encoding: "utf8" });

    assert.ok(fs.readFileSync(wifOut, "utf8").includes("Version=1.1"));
    assert.ok(fs.readFileSync(suriOut, "utf8").includes("CUCUKAN"));
    assert.ok(fs.readFileSync(cardOut, "utf8").includes("@page { size: A4 portrait"));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });
});
