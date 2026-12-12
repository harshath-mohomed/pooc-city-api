import { ApiProperty } from '@nestjs/swagger';

export class UserDto {
  @ApiProperty() id: string;
  @ApiProperty() full_name: string;
  @ApiProperty() email: string;
  @ApiProperty() phone: string;
  @ApiProperty({ enum: ['customer', 'admin', 'delivery'] })
  role: 'customer' | 'admin' | 'delivery';
  @ApiProperty({ enum: ['en', 'si'] }) language: 'en' | 'si';
  @ApiProperty({ type: String, format: 'date-time' }) created_at: Date;
}

export class AuthResponseDto {
  @ApiProperty() access_token: string;
  @ApiProperty() refresh_token: string;
  @ApiProperty({ enum: ['Bearer'] }) token_type: 'Bearer';
  @ApiProperty({ description: 'Seconds until the access token expires.' })
  expires_in: number;
  @ApiProperty({ type: UserDto }) user: UserDto;
}
