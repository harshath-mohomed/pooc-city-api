import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, Max, Min } from 'class-validator';
import type { Zone } from '../../delivery-area/delivery-fee';

export const QUOTE_PROBLEMS = [
  'CART_EMPTY',
  'CART_HAS_ISSUES',
  'BELOW_MINIMUM_ORDER',
  'OUT_OF_SERVICE_AREA',
] as const;
export type QuoteProblem = (typeof QUOTE_PROBLEMS)[number];

export class QuoteRequestDto {
  @ApiProperty({
    example: 6.9486,
    description: 'The pin the customer confirmed.',
  })
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude: number;

  @ApiProperty({ example: 79.8972 })
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude: number;
}

export class QuoteDto {
  @ApiProperty({ description: 'true when the order could be placed as it is.' })
  ok: boolean;

  @ApiProperty({ enum: QUOTE_PROBLEMS, isArray: true })
  problems: QuoteProblem[];

  @ApiProperty({
    example: '3.20',
    description: 'Straight-line distance from the store.',
  })
  distance_km: string;

  @ApiProperty({ description: 'The farthest the store delivers right now.' })
  max_distance_km: number;

  @ApiProperty({ enum: ['near', 'standard', 'extended'], nullable: true })
  zone: Zone | null;

  @ApiProperty({ type: String, nullable: true, example: '150.00' })
  delivery_fee: string | null;

  @ApiProperty({
    example: '700.00',
    description: 'The goods, before the delivery fee.',
  })
  subtotal: string;

  @ApiProperty({ type: String, nullable: true, example: '850.00' })
  total: string | null;

  @ApiProperty({ example: '150.00' })
  minimum_order: string;
}
