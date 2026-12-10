import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { ROLE_VALUES, type Role } from '../../../auth/auth.types';
import { toBool, trim } from '../../../auth/dto/transforms';
import { PaginationQuery } from '../../../common/pagination';

export class ListUsersQuery extends PaginationQuery {
  @ApiPropertyOptional({ enum: ['customer', 'admin', 'delivery'] })
  @IsOptional()
  @IsIn(ROLE_VALUES)
  role?: Role;

  @ApiPropertyOptional({ description: 'Search in name and email.' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  q?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(toBool)
  @IsBoolean()
  is_active?: boolean;
}
