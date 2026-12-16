import { useContext } from "react";

import { ThemeContext, type ThemeContextType } from "./theme-context";

/*
 * Shared hook for accessing theme settings.
 */
export function useTheme(): ThemeContextType {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used inside ThemeProvider.");
  }

  return context;
}
