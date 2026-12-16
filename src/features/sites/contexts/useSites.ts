import { useContext } from "react";

import { SitesContext } from "./sitesContext";

export function useSites() {
  const context = useContext(SitesContext);

  if (!context) {
    throw new Error("useSites must be used within SitesProvider.");
  }

  return context;
}
