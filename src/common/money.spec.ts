import { Prisma } from '../generated/prisma/client';
import { lineTotal, sumMoney } from './money';

const D = (v: string) => new Prisma.Decimal(v);

describe('money', () => {
  it('multiplies price by units', () => {
    expect(lineTotal(D('280.00'), 'unit', 3).toFixed(2)).toBe('840.00');
  });

  it('prices weight items per kg using grams', () => {
    expect(lineTotal(D('325.00'), 'weight', 500).toFixed(2)).toBe('162.50');
    expect(lineTotal(D('240.00'), 'weight', 1500).toFixed(2)).toBe('360.00');
  });

  it('rounds half up to 2 decimals', () => {
    // 9.80 per kg x 25 g = 0.245 exactly
    expect(lineTotal(D('9.80'), 'weight', 25).toFixed(2)).toBe('0.25');
  });

  it('adds without floating point errors', () => {
    expect(sumMoney([D('0.10'), D('0.20')]).toFixed(2)).toBe('0.30');
    expect(sumMoney([]).toFixed(2)).toBe('0.00');
  });
});
