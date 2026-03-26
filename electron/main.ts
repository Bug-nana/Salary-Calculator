import fs from "node:fs";
import { app, BrowserWindow, dialog, ipcMain } from "electron";
import { extractClassRecordInputsFromCsv } from "./csv.js";
import { isValidIsoDate, isValidMonthKey } from "../src/shared/date.js";
import { validateRecordInput } from "../src/shared/records.js";
import type { ClassRecordInput, CsvExportResult, CsvImportResult } from "../src/shared/types.js";
import {
  closeDatabase,
  createRecord,
  deleteRecord,
  getDayRecords,
  getMonthSummary,
  importRecords,
  initializeDatabase,
  updateRecord
} from "./database.js";
import { resolveRuntimePaths } from "./paths.js";

const isDev = Boolean(process.env.VITE_DEV_SERVER_URL);

function createWindow(): void {
  const runtimePaths = resolveRuntimePaths(import.meta.url, app.getAppPath());
  const window = new BrowserWindow({
    width: 1560,
    height: 980,
    minWidth: 1160,
    minHeight: 760,
    backgroundColor: "#0b1020",
    titleBarStyle: "hiddenInset",
    webPreferences: {
      preload: runtimePaths.preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      devTools: isDev
    }
  });

  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  window.webContents.on("will-navigate", (event, url) => {
    const allowedUrl = process.env.VITE_DEV_SERVER_URL;

    if (isDev && allowedUrl && url.startsWith(allowedUrl)) {
      return;
    }

    event.preventDefault();
  });

  if (isDev) {
    window.loadURL(process.env.VITE_DEV_SERVER_URL!);
  } else {
    window.loadFile(runtimePaths.rendererHtmlPath);
  }
}

function registerIpcHandlers(): void {
  ipcMain.handle("salary:getMonthSummary", async (_event, month: string) => {
    assertMonth(month);
    return getMonthSummary(month);
  });
  ipcMain.handle("salary:getDayRecords", async (_event, date: string) => {
    assertDate(date);
    return getDayRecords(date);
  });
  ipcMain.handle("salary:createRecord", async (_event, input: ClassRecordInput) => createRecord(assertRecordInput(input)));
  ipcMain.handle("salary:updateRecord", async (_event, id: number, input: ClassRecordInput) =>
    updateRecord(assertRecordId(id), assertRecordInput(input))
  );
  ipcMain.handle("salary:deleteRecord", async (_event, id: number) => deleteRecord(assertRecordId(id)));
  ipcMain.handle("salary:exportMonthCsv", async (_event, month: string) => exportMonthCsv(month));
  ipcMain.handle("salary:importCsv", async () => importCsv());
}

async function exportMonthCsv(month: string): Promise<CsvExportResult> {
  assertMonth(month);
  const summary = getMonthSummary(month);
  const defaultPath = `tutoring-salary-${month}.csv`;
  const result = await dialog.showSaveDialog({
    title: "Export Monthly Summary",
    defaultPath,
    filters: [{ name: "CSV File", extensions: ["csv"] }]
  });

  if (result.canceled || !result.filePath) {
    return {
      filePath: null,
      rowCount: 0,
      totalPay: summary.totalPay
    };
  }

  const rows = [
    ["Month", summary.month],
    ["Total Salary (HKD)", String(summary.totalPay)],
    ["Total Classes", String(summary.totalClasses)],
    ["Total Teaching Hours", String(summary.totalHours)],
    ["Average Pay per Class (HKD)", String(summary.averagePayPerClass)],
    ["Average Pay per Hour (HKD)", String(summary.averagePayPerHour)],
    ["Top Earning Day", summary.topEarningDay?.date ?? ""],
    ["Top Earning Day Total (HKD)", String(summary.topEarningDay?.totalPay ?? 0)],
    [],
    ["Daily Totals"],
    ["Date", "Classes", "Hours", "Total Pay (HKD)"],
    ...summary.dailyTotals.map((day) => [
      day.date,
      String(day.classCount),
      String(day.totalHours),
      String(day.totalPay)
    ]),
    [],
    ["Class Records"],
    [
      "Date",
      "Class Title",
      "Students",
      "Hours",
      "Remarks",
      "Calculated Pay (HKD)"
    ],
    ...summary.records.map((record) => [
      record.date,
      record.classTitle ?? "",
      String(record.studentCount),
      String(record.hoursTaught),
      record.remarks ?? "",
      String(record.calculatedPay)
    ])
  ];
  const csvContent = rows.map(serializeCsvRow).join("\n");
  fs.writeFileSync(result.filePath, csvContent, "utf8");

  return {
    filePath: result.filePath,
    rowCount: summary.records.length,
    totalPay: summary.totalPay
  };
}

async function importCsv(): Promise<CsvImportResult> {
  const result = await dialog.showOpenDialog({
    title: "Import Class Records CSV",
    properties: ["openFile"],
    filters: [{ name: "CSV File", extensions: ["csv"] }]
  });

  if (result.canceled || result.filePaths.length === 0) {
    return {
      filePath: null,
      importedCount: 0,
      duplicateCount: 0,
      invalidCount: 0
    };
  }

  const filePath = result.filePaths[0]!;
  const csvContent = fs.readFileSync(filePath, "utf8");
  const inputs = extractClassRecordInputsFromCsv(csvContent);
  const importResult = importRecords(inputs);

  return {
    filePath,
    importedCount: importResult.importedCount,
    duplicateCount: importResult.duplicateCount,
    invalidCount: importResult.invalidCount
  };
}

function serializeCsvRow(values: Array<string | number | undefined>): string {
  return values.map((value) => escapeCsv(String(value ?? ""))).join(",");
}

function escapeCsv(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replaceAll("\"", "\"\"")}"`;
  }

  return value;
}

function assertMonth(month: string): void {
  if (!isValidMonthKey(month)) {
    throw new Error("Invalid month.");
  }
}

function assertDate(date: string): void {
  if (!isValidIsoDate(date)) {
    throw new Error("Invalid date.");
  }
}

function assertRecordInput(input: ClassRecordInput): ClassRecordInput {
  return validateRecordInput(input);
}

function assertRecordId(id: number): number {
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error("Invalid record id.");
  }

  return id;
}

app.whenReady().then(() => {
  initializeDatabase();
  registerIpcHandlers();
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("before-quit", () => {
  closeDatabase();
});
