import type { DateRange } from "./sales.ts";

export type CashSummary = {
  range: DateRange;
  opening: number;
  incoming: number;
  outgoing: { label: string; value: number }[];
};
export type StockItem = {
  name: string;
  opening: number;
  incoming: number;
  outgoing: number;
};
export type StockSummary = {
  range: DateRange;
  unit: string;
  items: StockItem[];
};
export type Operations = { cash: CashSummary; stock: StockSummary };

export const cashOut = (cash: CashSummary) =>
  cash.outgoing.reduce((sum, { value }) => sum + value, 0);
export const cashClosing = (cash: CashSummary) =>
  cash.opening + cash.incoming - cashOut(cash);
export const stockClosing = (item: StockItem) =>
  item.opening + item.incoming - item.outgoing;
