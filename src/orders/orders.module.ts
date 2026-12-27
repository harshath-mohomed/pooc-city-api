import { Module } from '@nestjs/common';
import { CartModule } from '../cart/cart.module';
import { DeliveryAreaModule } from '../delivery-area/delivery-area.module';
import { OrdersController } from './orders.controller';
import { QuoteService } from './quote.service';

@Module({
  imports: [CartModule, DeliveryAreaModule],
  controllers: [OrdersController],
  providers: [QuoteService],
})
export class OrdersModule {}
