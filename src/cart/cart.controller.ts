import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth.types';
import { CurrentUser, Roles } from '../auth/decorators';
import { CartService } from './cart.service';
import { CartDto } from './dto/cart-response.dto';
import {
  AddCartItemDto,
  MergeCartDto,
  UpdateCartItemDto,
} from './dto/cart.dto';

@ApiTags('cart')
@ApiBearerAuth()
@Roles('customer')
@Controller('cart')
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get()
  @ApiOkResponse({ type: CartDto })
  get(@CurrentUser() user: AuthUser) {
    return this.cart.get(user.id);
  }

  @Post('items')
  @HttpCode(200)
  @ApiOkResponse({
    type: CartDto,
    description: 'The cart after adding the item.',
  })
  add(@CurrentUser() user: AuthUser, @Body() dto: AddCartItemDto) {
    return this.cart.add(user.id, dto);
  }

  @Post('merge')
  @HttpCode(200)
  @ApiOkResponse({
    type: CartDto,
    description: 'The cart after adding the guest cart.',
  })
  merge(@CurrentUser() user: AuthUser, @Body() dto: MergeCartDto) {
    return this.cart.merge(user.id, dto);
  }

  @Patch('items/:id')
  @ApiOkResponse({ type: CartDto })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCartItemDto,
  ) {
    return this.cart.setQuantity(user.id, id, dto.quantity);
  }

  @Delete('items/:id')
  @ApiOkResponse({
    type: CartDto,
    description: 'The cart after removing the line.',
  })
  remove(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.cart.remove(user.id, id);
  }

  @Delete()
  @ApiOkResponse({ type: CartDto, description: 'The empty cart.' })
  clear(@CurrentUser() user: AuthUser) {
    return this.cart.clear(user.id);
  }
}
