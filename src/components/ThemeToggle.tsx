import { MoonStar, SunMedium } from "lucide-react";
import type { ThemeMode } from "../shared/types";

type ThemeToggleProps = {
  theme: ThemeMode;
  onToggle: () => void;
};

export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  const isDark = theme === "dark";

  return (
    <button className="ghost-button" type="button" onClick={onToggle} aria-label="Toggle theme">
      {isDark ? <SunMedium size={18} /> : <MoonStar size={18} />}
      <span>{isDark ? "Light mode" : "Dark mode"}</span>
    </button>
  );
}
