import {
  Body,
  Controller,
  Headers,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { SkipThrottle, Throttle } from '@nestjs/throttler';
import { PaymentsService } from './payment.service';
import { CreateCheckoutDto } from './dto/create-checkout.dto';
import { GetCurrentUser } from 'src/auth/decorators/getCurrentUser.decorator';
import { AccessTokenGuard } from 'src/auth/guards/accessToken.guard';
import type { Request } from 'express';

@Controller('payments')
export class PaymentsController {
  constructor(private payments: PaymentsService) {}

  //j'utilise aussi mon custom decorateur pour recuperer utilisateur connecté
  @UseGuards(AccessTokenGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('checkout')
  create(
    @GetCurrentUser('sub') userId: number,
    @Body() dto: CreateCheckoutDto,
  ) {
    return this.payments.createCheckout(userId, dto.filmId);
  }

  @SkipThrottle()
  @Post('webhook')
  async stripeWebhook(
    @Req() req: Request & { rawBody: Buffer },
    @Headers('stripe-signature') signature: string,
  ) {
    return this.payments.handleStripeEvent(req.rawBody, signature);
  }
}
