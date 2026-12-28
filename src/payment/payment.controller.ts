import { Body, Controller, Post, Req } from '@nestjs/common';
import { PaymentsService } from './payment.service';
import { CreateCheckoutDto } from './dto/create-checkout.dto';
import { GetCurrentUser } from 'src/auth/decorators/getCurrentUser.decorator';

@Controller('payments')
export class PaymentsController {
  constructor(private payments: PaymentsService) {}



  //j'utilise aussi mon custom decorateur pour recuperer utilisateur connecté
  @Post('checkout')
  create(@GetCurrentUser() user, @Body() dto: CreateCheckoutDto) {
    return this.payments.createCheckout(user.id, dto.filmId);
  }


  @Post("checkout-test")
async checkoutTest(@Body() body: { filmId: number, userId: number }) {
  return this.payments.createCheckout(body.userId, body.filmId);
}
@Post("webhook")
async stripeWebhook(@Req() req) {
  const payload = req.rawBody;
  const signature = req.headers["stripe-signature"];
  return this.payments.handleStripeEvent(payload, signature);
}

}
