import { createContext } from "react";

import type { Site } from "../types";

export interface SitesContextValue {
  sites: Site[];
  selectedSiteId: string | null;
  selectedSite: Site | null;
  isLoading: boolean;
  error: string | null;
  setSelectedSiteId: (siteId: string | null) => void;
  refreshSites: () => void;
}

export const SitesContext = createContext<SitesContextValue | undefined>(
  undefined,
);
