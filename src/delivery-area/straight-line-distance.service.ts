import { Injectable } from '@nestjs/common';
import { DeliveryRules } from './delivery-rules';
import { DistanceService } from './distance.service';
import { haversineKm } from './haversine';

@Injectable()
export class StraightLineDistanceService extends DistanceService {
  constructor(private readonly rules: DeliveryRules) {
    super();
  }

  kmFromStore(lat: number, lng: number): Promise<number> {
    const { store } = this.rules;
    return Promise.resolve(haversineKm(store.lat, store.lng, lat, lng));
  }
}
