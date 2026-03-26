import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export type RuntimePaths = {
  currentDir: string;
  preloadPath: string;
  rendererHtmlPath: string;
};

export function resolveRuntimePaths(currentFileUrl: string, appPath: string): RuntimePaths {
  const currentDir = path.dirname(fileURLToPath(currentFileUrl));
  const preloadPath = firstExistingPath([
    path.join(currentDir, "..", "..", "electron", "preload.cjs"),
    path.join(appPath, "electron", "preload.cjs"),
    path.join(appPath, "..", "electron", "preload.cjs"),
    path.join(currentDir, "preload.js")
  ]);
  const rendererHtmlPath = firstExistingPath([
    path.join(currentDir, "..", "..", "dist", "index.html"),
    path.join(appPath, "dist", "index.html"),
    path.join(appPath, "..", "dist", "index.html"),
    path.join(appPath, "..", "..", "dist", "index.html")
  ]);

  return {
    currentDir,
    preloadPath,
    rendererHtmlPath
  };
}

function firstExistingPath(candidates: string[]): string {
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error(`Unable to locate renderer build. Checked: ${candidates.join(", ")}`);
}
