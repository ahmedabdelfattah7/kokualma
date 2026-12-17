/** Single-series charts in plain HTML: no chart library, readable without JavaScript. */
import { card } from "@/components/admin/ui";

export interface Point {
  key: string;
  label: string;
  value: number;
  /** The value as shown to the reader. */
  text: string;
}

export function ColumnChart({ title, points }: { title: string; points: Point[] }) {
  const max = Math.max(...points.map((point) => point.value), 0);
  const peak = points.findIndex((point) => point.value === max);
  return (
    <section className={card}>
      <h2 className="text-lg">{title}</h2>
      <p className="mt-1 h-4 text-xs text-muted" dir="ltr">
        {max > 0 ? `${points[peak]!.label}: ${points[peak]!.text}` : ""}
      </p>
      <ol className="mt-2 flex h-40 items-end gap-0.5 border-b border-hairline">
        {points.map((point) => (
          <li
            key={point.key}
            tabIndex={0}
            aria-label={`${point.label}: ${point.text}`}
            className="group relative flex h-full flex-1 items-end justify-center"
          >
            <span
              className="w-full max-w-6 rounded-t bg-gold-ink group-hover:bg-ink group-focus:bg-ink"
              style={{ height: max > 0 ? `${(point.value / max) * 100}%` : 0 }}
            />
            <span
              role="tooltip"
              dir="ltr"
              className="pointer-events-none absolute -top-2 z-10 hidden rounded-md bg-ink px-2 py-1 text-xs whitespace-nowrap text-ivory group-hover:block group-focus:block"
            >
              {point.label}: {point.text}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-1 flex justify-between text-xs text-muted">
        <span dir="ltr">{points[0]?.label}</span>
        <span dir="ltr">{points.at(-1)?.label}</span>
      </p>
    </section>
  );
}

export function BarList({
  title,
  points,
  empty,
}: {
  title: string;
  points: Point[];
  empty: string;
}) {
  const max = Math.max(...points.map((point) => point.value), 0);
  return (
    <section className={card}>
      <h2 className="text-lg">{title}</h2>
      {max === 0 ? (
        <p className="mt-3 text-sm text-muted">{empty}</p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {points.map((point) => (
            <li key={point.key} className="text-sm">
              <p className="flex justify-between gap-3">
                <span>{point.label}</span>
                <span dir="ltr">{point.text}</span>
              </p>
              <span
                aria-hidden="true"
                className="mt-1 block h-2 rounded-e bg-gold-ink"
                style={{ width: `${(point.value / max) * 100}%` }}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
