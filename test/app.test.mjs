import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("HTML entry point loads the application assets", async () => {
  const html = await readFile("cybernova.html", "utf8");
  assert.match(html, /<title>LabTrack/);
  assert.match(html, /href="cybernova\.css"/);
  assert.match(html, /src="cybernova\.js"/);
  assert.match(html, /@supabase\/supabase-js@2/);
  assert.match(html, /src="supabase-config\.js"/);
  assert.match(html, /id="app"/);
});

test("application uses Supabase storage and the hash router", async () => {
  const js = await readFile("cybernova.js", "utf8");
  assert.match(js, /from\('equipment'\)\.select/);
  assert.match(js, /from\('reports'\)\.insert/);
  assert.match(js, /signInAnonymously/);
  assert.match(js, /addEventListener\('hashchange',route\)/);
  assert.doesNotMatch(js, /localStorage/);
});

test("database schema protects reports and inventory with row-level security", async () => {
  const schema = await readFile("supabase/schema.sql", "utf8");
  assert.match(schema, /enable row level security/i);
  assert.match(schema, /owner_id = auth\.uid\(\)/);
  assert.match(schema, /is_labtrack_admin/);
  assert.match(schema, /insert into public\.equipment/i);
});

test("browser config uses only the project's publishable Supabase key", async () => {
  const config = await readFile("supabase-config.js", "utf8");
  assert.match(config, /LABTRACK_SUPABASE_URL/);
  assert.match(config, /LABTRACK_SUPABASE_KEY/);
  assert.match(config, /sb_publishable_/);
  assert.doesNotMatch(config, /service_role|sb_secret_/);
});

test("Vercel builds and serves the generated static site", async () => {
  const vercel = JSON.parse(await readFile("vercel.json", "utf8"));
  assert.equal(vercel.buildCommand, "npm run build");
  assert.equal(vercel.outputDirectory, "dist");
});

test("CSS provides responsive navigation and reduced-motion support", async () => {
  const css = await readFile("cybernova.css", "utf8");
  assert.match(css, /@media\(max-width:860px\)/);
  assert.match(css, /prefers-reduced-motion/);
});
