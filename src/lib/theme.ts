import { createContext, useContext } from "react";

export type ThemePref = "light" | "dark" | "system";
export type ThemeValue = { theme: ThemePref; resolved: "light" | "dark"; setTheme: (t: ThemePref) => void };

export const ThemeContext = createContext<ThemeValue | null>(null);

export function useTheme(): ThemeValue {
  const v = useContext(ThemeContext);
  if (!v) throw new Error("useTheme must be used inside <ThemeProvider>");
  return v;
}
