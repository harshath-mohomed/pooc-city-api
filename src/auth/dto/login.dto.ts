import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsIn, IsString, MaxLength, MinLength } from 'class-validator';
import { lowerTrim } from './transforms';

export const CLIENTS = ['customer', 'admin', 'delivery'] as const;
export type Client = (typeof CLIENTS)[number];

export class LoginDto {
  @ApiProperty({ example: 'nimal@example.com' })
  @Transform(lowerTrim)
  @IsEmail()
  email: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(72)
  password: string;

  @ApiProperty({ enum: CLIENTS, description: 'Which app is signing in.' })
  @IsIn(CLIENTS)
  client: Client;
}
