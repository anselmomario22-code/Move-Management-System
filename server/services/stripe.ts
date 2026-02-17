import Stripe from "stripe";

class StripeService {
  private stripe: Stripe | null = null;

  isConfigured(): boolean {
    return !!process.env.STRIPE_SECRET_KEY;
  }

  private getStripe(): Stripe {
    if (!this.stripe) {
      this.stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
        apiVersion: "2024-12-18.acacia" as any,
      });
    }
    return this.stripe;
  }

  async createPaymentIntent(params: {
    amount: number;
    currency: string;
    description?: string;
    metadata?: Record<string, string>;
  }): Promise<{ clientSecret: string; paymentIntentId: string }> {
    const stripe = this.getStripe();
    const paymentIntent = await stripe.paymentIntents.create({
      amount: params.amount,
      currency: params.currency.toLowerCase(),
      description: params.description,
      metadata: params.metadata || {},
      automatic_payment_methods: {
        enabled: true,
      },
    });

    return {
      clientSecret: paymentIntent.client_secret!,
      paymentIntentId: paymentIntent.id,
    };
  }

  async confirmPaymentIntent(paymentIntentId: string): Promise<{ status: string; paid: boolean }> {
    const stripe = this.getStripe();
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    return {
      status: paymentIntent.status,
      paid: paymentIntent.status === "succeeded",
    };
  }

  async cancelPaymentIntent(paymentIntentId: string): Promise<void> {
    const stripe = this.getStripe();
    await stripe.paymentIntents.cancel(paymentIntentId);
  }

  constructWebhookEvent(payload: string | Buffer, signature: string): Stripe.Event {
    const stripe = this.getStripe();
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;
    return stripe.webhooks.constructEvent(payload, signature, webhookSecret);
  }

  getPublishableKey(): string | null {
    return process.env.VITE_STRIPE_PUBLISHABLE_KEY || null;
  }
}

export const stripeService = new StripeService();
