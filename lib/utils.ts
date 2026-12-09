import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatXaf(amount: number): string {
  return new Intl.NumberFormat("en-CM", {
    style: "currency",
    currency: "XAF",
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Normalizes Cameroon mobile numbers to international format without leading '+'.
 * Examples:
 * - "677123456" -> "237677123456"
 * - "+237 677 12 34 56" -> "237677123456"
 * - "237677123456" -> "237677123456"
 * Returns null if the input is not a valid 9-digit Cameroon mobile number starting with 6.
 */
export function normalizeCameroonPhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  if (/^6\d{8}$/.test(digits)) {
    return `237${digits}`;
  }
  if (/^2376\d{8}$/.test(digits)) {
    return digits;
  }
  return null;
}
