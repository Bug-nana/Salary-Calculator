export type ClassRecord = {
  id: number;
  date: string;
  classTitle: string | null;
  studentCount: number;
  hoursTaught: number;
  remarks: string | null;
  calculatedPay: number;
  createdAt: string;
  updatedAt: string;
};

export type ClassRecordInput = {
  date: string;
  classTitle?: string;
  studentCount: number;
  hoursTaught: number;
  remarks?: string;
};

export type DailySummary = {
  date: string;
  totalPay: number;
  totalHours: number;
  classCount: number;
};

export type MonthSummary = {
  month: string;
  totalPay: number;
  totalHours: number;
  totalClasses: number;
  averagePayPerClass: number;
  averagePayPerHour: number;
  topEarningDay: DailySummary | null;
  dailyTotals: DailySummary[];
  records: ClassRecord[];
};

export type SalaryBreakdown = {
  hourlyRate: number;
  totalPay: number;
};

export type ThemeMode = "light" | "dark";

export type RecordFilters = {
  query: string;
  studentCount: "any" | "1" | "2" | "3" | "4+";
  startDate: string;
  endDate: string;
};

export type CsvExportResult = {
  filePath: string | null;
  rowCount: number;
  totalPay: number;
};

export type CsvImportResult = {
  filePath: string | null;
  importedCount: number;
  duplicateCount: number;
  invalidCount: number;
};

export type SalaryApi = {
  getMonthSummary: (month: string) => Promise<MonthSummary>;
  getDayRecords: (date: string) => Promise<ClassRecord[]>;
  createRecord: (input: ClassRecordInput) => Promise<ClassRecord>;
  updateRecord: (id: number, input: ClassRecordInput) => Promise<ClassRecord>;
  deleteRecord: (id: number) => Promise<void>;
  exportMonthCsv: (month: string) => Promise<CsvExportResult>;
  importCsv: () => Promise<CsvImportResult>;
};
