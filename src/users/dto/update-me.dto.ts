import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { stripSpaces, trim } from '../../auth/dto/transforms';

export class UpdateMeDto {
  @ApiPropertyOptional({ example: 'Nimal Perera' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  full_name?: string;

  @ApiPropertyOptional({ example: '0771234501' })
  @IsOptional()
  @Transform(stripSpaces)
  @Matches(/^(\+94|0)\d{9}$/, {
    message: 'phone must be a valid Sri Lankan number',
  })
  phone?: string;

  @ApiPropertyOptional({ enum: ['en', 'si'] })
  @IsOptional()
  @IsIn(['en', 'si'])
  language?: 'en' | 'si';
}
