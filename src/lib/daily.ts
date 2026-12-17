const cairoDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" });

/** Count and value per Cairo calendar day, oldest first, including empty days. */
export function dailyTotals(
  orders: { createdAt: number; total: number }[],
  now: number,
  days = 14,
): { day: string; count: number; total: number }[] {
  // Step from noon UTC of today's Cairo date so a clock change never skips a day.
  const noon = Date.parse(`${cairoDay.format(now)}T12:00:00Z`);
  const result = Array.from({ length: days }, (_, index) => ({
    day: new Date(noon - (days - 1 - index) * 86_400_000).toISOString().slice(0, 10),
    count: 0,
    total: 0,
  }));
  for (const order of orders) {
    const bucket = result.find((item) => item.day === cairoDay.format(order.createdAt));
    if (bucket) {
      bucket.count += 1;
      bucket.total += order.total;
    }
  }
  return result;
}
