import fs from "node:fs";
import path from "node:path";
import { app } from "electron";
import type { ClassRecord, ClassRecordInput, CsvImportResult, MonthSummary } from "../src/shared/types.js";
import { createSalaryRepository, type SalaryRepository } from "./repository.js";

let repository: SalaryRepository | null = null;

export function getAppDatabasePath(): string {
  const userDataDir = app.getPath("userData");
  fs.mkdirSync(userDataDir, { recursive: true });
  return path.join(userDataDir, "salary-calculator.db");
}

export function initializeDatabase(): void {
  if (!repository) {
    repository = createSalaryRepository(getAppDatabasePath());
  }
}

export function closeDatabase(): void {
  repository?.close();
  repository = null;
}

export function getDayRecords(date: string): ClassRecord[] {
  return getRepository().getDayRecords(date);
}

export function getMonthSummary(month: string): MonthSummary {
  return getRepository().getMonthSummary(month);
}

export function createRecord(input: ClassRecordInput): ClassRecord {
  return getRepository().createRecord(input);
}

export function importRecords(inputs: ClassRecordInput[]): Omit<CsvImportResult, "filePath"> {
  return getRepository().importRecords(inputs);
}

export function updateRecord(id: number, input: ClassRecordInput): ClassRecord {
  return getRepository().updateRecord(id, input);
}

export function deleteRecord(id: number): void {
  return getRepository().deleteRecord(id);
}

function getRepository(): SalaryRepository {
  if (!repository) {
    throw new Error("Database has not been initialized.");
  }

  return repository;
}
