import { compareAsc } from "date-fns";
import { calculatePay } from "./salary.js";
import { getMonthRange, isValidIsoDate } from "./date.js";
import type { ClassRecord, ClassRecordInput, DailySummary, MonthSummary, RecordFilters } from "./types.js";

const MAX_TITLE_LENGTH = 120;
const MAX_REMARKS_LENGTH = 1000;
const MAX_HOURS_TAUGHT = 24;

export function sanitizeRecordInput(input: ClassRecordInput): ClassRecordInput {
  return {
    date: input.date,
    classTitle: normalizeOptionalText(input.classTitle),
    studentCount: Number(input.studentCount),
    hoursTaught: Number(input.hoursTaught),
    remarks: normalizeOptionalText(input.remarks)
  };
}

export function validateRecordInput(input: ClassRecordInput): ClassRecordInput {
  const normalized = sanitizeRecordInput(input);

  if (!isValidIsoDate(normalized.date)) {
    throw new Error("Please choose a valid class date.");
  }

  if (!Number.isInteger(normalized.studentCount) || normalized.studentCount < 1) {
    throw new Error("Student count must be a whole number of at least 1.");
  }

  if (!Number.isFinite(normalized.hoursTaught) || normalized.hoursTaught <= 0) {
    throw new Error("Hours taught must be greater than 0.");
  }

  if (normalized.hoursTaught > MAX_HOURS_TAUGHT) {
    throw new Error("Hours taught must be 24 or less.");
  }

  if (!hasReasonableDecimalPrecision(normalized.hoursTaught)) {
    throw new Error("Hours taught can use up to 2 decimal places.");
  }

  if ((normalized.classTitle?.length ?? 0) > MAX_TITLE_LENGTH) {
    throw new Error(`Class title must be ${MAX_TITLE_LENGTH} characters or fewer.`);
  }

  if ((normalized.remarks?.length ?? 0) > MAX_REMARKS_LENGTH) {
    throw new Error(`Remarks must be ${MAX_REMARKS_LENGTH} characters or fewer.`);
  }

  return normalized;
}

export function buildMonthSummary(month: string, records: ClassRecord[]): MonthSummary {
  getMonthRange(month);

  const normalizedRecords = [...records].sort(compareRecords);
  const dailyMap = new Map<string, DailySummary>();

  for (const record of normalizedRecords) {
    const current = dailyMap.get(record.date);

    if (current) {
      current.totalPay = roundCurrency(current.totalPay + record.calculatedPay);
      current.totalHours = roundCurrency(current.totalHours + record.hoursTaught);
      current.classCount += 1;
      continue;
    }

    dailyMap.set(record.date, {
      date: record.date,
      totalPay: roundCurrency(record.calculatedPay),
      totalHours: roundCurrency(record.hoursTaught),
      classCount: 1
    });
  }

  const dailyTotals = [...dailyMap.values()].sort((left, right) => left.date.localeCompare(right.date));
  const totalPay = roundCurrency(normalizedRecords.reduce((sum, record) => sum + record.calculatedPay, 0));
  const totalHours = roundCurrency(normalizedRecords.reduce((sum, record) => sum + record.hoursTaught, 0));
  const totalClasses = normalizedRecords.length;
  const averagePayPerClass = totalClasses > 0 ? roundCurrency(totalPay / totalClasses) : 0;
  const averagePayPerHour = totalHours > 0 ? roundCurrency(totalPay / totalHours) : 0;
  const topEarningDay = dailyTotals.reduce<DailySummary | null>((top, day) => {
    if (!top) {
      return day;
    }

    if (day.totalPay > top.totalPay) {
      return day;
    }

    if (day.totalPay === top.totalPay && day.date < top.date) {
      return day;
    }

    return top;
  }, null);

  return {
    month,
    totalPay,
    totalHours,
    totalClasses,
    averagePayPerClass,
    averagePayPerHour,
    topEarningDay,
    dailyTotals,
    records: normalizedRecords
  };
}

export function filterRecords(records: ClassRecord[], filters: RecordFilters): ClassRecord[] {
  const query = filters.query.trim().toLowerCase();
  const startDate = filters.startDate.trim();
  const endDate = filters.endDate.trim();

  return records.filter((record) => {
    if (filters.studentCount !== "any") {
      if (filters.studentCount === "4+") {
        if (record.studentCount < 4) {
          return false;
        }
      } else if (record.studentCount !== Number(filters.studentCount)) {
        return false;
      }
    }

    if (startDate && record.date < startDate) {
      return false;
    }

    if (endDate && record.date > endDate) {
      return false;
    }

    if (!query) {
      return true;
    }

    return [record.date, record.classTitle ?? "", record.remarks ?? ""].some((value) =>
      value.toLowerCase().includes(query)
    );
  });
}

export function calculateRecordPay(input: ClassRecordInput): number {
  const normalized = validateRecordInput(input);
  return calculatePay(normalized.studentCount, normalized.hoursTaught).totalPay;
}

function normalizeOptionalText(value?: string): string | undefined {
  const trimmed = value?.trim() ?? "";
  return trimmed.length > 0 ? trimmed : undefined;
}

function hasReasonableDecimalPrecision(value: number): boolean {
  return Math.abs(value * 100 - Math.round(value * 100)) < 0.000001;
}

function compareRecords(left: ClassRecord, right: ClassRecord): number {
  const dateComparison = left.date.localeCompare(right.date);

  if (dateComparison !== 0) {
    return dateComparison;
  }

  const createdAtComparison = compareAsc(new Date(left.createdAt), new Date(right.createdAt));

  if (createdAtComparison !== 0) {
    return createdAtComparison;
  }

  return left.id - right.id;
}

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}
