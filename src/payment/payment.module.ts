
import { Module } from '@nestjs/common';
import { PaymentsService } from './payment.service';
import { PaymentsController } from './payment.controller';
import { PrismaService } from 'src/prisma.service';
import { StripeModule } from '../stripe/stripe.module';

@Module({
  imports: [StripeModule],
  providers: [PaymentsService, PrismaService],
  controllers: [PaymentsController],
})
export class PaymentsModule {}

