import { Prisma } from '../generated/prisma/client';

const Decimal = Prisma.Decimal;

/** Price x quantity, in rupees, rounded half-up to 2 decimals. Weight prices are per kg, quantities in grams. */
export const lineTotal = (
  price: Prisma.Decimal,
  saleType: 'unit' | 'weight',
  quantity: number,
): Prisma.Decimal => {
  const total = price.mul(quantity);
  return (saleType === 'weight' ? total.div(1000) : total).toDecimalPlaces(
    2,
    Decimal.ROUND_HALF_UP,
  );
};

export const sumMoney = (values: Prisma.Decimal[]): Prisma.Decimal =>
  values.reduce((sum, v) => sum.add(v), new Decimal(0));
