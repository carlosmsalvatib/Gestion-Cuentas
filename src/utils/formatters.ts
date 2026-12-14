import { CurrencyCode, CurrencyRate, Invoice } from '../types';

/**
 * Format monetary amount according to currency code and locale conventions
 */
export function formatMoney(amount: number, currency: CurrencyCode = 'USD'): string {
  const isZeroDecimal = currency === 'COP';
  
  try {
    const localeMap: Record<CurrencyCode, string> = {
      USD: 'en-US',
      EUR: 'es-ES',
      MXN: 'es-MX',
      COP: 'es-CO',
      VES: 'es-VE',
    };
    const formatter = new Intl.NumberFormat(localeMap[currency] || 'es-ES', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: isZeroDecimal ? 0 : 2,
      maximumFractionDigits: isZeroDecimal ? 0 : 2,
    });
    return formatter.format(amount);
  } catch {
    const symbolMap: Record<CurrencyCode, string> = {
      USD: '$',
      EUR: '€',
      MXN: 'MX$',
      COP: 'COL$',
      VES: 'Bs.',
    };
    const formattedNum = isZeroDecimal 
      ? Math.round(amount).toLocaleString('es-ES')
      : amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return `${symbolMap[currency] || '$'} ${formattedNum}`;
  }
}

/**
 * Convert any amount from one currency to another using current exchange rates table
 */
export function convertCurrency(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode,
  rates: CurrencyRate[]
): number {
  if (from === to || amount === 0) return amount;

  const fromRate = rates.find((r) => r.code === from)?.rateToBase || 1.0;
  const toRate = rates.find((r) => r.code === to)?.rateToBase || 1.0;

  // Convert to Base (USD) first: amount / fromRate
  const amountInBase = amount / fromRate;
  // Convert from Base to Target: amountInBase * toRate
  return amountInBase * toRate;
}

/**
 * Format standard YYYY-MM-DD to localized readable format
 */
export function formatDate(dateString: string): string {
  if (!dateString) return '-';
  try {
    const [year, month, day] = dateString.split('-').map(Number);
    if (!year || !month || !day) return dateString;
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return dateString;
  }
}

/**
 * Calculate days difference between a due date and today (or given reference date)
 */
export function getDaysDifference(dueDateString: string, referenceDateString?: string): number {
  const refDate = referenceDateString ? new Date(referenceDateString) : new Date();
  const [year, month, day] = dueDateString.split('-').map(Number);
  const dueDate = new Date(year, month - 1, day);
  
  const diffTime = refDate.getTime() - dueDate.getTime();
  return Math.floor(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Categorize accounts receivable into aging buckets
 */
export type AgingBucket = 'current' | '1-30' | '31-60' | '61-90' | '90+';

export function getAgingBucket(dueDateString: string): { bucket: AgingBucket; label: string; daysOverdue: number } {
  const days = getDaysDifference(dueDateString);

  if (days <= 0) {
    return { bucket: 'current', label: 'Al corriente (Por vencer)', daysOverdue: 0 };
  } else if (days <= 30) {
    return { bucket: '1-30', label: '1 - 30 días', daysOverdue: days };
  } else if (days <= 60) {
    return { bucket: '31-60', label: '31 - 60 días', daysOverdue: days };
  } else if (days <= 90) {
    return { bucket: '61-90', label: '61 - 90 días', daysOverdue: days };
  } else {
    return { bucket: '90+', label: 'Más de 90 días', daysOverdue: days };
  }
}

/**
 * Calculate DSO (Days Sales Outstanding) = (Total AR / Total Credit Sales) * Period Days
 */
export function calculateDSO(
  invoices: Invoice[],
  rates: CurrencyRate[],
  baseCurrency: CurrencyCode = 'USD',
  periodDays: number = 90
): number {
  const totalReceivables = invoices
    .filter((inv) => inv.status !== 'cancelled' && inv.balanceDue > 0)
    .reduce((sum, inv) => sum + convertCurrency(inv.balanceDue, inv.currency, baseCurrency, rates), 0);

  const totalBilled = invoices
    .filter((inv) => inv.status !== 'cancelled')
    .reduce((sum, inv) => sum + convertCurrency(inv.total, inv.currency, baseCurrency, rates), 0);

  if (totalBilled === 0) return 0;
  return Math.round((totalReceivables / totalBilled) * periodDays);
}
