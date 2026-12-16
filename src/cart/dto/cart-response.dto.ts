import { ApiProperty } from '@nestjs/swagger';

export const CART_ISSUES = [
  'unavailable',
  'out_of_stock',
  'exceeds_available',
] as const;
export type CartIssue = (typeof CART_ISSUES)[number];

export class CartProductDto {
  @ApiProperty() id: string;
  @ApiProperty() name_en: string;
  @ApiProperty() name_si: string;
  @ApiProperty({ type: String, nullable: true }) image_url: string | null;
  @ApiProperty({ enum: ['unit', 'weight'] }) sale_type: 'unit' | 'weight';
  @ApiProperty({ description: '1 for units, 25 for weight items (grams).' })
  quantity_step: number;
}

export class CartItemDto {
  @ApiProperty() id: string;
  @ApiProperty({ type: CartProductDto }) product: CartProductDto;
  @ApiProperty({ description: 'Units, or grams for weight items.' })
  quantity: number;
  @ApiProperty({ example: '325.00', description: 'Rs. per unit, or per kg.' })
  unit_price: string;
  @ApiProperty({ example: '162.50' }) line_total: string;
  @ApiProperty({
    description: 'The most the customer can have in the cart now.',
  })
  max_quantity: number;
  @ApiProperty({
    enum: CART_ISSUES,
    nullable: true,
    description: 'Why this line cannot be ordered right now.',
  })
  issue: CartIssue | null;
}

export class CartDto {
  @ApiProperty({ type: [CartItemDto] }) items: CartItemDto[];
  @ApiProperty({
    example: '650.00',
    description: 'Only lines without an issue are counted.',
  })
  subtotal: string;
  @ApiProperty({ description: 'Number of lines.' }) item_count: number;
  @ApiProperty() has_issues: boolean;
}
