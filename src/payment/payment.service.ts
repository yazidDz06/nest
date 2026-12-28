import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma.service';
import { StripeService } from '../stripe/stripe.service';
import Stripe from 'stripe';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private prisma: PrismaService,
    private stripe: StripeService,
    private config: ConfigService,
  ) {}

  async createCheckout(userId: number, filmId: number) {
    const film = await this.prisma.film.findUnique({ where: { id: filmId } });

    if (!film || !film.isPublished) {
      throw new NotFoundException('Film indisponible');
    }

    let stripePriceId = film.stripePriceId;
    if (!stripePriceId) {
      try {
        const product = await this.stripe.client.products.create(
          {
            name: film.titre,
            description: film.description ?? undefined,
          },
          { idempotencyKey: `film-${film.id}-product` },
        );

        const price = await this.stripe.client.prices.create(
          {
            unit_amount: film.price, // déjà en centimes
            currency: film.currency.toLowerCase(),
            product: product.id,
          },
          { idempotencyKey: `film-${film.id}-price` },
        );

        const updatedFilm = await this.prisma.film.update({
          where: { id: film.id },
          data: { stripePriceId: price.id },
        });

        stripePriceId = updatedFilm.stripePriceId;
      } catch (error) {
        this.logger.error('Unable to create Stripe price', error);
        throw new InternalServerErrorException(
          'Erreur lors de la création du prix Stripe',
        );
      }
    }

    if (typeof stripePriceId !== 'string') {
      throw new InternalServerErrorException('stripePriceId invalide en base');
    }

    const existingPurchase = await this.prisma.purchase.findUnique({
      where: { userId_filmId: { userId, filmId } },
    });

    if (existingPurchase?.status === 'PAID') {
      throw new BadRequestException('Film déjà acheté');
    }

    if (existingPurchase?.status === 'PENDING') {
      let stripeSession: Stripe.Checkout.Session | undefined;

      try {
        stripeSession = await this.retrieveCheckoutSession(
          existingPurchase.stripeSessionId,
        );
      } catch (error) {
        if (!(error instanceof NotFoundException)) {
          throw error;
        }
      }

      if (stripeSession?.payment_status === 'paid') {
        await this.markPurchasePaid(
          existingPurchase.stripeSessionId,
          stripeSession.payment_intent,
        );
        throw new BadRequestException('Film déjà acheté');
      }

      if (stripeSession?.status === 'open' && stripeSession.url) {
        return {
          sessionId: existingPurchase.stripeSessionId,
          checkoutUrl: stripeSession.url,
        };
      }

      if (stripeSession?.status === 'complete') {
        return {
          sessionId: existingPurchase.stripeSessionId,
          checkoutUrl: undefined,
        };
      }

      await this.prisma.purchase.update({
        where: { userId_filmId: { userId, filmId } },
        data: { status: 'FAILED' },
      });
    }

    const frontendUrl =
      this.config.get<string>('FRONTEND_URL') ?? 'http://localhost:3000';
    const attemptKey = existingPurchase
      ? `${existingPurchase.id}-${existingPurchase.updatedAt.getTime()}`
      : 'initial';

    const session = await this.stripe.client.checkout.sessions.create(
      {
        mode: 'payment',
        line_items: [{ price: stripePriceId, quantity: 1 }],
        metadata: {
          userId: String(userId),
          filmId: String(filmId),
        },
        client_reference_id: String(userId),
        success_url: `${frontendUrl}/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${frontendUrl}/cancel`,
      },
      {
        idempotencyKey: `checkout-${userId}-${filmId}-${attemptKey}`,
      },
    );

    if (existingPurchase) {
      await this.prisma.purchase.update({
        where: { userId_filmId: { userId, filmId } },
        data: {
          stripeSessionId: session.id,
          stripePaymentId: null,
          status: 'PENDING',
        },
      });
    } else {
      try {
        await this.prisma.purchase.create({
          data: {
            userId,
            filmId,
            stripeSessionId: session.id,
            status: 'PENDING',
          },
        });
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002'
        ) {
          const concurrentPurchase = await this.prisma.purchase.findUnique({
            where: { userId_filmId: { userId, filmId } },
          });

          if (concurrentPurchase) {
            const concurrentSession = await this.retrieveCheckoutSession(
              concurrentPurchase.stripeSessionId,
            );
            return {
              sessionId: concurrentPurchase.stripeSessionId,
              checkoutUrl: concurrentSession.url ?? undefined,
            };
          }
        }

        throw error;
      }
    }

    return {
      sessionId: session.id,
      checkoutUrl: session.url ?? undefined,
    };
  }

  private async retrieveCheckoutSession(sessionId: string) {
    try {
      return await this.stripe.client.checkout.sessions.retrieve(sessionId);
    } catch (error) {
      if (error instanceof Stripe.errors.StripeInvalidRequestError) {
        await this.prisma.purchase.update({
          where: { stripeSessionId: sessionId },
          data: { status: 'FAILED' },
        });
        throw new NotFoundException('Session Stripe introuvable');
      }

      throw error;
    }
  }

  private async markPurchasePaid(
    sessionId: string,
    paymentIntent: string | Stripe.PaymentIntent | null,
  ) {
    if (typeof paymentIntent !== 'string') {
      throw new BadRequestException('Payment intent invalide');
    }

    await this.prisma.purchase.updateMany({
      where: { stripeSessionId: sessionId, status: 'PENDING' },
      data: {
        status: 'PAID',
        stripePaymentId: paymentIntent,
      },
    });
  }

  async handleStripeEvent(payload: Buffer, signature: string) {
    if (!signature) {
      throw new BadRequestException('Signature Stripe manquante');
    }

    const webhookSecret = this.config.get<string>('STRIPE_WEBHOOK_SECRET');
    if (!webhookSecret) {
      throw new InternalServerErrorException(
        'STRIPE_WEBHOOK_SECRET n’est pas configuré',
      );
    }

    const event = this.stripe.client.webhooks.constructEvent(
      payload,
      signature,
      webhookSecret,
    );

    if (
      event.type !== 'checkout.session.completed' &&
      event.type !== 'checkout.session.async_payment_succeeded' &&
      event.type !== 'checkout.session.async_payment_failed' &&
      event.type !== 'checkout.session.expired'
    ) {
      return { ignored: true };
    }

    const session = event.data.object;
    const purchase = await this.prisma.purchase.findUnique({
      where: { stripeSessionId: session.id },
    });

    if (!purchase) {
      this.logger.warn(`Purchase not found for Stripe session ${session.id}`);
      return { received: true, ignored: true };
    }

    if (
      session.metadata?.userId !== String(purchase.userId) ||
      session.metadata?.filmId !== String(purchase.filmId)
    ) {
      this.logger.warn(
        `Stripe session metadata mismatch for session ${session.id}`,
      );
      return { received: true, ignored: true };
    }

    if (event.type === 'checkout.session.expired') {
      await this.prisma.purchase.updateMany({
        where: { stripeSessionId: session.id, status: 'PENDING' },
        data: { status: 'FAILED' },
      });
      return { received: true };
    }

    if (event.type === 'checkout.session.async_payment_failed') {
      await this.prisma.purchase.updateMany({
        where: { stripeSessionId: session.id, status: 'PENDING' },
        data: { status: 'FAILED' },
      });
      return { received: true };
    }

    if (
      event.type === 'checkout.session.completed' &&
      session.payment_status !== 'paid'
    ) {
      return { ignored: true };
    }

    await this.markPurchasePaid(session.id, session.payment_intent);
    return { received: true };
  }
}
