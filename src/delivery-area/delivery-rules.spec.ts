import { DeliveryRules } from './delivery-rules';

const rulesFor = (env: Record<string, string> = {}) =>
  new DeliveryRules({ get: (key: string) => env[key] } as never);

describe('DeliveryRules', () => {
  it('uses the agreed defaults', () => {
    const rules = rulesFor();
    expect(rules.store).toEqual({ lat: 6.939626, lng: 79.8971949 });
    expect(rules.fees).toMatchObject({
      nearKm: 2,
      standardKm: 5,
      extendedKm: 7,
      extendedEnabled: false,
      feeNear: '80.00',
      feeStandard: '150.00',
      feeExtended: '200.00',
    });
    expect(rules.minOrder.toFixed(2)).toBe('150.00');
    expect(rules.maxKm).toBe(5);
  });

  it('reads the settings and the extended switch', () => {
    const rules = rulesFor({
      DELIVERY_EXTENDED_ENABLED: 'TRUE',
      DELIVERY_FEE_NEAR: '90.00',
      MIN_ORDER: '200.00',
    });
    expect(rules.maxKm).toBe(7);
    expect(rules.fees.feeNear).toBe('90.00');
    expect(rules.minOrder.toFixed(2)).toBe('200.00');
  });

  it('refuses a setting that is not a number', () => {
    expect(() => rulesFor({ STORE_LATITUDE: 'north' })).toThrow(
      'STORE_LATITUDE',
    );
  });
});
