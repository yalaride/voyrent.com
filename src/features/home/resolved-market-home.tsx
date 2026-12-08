import { MarketHome } from "@/features/home/market-home";
import { UnitedKingdomHome } from "@/features/home/united-kingdom-home";
import { UnitedStatesHome } from "@/features/home/united-states-home";

type MarketHomeProps = Parameters<typeof MarketHome>[0];

export function ResolvedMarketHome(props: MarketHomeProps) {
  switch (props.market.country.toLowerCase()) {
    case "gb":
      return <UnitedKingdomHome {...props} />;
    case "us":
      return <UnitedStatesHome {...props} />;
    default:
      return <MarketHome {...props} />;
  }
}
