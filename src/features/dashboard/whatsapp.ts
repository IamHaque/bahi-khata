import { formatMoney } from "@/lib/format";
import { CHASE_AFTER_DAYS } from "./chase";

/**
 * R12 — the wa.me number for a stored phone, or null when it cannot be
 * trusted. Without a country code only Indian mobiles are accepted.
 */
export function whatsappNumber(phone: string | null): string | null {
  const compact = (phone ?? "").replace(/[\s\-().]/g, "");
  if (!/^\+?\d+$/.test(compact)) return null;

  const international = /^(?:\+|00)(\d+)$/.exec(compact)?.[1];
  if (international !== undefined) {
    // 910… is India's code followed by a trunk zero.
    return /^[1-9]\d{7,14}$/.test(international) && !international.startsWith("910")
      ? international
      : null;
  }
  if (/^0?[6-9]\d{9}$/.test(compact)) return `91${compact.slice(-10)}`;
  return /^91[6-9]\d{9}$/.test(compact) ? compact : null;
}

export function whatsappReminderUrl(
  number: string,
  { customer, business, balance, days }: {
    customer: string;
    business: string;
    balance: number;
    days: number | null;
  },
): string {
  const from = business ? ` from ${business}` : "";
  const lastPaid = days !== null && days >= CHASE_AFTER_DAYS
    ? ` Your last payment was ${days} days ago.`
    : "";
  const message = `Hello ${customer}, this is a reminder${from}. Your outstanding balance is ${formatMoney(balance)}.${lastPaid} Thank you.`;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
