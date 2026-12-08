import LandingFaqSection from "@/components/faqs/Landing-Section-faqs";
import { PopularCitiesSlider } from "@/components/landing-slider/cities-section";
import { BrowseCarsSection } from "@/features/catalog/broswer-car-section";
import type { AppLocale } from "@/domain/geo/locales";
import { getCountry, localize, type Market } from "@/domain/geo/markets";
import { cityRentPath } from "@/domain/routing/rent-paths";
import { MarketHomeHero } from "@/components/landing-hero/market-home-hero";

export function UnitedKingdomHome({
  market,
  locale,
  scope = "city",
}: {
  market: Market;
  locale: AppLocale;
  scope?: "city" | "country";
}) {
  const countryName = localize(market.countryNames, locale);
  const cities =
    getCountry(market.country)
      ?.cities.filter(
        (city) => scope === "country" || city.slug !== market.city,
      )
      .map((city) => ({
        slug: city.slug,
        name: localize(city.names, locale),
        href: cityRentPath(city.slug),
      })) ?? [];

  return (
    <>
      <MarketHomeHero market={market} locale={locale} scope={scope} />
      <BrowseCarsSection city={market.city} />
      <PopularCitiesSlider
        countryName={countryName}
        cities={cities}
        fallbackSubtitle={countryName}
      />
      <LandingFaqSection />
    </>
  );
}
