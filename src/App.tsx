import { ChevronLeft, ChevronRight, CalendarDays, Crosshair } from "lucide-react";
import { addMonths, format, isSameMonth, parseISO, startOfMonth } from "date-fns";
import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarGrid } from "./components/CalendarGrid";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { DayPanel } from "./components/DayPanel";
import { MonthlySummary } from "./components/MonthlySummary";
import { StatCard } from "./components/StatCard";
import { ThemeToggle } from "./components/ThemeToggle";
import { ToastViewport } from "./components/ToastViewport";
import { getSalaryApi } from "./lib/bridge";
import type { ClassRecord, ClassRecordInput, MonthSummary, ThemeMode } from "./shared/types";
import { formatCurrency, formatHours } from "./utils/format";

const today = new Date();
const initialMonth = format(today, "yyyy-MM");
const initialDate = format(today, "yyyy-MM-dd");

const emptySummary: MonthSummary = {
  month: initialMonth,
  totalPay: 0,
  totalHours: 0,
  totalClasses: 0,
  averagePayPerClass: 0,
  averagePayPerHour: 0,
  topEarningDay: null,
  dailyTotals: [],
  records: []
};

function getStoredTheme(): ThemeMode {
  if (typeof window === "undefined") {
    return "dark";
  }

  const stored = window.localStorage.getItem("salary-theme");
  return stored === "light" ? "light" : "dark";
}

export default function App() {
  const [month, setMonth] = useState(initialMonth);
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [summary, setSummary] = useState<MonthSummary>(emptySummary);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState<ThemeMode>(getStoredTheme);
  const [confirmDelete, setConfirmDelete] = useState<ClassRecord | null>(null);
  const [toasts, setToasts] = useState<Array<{ id: number; kind: "success" | "error" | "info"; message: string }>>([]);
  const requestCounter = useRef(0);

  const monthDate = useMemo(() => parseISO(`${month}-01`), [month]);
  const selectedRecords = useMemo<ClassRecord[]>(
    () => summary.records.filter((record) => record.date === selectedDate),
    [selectedDate, summary.records]
  );
  const selectedDayPay = useMemo(
    () => Math.round(selectedRecords.reduce((sum, record) => sum + record.calculatedPay, 0) * 100) / 100,
    [selectedRecords]
  );
  const selectedDayHours = useMemo(
    () => Math.round(selectedRecords.reduce((sum, record) => sum + record.hoursTaught, 0) * 100) / 100,
    [selectedRecords]
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("salary-theme", theme);
  }, [theme]);

  useEffect(() => {
    void refreshMonth(month);
  }, [month]);

  useEffect(() => {
    if (!isSameMonth(parseISO(`${selectedDate}T00:00:00`), monthDate)) {
      setSelectedDate(format(startOfMonth(monthDate), "yyyy-MM-dd"));
    }
  }, [monthDate, selectedDate]);

  useEffect(() => {
    if (toasts.length === 0) {
      return;
    }

    const timeout = window.setTimeout(() => {
      setToasts((current) => current.slice(1));
    }, 3500);

    return () => window.clearTimeout(timeout);
  }, [toasts]);

  async function refreshMonth(targetMonth: string) {
    const requestId = ++requestCounter.current;
    setLoading(true);
    setError(null);

    try {
      const nextSummary = await getSalaryApi().getMonthSummary(targetMonth);

      if (requestId === requestCounter.current) {
        setSummary(nextSummary);
      }
    } catch (loadError) {
      if (requestId === requestCounter.current) {
        setError(loadError instanceof Error ? loadError.message : "Unable to load salary data.");
      }
    } finally {
      if (requestId === requestCounter.current) {
        setLoading(false);
      }
    }
  }

  function navigateMonth(offset: number) {
    const nextDate = addMonths(parseISO(`${selectedDate}T00:00:00`), offset);
    const nextMonth = format(nextDate, "yyyy-MM");
    const nextSelected = format(nextDate, "yyyy-MM-dd");

    setMonth(nextMonth);
    setSelectedDate(nextSelected);
  }

  function handleSelectDate(date: Date) {
    const iso = format(date, "yyyy-MM-dd");
    const nextMonth = format(date, "yyyy-MM");

    setSelectedDate(iso);

    if (nextMonth !== month) {
      setMonth(nextMonth);
    }
  }

  function jumpToToday() {
    setMonth(initialMonth);
    setSelectedDate(initialDate);
  }

  async function handleCreate(input: ClassRecordInput) {
    await getSalaryApi().createRecord(input);
    await refreshMonth(month);
    pushToast("success", `Saved class for ${input.date}.`);
  }

  async function handleUpdate(id: number, input: ClassRecordInput) {
    await getSalaryApi().updateRecord(id, input);
    await refreshMonth(month);
    pushToast("success", "Class updated.");
  }

  async function handleDelete() {
    if (!confirmDelete) {
      return;
    }

    try {
      await getSalaryApi().deleteRecord(confirmDelete.id);
      await refreshMonth(month);
      pushToast("success", "Class deleted.");
      setConfirmDelete(null);
    } catch (deleteError) {
      pushToast("error", deleteError instanceof Error ? deleteError.message : "Unable to delete this class.");
    }
  }

  async function handleDuplicate(record: ClassRecord) {
    try {
      await getSalaryApi().createRecord({
        date: record.date,
        classTitle: record.classTitle ?? undefined,
        studentCount: record.studentCount,
        hoursTaught: record.hoursTaught,
        remarks: record.remarks ?? undefined
      });
      await refreshMonth(month);
      pushToast("success", "Class duplicated.");
    } catch (duplicateError) {
      pushToast("error", duplicateError instanceof Error ? duplicateError.message : "Unable to duplicate this class.");
    }
  }

  async function handleExport() {
    try {
      const result = await getSalaryApi().exportMonthCsv(month);

      if (!result.filePath) {
        pushToast("info", "CSV export canceled.");
        return;
      }

      pushToast("success", `Exported ${result.rowCount} classes to CSV.`);
    } catch (exportError) {
      pushToast("error", exportError instanceof Error ? exportError.message : "Unable to export CSV.");
    }
  }

  async function handleImport() {
    try {
      const result = await getSalaryApi().importCsv();

      if (!result.filePath) {
        pushToast("info", "CSV import canceled.");
        return;
      }

      await refreshMonth(month);

      const details = [
        result.importedCount > 0 ? `${result.importedCount} imported` : null,
        result.duplicateCount > 0 ? `${result.duplicateCount} duplicates skipped` : null,
        result.invalidCount > 0 ? `${result.invalidCount} invalid rows skipped` : null
      ]
        .filter(Boolean)
        .join(", ");

      pushToast("success", details ? `CSV import finished: ${details}.` : "CSV import finished.");
    } catch (importError) {
      pushToast("error", importError instanceof Error ? importError.message : "Unable to import CSV.");
    }
  }

  function pushToast(kind: "success" | "error" | "info", message: string) {
    setToasts((current) => [...current, { id: Date.now() + current.length, kind, message }]);
  }

  function dismissToast(id: number) {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }

  return (
    <div className="app-shell">
      <div className="app-background" />

      <header className="app-header">
        <div>
          <p className="eyebrow">Tutoring salary dashboard</p>
          <h1>Monthly teaching income, organized by calendar day.</h1>
        </div>

        <div className="app-header__actions">
          <div className="month-switcher">
            <button type="button" className="icon-button" onClick={() => navigateMonth(-1)}>
              <ChevronLeft size={18} />
            </button>
            <div className="month-switcher__label">
              <CalendarDays size={18} />
              <span>{format(monthDate, "MMMM yyyy")}</span>
            </div>
            <button type="button" className="icon-button" onClick={() => navigateMonth(1)}>
              <ChevronRight size={18} />
            </button>
          </div>

          <button type="button" className="ghost-button" onClick={jumpToToday}>
            <Crosshair size={16} />
            <span>Today</span>
          </button>

          <ThemeToggle theme={theme} onToggle={() => setTheme((current) => (current === "dark" ? "light" : "dark"))} />
        </div>
      </header>

      <section className="stats-strip">
        <StatCard
          label="Monthly salary"
          value={formatCurrency(summary.totalPay)}
          helper="Calculated from all classes in the selected month"
        />
        <StatCard
          label="Classes taught"
          value={String(summary.totalClasses)}
          helper="Every saved tutoring session in this month"
        />
        <StatCard
          label="Teaching hours"
          value={formatHours(summary.totalHours)}
          helper="Automatically summed across all saved records"
        />
        <StatCard
          label="Average / class"
          value={formatCurrency(summary.averagePayPerClass)}
          helper="Useful for checking how each lesson contributes"
        />
      </section>

      {error ? <div className="banner banner--error">{error}</div> : null}

      <main className="workspace">
        <div className="workspace__primary">
          {loading ? (
            <section className="panel loading-panel">
              <p>Loading month data...</p>
            </section>
          ) : (
            <>
              <CalendarGrid
                monthDate={monthDate}
                selectedDate={selectedDate}
                dailyTotals={summary.dailyTotals}
                onSelectDate={handleSelectDate}
              />
              <MonthlySummary
                summary={summary}
                onExport={handleExport}
                onImport={handleImport}
                onSelectDate={setSelectedDate}
              />
            </>
          )}
        </div>

        <div className="workspace__secondary">
          <DayPanel
            selectedDate={selectedDate}
            records={selectedRecords}
            dayTotalPay={selectedDayPay}
            dayTotalHours={selectedDayHours}
            onCreate={handleCreate}
            onUpdate={handleUpdate}
            onDelete={setConfirmDelete}
            onDuplicate={handleDuplicate}
          />
        </div>
      </main>

      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
      <ConfirmDialog
        open={confirmDelete !== null}
        title="Delete this class?"
        description={
          confirmDelete
            ? `This will permanently remove "${confirmDelete.classTitle || "Untitled class"}" from ${confirmDelete.date}.`
            : ""
        }
        confirmLabel="Delete class"
        destructive
        onCancel={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
