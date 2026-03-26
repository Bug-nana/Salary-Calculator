import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createSalaryRepository, type SalaryRepository } from "../repository.js";

let repository: SalaryRepository | null = null;
let tempDir: string | null = null;

afterEach(() => {
  repository?.close();
  repository = null;

  if (tempDir) {
    fs.rmSync(tempDir, { recursive: true, force: true });
    tempDir = null;
  }
});

function createTestRepository(): SalaryRepository {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "salary-calculator-"));
  repository = createSalaryRepository(path.join(tempDir, "salary.db"));
  return repository;
}

const canLoadBetterSqlite3InNode = (() => {
  let probeDir: string | null = null;

  try {
    probeDir = fs.mkdtempSync(path.join(os.tmpdir(), "salary-sqlite-check-"));
    createSalaryRepository(path.join(probeDir, "check.db")).close();
    return true;
  } catch {
    return false;
  } finally {
    if (probeDir) {
      fs.rmSync(probeDir, { recursive: true, force: true });
    }
  }
})();

describe.skipIf(!canLoadBetterSqlite3InNode)("sqlite repository", () => {
  it("persists, aggregates, updates, and deletes records correctly", () => {
    const repo = createTestRepository();

    const first = repo.createRecord({
      date: "2024-02-29",
      classTitle: "Math",
      studentCount: 2,
      hoursTaught: 1.5,
      remarks: "Leap lesson"
    });

    repo.createRecord({
      date: "2024-02-29",
      classTitle: "Science",
      studentCount: 4,
      hoursTaught: 2,
      remarks: ""
    });

    expect(repo.getDayRecords("2024-02-29")).toHaveLength(2);
    expect(repo.getMonthSummary("2024-02").totalPay).toBe(1250);

    repo.updateRecord(first.id, {
      date: "2024-02-29",
      classTitle: "Math updated",
      studentCount: 1,
      hoursTaught: 2,
      remarks: "Changed rate"
    });

    const updatedSummary = repo.getMonthSummary("2024-02");
    expect(updatedSummary.totalPay).toBe(1300);
    expect(updatedSummary.topEarningDay?.date).toBe("2024-02-29");

    repo.deleteRecord(first.id);

    const afterDelete = repo.getMonthSummary("2024-02");
    expect(afterDelete.totalClasses).toBe(1);
    expect(afterDelete.totalPay).toBe(800);

    repo.close();
    repository = createSalaryRepository(path.join(tempDir!, "salary.db"));
    expect(repository.getMonthSummary("2024-02").totalPay).toBe(800);
  });

  it("rejects invalid records before they reach sqlite", () => {
    const repo = createTestRepository();

    expect(() =>
      repo.createRecord({
        date: "2024-02-29",
        classTitle: "Bad hours",
        studentCount: 1,
        hoursTaught: 0,
        remarks: ""
      })
    ).toThrow("Hours taught must be greater than 0.");
  });
});
