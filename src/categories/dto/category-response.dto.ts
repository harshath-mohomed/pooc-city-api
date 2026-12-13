import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CategoryDto {
  @ApiProperty() id: string;
  @ApiProperty() name_en: string;
  @ApiProperty() name_si: string;
}

export class AdminCategoryDto extends CategoryDto {
  @ApiProperty() is_active: boolean;
  @ApiPropertyOptional({ description: 'Only in the admin list.' })
  product_count?: number;
}
