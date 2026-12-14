import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';
import { moneyString, toBool, trim } from '../../auth/dto/transforms';
import { PaginationQuery } from '../../common/pagination';

const AMOUNT = /^\d{1,8}(\.\d{1,2})?$/;

export const SORTS = ['name', 'price_asc', 'price_desc', 'newest'] as const;
export type Sort = (typeof SORTS)[number];

export class CatalogQuery extends PaginationQuery {
  @ApiPropertyOptional({
    description: 'Search in the English and Sinhala names.',
  })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  q?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  category_id?: string;

  @ApiPropertyOptional({ example: '100' })
  @IsOptional()
  @Transform(moneyString)
  @Matches(AMOUNT, {
    message: 'min_price must be a number with at most 2 decimals',
  })
  min_price?: string;

  @ApiPropertyOptional({ example: '500' })
  @IsOptional()
  @Transform(moneyString)
  @Matches(AMOUNT, {
    message: 'max_price must be a number with at most 2 decimals',
  })
  max_price?: string;

  @ApiPropertyOptional({
    description: 'true hides items that are out of stock.',
  })
  @IsOptional()
  @Transform(toBool)
  @IsBoolean()
  in_stock?: boolean;

  @ApiPropertyOptional({ enum: SORTS, default: 'name' })
  @IsOptional()
  @IsIn(SORTS)
  sort?: Sort;
}
