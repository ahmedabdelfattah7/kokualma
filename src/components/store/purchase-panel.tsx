/**
 * Purchase controls (plan §6/§14 Phase 2). The cart arrives in Phase 3, so quantity and
 * action buttons are visibly disabled rather than broken.
 */
export function PurchasePanel({ soldOut }: { soldOut: boolean }) {
  return (
    <div className="mt-8">
      <div className="flex items-stretch gap-3">
        <div
          role="group"
          aria-label="Quantity"
          className="flex items-center rounded-full border border-hairline bg-surface"
        >
          <button
            type="button"
            disabled
            aria-label="Decrease quantity"
            className="flex h-11 w-10 cursor-not-allowed items-center justify-center text-lg text-muted"
          >
            −
          </button>
          <span className="w-6 text-center text-sm tabular-nums" aria-live="polite">
            1
          </span>
          <button
            type="button"
            disabled
            aria-label="Increase quantity"
            className="flex h-11 w-10 cursor-not-allowed items-center justify-center text-lg text-muted"
          >
            +
          </button>
        </div>
        <button
          type="button"
          disabled
          title={soldOut ? "Sold out" : "Online ordering opens soon"}
          className="flex-1 cursor-not-allowed rounded-full border border-hairline bg-ink/10 px-6 py-3 text-xs font-semibold tracking-[0.16em] text-muted uppercase"
        >
          {soldOut ? "Sold out" : "Add to cart"}
        </button>
      </div>
      <button
        type="button"
        disabled
        title={soldOut ? "Sold out" : "Online ordering opens soon"}
        className="mt-3 w-full cursor-not-allowed rounded-full border border-hairline bg-canvas px-6 py-3 text-xs font-semibold tracking-[0.16em] text-muted uppercase"
      >
        Buy now
      </button>
      <p className="mt-3 text-center text-xs text-muted">
        {soldOut ? "This fragrance is currently sold out." : "Online ordering opens soon."}
      </p>
    </div>
  );
}
