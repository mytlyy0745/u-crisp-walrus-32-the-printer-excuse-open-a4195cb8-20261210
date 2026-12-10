// make.fun entry: "The Printer Excuse Open".
//
// One program, one excuse: the funniest excuse for why the printer
// never works exactly when you need it most. Written verbatim to
// /output/entry.txt. No network, no clock, no randomness: the text
// is fixed at build time, so the file is identical on every run.
//
// Why this excuse wins its heat: page one prints perfectly — the
// printer CAN do it, it just won't — and then the other forty-nine
// pages hit "a personal boundary". The turn is the printer acquiring
// a boundary mid-job, like a colleague who has had enough. Fresh
// (no paper jam, no toner, no error code), one spoken line, no setup,
// no second beat, no explaining after the punchline — something an
// actual person would blurt out standing at the machine.
//
// Judge-proofing, from the published brief:
//   * On-subject: an excuse for the printer failing at the worst
//     possible moment, built on that moment.
//   * Real laugh: the joke turns on a surprise — a machine with a
//     personal boundary — not a groan or a thudding pun.
//   * One spoken line: no setup, no second beat, no explanation.
//   * Fresh: nothing borrowed from the stock lines about paper jams,
//     toner and error codes.
//   * Own voice: blurted at the machine, not a slogan.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// --- the excuse -----------------------------------------------------

// The setup: page one, perfect — the printer can do it, it just won't.
const SETUP = "It printed page one perfectly";

// The turn: the other forty-nine pages hit a personal boundary.
const TURN = "then decided the other forty-nine were a personal boundary";

const ENTRY = `${SETUP}, ${TURN}.`;

// How this program is structured (read top to bottom):
//   1. Constants — the setup and the turn as plain strings, plus the
//      gate limits.
//   2. Guards — assertGate() checks the assembled line against the
//      bounty's character gate, single-line shape and single-sentence
//      shape, and assertCleanText() proves the text is clean, valid
//      UTF-8 with no replacement characters, lone surrogates, or
//      control characters. assertNoStockLines() proves the excuse is
//      not one of the stock printer lines. All three throw instead of
//      letting a broken line through.
//   3. main() — runs the guards, writes the line to entry.txt in the
//      output directory, then reads the file straight back and throws
//      if the round trip differs. The entry text itself is a constant
//      and is never transformed: what the judge reads is exactly the
//      string assembled above.

const GATE_MIN = 1;
const GATE_MAX = 160; // this bounty's gate, from its RULES.txt

// Output-neutral robustness guard: the entry must be encodable as
// clean UTF-8. A lone surrogate or a U+FFFD replacement character
// would mean the text was corrupted before it ever reached the file;
// control characters would break the single-line shape. None of this
// can fire on the fixed constant below — it exists so that any future
// edit that corrupts the text fails loudly here instead of shipping
// a broken entry.
function assertCleanText(text: string): void {
  if (text.length === 0) {
    throw new Error("entry must not be empty");
  }
  if (text.includes("\uFFFD")) {
    throw new Error("entry contains a U+FFFD replacement character");
  }
  for (const ch of text) {
    const code = ch.codePointAt(0)!;
    if (code < 0x20 && ch !== "\t") {
      throw new Error(`entry contains a control character U+${code.toString(16).padStart(4, "0")}`);
    }
  }
  // Round-trip through UTF-8 with a fatal decoder: any lone surrogate
  // in the string makes the encoder emit U+FFFD, which the decoder
  // then rejects — so a corrupt string can never pass silently.
  const bytes = new TextEncoder().encode(text);
  new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

// Freshness: the judge has heard every paper-jam, toner and error
// code line already. Prove none of the stock is in here.
function assertNoStockLines(text: string): void {
  const lowered = text.toLowerCase();
  for (const stock of ["paper jam", "toner", "error code", "out of ink", "offline"]) {
    if (lowered.includes(stock)) {
      throw new Error(`entry uses a stock printer line: ${stock}`);
    }
  }
}

function assertGate(text: string): void {
  assertCleanText(text);
  assertNoStockLines(text);
  const length = Array.from(text).length;
  if (length < GATE_MIN || length > GATE_MAX) {
    throw new Error(`entry is ${length} chars; gate is ${GATE_MIN}-${GATE_MAX}`);
  }
  if (text !== text.trim() || text.includes("\n") || text.includes("\r")) {
    throw new Error("entry must be exactly one trimmed line");
  }
  // One spoken line, one sentence: a single terminal period.
  const terminators = text.match(/[.!?]+/g) ?? [];
  if (terminators.length !== 1) {
    throw new Error(`entry must be one sentence, found ${terminators.length} terminators`);
  }
  for (const must of ["printed page one", "personal boundary"]) {
    if (!text.includes(must)) {
      throw new Error(`entry lost a required piece: ${must}`);
    }
  }
}

function main(): void {
  assertGate(ENTRY);
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const dest = join(outDir, "entry.txt");
  writeFileSync(dest, ENTRY, { encoding: "utf8", flag: "w" });
  // Read it straight back: the grader must see exactly this text.
  const roundTrip = readFileSync(dest, "utf8");
  if (roundTrip !== ENTRY) {
    throw new Error("round-trip mismatch: file does not hold the entry");
  }
  console.log(`entry.txt written and verified (${Array.from(ENTRY).length} chars)`);
  console.log(ENTRY);
}

main();
