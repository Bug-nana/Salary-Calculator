import { format } from "date-fns";
import { describe, expect, it } from "vitest";
import { getCalendarDays, getMonthRange, isValidIsoDate, isValidMonthKey } from "../date.js";

describe("date helpers", () => {
  it("validates date and month keys", () => {
    expect(isValidIsoDate("2024-02-29")).toBe(true);
    expect(isValidIsoDate("2024-02-30")).toBe(false);
    expect(isValidMonthKey("2024-02")).toBe(true);
    expect(isValidMonthKey("2024-13")).toBe(false);
  });

  it("returns exact month ranges for February including leap years", () => {
    expect(getMonthRange("2024-02")).toEqual({
      start: "2024-02-01",
      end: "2024-02-29"
    });

    expect(getMonthRange("2025-02")).toEqual({
      start: "2025-02-01",
      end: "2025-02-28"
    });
  });

  it("builds calendar grids correctly for different month alignments", () => {
    const februaryGrid = getCalendarDays(new Date("2024-02-01T00:00:00"));
    const septemberGrid = getCalendarDays(new Date("2024-09-01T00:00:00"));

    expect(format(februaryGrid[0]!, "yyyy-MM-dd")).toBe("2024-01-29");
    expect(format(februaryGrid.at(-1)!, "yyyy-MM-dd")).toBe("2024-03-03");
    expect(format(septemberGrid[0]!, "yyyy-MM-dd")).toBe("2024-08-26");
    expect(format(septemberGrid.at(-1)!, "yyyy-MM-dd")).toBe("2024-10-06");
  });
});
