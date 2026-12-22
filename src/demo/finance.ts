import type { Operations } from "../domain/operations.ts";
import { calculateProfit, type PeriodCost } from "../domain/profit.ts";
import { intersect, type DateRange } from "../domain/sales.ts";
import type { TargetLedger } from "../domain/targets.ts";
import { demoAsOf, demoProduct, demoSales } from "./fixture.ts";
import { demoFacts } from "./sales-report.ts";

const operatingPerDay = 280_000;
const costRate = (date: string) => (date.startsWith("2026-11") ? 0.6 : 0.61);

// Biaya diturunkan dari penjualan harian agar cocok untuk rentang apa pun.
export function demoCost(range: DateRange): PeriodCost | undefined {
  const covered = intersect(range, demoSales.coverage);
  if (!covered) return undefined;
  const days = demoSales.days.filter(
    ({ date }) => date >= covered.start && date <= covered.end,
  );
  return {
    starts_on: range.start,
    ends_on: range.end,
    cost_of_goods: days.reduce(
      (sum, { date, revenue }) => sum + Math.round(revenue * costRate(date)),
      0,
    ),
    operating_cost: days.length * operatingPerDay,
  };
}

export const demoProfit: NonNullable<TargetLedger["profit"]> = (
  range,
  revenue,
) => calculateProfit(revenue, demoCost(range));

const range = { start: "2026-11-01", end: demoAsOf };
const inRange = demoFacts.filter(
  ({ business_date }) =>
    business_date >= range.start && business_date <= range.end,
);
const sold = (name: string) =>
  inRange.filter(({ product }) => product === name).length;
const stock = (name: string, opening: number, closing: number) => ({
  name,
  opening,
  incoming: sold(name) + closing - opening,
  outgoing: sold(name),
});

export const demoOperations: Operations = {
  cash: {
    range,
    opening: 8_500_000,
    incoming: inRange.reduce((sum, { revenue }) => sum + revenue, 0),
    outgoing: [
      { label: "Belanja bahan dan kemasan", value: 15_200_000 },
      { label: "Biaya usaha", value: demoCost(range)!.operating_cost! },
    ],
  },
  stock: {
    range,
    unit: "kotak",
    items: [
      stock(demoProduct.name, 20, 18),
      stock("Sable Vanilla", 16, 7),
      stock("Ladyfinger", 22, 24),
      stock("Roti Susu", 15, 12),
    ],
  },
};
