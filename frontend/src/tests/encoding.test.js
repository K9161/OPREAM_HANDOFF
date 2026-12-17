/* global process */
import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

// Windows PowerShell 5.1 can read UTF-8 files with the system ANSI code page
// (Windows-1256 on Arabic systems) and write the mojibake back as UTF-8.
// These signatures catch both single and double encoding corruption.
const MOJIBAKE_SIGNATURES = [
  "\u0622\u00A7", "\u0637\u00B7", // double-encoded Arabic
  "\u0638\u201E", "\u0637\u00A7", "\u0637\u00B9", "\u0637\u00B1", // single-encoded Arabic
  "\u00D8\u00A3", "\u00C3\u00A2", // UTF-8 read as Latin-1 / CP1252
  "\uFFFD", // replacement character from a failed/invalid decode
];

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return /\.(js|jsx)$/.test(entry.name) && entry.name !== "encoding.test.js" ? [full] : [];
  });
}

describe("source encoding", () => {
  it("contains no mojibake in any source file", () => {
    const offenders = sourceFiles(join(process.cwd(), "src")).filter((file) => {
      const text = readFileSync(file, "utf8");
      return MOJIBAKE_SIGNATURES.some((signature) => text.includes(signature));
    });
    expect(offenders, `Corrupted files: ${offenders.join(", ")}`).toEqual([]);
  });
});
