#!/usr/bin/env -S deno run -A
// The monitor must judge the answer, not the work log after it, and must never restore code older than what runs.
// Run: deno run -A qa/warden-probes.test.mjs
import assert from "node:assert";
import { answerOnly, looksSpanish, copyIsCurrent } from "../supabase/functions/regression-warden/probe-text.ts";
const log = "**Work this turn (2)**\n\n**Command: run live web research** — 10 sources";
assert.ok(looksSpanish("La capital de Francia es París.\n\n---\n\n" + log), "answer first, English log after");
assert.ok(looksSpanish("**Commands executed this turn**\nsearch\n\n---\n\nLa capital de Francia es París."), "older log-first layout");
assert.ok(looksSpanish("La capital de Francia es París."), "no log at all");
assert.ok(!looksSpanish("The capital of France is Paris.\n\n---\n\n" + log + "\n\n## Sources\n1. París — Wikipedia"), "an English answer still fails");
assert.strictEqual(answerOnly("17 × 23 = 391.\n\n---\n\n" + log), "17 × 23 = 391.");
const saved = "2026-12-28T12:00:00Z", at = (s) => Date.parse(s);
assert.ok(copyIsCurrent(at("2026-12-28T11:00:00Z"), saved), "copy taken after the deploy");
assert.ok(!copyIsCurrent(at("2026-12-28T13:00:00Z"), saved), "deploy after the copy: never restore");
assert.ok(!copyIsCurrent(NaN, saved) && !copyIsCurrent(0, saved) && !copyIsCurrent(at(saved), "junk"), "unknown age: never restore");
console.log("warden-probes: PASS");
