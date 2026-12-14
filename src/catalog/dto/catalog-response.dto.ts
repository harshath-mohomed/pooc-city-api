import { ApiProperty } from '@nestjs/swagger';
import { PageMetaDto } from '../../common/page-meta.dto';
import { CategoryRefDto } from '../../products/dto/product-response.dto';

export class PublicProductDto {
  @ApiProperty() id: string;
  @ApiProperty({ type: CategoryRefDto }) category: CategoryRefDto;
  @ApiProperty() name_en: string;
  @ApiProperty() name_si: string;
  @ApiProperty({ type: String, nullable: true }) description_en: string | null;
  @ApiProperty({ type: String, nullable: true }) description_si: string | null;
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'A path on this server. Put the API address in front of it.',
  })
  image_url: string | null;
  @ApiProperty({ enum: ['unit', 'weight'] }) sale_type: 'unit' | 'weight';
  @ApiProperty({ example: '325.00', description: 'Rs. per unit, or per kg.' })
  price: string;
  @ApiProperty({ enum: ['in_stock', 'out_of_stock'] })
  stock_status: 'in_stock' | 'out_of_stock';
  @ApiProperty({
    description: 'The most the customer can order now: units, or grams.',
  })
  max_quantity: number;
  @ApiProperty({ description: '1 for units, 25 for weight items (grams).' })
  quantity_step: number;
}

export class PublicProductPageDto {
  @ApiProperty({ type: [PublicProductDto] }) data: PublicProductDto[];
  @ApiProperty({ type: PageMetaDto }) meta: PageMetaDto;
}
