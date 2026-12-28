// The image generator opens only for a direct picture request (owner report: it popped up whenever "image" came up).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const win = {};
const doc = { readyState: "loading", addEventListener() {}, querySelector: () => null, createElement: () => ({ setAttribute() {} }), head: { appendChild() {} } };
vm.runInNewContext(readFileSync(new URL("../modules/media.js", import.meta.url), "utf8"), { window: win, document: doc, MutationObserver: class {}, setTimeout });
const { isImageAsk } = win.MediaGen;

for (const q of ["Generate an image of a red fox in snow", "can you draw me a picture of the Eiffel Tower at night",
  "create images of a modern kitchen with oak cabinets", "I need a photo of a lighthouse for my slides", "please make a watercolor illustration."]) {
  assert.equal(isImageAsk(q), true, q);
}
for (const q of ["AND PLEASE ALSO CHECK ON THE IMAGE ISSUES - WHENEVER I SEARCH AND THE WORD FAVICON OR IMAGE IS IN MY PROMPT",
  "can you make the favicon bigger", "I want to see mockups of the branding refresh, logo included", "make the image load faster",
  "how do I generate an image thumbnail in Python?", "create a photo sharing app plan", "show me a picture of how DNS works",
  "why does my image upload fail when I make changes?"]) {
  assert.equal(isImageAsk(q), false, q);
}
console.log("image-ask: PASS");
