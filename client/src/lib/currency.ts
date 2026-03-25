const TIMEZONE_CURRENCY_MAP: Record<string, { currency: string; locale: string; country: string }> = {
  "America/Sao_Paulo": { currency: "BRL", locale: "pt-BR", country: "BR" },
  "America/Fortaleza": { currency: "BRL", locale: "pt-BR", country: "BR" },
  "America/Recife": { currency: "BRL", locale: "pt-BR", country: "BR" },
  "America/Bahia": { currency: "BRL", locale: "pt-BR", country: "BR" },
  "America/Belem": { currency: "BRL", locale: "pt-BR", country: "BR" },
  "America/Manaus": { currency: "BRL", locale: "pt-BR", country: "BR" },
  "America/Cuiaba": { currency: "BRL", locale: "pt-BR", country: "BR" },
  "America/Campo_Grande": { currency: "BRL", locale: "pt-BR", country: "BR" },
  "America/Porto_Velho": { currency: "BRL", locale: "pt-BR", country: "BR" },
  "America/Boa_Vista": { currency: "BRL", locale: "pt-BR", country: "BR" },
  "America/Santarem": { currency: "BRL", locale: "pt-BR", country: "BR" },
  "America/Araguaina": { currency: "BRL", locale: "pt-BR", country: "BR" },
  "America/Maceio": { currency: "BRL", locale: "pt-BR", country: "BR" },
  "America/Rio_Branco": { currency: "BRL", locale: "pt-BR", country: "BR" },
  "America/New_York": { currency: "USD", locale: "en-US", country: "US" },
  "America/Chicago": { currency: "USD", locale: "en-US", country: "US" },
  "America/Denver": { currency: "USD", locale: "en-US", country: "US" },
  "America/Los_Angeles": { currency: "USD", locale: "en-US", country: "US" },
  "America/Anchorage": { currency: "USD", locale: "en-US", country: "US" },
  "Pacific/Honolulu": { currency: "USD", locale: "en-US", country: "US" },
  "America/Phoenix": { currency: "USD", locale: "en-US", country: "US" },
  "America/Detroit": { currency: "USD", locale: "en-US", country: "US" },
  "America/Indiana/Indianapolis": { currency: "USD", locale: "en-US", country: "US" },
  "Europe/London": { currency: "GBP", locale: "en-GB", country: "GB" },
  "Europe/Paris": { currency: "EUR", locale: "fr-FR", country: "FR" },
  "Europe/Berlin": { currency: "EUR", locale: "de-DE", country: "DE" },
  "Europe/Madrid": { currency: "EUR", locale: "es-ES", country: "ES" },
  "Europe/Rome": { currency: "EUR", locale: "it-IT", country: "IT" },
  "Europe/Amsterdam": { currency: "EUR", locale: "nl-NL", country: "NL" },
  "Europe/Brussels": { currency: "EUR", locale: "fr-BE", country: "BE" },
  "Europe/Lisbon": { currency: "EUR", locale: "pt-PT", country: "PT" },
  "Europe/Vienna": { currency: "EUR", locale: "de-AT", country: "AT" },
  "Europe/Dublin": { currency: "EUR", locale: "en-IE", country: "IE" },
  "Europe/Helsinki": { currency: "EUR", locale: "fi-FI", country: "FI" },
  "Europe/Athens": { currency: "EUR", locale: "el-GR", country: "GR" },
  "Asia/Dubai": { currency: "AED", locale: "ar-AE", country: "AE" },
  "Asia/Muscat": { currency: "OMR", locale: "ar-OM", country: "OM" },
  "Asia/Riyadh": { currency: "SAR", locale: "ar-SA", country: "SA" },
  "Asia/Qatar": { currency: "QAR", locale: "ar-QA", country: "QA" },
  "Asia/Bahrain": { currency: "BHD", locale: "ar-BH", country: "BH" },
  "Asia/Kuwait": { currency: "KWD", locale: "ar-KW", country: "KW" },
  "Asia/Tokyo": { currency: "JPY", locale: "ja-JP", country: "JP" },
  "Asia/Shanghai": { currency: "CNY", locale: "zh-CN", country: "CN" },
  "Asia/Hong_Kong": { currency: "HKD", locale: "zh-HK", country: "HK" },
  "Asia/Seoul": { currency: "KRW", locale: "ko-KR", country: "KR" },
  "Asia/Singapore": { currency: "SGD", locale: "en-SG", country: "SG" },
  "Asia/Kolkata": { currency: "INR", locale: "en-IN", country: "IN" },
  "Asia/Calcutta": { currency: "INR", locale: "en-IN", country: "IN" },
  "Asia/Bangkok": { currency: "THB", locale: "th-TH", country: "TH" },
  "Asia/Jakarta": { currency: "IDR", locale: "id-ID", country: "ID" },
  "Asia/Kuala_Lumpur": { currency: "MYR", locale: "ms-MY", country: "MY" },
  "Asia/Manila": { currency: "PHP", locale: "en-PH", country: "PH" },
  "Asia/Taipei": { currency: "TWD", locale: "zh-TW", country: "TW" },
  "Asia/Karachi": { currency: "PKR", locale: "ur-PK", country: "PK" },
  "Asia/Dhaka": { currency: "BDT", locale: "bn-BD", country: "BD" },
  "Asia/Colombo": { currency: "LKR", locale: "si-LK", country: "LK" },
  "Asia/Amman": { currency: "JOD", locale: "ar-JO", country: "JO" },
  "Asia/Beirut": { currency: "LBP", locale: "ar-LB", country: "LB" },
  "Africa/Cairo": { currency: "EGP", locale: "ar-EG", country: "EG" },
  "Africa/Johannesburg": { currency: "ZAR", locale: "en-ZA", country: "ZA" },
  "Africa/Lagos": { currency: "NGN", locale: "en-NG", country: "NG" },
  "Africa/Nairobi": { currency: "KES", locale: "en-KE", country: "KE" },
  "Africa/Casablanca": { currency: "MAD", locale: "ar-MA", country: "MA" },
  "Australia/Sydney": { currency: "AUD", locale: "en-AU", country: "AU" },
  "Australia/Melbourne": { currency: "AUD", locale: "en-AU", country: "AU" },
  "Australia/Perth": { currency: "AUD", locale: "en-AU", country: "AU" },
  "Australia/Brisbane": { currency: "AUD", locale: "en-AU", country: "AU" },
  "Pacific/Auckland": { currency: "NZD", locale: "en-NZ", country: "NZ" },
  "America/Toronto": { currency: "CAD", locale: "en-CA", country: "CA" },
  "America/Vancouver": { currency: "CAD", locale: "en-CA", country: "CA" },
  "America/Montreal": { currency: "CAD", locale: "en-CA", country: "CA" },
  "America/Mexico_City": { currency: "MXN", locale: "es-MX", country: "MX" },
  "America/Cancun": { currency: "MXN", locale: "es-MX", country: "MX" },
  "America/Buenos_Aires": { currency: "ARS", locale: "es-AR", country: "AR" },
  "America/Santiago": { currency: "CLP", locale: "es-CL", country: "CL" },
  "America/Bogota": { currency: "COP", locale: "es-CO", country: "CO" },
  "America/Lima": { currency: "PEN", locale: "es-PE", country: "PE" },
  "America/Caracas": { currency: "VES", locale: "es-VE", country: "VE" },
  "Europe/Istanbul": { currency: "TRY", locale: "tr-TR", country: "TR" },
  "Europe/Moscow": { currency: "RUB", locale: "ru-RU", country: "RU" },
  "Europe/Warsaw": { currency: "PLN", locale: "pl-PL", country: "PL" },
  "Europe/Prague": { currency: "CZK", locale: "cs-CZ", country: "CZ" },
  "Europe/Budapest": { currency: "HUF", locale: "hu-HU", country: "HU" },
  "Europe/Bucharest": { currency: "RON", locale: "ro-RO", country: "RO" },
  "Europe/Stockholm": { currency: "SEK", locale: "sv-SE", country: "SE" },
  "Europe/Oslo": { currency: "NOK", locale: "nb-NO", country: "NO" },
  "Europe/Copenhagen": { currency: "DKK", locale: "da-DK", country: "DK" },
  "Europe/Zurich": { currency: "CHF", locale: "de-CH", country: "CH" },
  "Asia/Jerusalem": { currency: "ILS", locale: "he-IL", country: "IL" },
  "Asia/Ho_Chi_Minh": { currency: "VND", locale: "vi-VN", country: "VN" },
};

interface CurrencyInfo {
  currency: string;
  locale: string;
  country?: string;
}

const CACHE_KEY = "maav_detected_currency";
const CACHE_TTL = 30 * 60 * 1000; // 30 minutes

let activeCurrency: CurrencyInfo | null = null;
let ipFetchPromise: Promise<CurrencyInfo> | null = null;

function getCachedCurrency(): CurrencyInfo | null {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (!cached) return null;
    const parsed = JSON.parse(cached);
    if (Date.now() - parsed.timestamp > CACHE_TTL) {
      localStorage.removeItem(CACHE_KEY);
      return null;
    }
    return { currency: parsed.currency, locale: parsed.locale, country: parsed.country };
  } catch {
    return null;
  }
}

function setCachedCurrency(info: CurrencyInfo): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({
      ...info,
      timestamp: Date.now(),
    }));
  } catch {}
}

function getTimezoneFallback(): CurrencyInfo {
  try {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (timezone && TIMEZONE_CURRENCY_MAP[timezone]) {
      return TIMEZONE_CURRENCY_MAP[timezone];
    }
  } catch {}

  const lang = navigator.language || "en-US";
  const langLower = lang.toLowerCase();
  if (langLower.startsWith("pt-br") || langLower === "pt") {
    return { currency: "BRL", locale: "pt-BR", country: "BR" };
  } else if (langLower.startsWith("ar")) {
    return { currency: "AED", locale: "ar-AE", country: "AE" };
  } else if (langLower.startsWith("es")) {
    return { currency: "EUR", locale: "es-ES", country: "ES" };
  } else if (langLower.startsWith("en-gb")) {
    return { currency: "GBP", locale: "en-GB", country: "GB" };
  }
  return { currency: "USD", locale: "en-US", country: "US" };
}

async function fetchCurrencyFromIP(): Promise<CurrencyInfo> {
  try {
    const response = await fetch("/api/geo/currency");
    if (!response.ok) throw new Error("Failed");
    const data = await response.json();
    if (data.detected && data.currency) {
      const info = { currency: data.currency, locale: data.locale, country: data.country };
      setCachedCurrency(info);
      return info;
    }
  } catch {}
  return getTimezoneFallback();
}

export function initCurrencyDetection(): void {
  const cached = getCachedCurrency();
  if (cached) {
    activeCurrency = cached;
    ipFetchPromise = fetchCurrencyFromIP().then(info => {
      activeCurrency = info;
      return info;
    });
    return;
  }

  activeCurrency = getTimezoneFallback();

  ipFetchPromise = fetchCurrencyFromIP().then(info => {
    activeCurrency = info;
    return info;
  });
}

export function detectUserCurrency(): CurrencyInfo {
  if (activeCurrency) return activeCurrency;

  const cached = getCachedCurrency();
  if (cached) {
    activeCurrency = cached;
    return activeCurrency;
  }

  activeCurrency = getTimezoneFallback();
  
  if (!ipFetchPromise) {
    ipFetchPromise = fetchCurrencyFromIP().then(info => {
      activeCurrency = info;
      return info;
    });
  }

  return activeCurrency;
}

export function onCurrencyDetected(callback: () => void): void {
  if (ipFetchPromise) {
    ipFetchPromise.then(() => callback()).catch(() => {});
  }
}

export function refreshCurrencyDetection(): void {
  localStorage.removeItem(CACHE_KEY);
  activeCurrency = null;
  ipFetchPromise = null;
  initCurrencyDetection();
}

export function getCurrencySymbol(currency?: string): string {
  const detected = detectUserCurrency();
  const curr = currency || detected.currency;
  let locale: string;
  if (curr === detected.currency) {
    locale = detected.locale;
  } else if (curr === "BRL") {
    locale = "pt-BR";
  } else if (curr === "USD") {
    locale = "en-US";
  } else if (curr === "EUR") {
    locale = "de-DE";
  } else if (curr === "GBP") {
    locale = "en-GB";
  } else if (curr === "AED") {
    locale = "ar-AE";
  } else {
    locale = "en-US";
  }
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: curr,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(0).replace(/[\d\s.,]/g, "").trim();
}

export function formatCurrency(cents: number, currency?: string): string {
  const detected = detectUserCurrency();
  const curr = currency || detected.currency;
  
  let locale: string;
  if (curr === detected.currency) {
    locale = detected.locale;
  } else if (curr === "BRL") {
    locale = "pt-BR";
  } else if (curr === "USD") {
    locale = "en-US";
  } else if (curr === "EUR") {
    locale = "de-DE";
  } else if (curr === "GBP") {
    locale = "en-GB";
  } else if (curr === "AED") {
    locale = "ar-AE";
  } else {
    locale = "en-US";
  }

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: curr,
  }).format(cents / 100);
}

interface ExchangeRateCache {
  rates: Record<string, number>;
  date: string;
  fetchedAt: number;
}

let exchangeRateCache: ExchangeRateCache | null = null;
let exchangeRateFetchPromise: Promise<ExchangeRateCache> | null = null;

async function fetchExchangeRates(): Promise<ExchangeRateCache> {
  if (exchangeRateCache && Date.now() - exchangeRateCache.fetchedAt < 6 * 60 * 60 * 1000) {
    return exchangeRateCache;
  }
  if (exchangeRateFetchPromise) return exchangeRateFetchPromise;

  exchangeRateFetchPromise = fetch("/api/exchange-rates")
    .then((res) => res.json())
    .then((data) => {
      exchangeRateCache = {
        rates: data.rates || {},
        date: data.date || "",
        fetchedAt: Date.now(),
      };
      exchangeRateFetchPromise = null;
      return exchangeRateCache;
    })
    .catch(() => {
      exchangeRateFetchPromise = null;
      if (exchangeRateCache) return exchangeRateCache;
      return { rates: { USD: 1, BRL: 5.8, AED: 3.67 }, date: "", fetchedAt: Date.now() };
    });

  return exchangeRateFetchPromise;
}

export function convertCentsToUSD(cents: number, fromCurrency: string): number {
  if (fromCurrency === "USD") return cents;
  const rate = exchangeRateCache?.rates?.[fromCurrency];
  if (!rate || rate === 0) return cents;
  return Math.round(cents / rate);
}

export function formatAdminCurrency(cents: number, fromCurrency?: string): string {
  const sourceCurrency = fromCurrency || detectUserCurrency().currency;
  const usdCents = convertCentsToUSD(cents, sourceCurrency);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(usdCents / 100);
}

export function initExchangeRates(): void {
  fetchExchangeRates();
}

export function getExchangeRateDate(): string {
  return exchangeRateCache?.date || "";
}

export function getExchangeRate(currency: string): number | null {
  return exchangeRateCache?.rates?.[currency] ?? null;
}

export function getUserCurrencyCode(): string {
  return detectUserCurrency().currency;
}

export function getUserCountryCode(): string {
  return detectUserCurrency().country || "BR";
}

export async function getResolvedCountryCode(): Promise<string> {
  if (ipFetchPromise) {
    const info = await ipFetchPromise;
    return info.country || "BR";
  }
  return detectUserCurrency().country || "BR";
}
