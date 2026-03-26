import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { getMonthRange, isValidIsoDate, isValidMonthKey } from "../src/shared/date.js";
import { buildMonthSummary, calculateRecordPay, validateRecordInput } from "../src/shared/records.js";
import type { ClassRecord, ClassRecordInput, CsvImportResult, MonthSummary } from "../src/shared/types.js";

type RecordRow = {
  id: number;
  date: string;
  class_title: string | null;
  student_count: number;
  hours_taught: number;
  remarks: string | null;
  calculated_pay: number;
  created_at: string;
  updated_at: string;
};

export type SalaryRepository = {
  getDayRecords: (date: string) => ClassRecord[];
  getMonthSummary: (month: string) => MonthSummary;
  createRecord: (input: ClassRecordInput) => ClassRecord;
  importRecords: (inputs: ClassRecordInput[]) => Omit<CsvImportResult, "filePath">;
  updateRecord: (id: number, input: ClassRecordInput) => ClassRecord;
  deleteRecord: (id: number) => void;
  close: () => void;
};

export function createSalaryRepository(databasePath: string): SalaryRepository {
  fs.mkdirSync(path.dirname(databasePath), { recursive: true });

  const db = new Database(databasePath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  applyMigrations(db);

  const statements = {
    getRecordById: db.prepare("SELECT * FROM class_records WHERE id = ?"),
    getDayRecords: db.prepare(
      `
        SELECT *
        FROM class_records
        WHERE date = ?
        ORDER BY date ASC, created_at ASC, id ASC
      `
    ),
    getMonthRecords: db.prepare(
      `
        SELECT *
        FROM class_records
        WHERE date BETWEEN ? AND ?
        ORDER BY date ASC, created_at ASC, id ASC
      `
    ),
    insertRecord: db.prepare(
      `
        INSERT INTO class_records (
          date,
          class_title,
          student_count,
          hours_taught,
          remarks,
          calculated_pay,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `
    ),
    findDuplicateRecord: db.prepare(
      `
        SELECT id
        FROM class_records
        WHERE
          date = ?
          AND COALESCE(class_title, '') = COALESCE(?, '')
          AND student_count = ?
          AND hours_taught = ?
          AND COALESCE(remarks, '') = COALESCE(?, '')
        LIMIT 1
      `
    ),
    updateRecord: db.prepare(
      `
        UPDATE class_records
        SET
          date = ?,
          class_title = ?,
          student_count = ?,
          hours_taught = ?,
          remarks = ?,
          calculated_pay = ?,
          updated_at = ?
        WHERE id = ?
      `
    ),
    deleteRecord: db.prepare("DELETE FROM class_records WHERE id = ?")
  };

  return {
    getDayRecords(date) {
      if (!isValidIsoDate(date)) {
        throw new Error("Invalid date.");
      }

      const rows = statements.getDayRecords.all(date) as RecordRow[];
      return rows.map(mapRecord);
    },
    getMonthSummary(month) {
      const { start, end } = getMonthRange(month);
      const rows = statements.getMonthRecords.all(start, end) as RecordRow[];
      return buildMonthSummary(month, rows.map(mapRecord));
    },
    createRecord(input) {
      const normalized = validateRecordInput(input);
      const timestamp = new Date().toISOString();
      const calculatedPay = calculateRecordPay(normalized);
      const result = statements.insertRecord.run(
        normalized.date,
        normalized.classTitle ?? null,
        normalized.studentCount,
        normalized.hoursTaught,
        normalized.remarks ?? null,
        calculatedPay,
        timestamp,
        timestamp
      );

      const created = statements.getRecordById.get(result.lastInsertRowid) as RecordRow | undefined;

      if (!created) {
        throw new Error("Unable to load the created record.");
      }

      return mapRecord(created);
    },
    importRecords(inputs) {
      let importedCount = 0;
      let duplicateCount = 0;
      let invalidCount = 0;

      const importTransaction = db.transaction((rows: ClassRecordInput[]) => {
        for (const row of rows) {
          let normalized: ClassRecordInput;

          try {
            normalized = validateRecordInput(row);
          } catch {
            invalidCount += 1;
            continue;
          }

          const duplicate = statements.findDuplicateRecord.get(
            normalized.date,
            normalized.classTitle ?? null,
            normalized.studentCount,
            normalized.hoursTaught,
            normalized.remarks ?? null
          ) as { id: number } | undefined;

          if (duplicate) {
            duplicateCount += 1;
            continue;
          }

          const timestamp = new Date().toISOString();
          const calculatedPay = calculateRecordPay(normalized);
          statements.insertRecord.run(
            normalized.date,
            normalized.classTitle ?? null,
            normalized.studentCount,
            normalized.hoursTaught,
            normalized.remarks ?? null,
            calculatedPay,
            timestamp,
            timestamp
          );
          importedCount += 1;
        }
      });

      importTransaction(inputs);

      return {
        importedCount,
        duplicateCount,
        invalidCount
      };
    },
    updateRecord(id, input) {
      const normalized = validateRecordInput(input);
      assertRecordId(id);

      const existing = statements.getRecordById.get(id) as RecordRow | undefined;

      if (!existing) {
        throw new Error("Record not found.");
      }

      const timestamp = new Date().toISOString();
      const calculatedPay = calculateRecordPay(normalized);

      statements.updateRecord.run(
        normalized.date,
        normalized.classTitle ?? null,
        normalized.studentCount,
        normalized.hoursTaught,
        normalized.remarks ?? null,
        calculatedPay,
        timestamp,
        id
      );

      const updated = statements.getRecordById.get(id) as RecordRow | undefined;

      if (!updated) {
        throw new Error("Unable to load the updated record.");
      }

      return mapRecord(updated);
    },
    deleteRecord(id) {
      assertRecordId(id);
      const result = statements.deleteRecord.run(id);

      if (result.changes === 0) {
        throw new Error("Record not found.");
      }
    },
    close() {
      db.close();
    }
  };
}

function applyMigrations(db: Database.Database): void {
  const version = Number(db.pragma("user_version", { simple: true }) ?? 0);

  if (version >= 1) {
    ensureIndexes(db);
    return;
  }

  const migration = db.transaction(() => {
    const hasExistingTable = Boolean(
      db
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'class_records'")
        .get()
    );

    if (!hasExistingTable) {
      createClassRecordsTable(db, "class_records");
    } else {
      createClassRecordsTable(db, "class_records_migrated");

      const legacyRows = db
        .prepare(
          `
            SELECT
              id,
              date,
              class_title,
              student_count,
              hours_taught,
              remarks,
              created_at,
              updated_at
            FROM class_records
            ORDER BY id ASC
          `
        )
        .all() as RecordRow[];

      const insert = db.prepare(
        `
          INSERT INTO class_records_migrated (
            id,
            date,
            class_title,
            student_count,
            hours_taught,
            remarks,
            calculated_pay,
            created_at,
            updated_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      );

      for (const row of legacyRows) {
        const normalized = validateRecordInput({
          date: row.date,
          classTitle: row.class_title ?? undefined,
          studentCount: row.student_count,
          hoursTaught: row.hours_taught,
          remarks: row.remarks ?? undefined
        });

        insert.run(
          row.id,
          normalized.date,
          normalized.classTitle ?? null,
          normalized.studentCount,
          normalized.hoursTaught,
          normalized.remarks ?? null,
          calculateRecordPay(normalized),
          row.created_at,
          row.updated_at
        );
      }

      db.exec(`
        DROP TABLE class_records;
        ALTER TABLE class_records_migrated RENAME TO class_records;
      `);
    }

    ensureIndexes(db);
    db.pragma("user_version = 1");
  });

  migration();
}

function createClassRecordsTable(db: Database.Database, tableName: string): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS ${tableName} (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL CHECK (
        length(date) = 10
        AND substr(date, 5, 1) = '-'
        AND substr(date, 8, 1) = '-'
      ),
      class_title TEXT CHECK (class_title IS NULL OR length(class_title) <= 120),
      student_count INTEGER NOT NULL CHECK (student_count >= 1),
      hours_taught REAL NOT NULL CHECK (hours_taught > 0 AND hours_taught <= 24),
      remarks TEXT CHECK (remarks IS NULL OR length(remarks) <= 1000),
      calculated_pay REAL NOT NULL CHECK (calculated_pay >= 0),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
}

function ensureIndexes(db: Database.Database): void {
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_class_records_date
    ON class_records(date);
  `);
}

function mapRecord(row: RecordRow): ClassRecord {
  return {
    id: row.id,
    date: row.date,
    classTitle: row.class_title,
    studentCount: row.student_count,
    hoursTaught: row.hours_taught,
    remarks: row.remarks,
    calculatedPay: row.calculated_pay,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function assertRecordId(value: number): void {
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error("Invalid record id.");
  }
}
