import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Put,
} from '@nestjs/common';
import { ParseIdPipe } from '../../../shared/pipes/parse-id.pipe';
import { ZodValidationPipe } from '../../../shared/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../../auth/http/authenticated-request';
import { CurrentUser } from '../../auth/http/current-user.decorator';
import { DbLoadCart } from '../application/db-load-cart';
import { DbRemoveCartItem } from '../application/db-remove-cart-item';
import { DbSetCartItem } from '../application/db-set-cart-item';
import type { Cart } from '../domain/cart';
import { setCartItemSchema, type SetCartItemInput } from './cart.schema';

@Controller('cart')
export class CartController {
  constructor(
    private readonly loadCart: DbLoadCart,
    private readonly setCartItem: DbSetCartItem,
    private readonly removeCartItem: DbRemoveCartItem,
  ) {}

  @Get()
  find(@CurrentUser() user: AuthenticatedUser): Promise<Cart> {
    return this.loadCart.load(user.id);
  }

  @Put('items/:productId')
  setItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('productId', ParseIdPipe) productId: number,
    @Body(new ZodValidationPipe(setCartItemSchema)) body: SetCartItemInput,
  ): Promise<Cart> {
    return this.setCartItem.set(user.id, productId, body.quantity);
  }

  @Delete('items/:productId')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('productId', ParseIdPipe) productId: number,
  ): Promise<void> {
    return this.removeCartItem.remove(user.id, productId);
  }
}
