// usage: node scripts/bridge-stills.mjs <outPrefix> <frame,frame,...> [scale] [compId]  (bundles once, GPU via ANGLE, jpeg)
// COMP_ID=<id> or 4th arg selects the Remotion composition (defaults to "BridgeShort").
// BRIDGE_ENTRY=src/index.ts overrides the entry point if needed.
import fs from "node:fs";
import path from "node:path";
if (process.env.REMOTION_TMP) {
  fs.mkdirSync(process.env.REMOTION_TMP, { recursive: true });
  process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP;
}
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const [prefix, frames, scale = "0.5", compArg] = process.argv.slice(2);
const compId = compArg || process.env.COMP_ID || "BridgeShort";
const outDir = path.dirname(path.resolve(prefix));
fs.mkdirSync(outDir, { recursive: true });

const chromeCandidates = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
].filter(Boolean);
const browserExecutable = chromeCandidates.find((p) => fs.existsSync(p)) ?? null;
const chromiumOptions = { gl: "angle" };
const entryPoint = path.resolve(
  process.env.BRIDGE_ENTRY || (fs.existsSync("src/index.ts") ? "src/index.ts" : "src/index.tsx"),
);
const serveUrl = await bundle({ entryPoint, publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id: compId, browserExecutable, chromiumOptions });
const onBrowserLog = (l) => {
  if (l.type === "error" || l.type === "warning") console.log(`[${l.type}]`, l.text.slice(0, 300));
};
for (const f of frames.split(",").map(Number)) {
  const t0 = Date.now();
  await renderStill({
    composition,
    serveUrl,
    frame: f,
    output: `${prefix}${f}.jpg`,
    imageFormat: "jpeg",
    jpegQuality: 88,
    scale: Number(scale),
    browserExecutable,
    chromiumOptions,
    timeoutInMilliseconds: 180000,
    onBrowserLog,
  });
  console.log("still", f, ((Date.now() - t0) / 1000).toFixed(1) + "s");
}
