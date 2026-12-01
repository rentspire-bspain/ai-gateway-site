const test = require("node:test"), assert = require("node:assert");
global.window = undefined;
const X = require("./connector-extras.js"), M = require("./connector-matrix.js");
test("vtt cleaned", () => { assert.equal(X.cleanTranscript("WEBVTT\n\n1\n00:00:01.000 --> 00:00:02.000\nHi there\n", "a.vtt"), "Hi there"); });
test("row shape", () => { const r = X.transcriptRow("u", "sync.txt", "hello"); assert.equal(r.source, "fireflies-upload"); assert.equal(r.title, "Meeting transcript: sync"); assert.equal(X.transcriptRow("u", "x", "  "), null); });
test("audit prompt", () => { assert.match(X.subscriptionAuditPrompt("NETFLIX 15"), /cancellation letter/); });
test("matrix apply no doc", () => { assert.equal(M.apply({}), 0); });
