import { bancoInterService } from "./bancointer";
import { stripeService } from "./stripe";

export type PaymentProvider = "banco_inter" | "stripe" | "demo";

interface PaymentResult {
  provider: PaymentProvider;
  providerReference: string;
  status: "processing" | "completed";
  pixCode?: string;
  qrCodeBase64?: string;
  clientSecret?: string;
  boletoBarcode?: string;
  boletoDigitableLine?: string;
  boletoPdfRef?: string;
}

interface CountryPaymentConfig {
  availableMethods: string[];
  pixProvider: PaymentProvider;
  boletoProvider: PaymentProvider;
  cardProvider: PaymentProvider;
}

const COUNTRY_PAYMENT_CONFIG: Record<string, CountryPaymentConfig> = {
  BR: {
    availableMethods: ["pix", "boleto", "card"],
    pixProvider: bancoInterService.isConfigured() ? "banco_inter" : "demo",
    boletoProvider: bancoInterService.isConfigured() ? "banco_inter" : "demo",
    cardProvider: stripeService.isConfigured() ? "stripe" : "demo",
  },
  US: {
    availableMethods: ["card"],
    pixProvider: "demo",
    boletoProvider: "demo",
    cardProvider: stripeService.isConfigured() ? "stripe" : "demo",
  },
  DEFAULT: {
    availableMethods: ["card"],
    pixProvider: "demo",
    boletoProvider: "demo",
    cardProvider: stripeService.isConfigured() ? "stripe" : "demo",
  },
};

export function getPaymentConfig(countryCode: string): CountryPaymentConfig {
  const config = COUNTRY_PAYMENT_CONFIG[countryCode] || COUNTRY_PAYMENT_CONFIG.DEFAULT;
  return {
    ...config,
    pixProvider: bancoInterService.isConfigured() && countryCode === "BR" ? "banco_inter" : config.pixProvider,
    boletoProvider: bancoInterService.isConfigured() && countryCode === "BR" ? "banco_inter" : config.boletoProvider,
    cardProvider: stripeService.isConfigured() ? "stripe" : config.cardProvider,
  };
}

export function getAvailableMethodsForCountry(countryCode: string): string[] {
  const config = getPaymentConfig(countryCode);
  return config.availableMethods;
}

export async function processPixPayment(params: {
  amount: number;
  currency: string;
  externalId: string;
  description: string;
  payerName?: string;
  payerCpf?: string;
  countryCode: string;
}): Promise<PaymentResult> {
  const config = getPaymentConfig(params.countryCode);

  if (config.pixProvider === "banco_inter") {
    const result = await bancoInterService.createPixCharge({
      amount: params.amount,
      description: params.description,
      externalId: params.externalId,
      payerName: params.payerName,
      payerCpf: params.payerCpf,
    });

    return {
      provider: "banco_inter",
      providerReference: result.txid,
      status: "processing",
      pixCode: result.pixCopiaECola,
      qrCodeBase64: result.qrCodeBase64,
    };
  }

  const pixCode = `00020126580014BR.GOV.BCB.PIX0136demo-${params.externalId}-${Date.now()}520400005303986540${(params.amount / 100).toFixed(2)}5802BR6009SAO PAULO`;
  return {
    provider: "demo",
    providerReference: `pix-demo-${params.externalId}`,
    status: "processing",
    pixCode,
  };
}

export async function processBoletoPayment(params: {
  amount: number;
  currency: string;
  externalId: string;
  description: string;
  dueDate: string;
  payerName: string;
  payerCpf: string;
  payerAddress?: string;
  payerCity?: string;
  payerState?: string;
  payerZip?: string;
  countryCode: string;
}): Promise<PaymentResult> {
  const config = getPaymentConfig(params.countryCode);

  if (config.boletoProvider === "banco_inter") {
    const result = await bancoInterService.createBoletoCharge({
      amount: params.amount,
      dueDate: params.dueDate,
      description: params.description,
      externalId: params.externalId,
      payerName: params.payerName,
      payerCpf: params.payerCpf,
      payerAddress: params.payerAddress,
      payerCity: params.payerCity,
      payerState: params.payerState,
      payerZip: params.payerZip,
    });

    return {
      provider: "banco_inter",
      providerReference: result.nossoNumero,
      status: "processing",
      boletoBarcode: result.codigoBarras,
      boletoDigitableLine: result.linhaDigitavel,
      boletoPdfRef: result.nossoNumero,
    };
  }

  const demoBarcode = `23793.38128 60000.000${params.externalId}2 ${(params.amount / 100).toFixed(2).replace(".", "")} ${params.dueDate.replace(/-/g, "")}`;
  return {
    provider: "demo",
    providerReference: `boleto-demo-${params.externalId}`,
    status: "processing",
    boletoBarcode: demoBarcode,
    boletoDigitableLine: demoBarcode.replace(/\s/g, ".").substring(0, 47),
    boletoPdfRef: undefined,
  };
}

export async function processCardPayment(params: {
  amount: number;
  currency: string;
  externalId: string;
  description: string;
  countryCode: string;
}): Promise<PaymentResult> {
  const config = getPaymentConfig(params.countryCode);

  if (config.cardProvider === "stripe") {
    const result = await stripeService.createPaymentIntent({
      amount: params.amount,
      currency: params.currency,
      description: params.description,
      metadata: { externalId: params.externalId },
    });

    return {
      provider: "stripe",
      providerReference: result.paymentIntentId,
      status: "processing",
      clientSecret: result.clientSecret,
    };
  }

  return {
    provider: "demo",
    providerReference: `card-demo-${params.externalId}`,
    status: "processing",
    clientSecret: `demo_secret_${params.externalId}`,
  };
}

export async function processCashPayment(params: {
  externalId: string;
}): Promise<PaymentResult> {
  return {
    provider: "demo",
    providerReference: `cash-${params.externalId}`,
    status: "completed",
  };
}

export async function checkPaymentStatus(provider: PaymentProvider, reference: string, method: string): Promise<{ status: string; paid: boolean }> {
  if (provider === "banco_inter") {
    if (method === "pix") {
      return bancoInterService.checkPixStatus(reference);
    }
    if (method === "boleto") {
      return bancoInterService.checkBoletoStatus(reference);
    }
  }
  if (provider === "stripe") {
    return stripeService.confirmPaymentIntent(reference);
  }
  return { status: "demo", paid: false };
}

export function getStripePublishableKey(): string | null {
  return stripeService.getPublishableKey();
}
