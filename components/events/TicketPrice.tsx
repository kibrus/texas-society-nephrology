import { usd } from "@/lib/symposium";

// Ticket price with the member discount shown: "$125 (crossed out)  Save $25  $100".
// Shows just the price when there is no discount.
export function TicketPrice({ regularCents, cents }: { regularCents: number; cents: number }) {
  const saving = regularCents - cents;
  return (
    <span className="inline-flex items-center justify-end gap-x-2 whitespace-nowrap">
      {saving > 0 && (
        <>
          <span className="sr">Regular price </span>
          <s className="text-[16px] font-medium text-muted">{usd(regularCents)}</s>
          <span className="rounded-full bg-navy px-2.5 py-0.5 text-[13px] font-semibold text-white">
            Save {usd(saving)}
          </span>
          <span className="sr">Member price </span>
        </>
      )}
      <span>{cents === 0 ? "Free" : usd(cents)}</span>
    </span>
  );
}
