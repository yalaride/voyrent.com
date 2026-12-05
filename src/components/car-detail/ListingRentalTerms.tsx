"use client";

import { InfoTooltip } from "@/components/car-detail/InfoTooltip";

export type RentalTermItem = {
  key: string;
  label: string;
  tooltip: string;
};

function getTermTooltipAlign(idx: number) {
  const colInFour = idx % 4;
  const twoColAlign = idx % 2 === 0 ? "start" : "end";

  return {
    base: twoColAlign,
    sm: colInFour === 0 ? "start" : colInFour === 3 ? "end" : "center",
    lg: twoColAlign,
  } as const;
}

export function ListingRentalTerms({
  title,
  items,
}: {
  title: string;
  items: RentalTermItem[];
}) {
  return (
    <div className="flex flex-col gap-[var(--spacing-space-12)]">
      <h3 className="text-[15px] font-semibold leading-[1.4] text-text-primary sm:text-[16px]">
        {title}
      </h3>

      <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-[13px] leading-[1.4] text-text-secondary sm:grid-cols-4 sm:text-[14px] lg:grid-cols-2 lg:text-[15px]">
        {items.map((item, idx) => (
          <div
            key={item.key}
            className="inline-flex min-w-0 items-center gap-1.5 text-start"
          >
            <span className="truncate">{item.label}</span>
            <InfoTooltip
              content={item.tooltip}
              label={item.label}
              align={getTermTooltipAlign(idx)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
