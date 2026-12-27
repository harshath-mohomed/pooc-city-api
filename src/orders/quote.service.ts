import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { CartService } from '../cart/cart.service';
import { priceDelivery } from '../delivery-area/delivery-fee';
import { DeliveryRules } from '../delivery-area/delivery-rules';
import { DistanceService } from '../delivery-area/distance.service';
import type { QuoteProblem } from './dto/quote.dto';

@Injectable()
export class QuoteService {
  constructor(
    private readonly carts: CartService,
    private readonly distance: DistanceService,
    private readonly rules: DeliveryRules,
  ) {}

  async quote(userId: string, latitude: number, longitude: number) {
    const cart = await this.carts.get(userId);
    // Rounded to 0.01 km, the same number the customer sees.
    const km =
      Math.round((await this.distance.kmFromStore(latitude, longitude)) * 100) /
      100;
    const area = priceDelivery(km, this.rules.fees);
    const subtotal = new Prisma.Decimal(cart.subtotal);

    const problems: QuoteProblem[] = [];
    if (cart.items.length === 0) {
      problems.push('CART_EMPTY');
    } else {
      if (cart.has_issues) problems.push('CART_HAS_ISSUES');
      if (subtotal.lt(this.rules.minOrder))
        problems.push('BELOW_MINIMUM_ORDER');
    }
    if (!area) problems.push('OUT_OF_SERVICE_AREA');

    return {
      ok: problems.length === 0,
      problems,
      distance_km: km.toFixed(2),
      max_distance_km: this.rules.maxKm,
      zone: area?.zone ?? null,
      delivery_fee: area ? area.fee.toFixed(2) : null,
      subtotal: subtotal.toFixed(2),
      total: area ? subtotal.add(area.fee).toFixed(2) : null,
      minimum_order: this.rules.minOrder.toFixed(2),
    };
  }
}
