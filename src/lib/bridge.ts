import type { SalaryApi } from "../shared/types";

export function getSalaryApi(): SalaryApi {
  if (typeof window === "undefined" || !window.salaryApi) {
    throw new Error("Desktop bridge failed to load. Close the app and open it again from the launcher.");
  }

  return window.salaryApi;
}
