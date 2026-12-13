import { Module } from '@nestjs/common';
import { StorageModule } from '../storage/storage.module';
import { AdminProductsController } from './admin-products.controller';
import { ProductsService } from './products.service';

@Module({
  imports: [StorageModule],
  controllers: [AdminProductsController],
  providers: [ProductsService],
})
export class ProductsModule {}
