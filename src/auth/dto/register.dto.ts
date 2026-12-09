import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

type Raw = { value: unknown };

const trim = ({ value }: Raw): unknown =>
  typeof value === 'string' ? value.trim() : value;
const lowerTrim = ({ value }: Raw): unknown =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;
const stripSpaces = ({ value }: Raw): unknown =>
  typeof value === 'string' ? value.replace(/[\s-]/g, '') : value;

export class RegisterDto {
  @ApiProperty({ example: 'Nimal Perera' })
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  full_name: string;

  @ApiProperty({ example: 'nimal@example.com' })
  @Transform(lowerTrim)
  @IsEmail()
  email: string;

  @ApiProperty({ example: '0771234501' })
  @Transform(stripSpaces)
  @Matches(/^(\+94|0)\d{9}$/, {
    message: 'phone must be a valid Sri Lankan number',
  })
  phone: string;

  @ApiProperty({ minLength: 8, maxLength: 72 })
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password: string;

  @ApiProperty({ enum: ['en', 'si'], required: false })
  @IsOptional()
  @IsIn(['en', 'si'])
  language?: 'en' | 'si';
}
