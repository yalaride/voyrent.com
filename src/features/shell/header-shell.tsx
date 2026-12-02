"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import { useParams, usePathname, useSearchParams } from "next/navigation";
import LayoutWrapper from "@/components/layout/LayoutWrapper";

interface HeaderShellProps {
  children: React.ReactNode;
  sticky?: boolean;
  regionSlugs?: string[];
}

const SEARCH_FILTER_KEYS = [
  "q",
  "make",
  "model",
  "bodyType",
  "body",
  "deposit",
  "term",
  "pickup",
  "seats",
  "keyword",
  "order",
  "sort",
  "page",
  "limit",
] as const;

// Fallback tokens if `regionSlugs` is not passed from SiteHeader
const NON_LANDING_FILTER_TOKENS = [
  "sedan",
  "suv",
  "crossover",
  "hatchback",
  "coupe",
  "convertible",
  "pickup",
  "van",
  "minivan",
  "wagon",
  "sports",
  "luxury",
  "economy",
  "compact",
  "monthly",
  "no-deposit",
  "without-deposit",
  "zero-deposit",
  "airport",
  "seats",
];

const emptySubscribe = () => () => {};

function subscribeToScroll(callback: () => void) {
  window.addEventListener("scroll", callback, { passive: true });
  return () => window.removeEventListener("scroll", callback);
}

function getScrollSnapshot() {
  return window.scrollY > 20;
}

function getServerSnapshot() {
  return false;
}

function SearchFilterWatcher({
  onChange,
}: {
  onChange: (hasFilters: boolean) => void;
}) {
  const searchParams = useSearchParams();

  const hasFilters = SEARCH_FILTER_KEYS.some((key) => {
    const value = searchParams.get(key);
    return value !== null && value !== "";
  });

  useEffect(() => {
    onChange(hasFilters);
  }, [hasFilters, onChange]);

  return null;
}

export function HeaderShell({
  children,
  sticky = false,
  regionSlugs,
}: HeaderShellProps) {
  const pathname = usePathname() ?? "/";
  const params = useParams();
  const locale = typeof params?.locale === "string" ? params.locale : "";
  const [hasSearchFilters, setHasSearchFilters] = useState(false);

  const handleSearchFilterChange = useCallback((hasFilters: boolean) => {
    setHasSearchFilters(hasFilters);
  }, []);

  // Strip locale if present via [locale] route param (e.g. /ar/rent-a-car-riyadh -> /rent-a-car-riyadh)
  const normalizedPath =
    locale && (pathname === `/${locale}` || pathname.startsWith(`/${locale}/`))
      ? pathname.slice(locale.length + 1) || "/"
      : pathname;

  const isLandingPage =
    normalizedPath === "/" ||
    /^\/[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,4})?\/?$/.test(normalizedPath);

  const isDealerPlansPage = normalizedPath.includes("/dealer-plans");

  // Matches /rent-a-car-<slug> or /<locale>/rent-a-car-<slug>
  const regionMatch = normalizedPath.match(
    /^(?:\/[a-zA-Z]{2,3}(?:-[a-zA-Z0-9]{2,4})?)?\/rent-a-car-([^/]+)\/?$/,
  );

  const regionSlug = regionMatch?.[1];

  const isRegionLandingPage = Boolean(
    regionSlug &&
    (regionSlugs && regionSlugs.length > 0
      ? regionSlugs.includes(regionSlug)
      : !NON_LANDING_FILTER_TOKENS.some((token) =>
          regionSlug.split("-").includes(token),
        )),
  );

  const isTransparentPage =
    (isLandingPage || isRegionLandingPage || isDealerPlansPage) &&
    !hasSearchFilters;

  // Only watch scroll if the header is actually sticky on a transparent page
  const shouldWatchScroll = isTransparentPage && sticky;

  const isScrolled = useSyncExternalStore(
    shouldWatchScroll ? subscribeToScroll : emptySubscribe,
    shouldWatchScroll ? getScrollSnapshot : getServerSnapshot,
    getServerSnapshot,
  );

  const isTransparent = isTransparentPage && !isScrolled;

  const positionClass = isTransparentPage
    ? sticky
      ? "fixed"
      : "absolute"
    : sticky
      ? "sticky"
      : "relative";

  return (
    <header
      data-transparent={isTransparent ? "true" : "false"}
      className={`group inset-x-0 top-0 z-50 w-full border-b ${positionClass} ${
        isTransparent
          ? "border-transparent bg-transparent text-white"
          : "border-border-subtle bg-background-primary text-text-primary shadow-xs"
      } in-data-[mega-menu-open=true]:border-transparent in-data-[mega-menu-open=true]:bg-background-primary in-data-[mega-menu-open=true]:text-text-primary in-data-[mega-menu-open=true]:shadow-none in-data-[mega-menu-open=true]:backdrop-blur-none in-data-[mega-menu-open=true]:transition-none`}
    >
      <Suspense fallback={null}>
        <SearchFilterWatcher onChange={handleSearchFilterChange} />
      </Suspense>
      <LayoutWrapper>{children}</LayoutWrapper>
    </header>
  );
}
