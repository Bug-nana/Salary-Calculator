import type { ClassRecordInput } from "../src/shared/types.js";

const expectedRecordColumns = ["date", "class title", "students", "hours", "remarks"];

export function extractClassRecordInputsFromCsv(csvContent: string): ClassRecordInput[] {
  const rows = parseCsv(csvContent)
    .map((row) => row.map((cell) => cell.trim()))
    .filter((row) => row.some((cell) => cell.length > 0));

  const headerIndex = rows.findIndex((row) => matchesRecordHeader(row));

  if (headerIndex === -1) {
    throw new Error("CSV import could not find a class-records header.");
  }

  const header = rows[headerIndex]!;
  const columnMap = mapColumns(header);
  const inputs: ClassRecordInput[] = [];

  for (const row of rows.slice(headerIndex + 1)) {
    if (looksLikeSectionHeading(row)) {
      break;
    }

    if (row.every((cell) => cell.length === 0)) {
      continue;
    }

    const date = row[columnMap.date] ?? "";

    if (!date) {
      continue;
    }

    inputs.push({
      date,
      classTitle: getOptionalValue(row[columnMap.classTitle]),
      studentCount: Number(row[columnMap.students]),
      hoursTaught: Number(row[columnMap.hours]),
      remarks: getOptionalValue(row[columnMap.remarks])
    });
  }

  if (inputs.length === 0) {
    throw new Error("CSV import did not find any class records.");
  }

  return inputs;
}

function parseCsv(content: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentValue = "";
  let inQuotes = false;

  for (let index = 0; index < content.length; index += 1) {
    const char = content[index]!;
    const next = content[index + 1];

    if (char === "\"") {
      if (inQuotes && next === "\"") {
        currentValue += "\"";
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }

      continue;
    }

    if (char === "," && !inQuotes) {
      currentRow.push(currentValue);
      currentValue = "";
      continue;
    }

    if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") {
        index += 1;
      }

      currentRow.push(currentValue);
      rows.push(currentRow);
      currentRow = [];
      currentValue = "";
      continue;
    }

    currentValue += char;
  }

  currentRow.push(currentValue);
  rows.push(currentRow);

  return rows;
}

function matchesRecordHeader(row: string[]): boolean {
  const normalized = row.map(normalizeHeader);

  return expectedRecordColumns.every((column) => normalized.includes(column));
}

function mapColumns(row: string[]) {
  const headerMap = new Map(row.map((cell, index) => [normalizeHeader(cell), index]));

  return {
    date: headerMap.get("date") ?? -1,
    classTitle: headerMap.get("class title") ?? -1,
    students: headerMap.get("students") ?? headerMap.get("student count") ?? -1,
    hours: headerMap.get("hours") ?? headerMap.get("hours taught") ?? -1,
    remarks: headerMap.get("remarks") ?? -1
  };
}

function normalizeHeader(value: string): string {
  const normalized = value.trim().toLowerCase();

  if (normalized === "calculated pay (hkd)" || normalized === "calculated pay") {
    return "calculated pay";
  }

  return normalized;
}

function looksLikeSectionHeading(row: string[]): boolean {
  return row.length === 1 && !/\d{4}-\d{2}-\d{2}/.test(row[0] ?? "");
}

function getOptionalValue(value?: string): string | undefined {
  const trimmed = value?.trim() ?? "";
  return trimmed.length > 0 ? trimmed : undefined;
}
