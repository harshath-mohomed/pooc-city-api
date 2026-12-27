import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth.types';
import { CurrentUser, Roles } from '../auth/decorators';
import { QuoteDto, QuoteRequestDto } from './dto/quote.dto';
import { QuoteService } from './quote.service';

@ApiTags('orders')
@ApiBearerAuth()
@Roles('customer')
@Controller('orders')
export class OrdersController {
  constructor(private readonly quotes: QuoteService) {}

  @Post('quote')
  @HttpCode(200)
  @ApiOkResponse({
    type: QuoteDto,
    description: 'The delivery fee and total for the cart. Nothing is created.',
  })
  quote(@CurrentUser() user: AuthUser, @Body() dto: QuoteRequestDto) {
    return this.quotes.quote(user.id, dto.latitude, dto.longitude);
  }
}
