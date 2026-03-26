import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { pathToFileURL } from "node:url";
import { resolveRuntimePaths } from "../paths.js";

let tempDir: string | null = null;

afterEach(() => {
  if (tempDir) {
    fs.rmSync(tempDir, { recursive: true, force: true });
    tempDir = null;
  }
});

function createFixture() {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "salary-paths-"));
  const electronDir = path.join(tempDir, "dist-electron", "electron");
  const distDir = path.join(tempDir, "dist");
  fs.mkdirSync(electronDir, { recursive: true });
  fs.mkdirSync(distDir, { recursive: true });
  fs.writeFileSync(path.join(electronDir, "main.js"), "");
  fs.writeFileSync(path.join(electronDir, "preload.js"), "");
  fs.writeFileSync(path.join(distDir, "index.html"), "<!doctype html>");

  return {
    mainUrl: pathToFileURL(path.join(electronDir, "main.js")).href,
    appPath: tempDir
  };
}

describe("runtime path resolution", () => {
  it("finds preload and renderer files from compiled electron output", () => {
    const fixture = createFixture();
    const paths = resolveRuntimePaths(fixture.mainUrl, fixture.appPath);

    expect(paths.preloadPath).toBe(path.join(tempDir!, "dist-electron", "electron", "preload.js"));
    expect(paths.rendererHtmlPath).toBe(path.join(tempDir!, "dist", "index.html"));
  });
});
