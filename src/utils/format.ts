export const hkdFormatter = new Intl.NumberFormat("en-HK", {
  style: "currency",
  currency: "HKD",
  maximumFractionDigits: 2
});

export const hoursFormatter = new Intl.NumberFormat("en-HK", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
});

export function formatCurrency(value: number): string {
  return hkdFormatter.format(value);
}

export function formatHours(value: number): string {
  return `${hoursFormatter.format(value)} hrs`;
}
