import { describe, expect, it } from "vitest";
import { extractClassRecordInputsFromCsv } from "../csv.js";

describe("csv import parsing", () => {
  it("extracts records from the app's exported csv format", () => {
    const csv = [
      "Month,2026-03",
      "Total Salary (HKD),1200",
      "",
      "Class Records",
      "Date,Class Title,Students,Hours,Remarks,Calculated Pay (HKD)",
      "2026-03-01,Math,2,1.5,Exam prep,450",
      "2026-03-02,Science,4,2,\"Group, revision\",800"
    ].join("\n");

    expect(extractClassRecordInputsFromCsv(csv)).toEqual([
      {
        date: "2026-03-01",
        classTitle: "Math",
        studentCount: 2,
        hoursTaught: 1.5,
        remarks: "Exam prep"
      },
      {
        date: "2026-03-02",
        classTitle: "Science",
        studentCount: 4,
        hoursTaught: 2,
        remarks: "Group, revision"
      }
    ]);
  });

  it("extracts records from a simple records-only csv", () => {
    const csv = [
      "Date,Class Title,Students,Hours,Remarks",
      "2026-03-03,English,1,2,",
      "2026-03-04,,3,1.25,Essay workshop"
    ].join("\n");

    expect(extractClassRecordInputsFromCsv(csv)).toEqual([
      {
        date: "2026-03-03",
        classTitle: "English",
        studentCount: 1,
        hoursTaught: 2,
        remarks: undefined
      },
      {
        date: "2026-03-04",
        classTitle: undefined,
        studentCount: 3,
        hoursTaught: 1.25,
        remarks: "Essay workshop"
      }
    ]);
  });
});
