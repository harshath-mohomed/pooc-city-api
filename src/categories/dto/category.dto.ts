import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { trim } from '../../auth/dto/transforms';

export class CreateCategoryDto {
  @ApiProperty({ example: 'Dairy' })
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  name_en: string;

  @ApiProperty({ example: 'කිරි නිෂ්පාදන' })
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  name_si: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}

export class UpdateCategoryDto extends PartialType(CreateCategoryDto) {}
