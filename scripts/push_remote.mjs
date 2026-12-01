#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cfg = JSON.parse(fs.readFileSync(path.join(root, "pb.config.json"), "utf8"));
const host = process.argv[2] || cfg.host || "192.168.1.106";
const html = fs.readFileSync(path.join(root, "remote.html"), "utf8");

const body = new FormData();
body.append("data", new Blob([html], { type: "text/html" }), "/remote.html");

const up = await fetch(`http://${host}/edit`, { method: "POST", body });
if (!up.ok) {
  console.error(`Upload failed: HTTP ${up.status}`);
  process.exit(1);
}
console.log(`Uploaded /remote.html (${html.length} bytes) to http://${host}/edit`);

const check = await fetch(`http://${host}/remote.html`);
console.log(`Verify GET http://${host}/remote.html -> HTTP ${check.status} (${check.headers.get("content-type")})`);
const text = await check.text();
if (!check.ok || !text.includes("Infinity Crystal Remote")) {
  console.error("Verification failed — response did not match remote.html");
  process.exit(1);
}
console.log(`SUCCESS! Open http://${host}/remote.html on your phone or browser.`);
