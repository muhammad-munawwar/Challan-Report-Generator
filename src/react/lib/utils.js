import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/**
 * Formats a customer name with its unit if present.
 * e.g. Customer: "Selimpex  International", Unit: "01" -> "Selimpex  International (Unit 01)"
 * e.g. Customer: "Selimpex  International", Unit: "Unit 01" -> "Selimpex  International (Unit 01)"
 */
export function formatCustomerWithUnit(customerName, unit) {
  if (!customerName) return '';
  const trimmedCust = String(customerName).trim();
  if (!unit || !String(unit).trim()) return trimmedCust;

  const trimmedUnit = String(unit).trim();
  // If customer name already includes the unit text, don't duplicate
  const escaped = trimmedUnit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const alreadyHasUnit = new RegExp(`\\b${escaped}\\b`, 'i').test(trimmedCust);
  if (alreadyHasUnit) return trimmedCust;

  const unitLabel = /^unit\b/i.test(trimmedUnit) ? trimmedUnit : `Unit ${trimmedUnit}`;
  return `${trimmedCust} (${unitLabel})`;
}
