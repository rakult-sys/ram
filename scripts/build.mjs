import { cp, mkdir, rm } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(".");
const dist = resolve(root, "dist");

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await cp(resolve(root, "cybernova.html"), resolve(dist, "index.html"));
await cp(resolve(root, "cybernova.css"), resolve(dist, "cybernova.css"));
await cp(resolve(root, "cybernova.js"), resolve(dist, "cybernova.js"));
await cp(resolve(root, "supabase-config.js"), resolve(dist, "supabase-config.js"));

console.log("Built LabTrack into dist/");
