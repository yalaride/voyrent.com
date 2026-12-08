import type { AppLocale } from "@/domain/geo/locales";
import type { Market } from "@/domain/geo/markets";
import LandingFaqSection from "@/components/faqs/Landing-Section-faqs";
import { MarketHomeHero } from "@/components/landing-hero/market-home-hero";

export function UnitedStatesHome({
  market,
  locale,
  scope,
}: {
  market: Market;
  locale: AppLocale;
  scope?: "city" | "country";
}) {
  return (
    <>
      <MarketHomeHero market={market} locale={locale} scope={scope} />
      <LandingFaqSection />
    </>
  );
}
