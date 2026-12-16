import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class AddCartItemDto {
  @ApiProperty()
  @IsUUID()
  product_id: string;

  @ApiProperty({
    description: 'Units, or grams (a multiple of 25) for weight items.',
  })
  @IsInt()
  @Min(1)
  @Max(100000)
  quantity: number;
}

export class UpdateCartItemDto {
  @ApiProperty({
    description: 'The new quantity. To remove the line, use DELETE.',
  })
  @IsInt()
  @Min(1)
  @Max(100000)
  quantity: number;
}

export class MergeCartDto {
  @ApiProperty({ type: [AddCartItemDto] })
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => AddCartItemDto)
  items: AddCartItemDto[];
}
