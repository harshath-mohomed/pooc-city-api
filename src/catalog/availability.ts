export type SaleType = 'unit' | 'weight';

export const WEIGHT_STEP = 25; // grams (BR-13)

export const quantityStep = (saleType: SaleType): number =>
  saleType === 'weight' ? WEIGHT_STEP : 1;

/** The most a customer can order now: the smaller of the admin limit and the stock, in whole steps. */
export const maxQuantity = (
  saleType: SaleType,
  stockQty: number,
  maxOrderQty: number,
): number => {
  const step = quantityStep(saleType);
  return Math.floor(Math.min(stockQty, maxOrderQty) / step) * step;
};
