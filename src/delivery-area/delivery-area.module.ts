import { Module } from '@nestjs/common';
import { DeliveryRules } from './delivery-rules';
import { DistanceService } from './distance.service';
import { StraightLineDistanceService } from './straight-line-distance.service';

@Module({
  providers: [
    DeliveryRules,
    { provide: DistanceService, useClass: StraightLineDistanceService },
  ],
  exports: [DeliveryRules, DistanceService],
})
export class DeliveryAreaModule {}
