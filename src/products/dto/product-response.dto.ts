import { ApiProperty } from '@nestjs/swagger';
import { PageMetaDto } from '../../common/page-meta.dto';

export class CategoryRefDto {
  @ApiProperty() id: string;
  @ApiProperty() name_en: string;
  @ApiProperty() name_si: string;
}

export class ProductDto {
  @ApiProperty() id: string;
  @ApiProperty({ type: CategoryRefDto }) category: CategoryRefDto;
  @ApiProperty() name_en: string;
  @ApiProperty() name_si: string;
  @ApiProperty({ type: String, nullable: true }) description_en: string | null;
  @ApiProperty({ type: String, nullable: true }) description_si: string | null;
  @ApiProperty({ type: String, nullable: true }) image_url: string | null;
  @ApiProperty({ enum: ['unit', 'weight'] }) sale_type: 'unit' | 'weight';
  @ApiProperty({ example: '325.00' }) price: string;
  @ApiProperty() stock_qty: number;
  @ApiProperty() max_order_qty: number;
  @ApiProperty() is_active: boolean;
  @ApiProperty({ type: String, format: 'date-time' }) created_at: Date;
  @ApiProperty({ type: String, format: 'date-time' }) updated_at: Date;
}

export class ProductPageDto {
  @ApiProperty({ type: [ProductDto] }) data: ProductDto[];
  @ApiProperty({ type: PageMetaDto }) meta: PageMetaDto;
}
