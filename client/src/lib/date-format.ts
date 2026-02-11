import { format } from "date-fns";
import { getUserCountryCode } from "@/lib/currency";

const MDY_COUNTRIES = new Set([
  "US", "CA", "PH", "FM", "MH", "PW",
]);

const YMD_COUNTRIES = new Set([
  "CN", "JP", "KR", "KP", "TW", "HU", "MN", "LT", "IR", "AF",
]);

export function getDateFormatPattern(countryCode?: string | null): string {
  const cc = (countryCode || getUserCountryCode() || "BR").toUpperCase();

  if (MDY_COUNTRIES.has(cc)) {
    return "MM/dd/yyyy";
  }
  if (YMD_COUNTRIES.has(cc)) {
    return "yyyy/MM/dd";
  }
  return "dd/MM/yyyy";
}

export function getDateTimeFormatPattern(countryCode?: string | null): string {
  const cc = (countryCode || getUserCountryCode() || "BR").toUpperCase();

  if (MDY_COUNTRIES.has(cc)) {
    return "MM/dd/yyyy, h:mm a";
  }
  if (YMD_COUNTRIES.has(cc)) {
    return "yyyy/MM/dd, HH:mm";
  }
  return "dd/MM/yyyy, HH:mm";
}

export function formatDate(date: string | Date | null | undefined, countryCode?: string | null): string {
  if (!date) return "";
  try {
    const d = typeof date === "string" ? new Date(date) : date;
    if (isNaN(d.getTime())) return "";
    return format(d, getDateFormatPattern(countryCode));
  } catch {
    return "";
  }
}

export function formatDateTime(date: string | Date | null | undefined, countryCode?: string | null): string {
  if (!date) return "";
  try {
    const d = typeof date === "string" ? new Date(date) : date;
    if (isNaN(d.getTime())) return "";
    return format(d, getDateTimeFormatPattern(countryCode));
  } catch {
    return "";
  }
}

export function formatShortDate(date: string | Date | null | undefined, countryCode?: string | null): string {
  if (!date) return "";
  try {
    const d = typeof date === "string" ? new Date(date) : date;
    if (isNaN(d.getTime())) return "";
    const cc = (countryCode || getUserCountryCode() || "BR").toUpperCase();
    if (MDY_COUNTRIES.has(cc)) {
      return format(d, "MMM d, h:mm a");
    }
    if (YMD_COUNTRIES.has(cc)) {
      return format(d, "yyyy/MM/dd HH:mm");
    }
    return format(d, "dd/MM/yyyy HH:mm");
  } catch {
    return "";
  }
}
