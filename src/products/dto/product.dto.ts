import {
  ApiProperty,
  ApiPropertyOptional,
  PartialType,
  PickType,
} from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { moneyString, trim } from '../../auth/dto/transforms';

// 1 to 8 digits, up to 2 decimals, and not zero.
export const MONEY = /^(?!0+(\.0+)?$)\d{1,8}(\.\d{1,2})?$/;

export class CreateProductDto {
  @ApiProperty()
  @IsUUID()
  category_id: string;

  @ApiProperty({ example: 'Basmati rice' })
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name_en: string;

  @ApiProperty({ example: 'බාස්මති සහල්' })
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name_si: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(1000)
  description_en?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(1000)
  description_si?: string;

  @ApiProperty({ enum: ['unit', 'weight'] })
  @IsIn(['unit', 'weight'])
  sale_type: 'unit' | 'weight';

  @ApiProperty({
    example: '325.00',
    description: 'Rs. per unit, or per kg for weight items.',
  })
  @Transform(moneyString)
  @Matches(MONEY, {
    message: 'price must be above 0, with at most 2 decimals',
  })
  price: string;

  @ApiProperty({ description: 'In stock: units, or grams for weight items.' })
  @IsInt()
  @Min(0)
  stock_qty: number;

  @ApiProperty({
    description:
      'Largest quantity per order: units, or grams (a multiple of 25) for weight items.',
  })
  @IsInt()
  @Min(1)
  max_order_qty: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}

export class UpdateProductDto extends PartialType(CreateProductDto) {}

export class UpdatePriceDto extends PickType(CreateProductDto, [
  'price',
] as const) {}

export class UpdateStockDto extends PickType(CreateProductDto, [
  'stock_qty',
] as const) {}
