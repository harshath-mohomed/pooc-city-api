import { priceDelivery, type FeeRules } from './delivery-fee';

const rules: FeeRules = {
  nearKm: 2,
  standardKm: 5,
  extendedKm: 7,
  extendedEnabled: false,
  feeNear: '80.00',
  feeStandard: '150.00',
  feeExtended: '200.00',
};
const on = { ...rules, extendedEnabled: true };

const price = (km: number, r: FeeRules) => {
  const result = priceDelivery(km, r);
  return result && { zone: result.zone, fee: result.fee.toFixed(2) };
};

describe('priceDelivery', () => {
  it.each([
    [0, 'near', '80.00'],
    [1.99, 'near', '80.00'],
    [2, 'near', '80.00'], // the limit belongs to the cheaper zone
    [2.01, 'standard', '150.00'],
    [5, 'standard', '150.00'],
  ])('%s km is %s, Rs. %s', (km, zone, fee) => {
    expect(price(km, rules)).toEqual({ zone, fee });
  });

  it('refuses over 5 km while the extended area is off', () => {
    expect(price(5.01, rules)).toBeNull();
    expect(price(6, rules)).toBeNull();
  });

  it('charges Rs. 200 from 5 to 7 km when the extended area is on', () => {
    expect(price(5.01, on)).toEqual({ zone: 'extended', fee: '200.00' });
    expect(price(7, on)).toEqual({ zone: 'extended', fee: '200.00' });
  });

  it('refuses over 7 km even when the extended area is on', () => {
    expect(price(7.01, on)).toBeNull();
  });

  it('keeps the standard fees when the extended area is on', () => {
    expect(price(3, on)).toEqual({ zone: 'standard', fee: '150.00' });
  });
});
