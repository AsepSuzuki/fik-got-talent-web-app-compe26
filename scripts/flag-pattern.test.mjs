import assert from "node:assert/strict";
import { test } from "bun:test";
import {
  appendRollingBuffer,
  findFlag,
} from "../lib/challenges.ts";

const FLAG = "FLAG{0123456789abcdef0123}";

test("copy-flag: finds a complete flag in terminal output", () => {
  assert.equal(findFlag(`lintasan: ${FLAG} selesai`), FLAG);
  assert.equal(findFlag(FLAG), FLAG);
});

test("copy-flag: incomplete or decoy text does not match", () => {
  assert.equal(findFlag("FLAG{0123abc}"), null);
  assert.equal(findFlag("FLAG{0123456789abcdef012}"), null); // 19 hex
  assert.equal(findFlag("FLAG{0123456789abcdef01234}"), null); // 21 hex before }
  assert.equal(findFlag("tidak ada flag di sini"), null);
});

test("copy-flag: returns the last match when several flags appear", () => {
  const other = "FLAG{aaaaaaaaaaaaaaaaaaaa}";
  assert.equal(findFlag(`${other} lalu ${FLAG}`), FLAG);
});

test("copy-flag: flag split across chunks is found via the rolling buffer", () => {
  let buffer = "";
  for (const chunk of ["boot… FLAG{0123", "456789abc", "def0123} beres"]) {
    buffer = appendRollingBuffer(buffer, chunk);
  }
  assert.equal(findFlag(buffer), FLAG);
});

test("copy-flag: rolling buffer drops old output beyond the cap", () => {
  const buffer = appendRollingBuffer("x".repeat(5000), FLAG, 4096);
  assert.equal(buffer.length, 4096);
  assert.equal(findFlag(buffer), FLAG);
  const dropped = appendRollingBuffer(FLAG, "y".repeat(5000), 4096);
  assert.equal(findFlag(dropped), null);
});
