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

const cardProvider = stripeService.isConfigured() ? "stripe" as PaymentProvider : "demo" as PaymentProvider;

const UNIVERSAL_METHODS = ["card", "apple_pay", "google_pay"];

const COUNTRY_PAYMENT_CONFIG: Record<string, CountryPaymentConfig> = {
  BR: {
    availableMethods: ["pix", "bank_transfer", "boleto", ...UNIVERSAL_METHODS],
    pixProvider: bancoInterService.isConfigured() ? "banco_inter" : "demo",
    boletoProvider: bancoInterService.isConfigured() ? "banco_inter" : "demo",
    cardProvider,
  },
  US: {
    availableMethods: ["wire_transfer", ...UNIVERSAL_METHODS],
    pixProvider: "demo",
    boletoProvider: "demo",
    cardProvider,
  },
  GB: {
    availableMethods: ["bank_transfer", ...UNIVERSAL_METHODS],
    pixProvider: "demo",
    boletoProvider: "demo",
    cardProvider,
  },
  EU: {
    availableMethods: ["bank_transfer", ...UNIVERSAL_METHODS],
    pixProvider: "demo",
    boletoProvider: "demo",
    cardProvider,
  },
  DE: {
    availableMethods: ["bank_transfer", ...UNIVERSAL_METHODS],
    pixProvider: "demo",
    boletoProvider: "demo",
    cardProvider,
  },
  FR: {
    availableMethods: ["bank_transfer", ...UNIVERSAL_METHODS],
    pixProvider: "demo",
    boletoProvider: "demo",
    cardProvider,
  },
  ES: {
    availableMethods: ["bank_transfer", ...UNIVERSAL_METHODS],
    pixProvider: "demo",
    boletoProvider: "demo",
    cardProvider,
  },
  PT: {
    availableMethods: ["bank_transfer", ...UNIVERSAL_METHODS],
    pixProvider: "demo",
    boletoProvider: "demo",
    cardProvider,
  },
  AE: {
    availableMethods: ["bank_transfer", "wire_transfer", ...UNIVERSAL_METHODS],
    pixProvider: "demo",
    boletoProvider: "demo",
    cardProvider,
  },
  SA: {
    availableMethods: ["bank_transfer", "wire_transfer", ...UNIVERSAL_METHODS],
    pixProvider: "demo",
    boletoProvider: "demo",
    cardProvider,
  },
  MX: {
    availableMethods: ["bank_transfer", ...UNIVERSAL_METHODS],
    pixProvider: "demo",
    boletoProvider: "demo",
    cardProvider,
  },
  AR: {
    availableMethods: ["bank_transfer", ...UNIVERSAL_METHODS],
    pixProvider: "demo",
    boletoProvider: "demo",
    cardProvider,
  },
  CO: {
    availableMethods: ["bank_transfer", ...UNIVERSAL_METHODS],
    pixProvider: "demo",
    boletoProvider: "demo",
    cardProvider,
  },
  DEFAULT: {
    availableMethods: ["wire_transfer", ...UNIVERSAL_METHODS],
    pixProvider: "demo",
    boletoProvider: "demo",
    cardProvider,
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

export async function processApplePayPayment(params: {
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
      metadata: { externalId: params.externalId, method: "apple_pay" },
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
    providerReference: `apple-pay-demo-${params.externalId}`,
    status: "processing",
    clientSecret: `demo_apple_pay_${params.externalId}`,
  };
}

export async function processGooglePayPayment(params: {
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
      metadata: { externalId: params.externalId, method: "google_pay" },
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
    providerReference: `google-pay-demo-${params.externalId}`,
    status: "processing",
    clientSecret: `demo_google_pay_${params.externalId}`,
  };
}

export async function processBankTransferPayment(params: {
  amount: number;
  currency: string;
  externalId: string;
  description: string;
  countryCode: string;
}): Promise<PaymentResult> {
  return {
    provider: "demo",
    providerReference: `bank-transfer-demo-${params.externalId}`,
    status: "processing",
  };
}

export async function processWireTransferPayment(params: {
  amount: number;
  currency: string;
  externalId: string;
  description: string;
  countryCode: string;
}): Promise<PaymentResult> {
  return {
    provider: "demo",
    providerReference: `wire-transfer-demo-${params.externalId}`,
    status: "processing",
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
