import { describe, expect, it } from "vitest";
import { buildMonthSummary, filterRecords, validateRecordInput } from "../records.js";
import type { ClassRecord } from "../types.js";

const records: ClassRecord[] = [
  {
    id: 1,
    date: "2024-02-29",
    classTitle: "Chemistry",
    studentCount: 2,
    hoursTaught: 1.5,
    remarks: "Leap day class",
    calculatedPay: 450,
    createdAt: "2024-02-29T08:00:00.000Z",
    updatedAt: "2024-02-29T08:00:00.000Z"
  },
  {
    id: 2,
    date: "2024-02-29",
    classTitle: "Math",
    studentCount: 1,
    hoursTaught: 2,
    remarks: null,
    calculatedPay: 500,
    createdAt: "2024-02-29T10:00:00.000Z",
    updatedAt: "2024-02-29T10:00:00.000Z"
  },
  {
    id: 3,
    date: "2024-02-15",
    classTitle: "English",
    studentCount: 4,
    hoursTaught: 1.25,
    remarks: "Group class",
    calculatedPay: 500,
    createdAt: "2024-02-15T08:00:00.000Z",
    updatedAt: "2024-02-15T08:00:00.000Z"
  }
];

describe("month summary aggregation", () => {
  it("aggregates totals, averages, and top earning day correctly", () => {
    const summary = buildMonthSummary("2024-02", records);

    expect(summary.totalClasses).toBe(3);
    expect(summary.totalHours).toBe(4.75);
    expect(summary.totalPay).toBe(1450);
    expect(summary.averagePayPerClass).toBeCloseTo(483.33, 2);
    expect(summary.averagePayPerHour).toBeCloseTo(305.26, 2);
    expect(summary.dailyTotals).toHaveLength(2);
    expect(summary.topEarningDay?.date).toBe("2024-02-29");
    expect(summary.topEarningDay?.totalPay).toBe(950);
  });

  it("filters by text, student count, and date range", () => {
    const filtered = filterRecords(records, {
      query: "group",
      studentCount: "4+",
      startDate: "2024-02-01",
      endDate: "2024-02-20"
    });

    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.classTitle).toBe("English");
  });
});

describe("record validation", () => {
  it("normalizes valid inputs", () => {
    const normalized = validateRecordInput({
      date: "2024-02-29",
      classTitle: "  Physics  ",
      studentCount: 3,
      hoursTaught: 1.5,
      remarks: "  Final prep  "
    });

    expect(normalized.classTitle).toBe("Physics");
    expect(normalized.remarks).toBe("Final prep");
    expect(normalized.hoursTaught).toBe(1.5);
  });

  it("rejects impossible dates and invalid hours", () => {
    expect(() =>
      validateRecordInput({
        date: "2024-02-30",
        studentCount: 1,
        hoursTaught: 1,
        classTitle: "",
        remarks: ""
      })
    ).toThrow("Please choose a valid class date.");

    expect(() =>
      validateRecordInput({
        date: "2024-02-29",
        studentCount: 1,
        hoursTaught: 1.555,
        classTitle: "",
        remarks: ""
      })
    ).toThrow("Hours taught can use up to 2 decimal places.");
  });
});
