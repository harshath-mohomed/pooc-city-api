import { DeliveryRules } from '../delivery-area/delivery-rules';
import { QuoteService } from './quote.service';

const setup = (
  opts: {
    cart?: Record<string, unknown>;
    km?: number;
    env?: Record<string, string>;
  } = {},
) => {
  const cart = {
    items: [{}],
    subtotal: '700.00',
    item_count: 1,
    has_issues: false,
    ...opts.cart,
  };
  const carts = { get: jest.fn().mockResolvedValue(cart) };
  const distance = { kmFromStore: jest.fn().mockResolvedValue(opts.km ?? 3.2) };
  const rules = new DeliveryRules({
    get: (k: string) => opts.env?.[k],
  } as never);
  const service = new QuoteService(carts as never, distance, rules);
  return { service, distance };
};

describe('QuoteService', () => {
  it('adds the standard fee to the goods', async () => {
    const { service } = setup();
    expect(await service.quote('u1', 6.95, 79.9)).toMatchObject({
      ok: true,
      problems: [],
      distance_km: '3.20',
      zone: 'standard',
      delivery_fee: '150.00',
      subtotal: '700.00',
      total: '850.00',
      minimum_order: '150.00',
      max_distance_km: 5,
    });
  });

  it('charges Rs. 80 for a near address', async () => {
    const { service } = setup({ km: 1.2 });
    const quote = await service.quote('u1', 6.95, 79.9);
    expect(quote).toMatchObject({
      zone: 'near',
      delivery_fee: '80.00',
      total: '780.00',
    });
  });

  it('asks the distance service about the pin it was given', async () => {
    const { service, distance } = setup();
    await service.quote('u1', 6.95, 79.9);
    expect(distance.kmFromStore).toHaveBeenCalledWith(6.95, 79.9);
  });

  it('uses the rounded distance, as shown, to choose the fee', async () => {
    const { service } = setup({ km: 2.004 });
    const quote = await service.quote('u1', 6.95, 79.9);
    expect(quote).toMatchObject({ distance_km: '2.00', zone: 'near' });
  });

  it('reports an empty cart', async () => {
    const { service } = setup({
      cart: { items: [], subtotal: '0.00', item_count: 0 },
    });
    expect((await service.quote('u1', 6.95, 79.9)).problems).toEqual([
      'CART_EMPTY',
    ]);
  });

  it('reports a cart with unavailable lines', async () => {
    const { service } = setup({ cart: { has_issues: true } });
    const quote = await service.quote('u1', 6.95, 79.9);
    expect(quote.ok).toBe(false);
    expect(quote.problems).toEqual(['CART_HAS_ISSUES']);
  });

  it('reports an order below the minimum, but still prices the delivery', async () => {
    const { service } = setup({ cart: { subtotal: '120.00' } });
    expect(await service.quote('u1', 6.95, 79.9)).toMatchObject({
      ok: false,
      problems: ['BELOW_MINIMUM_ORDER'],
      delivery_fee: '150.00',
      total: '270.00',
    });
  });

  it('refuses an address over 5 km, with no fee and no total', async () => {
    const { service } = setup({ km: 5.5 });
    expect(await service.quote('u1', 7, 79.9)).toMatchObject({
      ok: false,
      problems: ['OUT_OF_SERVICE_AREA'],
      zone: null,
      delivery_fee: null,
      total: null,
    });
  });

  it('delivers 5 to 7 km for Rs. 200 when the extended area is on', async () => {
    const { service } = setup({
      km: 6,
      env: { DELIVERY_EXTENDED_ENABLED: 'true' },
    });
    expect(await service.quote('u1', 7, 79.9)).toMatchObject({
      ok: true,
      zone: 'extended',
      delivery_fee: '200.00',
      total: '900.00',
      max_distance_km: 7,
    });
  });
});
