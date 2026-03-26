import fs from "node:fs";
import path from "node:path";

const projectDir = process.cwd();
const quiet = process.argv.includes("--quiet");
const requiredFiles = [
  "dist/index.html",
  "dist-electron/electron/main.js",
  "dist-electron/electron/preload.js",
  "electron/preload.cjs"
];

for (const relativePath of requiredFiles) {
  const absolutePath = path.join(projectDir, relativePath);

  if (!fs.existsSync(absolutePath)) {
    fail(`Missing required build output: ${relativePath}`);
  }
}

const htmlPath = path.join(projectDir, "dist", "index.html");
const html = fs.readFileSync(htmlPath, "utf8");

if (/src="\/assets\//.test(html) || /href="\/assets\//.test(html)) {
  fail("dist/index.html contains absolute /assets paths. Expected relative ./assets paths for Electron file:// loading.");
}

const assetMatches = [...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map((match) => match[1]);

if (assetMatches.length === 0) {
  fail("No renderer asset references were found in dist/index.html.");
}

for (const assetPath of assetMatches) {
  const absoluteAssetPath = path.join(projectDir, "dist", assetPath.replace("./", ""));

  if (!fs.existsSync(absoluteAssetPath)) {
    fail(`Referenced renderer asset does not exist: ${assetPath}`);
  }
}

if (!quiet) {
  console.log("Path verification passed.");
}

function fail(message) {
  console.error(`Path verification failed: ${message}`);
  process.exit(1);
}
