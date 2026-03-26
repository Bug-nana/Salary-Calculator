import { Download, Filter, Search, TrendingUp, Upload } from "lucide-react";
import { useMemo, useState } from "react";
import { getMonthRange } from "../shared/date";
import { filterRecords } from "../shared/records";
import type { MonthSummary, RecordFilters } from "../shared/types";
import { formatCurrency, formatHours } from "../utils/format";

type MonthlySummaryProps = {
  summary: MonthSummary;
  onExport: () => Promise<void>;
  onImport: () => Promise<void>;
  onSelectDate: (date: string) => void;
};

const emptyFilters: RecordFilters = {
  query: "",
  studentCount: "any",
  startDate: "",
  endDate: ""
};

export function MonthlySummary({ summary, onExport, onImport, onSelectDate }: MonthlySummaryProps) {
  const [filters, setFilters] = useState<RecordFilters>(emptyFilters);
  const monthRange = getMonthRange(summary.month);

  const filteredRecords = useMemo(() => {
    return filterRecords(summary.records, filters);
  }, [filters, summary.records]);

  const filteredPay = useMemo(
    () => filteredRecords.reduce((sum, record) => sum + record.calculatedPay, 0),
    [filteredRecords]
  );
  const filteredHours = useMemo(
    () => filteredRecords.reduce((sum, record) => sum + record.hoursTaught, 0),
    [filteredRecords]
  );
  const maxDailyPay = Math.max(...summary.dailyTotals.map((day) => day.totalPay), 0);

  return (
    <section className="panel monthly-summary">
      <div className="panel__header">
        <div>
          <p className="eyebrow">Month breakdown</p>
          <h2>All classes for {summary.month}</h2>
        </div>

        <div className="button-row">
          <button type="button" className="ghost-button" onClick={() => void onImport()}>
            <Upload size={16} />
            <span>Import CSV</span>
          </button>
          <button type="button" className="ghost-button" onClick={() => void onExport()}>
            <Download size={16} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      <label className="search-field">
        <Search size={16} />
        <input
          placeholder="Search by date, title, or remarks"
          value={filters.query}
          onChange={(event) => setFilters((current) => ({ ...current, query: event.target.value }))}
        />
      </label>

      <div className="filter-row">
        <label className="filter-field">
          <Filter size={15} />
          <select
            value={filters.studentCount}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                studentCount: event.target.value as RecordFilters["studentCount"]
              }))
            }
          >
            <option value="any">All student counts</option>
            <option value="1">1 student</option>
            <option value="2">2 students</option>
            <option value="3">3 students</option>
            <option value="4+">4+ students</option>
          </select>
        </label>

        <label className="filter-field">
          <span>From</span>
          <input
            type="date"
            min={monthRange.start}
            max={monthRange.end}
            value={filters.startDate}
            onChange={(event) => setFilters((current) => ({ ...current, startDate: event.target.value }))}
          />
        </label>

        <label className="filter-field">
          <span>To</span>
          <input
            type="date"
            min={monthRange.start}
            max={monthRange.end}
            value={filters.endDate}
            onChange={(event) => setFilters((current) => ({ ...current, endDate: event.target.value }))}
          />
        </label>

        <button type="button" className="ghost-button" onClick={() => setFilters(emptyFilters)}>
          Reset filters
        </button>
      </div>

      <div className="analytics-strip">
        <div className="analytics-card">
          <span>Average pay / class</span>
          <strong>{formatCurrency(summary.averagePayPerClass)}</strong>
        </div>
        <div className="analytics-card">
          <span>Average pay / hour</span>
          <strong>{formatCurrency(summary.averagePayPerHour)}</strong>
        </div>
        <div className="analytics-card">
          <span>Top earning day</span>
          <strong>{summary.topEarningDay ? summary.topEarningDay.date : "No classes yet"}</strong>
          <small>{summary.topEarningDay ? formatCurrency(summary.topEarningDay.totalPay) : "Add classes to see trends"}</small>
        </div>
      </div>

      <div className="chart-card">
        <div className="subsection-heading">
          <h3>Daily earnings trend</h3>
          <span>{summary.dailyTotals.length} plotted days</span>
        </div>

        {summary.dailyTotals.length === 0 ? (
          <div className="empty-state empty-state--compact">
            <p>No chart data yet.</p>
            <span>Daily earnings will appear here after you save classes.</span>
          </div>
        ) : (
          <div className="chart-grid">
            {summary.dailyTotals.map((day) => (
              <button type="button" key={day.date} className="chart-bar" onClick={() => onSelectDate(day.date)}>
                <div
                  className="chart-bar__fill"
                  style={{
                    height: `${Math.max(12, (day.totalPay / maxDailyPay) * 100)}%`
                  }}
                />
                <strong>{day.date.slice(-2)}</strong>
                <span>{formatCurrency(day.totalPay)}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="summary-highlight">
        <TrendingUp size={16} />
        <span>
          Showing {filteredRecords.length} of {summary.records.length} classes, totaling{" "}
          {formatCurrency(filteredPay)} across {formatHours(filteredHours)}.
        </span>
      </div>

      <div className="summary-columns">
        <div className="summary-list">
          <div className="subsection-heading">
            <h3>Daily totals</h3>
            <span>{summary.dailyTotals.length} active days</span>
          </div>

          {summary.dailyTotals.length === 0 ? (
            <div className="empty-state empty-state--compact">
              <p>No salary data for this month yet.</p>
              <span>Days with classes will appear here automatically.</span>
            </div>
          ) : (
            summary.dailyTotals.map((day) => (
              <button type="button" className="summary-row summary-row--button" key={day.date} onClick={() => onSelectDate(day.date)}>
                <div>
                  <strong>{day.date}</strong>
                  <span>
                    {day.classCount} classes · {formatHours(day.totalHours)}
                  </span>
                </div>
                <strong>{formatCurrency(day.totalPay)}</strong>
              </button>
            ))
          )}
        </div>

        <div className="summary-list">
          <div className="subsection-heading">
            <h3>Class records</h3>
            <span>{filteredRecords.length} items</span>
          </div>

          {filteredRecords.length === 0 ? (
            <div className="empty-state empty-state--compact">
              <p>No matching classes found.</p>
              <span>Try another search or add more classes to this month.</span>
            </div>
          ) : (
            filteredRecords.map((record) => (
              <div className="summary-row summary-row--record" key={record.id}>
                <div>
                  <strong>{record.classTitle || "Untitled class"}</strong>
                  <span>
                    {record.date} · {record.studentCount} students · {formatHours(record.hoursTaught)}
                  </span>
                  {record.remarks ? <small>{record.remarks}</small> : null}
                </div>
                <strong>{formatCurrency(record.calculatedPay)}</strong>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
