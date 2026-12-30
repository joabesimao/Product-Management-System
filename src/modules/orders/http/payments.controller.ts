import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { ParseIdPipe } from '../../../shared/pipes/parse-id.pipe';
import { ZodValidationPipe } from '../../../shared/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../../auth/http/authenticated-request';
import { CurrentUser } from '../../auth/http/current-user.decorator';
import { DbPayOrder } from '../application/db-pay-order';
import { DbSimulatePayment } from '../application/db-simulate-payment';
import type { Payment } from '../domain/payment';
import { payOrderSchema, type PayOrderInput } from './payment.schema';

@Controller('orders/:id/payments')
export class PaymentsController {
  constructor(
    private readonly payOrder: DbPayOrder,
    private readonly simulatePayment: DbSimulatePayment,
  ) {}

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Body(new ZodValidationPipe(payOrderSchema)) body: PayOrderInput,
  ): Promise<Payment> {
    return this.payOrder.pay(user.id, id, body);
  }

  @Post(':paymentId/simulate')
  @HttpCode(HttpStatus.OK)
  simulate(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('paymentId', ParseIdPipe) paymentId: number,
  ): Promise<Payment> {
    return this.simulatePayment.simulate(user.id, id, paymentId);
  }
}
