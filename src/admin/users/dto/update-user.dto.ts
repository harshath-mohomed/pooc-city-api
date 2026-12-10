import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';
import { UpdateMeDto } from '../../../users/dto/update-me.dto';

export class UpdateUserDto extends UpdateMeDto {
  @ApiPropertyOptional({ description: 'false deactivates the account.' })
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}
