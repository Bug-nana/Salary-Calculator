import type { SalaryApi } from "../shared/types";

declare global {
  interface Window {
    salaryApi: SalaryApi;
  }
}

export {};
