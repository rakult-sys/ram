import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("HTML entry point loads the application assets", async () => {
  const html = await readFile("cybernova.html", "utf8");
  assert.match(html, /<title>LabTrack/);
  assert.match(html, /href="cybernova\.css"/);
  assert.match(html, /src="cybernova\.js"/);
  assert.match(html, /id="app"/);
});

test("JavaScript contains the equipment seed and hash router", async () => {
  const js = await readFile("cybernova.js", "utf8");
  assert.match(js, /Arduino Uno R3/);
  assert.match(js, /addEventListener\('hashchange',route\)/);
  assert.match(js, /labtrack_equipment/);
});

test("CSS provides responsive navigation and reduced-motion support", async () => {
  const css = await readFile("cybernova.css", "utf8");
  assert.match(css, /@media\(max-width:860px\)/);
  assert.match(css, /prefers-reduced-motion/);
});
