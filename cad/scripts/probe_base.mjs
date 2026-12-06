/* Headless kernel probe for the Infinity-Crystal base part: loads index.html over
   file://, waits out the replicad/OCC cold boot (minutes on a slow connection),
   then prints the base's manifold verdict + report and optionally a screenshot.
   Model-specific companion to the generic plugin `verify.mjs` (which can't yet
   survive a kernel cold boot). Playwright is resolved from the plugin install.

   Usage: node scripts/probe_base.mjs <index.html> [out.png] [iso|front|top] ['{"ribThk":0}'] [out.stl]
   Env:   CADABRA_PLUGIN=/path/to/cadabra/plugin  (required) where Playwright is installed
          CONFIG=designs/as_built.json         loadConfig() this saved design first
          HIDE_CRYSTAL=1                        hide the crystal to see the base interior */
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import fs from "node:fs";

const pluginDir = process.env.CADABRA_PLUGIN;
if (!pluginDir) throw new Error("Set CADABRA_PLUGIN to your Cadabra plugin directory (Playwright is resolved from it)");
const require = createRequire(pluginDir.endsWith("/") ? pluginDir : pluginDir + "/");
const { chromium } = require("playwright");

const indexPath = process.argv[2];
const outPng = process.argv[3];
const view = process.argv[4] || "iso";
const baseParams = process.argv[5] ? JSON.parse(process.argv[5]) : null;
const url = pathToFileURL(indexPath).href;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
page.setDefaultTimeout(300000);
const logs = [];
page.on("console", m => logs.push("[console] " + m.text()));
page.on("pageerror", e => logs.push("[pageerror] " + e.message));

try {
  await page.goto(url, { waitUntil: "load" });
  await page.waitForFunction(() => window.__app && window.__app.ready === true, { timeout: 60000 });
  console.log("app ready; waiting for base kernel solve (cold boot may take minutes)…");
  await page.waitForFunction(
    () => window.__app && window.__app.solveCount > 0 && !window.__app.solving,
    { timeout: 300000 }
  );
  if (process.env.CONFIG) {
    const cfg = JSON.parse(fs.readFileSync(process.env.CONFIG, "utf8"));
    console.log("loading config:", process.env.CONFIG);
    await page.evaluate(c => window.__app.loadConfig(c), cfg);
    await page.waitForFunction(() => window.__app && !window.__app.solving, { timeout: 300000 });
  }
  if (baseParams) {
    console.log("applying base params:", JSON.stringify(baseParams));
    await page.evaluate(o => window.__app.setParams("base", o), baseParams);
    await page.waitForFunction(() => window.__app && !window.__app.solving, { timeout: 300000 });
  }
  if (process.env.HIDE_CRYSTAL) await page.evaluate(() => window.__app.setVisible("crystal", false));
  if (view) await page.evaluate(v => window.__app.setView && window.__app.setView(v), view);
  await page.waitForFunction(() => window.__app && !window.__app.solving, { timeout: 120000 }).catch(() => {});

  const lastError = await page.evaluate(() => window.__app.lastError);
  const manifold = await page.evaluate(() => window.__app.manifold && window.__app.manifold("base"));
  const report = await page.evaluate(() => window.__app.report && window.__app.report());
  console.log("lastError:", lastError);
  console.log("manifold(base):", JSON.stringify(manifold));
  console.log("base report:", JSON.stringify(report && report.base));

  if (outPng) {
    const dataUrl = await page.evaluate(() => window.__app.screenshot());
    if (dataUrl && dataUrl.startsWith("data:image/png;base64,")) {
      fs.writeFileSync(outPng, Buffer.from(dataUrl.split(",")[1], "base64"));
      console.log("screenshot →", outPng);
    } else console.log("screenshot failed:", String(dataUrl).slice(0, 80));
  }
  const stlOut = process.argv[6];
  if (stlOut) {
    const stlUrl = await page.evaluate(() => window.__app.exportBlob("base", "stl"));
    if (stlUrl && stlUrl.startsWith("data:")) {
      fs.writeFileSync(stlOut, Buffer.from(stlUrl.split(",")[1], "base64"));
      console.log("STL →", stlOut);
    } else console.log("STL export failed:", String(stlUrl).slice(0, 80));
  }
} catch (e) {
  console.log("PROBE ERROR:", e.message);
  const st = await page.evaluate(() => window.__app ? { ready: window.__app.ready, solving: window.__app.solving, solveCount: window.__app.solveCount, lastError: window.__app.lastError } : "no __app").catch(() => "eval failed");
  console.log("state:", JSON.stringify(st));
} finally {
  console.log(logs.slice(-25).join("\n"));
  await browser.close();
}
