
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";

import { useAuth } from "../../../contexts/useAuth";
import { fetchSites } from "../services/siteService";

import { SitesContext, type SitesContextValue } from "./sitesContext";

import type { Site } from "../types";

export function SitesProvider({ children }: PropsWithChildren) {
  const { token } = useAuth();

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
    // This provider only renders inside the protected area, so a
    // missing token means the session is ending and the provider is
    // about to unmount. Nothing to load.
    if (!token) return;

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
  }, [token, refreshKey]);

  const selectedSite = useMemo(
    () =>
      sites.find((site) => site.siteId === selectedSiteId) ?? null,
    [sites, selectedSiteId],
  );

  const contextValue = useMemo<SitesContextValue>(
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
