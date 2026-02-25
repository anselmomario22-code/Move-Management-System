interface ExchangeRates {
  rates: Record<string, number>;
  base: string;
  date: string;
  fetchedAt: number;
}

let cachedRates: ExchangeRates | null = null;
const CACHE_DURATION_MS = 6 * 60 * 60 * 1000;

async function fetchRates(): Promise<ExchangeRates> {
  if (cachedRates && Date.now() - cachedRates.fetchedAt < CACHE_DURATION_MS) {
    return cachedRates;
  }

  try {
    const response = await fetch("https://api.exchangerate-api.com/v4/latest/USD");
    if (!response.ok) {
      throw new Error(`Exchange rate API returned ${response.status}`);
    }
    const data = await response.json();
    cachedRates = {
      rates: data.rates,
      base: "USD",
      date: data.date,
      fetchedAt: Date.now(),
    };
    console.log(`[exchange] Rates updated: ${cachedRates.date} (${Object.keys(cachedRates.rates).length} currencies)`);
    return cachedRates;
  } catch (error) {
    console.error("[exchange] Failed to fetch rates:", error);
    if (cachedRates) {
      console.log("[exchange] Using cached rates from", cachedRates.date);
      return cachedRates;
    }
    return {
      rates: { USD: 1, BRL: 5.8, EUR: 0.92, GBP: 0.79, AED: 3.67 },
      base: "USD",
      date: new Date().toISOString().split("T")[0],
      fetchedAt: Date.now(),
    };
  }
}

export async function getExchangeRates(): Promise<ExchangeRates> {
  return fetchRates();
}

export async function convertToUSD(amountCents: number, fromCurrency: string): Promise<number> {
  if (fromCurrency === "USD") return amountCents;
  const rates = await fetchRates();
  const rate = rates.rates[fromCurrency];
  if (!rate || rate === 0) return amountCents;
  return Math.round(amountCents / rate);
}

export async function getRate(fromCurrency: string, toCurrency: string): Promise<number> {
  if (fromCurrency === toCurrency) return 1;
  const rates = await fetchRates();
  const fromRate = rates.rates[fromCurrency] || 1;
  const toRate = rates.rates[toCurrency] || 1;
  return toRate / fromRate;
}
