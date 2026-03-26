import { describe, expect, it } from "vitest";
import { calculatePay, getHourlyRate } from "../salary.js";

describe("salary rules", () => {
  it("returns the correct hourly rate tiers", () => {
    expect(getHourlyRate(1)).toBe(250);
    expect(getHourlyRate(2)).toBe(300);
    expect(getHourlyRate(3)).toBe(350);
    expect(getHourlyRate(4)).toBe(400);
    expect(getHourlyRate(8)).toBe(400);
  });

  it("handles decimal hours correctly", () => {
    expect(calculatePay(1, 2).totalPay).toBe(500);
    expect(calculatePay(2, 1.5).totalPay).toBe(450);
    expect(calculatePay(4, 2).totalPay).toBe(800);
    expect(calculatePay(3, 1.25).totalPay).toBe(437.5);
  });
});
