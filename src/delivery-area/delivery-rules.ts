import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '../generated/prisma/client';
import { maxDistanceKm, type FeeRules } from './delivery-fee';

/** The delivery settings from .env, with defaults. A wrong value stops the API at start. */
@Injectable()
export class DeliveryRules {
  readonly store: { lat: number; lng: number };
  readonly fees: FeeRules;
  readonly minOrder: Prisma.Decimal;

  constructor(config: ConfigService) {
    const text = (key: string, fallback: string) =>
      config.get<string>(key)?.trim() || fallback;
    const num = (key: string, fallback: string) => {
      const value = Number(text(key, fallback));
      if (!Number.isFinite(value)) throw new Error(`${key} must be a number`);
      return value;
    };

    this.store = {
      lat: num('STORE_LATITUDE', '6.939626'),
      lng: num('STORE_LONGITUDE', '79.8971949'),
    };
    this.fees = {
      nearKm: num('DELIVERY_NEAR_KM', '2'),
      standardKm: num('DELIVERY_STANDARD_KM', '5'),
      extendedKm: num('DELIVERY_EXTENDED_KM', '7'),
      extendedEnabled:
        text('DELIVERY_EXTENDED_ENABLED', 'false').toLowerCase() === 'true',
      feeNear: text('DELIVERY_FEE_NEAR', '80.00'),
      feeStandard: text('DELIVERY_FEE_STANDARD', '150.00'),
      feeExtended: text('DELIVERY_FEE_EXTENDED', '200.00'),
    };
    this.minOrder = new Prisma.Decimal(text('MIN_ORDER', '150.00'));
  }

  get maxKm(): number {
    return maxDistanceKm(this.fees);
  }
}
