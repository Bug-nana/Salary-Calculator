import type { SalaryBreakdown } from "./types.js";

export function getHourlyRate(studentCount: number): number {
  if (studentCount <= 1) {
    return 250;
  }

  if (studentCount === 2) {
    return 300;
  }

  if (studentCount === 3) {
    return 350;
  }

  return 400;
}

export function calculatePay(studentCount: number, hoursTaught: number): SalaryBreakdown {
  const hourlyRate = getHourlyRate(studentCount);
  const totalPay = roundCurrency(hourlyRate * hoursTaught);

  return {
    hourlyRate,
    totalPay
  };
}

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}
