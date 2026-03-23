import { format, isToday } from "date-fns";

export const DATE_FORMAT_HINT = "DD-MM-YYYY";
export const DATETIME_FORMAT_HINT = "DD-MM-YYYY, HH:MM";

export function getDateFormatPattern(): string {
  return "dd-MM-yyyy";
}

export function getDateTimeFormatPattern(): string {
  return "dd-MM-yyyy, HH:mm";
}

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return "";
  try {
    const d = typeof date === "string" ? new Date(date) : date;
    if (isNaN(d.getTime())) return "";
    return format(d, "dd-MM-yyyy");
  } catch {
    return "";
  }
}

export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return "";
  try {
    const d = typeof date === "string" ? new Date(date) : date;
    if (isNaN(d.getTime())) return "";
    return format(d, "dd-MM-yyyy, HH:mm");
  } catch {
    return "";
  }
}

export function formatShortDate(date: string | Date | null | undefined): string {
  if (!date) return "";
  try {
    const d = typeof date === "string" ? new Date(date) : date;
    if (isNaN(d.getTime())) return "";
    return format(d, "dd-MM-yyyy HH:mm");
  } catch {
    return "";
  }
}

export function formatDateSmart(date: string | Date | null | undefined, todayLabel: string = "HOJE"): string {
  if (!date) return "";
  try {
    const d = typeof date === "string" ? new Date(date) : date;
    if (isNaN(d.getTime())) return "";
    if (isToday(d)) {
      return `${todayLabel} ${format(d, "HH:mm")}`;
    }
    return format(d, "dd-MM-yyyy, HH:mm");
  } catch {
    return "";
  }
}
