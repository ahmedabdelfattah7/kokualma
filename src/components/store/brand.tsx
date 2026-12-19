/* eslint-disable @next/next/no-img-element -- small static logo */

/** Owner-supplied monogram with the wordmark beside it. */
export function Brand({ className = "" }: { className?: string }) {
  return (
    <span
      translate="no"
      lang="en"
      dir="ltr"
      className={`inline-flex items-center gap-2 whitespace-nowrap ${className}`}
    >
      <img src="/brand/logo.png" alt="" width={371} height={329} className="h-[1.9em] w-auto" />
      <span>KUKO ALMA</span>
    </span>
  );
}
