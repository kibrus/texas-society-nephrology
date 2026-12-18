import { usd } from "@/lib/symposium";

// Ticket price with the member discount shown: "$100 (crossed out)  50% off  $50".
// Shows just the price when there is no discount.
export function TicketPrice({ regularCents, cents }: { regularCents: number; cents: number }) {
  const percent = Math.round((1 - cents / regularCents) * 100);
  return (
    <span className="inline-flex items-center justify-end gap-x-2 whitespace-nowrap">
      {percent > 0 && (
        <>
          <span className="sr">Regular price </span>
          <s className="text-[16px] font-medium text-muted">{usd(regularCents)}</s>
          <span className="rounded-full bg-navy px-2.5 py-0.5 text-[13px] font-semibold text-white">
            -{percent}%
          </span>
          <span className="sr">Member price </span>
        </>
      )}
      <span>{cents === 0 ? "Free" : usd(cents)}</span>
    </span>
  );
}
