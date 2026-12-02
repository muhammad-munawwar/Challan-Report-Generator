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

/**
 * Checks if a unit code (e.g. "SI", "SS", "NC") is already owned by another customer.
 * Returns the name of the conflicting customer, or null if unique.
 */
export function findUnitOwner(unitToCheck, currentCustomer, customerProfiles = {}) {
  if (!unitToCheck || !String(unitToCheck).trim()) return null;
  const clean = String(unitToCheck).trim().toUpperCase();
  const currentClean = String(currentCustomer || '').trim().toLowerCase();

  for (const [custName, prof] of Object.entries(customerProfiles || {})) {
    if (custName.trim().toLowerCase() !== currentClean) {
      const existing = String(prof?.unit || prof?.invoiceUnit || '').trim().toUpperCase();
      if (existing && existing === clean) {
        return custName;
      }
    }
  }
  return null;
}

/**
 * Suggests a default unit code from customer name initials.
 * e.g. "Selimpex International" -> "SI"
 * e.g. "SS Industries" -> "SS"
 * e.g. "Noor Corporation" -> "NC"
 */
export function suggestUnitFromCustomerName(name) {
  if (!name || !String(name).trim()) return '';
  const clean = String(name).trim().replace(/[^a-zA-Z0-9\s]/g, ' ');
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  } else if (words.length === 1) {
    return words[0].substring(0, 2).toUpperCase();
  }
  return '';
}

/**
 * Calculates the next sequential invoice number globally across ALL companies.
 * Starts strictly at 1151, and uses the selected company's unit prefix: INV-{UNIT}-{NUMBER}.
 */
export function getNextInvoiceNoForCustomer(customerName, customerProfiles = {}, savedBills = []) {
  const START_NUM = 1200;
  const trimmedCust = customerName ? String(customerName).trim() : '';
  const prof = trimmedCust ? (customerProfiles[trimmedCust] || {}) : {};
  const unit = String(prof.unit || prof.invoiceUnit || '').trim().toUpperCase();
  const prefix = unit ? `INV-${unit}-` : 'INV-';

  let maxNum = 0;
  (savedBills || []).forEach(b => {
    const inv = String(b.invoiceNo || '').trim();
    const match = inv.match(/(\d+)$/);
    if (match) {
      const num = parseInt(match[1], 10);
      if (!isNaN(num) && num > maxNum) {
        maxNum = num;
      }
    }
  });

  const nextNum = maxNum >= START_NUM ? maxNum + 1 : START_NUM;
  return `${prefix}${nextNum}`;
}

/**
 * Checks if an invoice number (or its trailing numeric sequence) already exists globally
 * in saved bills for a different bill ID (e.g. INV-SI-1200 vs INV-NC-1200).
 */
export function checkDuplicateInvoiceNo(invoiceNo, billId, savedBills = []) {
  if (!invoiceNo || !String(invoiceNo).trim()) return null;
  const clean = String(invoiceNo).trim().toUpperCase();
  const numMatch = clean.match(/(\d+)$/);
  const targetNum = numMatch ? parseInt(numMatch[1], 10) : null;

  return (savedBills || []).find(b => {
    if (billId && b.id === billId) return false;
    const bInv = String(b.invoiceNo || '').trim().toUpperCase();
    if (bInv === clean) return true;
    if (targetNum !== null) {
      const bMatch = bInv.match(/(\d+)$/);
      if (bMatch && parseInt(bMatch[1], 10) === targetNum) return true;
    }
    return false;
  }) || null;
}
