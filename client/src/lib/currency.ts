const TIMEZONE_CURRENCY_MAP: Record<string, { currency: string; locale: string }> = {
  "America/Sao_Paulo": { currency: "BRL", locale: "pt-BR" },
  "America/Fortaleza": { currency: "BRL", locale: "pt-BR" },
  "America/Recife": { currency: "BRL", locale: "pt-BR" },
  "America/Bahia": { currency: "BRL", locale: "pt-BR" },
  "America/Belem": { currency: "BRL", locale: "pt-BR" },
  "America/Manaus": { currency: "BRL", locale: "pt-BR" },
  "America/Cuiaba": { currency: "BRL", locale: "pt-BR" },
  "America/Campo_Grande": { currency: "BRL", locale: "pt-BR" },
  "America/Porto_Velho": { currency: "BRL", locale: "pt-BR" },
  "America/Boa_Vista": { currency: "BRL", locale: "pt-BR" },
  "America/Santarem": { currency: "BRL", locale: "pt-BR" },
  "America/Araguaina": { currency: "BRL", locale: "pt-BR" },
  "America/Maceio": { currency: "BRL", locale: "pt-BR" },
  "America/Rio_Branco": { currency: "BRL", locale: "pt-BR" },
  "America/New_York": { currency: "USD", locale: "en-US" },
  "America/Chicago": { currency: "USD", locale: "en-US" },
  "America/Denver": { currency: "USD", locale: "en-US" },
  "America/Los_Angeles": { currency: "USD", locale: "en-US" },
  "America/Anchorage": { currency: "USD", locale: "en-US" },
  "Pacific/Honolulu": { currency: "USD", locale: "en-US" },
  "America/Phoenix": { currency: "USD", locale: "en-US" },
  "America/Detroit": { currency: "USD", locale: "en-US" },
  "America/Indiana/Indianapolis": { currency: "USD", locale: "en-US" },
  "Europe/London": { currency: "GBP", locale: "en-GB" },
  "Europe/Paris": { currency: "EUR", locale: "fr-FR" },
  "Europe/Berlin": { currency: "EUR", locale: "de-DE" },
  "Europe/Madrid": { currency: "EUR", locale: "es-ES" },
  "Europe/Rome": { currency: "EUR", locale: "it-IT" },
  "Europe/Amsterdam": { currency: "EUR", locale: "nl-NL" },
  "Europe/Brussels": { currency: "EUR", locale: "fr-BE" },
  "Europe/Lisbon": { currency: "EUR", locale: "pt-PT" },
  "Europe/Vienna": { currency: "EUR", locale: "de-AT" },
  "Europe/Dublin": { currency: "EUR", locale: "en-IE" },
  "Europe/Helsinki": { currency: "EUR", locale: "fi-FI" },
  "Europe/Athens": { currency: "EUR", locale: "el-GR" },
  "Asia/Dubai": { currency: "AED", locale: "ar-AE" },
  "Asia/Muscat": { currency: "OMR", locale: "ar-OM" },
  "Asia/Riyadh": { currency: "SAR", locale: "ar-SA" },
  "Asia/Qatar": { currency: "QAR", locale: "ar-QA" },
  "Asia/Bahrain": { currency: "BHD", locale: "ar-BH" },
  "Asia/Kuwait": { currency: "KWD", locale: "ar-KW" },
  "Asia/Tokyo": { currency: "JPY", locale: "ja-JP" },
  "Asia/Shanghai": { currency: "CNY", locale: "zh-CN" },
  "Asia/Hong_Kong": { currency: "HKD", locale: "zh-HK" },
  "Asia/Seoul": { currency: "KRW", locale: "ko-KR" },
  "Asia/Singapore": { currency: "SGD", locale: "en-SG" },
  "Asia/Kolkata": { currency: "INR", locale: "en-IN" },
  "Asia/Calcutta": { currency: "INR", locale: "en-IN" },
  "Asia/Bangkok": { currency: "THB", locale: "th-TH" },
  "Asia/Jakarta": { currency: "IDR", locale: "id-ID" },
  "Asia/Kuala_Lumpur": { currency: "MYR", locale: "ms-MY" },
  "Asia/Manila": { currency: "PHP", locale: "en-PH" },
  "Asia/Taipei": { currency: "TWD", locale: "zh-TW" },
  "Asia/Karachi": { currency: "PKR", locale: "ur-PK" },
  "Asia/Dhaka": { currency: "BDT", locale: "bn-BD" },
  "Asia/Colombo": { currency: "LKR", locale: "si-LK" },
  "Asia/Amman": { currency: "JOD", locale: "ar-JO" },
  "Asia/Beirut": { currency: "LBP", locale: "ar-LB" },
  "Africa/Cairo": { currency: "EGP", locale: "ar-EG" },
  "Africa/Johannesburg": { currency: "ZAR", locale: "en-ZA" },
  "Africa/Lagos": { currency: "NGN", locale: "en-NG" },
  "Africa/Nairobi": { currency: "KES", locale: "en-KE" },
  "Africa/Casablanca": { currency: "MAD", locale: "ar-MA" },
  "Australia/Sydney": { currency: "AUD", locale: "en-AU" },
  "Australia/Melbourne": { currency: "AUD", locale: "en-AU" },
  "Australia/Perth": { currency: "AUD", locale: "en-AU" },
  "Australia/Brisbane": { currency: "AUD", locale: "en-AU" },
  "Pacific/Auckland": { currency: "NZD", locale: "en-NZ" },
  "America/Toronto": { currency: "CAD", locale: "en-CA" },
  "America/Vancouver": { currency: "CAD", locale: "en-CA" },
  "America/Montreal": { currency: "CAD", locale: "en-CA" },
  "America/Mexico_City": { currency: "MXN", locale: "es-MX" },
  "America/Cancun": { currency: "MXN", locale: "es-MX" },
  "America/Buenos_Aires": { currency: "ARS", locale: "es-AR" },
  "America/Santiago": { currency: "CLP", locale: "es-CL" },
  "America/Bogota": { currency: "COP", locale: "es-CO" },
  "America/Lima": { currency: "PEN", locale: "es-PE" },
  "America/Caracas": { currency: "VES", locale: "es-VE" },
  "Europe/Istanbul": { currency: "TRY", locale: "tr-TR" },
  "Europe/Moscow": { currency: "RUB", locale: "ru-RU" },
  "Europe/Warsaw": { currency: "PLN", locale: "pl-PL" },
  "Europe/Prague": { currency: "CZK", locale: "cs-CZ" },
  "Europe/Budapest": { currency: "HUF", locale: "hu-HU" },
  "Europe/Bucharest": { currency: "RON", locale: "ro-RO" },
  "Europe/Stockholm": { currency: "SEK", locale: "sv-SE" },
  "Europe/Oslo": { currency: "NOK", locale: "nb-NO" },
  "Europe/Copenhagen": { currency: "DKK", locale: "da-DK" },
  "Europe/Zurich": { currency: "CHF", locale: "de-CH" },
  "Asia/Jerusalem": { currency: "ILS", locale: "he-IL" },
  "Asia/Ho_Chi_Minh": { currency: "VND", locale: "vi-VN" },
};

interface CurrencyInfo {
  currency: string;
  locale: string;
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
    return { currency: parsed.currency, locale: parsed.locale };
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
    return { currency: "BRL", locale: "pt-BR" };
  } else if (langLower.startsWith("ar")) {
    return { currency: "AED", locale: "ar-AE" };
  } else if (langLower.startsWith("es")) {
    return { currency: "EUR", locale: "es-ES" };
  } else if (langLower.startsWith("en-gb")) {
    return { currency: "GBP", locale: "en-GB" };
  }
  return { currency: "USD", locale: "en-US" };
}

async function fetchCurrencyFromIP(): Promise<CurrencyInfo> {
  try {
    const response = await fetch("/api/geo/currency");
    if (!response.ok) throw new Error("Failed");
    const data = await response.json();
    if (data.detected && data.currency) {
      const info = { currency: data.currency, locale: data.locale };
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

export function refreshCurrencyDetection(): void {
  localStorage.removeItem(CACHE_KEY);
  activeCurrency = null;
  ipFetchPromise = null;
  initCurrencyDetection();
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

export function getUserCurrencyCode(): string {
  return detectUserCurrency().currency;
}
