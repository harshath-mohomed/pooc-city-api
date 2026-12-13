import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { toBool, trim } from '../../auth/dto/transforms';
import { PaginationQuery } from '../../common/pagination';

export class ListProductsQuery extends PaginationQuery {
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

  @ApiPropertyOptional({ enum: ['unit', 'weight'] })
  @IsOptional()
  @IsIn(['unit', 'weight'])
  sale_type?: 'unit' | 'weight';

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(toBool)
  @IsBoolean()
  is_active?: boolean;
}
