import {
  format,
  isSameDay,
  isSameMonth,
  isToday
} from "date-fns";
import { getCalendarDays } from "../shared/date";
import type { DailySummary } from "../shared/types";
import { formatCurrency } from "../utils/format";

type CalendarGridProps = {
  monthDate: Date;
  selectedDate: string;
  dailyTotals: DailySummary[];
  onSelectDate: (date: Date) => void;
};

const weekdayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function CalendarGrid({ monthDate, selectedDate, dailyTotals, onSelectDate }: CalendarGridProps) {
  const selected = new Date(`${selectedDate}T00:00:00`);
  const dayMap = new Map(dailyTotals.map((day) => [day.date, day]));
  const days = getCalendarDays(monthDate);

  return (
    <section className="panel calendar-panel">
      <div className="panel__header">
        <div>
          <p className="eyebrow">Monthly calendar</p>
          <h2>{format(monthDate, "MMMM yyyy")}</h2>
        </div>
      </div>

      <div className="calendar-grid">
        {weekdayLabels.map((day) => (
          <div key={day} className="calendar-grid__weekday">
            {day}
          </div>
        ))}

        {days.map((day) => {
          const iso = format(day, "yyyy-MM-dd");
          const summary = dayMap.get(iso);
          const isSelected = isSameDay(day, selected);
          const inMonth = isSameMonth(day, monthDate);
          const today = isToday(day);

          return (
            <button
              key={iso}
              type="button"
              aria-pressed={isSelected}
              className={`calendar-day ${isSelected ? "calendar-day--selected" : ""} ${
                inMonth ? "" : "calendar-day--muted"
              } ${summary ? "calendar-day--active" : ""} ${today ? "calendar-day--today" : ""}`}
              onClick={() => onSelectDate(day)}
            >
              <div className="calendar-day__topline">
                <span className="calendar-day__number">
                  {format(day, "d")}
                  {today ? <small>Today</small> : null}
                </span>
                {summary ? <span className="calendar-day__badge">{summary.classCount}</span> : null}
              </div>

              <div className="calendar-day__content">
                {summary ? (
                  <>
                    <strong>{formatCurrency(summary.totalPay)}</strong>
                    <span>{summary.classCount} classes</span>
                    <span>{summary.totalHours} hrs</span>
                  </>
                ) : (
                  <span className="calendar-day__empty">No classes</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
