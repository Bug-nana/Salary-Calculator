import {
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isValid,
  parseISO,
  startOfMonth,
  startOfWeek
} from "date-fns";

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const parsed = parseISO(`${value}T00:00:00`);
  return isValid(parsed) && format(parsed, "yyyy-MM-dd") === value;
}

export function isValidMonthKey(value: string): boolean {
  if (!/^\d{4}-\d{2}$/.test(value)) {
    return false;
  }

  const parsed = parseISO(`${value}-01T00:00:00`);
  return isValid(parsed) && format(parsed, "yyyy-MM") === value;
}

export function getMonthRange(month: string): { start: string; end: string } {
  if (!isValidMonthKey(month)) {
    throw new Error("Invalid month format.");
  }

  const startDate = parseISO(`${month}-01T00:00:00`);

  return {
    start: format(startOfMonth(startDate), "yyyy-MM-dd"),
    end: format(endOfMonth(startDate), "yyyy-MM-dd")
  };
}

export function getCalendarDays(monthDate: Date): Date[] {
  const start = startOfWeek(startOfMonth(monthDate), { weekStartsOn: 1 });
  const end = endOfWeek(endOfMonth(monthDate), { weekStartsOn: 1 });

  return eachDayOfInterval({ start, end });
}
