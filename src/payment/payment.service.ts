import { BadRequestException, Injectable, NotFoundException, InternalServerErrorException } from '@nestjs/common';
import { PrismaService } from 'src/prisma.service';
import { StripeService } from '../stripe/stripe.service';
import Stripe from 'stripe';

@Injectable()
export class PaymentsService {
  constructor(
    private prisma: PrismaService,
    private stripe: StripeService,
  ) {}

  async createCheckout(userId: number, filmId: number) {
    //  Récupérer le film
    const film = await this.prisma.film.findUnique({ where: { id: filmId } });

    if (!film || !film.isPublished) {
      throw new NotFoundException('Film indisponible');
    }

    //  Vérifier qu’un prix Stripe existe, sinon le créer
    let stripePriceId = film.stripePriceId;
    if (!stripePriceId) {
      try {
        const product = await this.stripe.client.products.create({
          name: film.titre,
          description: film.description ?? undefined,
        });

        const price = await this.stripe.client.prices.create({
          unit_amount: film.price, // déjà en centimes
          currency: film.currency.toLowerCase(),
          product: product.id,
        });

        // Stocker le price Stripe dans la base
        const updatedFilm = await this.prisma.film.update({
          where: { id: film.id },
          data: { stripePriceId: price.id },
        });

        stripePriceId = updatedFilm.stripePriceId;
      } catch (err) {
        console.error(err);
        throw new InternalServerErrorException('Erreur lors de la création du prix Stripe');
      }
    }

    if (typeof stripePriceId !== 'string') {
      throw new InternalServerErrorException('stripePriceId invalide en base');
    }

    //  Vérifier si l’utilisateur a déjà un achat en cours ou payé
    const existingPurchase = await this.prisma.purchase.findFirst({
      where: {
        userId,
        filmId,
        OR: [{ status: 'PENDING' }, { status: 'PAID' }],
      },
    });

    if (existingPurchase?.status === 'PAID') {
      throw new BadRequestException('Film déjà acheté');
    }

    if (existingPurchase?.status === 'PENDING') {
      return {
        sessionId: existingPurchase.stripeSessionId,
        checkoutUrl: (await this.stripe.client.checkout.sessions.retrieve(existingPurchase.stripeSessionId)).url ?? undefined,
      };
    }

    //  Créer la session Stripe Checkout
    const session = await this.stripe.client.checkout.sessions.create({
      mode: 'payment',
      line_items: [{ price: stripePriceId, quantity: 1 }],
      metadata: {
        userId: String(userId),
        filmId: String(filmId),
      },
      success_url: 'https://example.com/success',
      cancel_url: 'https://example.com/cancel',
    });

    //  Enregistrer l’achat dans la base
  await this.prisma.purchase.create({
  data: {
    userId, //  pas undefined
    filmId,
    stripeSessionId: session.id,
    status: "PENDING",
  },
});

    //  Retourner au futur frontend
    return {
      sessionId: session.id,
      checkoutUrl: session.url ?? undefined,
    };
  }

  async handleStripeEvent(payload: Buffer, signature: string) {
    const event = this.stripe.client.webhooks.constructEvent(
      payload,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!,
    );

    if (event.type !== 'checkout.session.completed') {
      return { ignored: true };
    }

    const session = event.data.object as Stripe.Checkout.Session;
    const purchase = await this.prisma.purchase.findUnique({
      where: { stripeSessionId: session.id },
    });

    if (!purchase) {
      console.log("Webhook: achat non trouvé pour session", session.id);
      return { received: false, error: "Purchase not found" };
    }

    await this.prisma.purchase.update({
      where: { stripeSessionId: session.id },
      data: {
        status: 'PAID',
        stripePaymentId: session.payment_intent as string,
      },
    });

    return { received: true };
  }
}


