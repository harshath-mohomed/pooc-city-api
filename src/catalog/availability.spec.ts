import { maxQuantity, quantityStep } from './availability';

describe('availability', () => {
  it('uses 25 g steps for weight items and 1 for units', () => {
    expect(quantityStep('weight')).toBe(25);
    expect(quantityStep('unit')).toBe(1);
  });

  it('is limited by the stock when the stock is lower', () => {
    expect(maxQuantity('unit', 3, 10)).toBe(3);
  });

  it('is limited by the admin maximum when the stock is higher', () => {
    expect(maxQuantity('weight', 48500, 5000)).toBe(5000);
  });

  it('rounds weight stock down to whole 25 g steps', () => {
    expect(maxQuantity('weight', 60, 5000)).toBe(50);
    expect(maxQuantity('weight', 10, 5000)).toBe(0);
  });

  it('is zero when there is no stock', () => {
    expect(maxQuantity('unit', 0, 10)).toBe(0);
  });
});
