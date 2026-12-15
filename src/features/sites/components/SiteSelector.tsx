
import { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  MapPin,
  RefreshCw,
} from "lucide-react";

import { useSites } from "../contexts/SitesContext";

export default function SiteSelector() {
  const {
    sites,
    selectedSiteId,
    setSelectedSiteId,
    isLoading,
    error,
    refreshSites,
  } = useSites();

  const [isOpen, setIsOpen] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const selectedSite =
    sites.find((site) => site.siteId === selectedSiteId) ?? null;

  // Close the dropdown when clicking outside or pressing Escape.
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        rootRef.current &&
        !rootRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  // Focus the selected option when the dropdown opens.
  useEffect(() => {
    if (!isOpen || sites.length === 0) return;

    const selectedIndex = sites.findIndex(
      (site) => site.siteId === selectedSiteId,
    );

    const focusIndex = selectedIndex >= 0 ? selectedIndex : 0;

    optionRefs.current[focusIndex]?.focus();
  }, [isOpen, sites, selectedSiteId]);

  const handleOptionKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex: number | null = null;

    switch (event.key) {
      case "ArrowDown":
        nextIndex = (index + 1) % sites.length;
        break;

      case "ArrowUp":
        nextIndex = (index - 1 + sites.length) % sites.length;
        break;

      case "Home":
        nextIndex = 0;
        break;

      case "End":
        nextIndex = sites.length - 1;
        break;

      case "Escape":
        setIsOpen(false);
        triggerRef.current?.focus();
        break;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      optionRefs.current[nextIndex]?.focus();
    }
  };

  const handleSelect = (siteId: string) => {
    setSelectedSiteId(siteId);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div ref={rootRef} className="relative hidden sm:block">

      {/* Dropdown trigger */}
      <button
        ref={triggerRef}
        type="button"
        aria-label="Select site"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls="site-selector-options"
        disabled={isLoading || sites.length === 0}
        onClick={() => setIsOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && !isOpen) {
            event.preventDefault();
            setIsOpen(true);
          }
        }}
        className={`flex min-w-[260px] items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all duration-200
          ${
            isOpen
              ? "border-app-primary ring-2 ring-app-primary/10"
              : "border-app-border hover:border-app-primary/60"
          }
          bg-app-surface text-app-text
          disabled:cursor-not-allowed disabled:opacity-60`}
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-app-primary/10 text-app-primary">
          <MapPin size={19} />
        </span>

        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">
            {isLoading
              ? "Loading sites..."
              : selectedSite?.name ?? "Select a site"}
          </span>

          <span className="mt-0.5 block truncate text-xs text-app-text-muted">
            {selectedSite
              ? `${selectedSite.city}, ${selectedSite.country}`
              : "Choose a location"}
          </span>
        </span>

        <ChevronDown
          size={18}
          className={`shrink-0 text-app-text-muted transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Dropdown options */}
      {isOpen && (
        <div
          id="site-selector-options"
          role="listbox"
          aria-label="Available sites"
          className="absolute left-0 top-full z-50 mt-2 w-[340px] max-w-[calc(100vw-24px)] overflow-hidden rounded-xl border border-app-border bg-app-surface shadow-xl shadow-black/10"
        >
          {/* Dropdown heading */}
          <div className="border-b border-app-border px-4 py-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-app-text">
                  Select Location
                </p>

                <p className="mt-0.5 text-xs text-app-text-muted">
                  Choose a site to view its analytics.
                </p>
              </div>

              <span className="rounded-full bg-app-surface-muted px-2.5 py-1 text-xs font-medium text-app-text-muted">
                {sites.length} sites
              </span>
            </div>
          </div>

          {/* Site list */}
          <div className="max-h-[320px] overflow-y-auto p-2">
            {sites.map((site, index) => {
              const isSelected = selectedSiteId === site.siteId;

              return (
                <button
                  key={site.siteId}
                  ref={(element) => {
                    optionRefs.current[index] = element;
                  }}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(site.siteId)}
                  onKeyDown={(event) =>
                    handleOptionKeyDown(event, index)
                  }
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition-colors
                    ${
                      isSelected
                        ? "bg-app-primary/10"
                        : "hover:bg-app-surface-muted"
                    }`}
                >
                  <span
                    className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
                      isSelected
                        ? "bg-app-primary text-white"
                        : "bg-app-surface-muted text-app-text-muted"
                    }`}
                  >
                    <MapPin size={17} />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span
                      className={`block truncate text-sm ${
                        isSelected
                          ? "font-semibold text-app-primary"
                          : "font-medium text-app-text"
                      }`}
                    >
                      {site.name}
                    </span>

                    <span className="mt-1 block truncate text-xs text-app-text-muted">
                      {site.city}, {site.country}
                    </span>

                    <span className="mt-0.5 block truncate text-[11px] text-app-text-muted">
                      {site.timezone}
                    </span>
                  </span>

                  {isSelected && (
                    <Check
                      size={19}
                      className="shrink-0 text-app-primary"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Empty/error state */}
          {sites.length === 0 && (
            <div className="p-5 text-center">
              <p className="text-sm text-app-text-muted">
                No sites available.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Retry failed site request */}
      {error && (
        <button
          type="button"
          onClick={refreshSites}
          title="Retry loading sites"
          aria-label="Retry loading sites"
          className="absolute -right-9 top-1/2 -translate-y-1/2 rounded-md p-2 text-app-danger hover:bg-app-surface-muted"
        >
          <RefreshCw size={16} />
        </button>
      )}
    </div>
  );
}
