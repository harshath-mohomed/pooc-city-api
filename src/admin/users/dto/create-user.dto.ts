import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { RegisterDto } from '../../../auth/dto/register.dto';

export class CreateUserDto extends RegisterDto {
  @ApiProperty({ enum: ['delivery', 'admin'] })
  @IsIn(['delivery', 'admin'])
  role: 'delivery' | 'admin';
}
