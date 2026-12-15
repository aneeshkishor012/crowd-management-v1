
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";

import { useAuth } from "../../../contexts/AuthContext";
import { fetchSites } from "../services/siteService";

import type { Site } from "../types";

interface SitesContextValue {
  sites: Site[];
  selectedSiteId: string | null;
  selectedSite: Site | null;
  isLoading: boolean;
  error: string | null;
  setSelectedSiteId: (siteId: string | null) => void;
  refreshSites: () => void;
}

const SitesContext = createContext<SitesContextValue | undefined>(
  undefined,
);

export function SitesProvider({ children }: PropsWithChildren) {
  const { token, isAuthenticated } = useAuth();

  const [sites, setSites] = useState<Site[]>([]);
  const [selectedSiteId, setSelectedSiteId] = useState<string | null>(
    null,
  );

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refreshSites = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      setSites([]);
      setSelectedSiteId(null);
      setIsLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();

    const loadSites = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const result = await fetchSites(token, controller.signal);

        if (controller.signal.aborted) return;

        setSites(result);

        // Retain the current selection only if it still exists.
        setSelectedSiteId((current) => {
          if (
            current &&
            result.some((site) => site.siteId === current)
          ) {
            return current;
          }

          return null;
        });
      } catch (error: unknown) {
        if (controller.signal.aborted) return;

        setError(
          error instanceof Error
            ? error.message
            : "Unable to load available sites.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    void loadSites();

    return () => {
      controller.abort();
    };
  }, [token, isAuthenticated, refreshKey]);

  const selectedSite = useMemo(
    () =>
      sites.find((site) => site.siteId === selectedSiteId) ?? null,
    [sites, selectedSiteId],
  );

  const contextValue = useMemo(
    () => ({
      sites,
      selectedSiteId,
      selectedSite,
      isLoading,
      error,
      setSelectedSiteId,
      refreshSites,
    }),
    [
      sites,
      selectedSiteId,
      selectedSite,
      isLoading,
      error,
      refreshSites,
    ],
  );

  return (
    <SitesContext.Provider value={contextValue}>
      {children}
    </SitesContext.Provider>
  );
}

export function useSites() {
  const context = useContext(SitesContext);

  if (!context) {
    throw new Error("useSites must be used within SitesProvider.");
  }

  return context;
}
