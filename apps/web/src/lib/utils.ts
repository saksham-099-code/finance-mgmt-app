import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Tailwind class merger (standard shadcn/ui utility)
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Indian Currency Formatter
export function formatINR(amount: number | string): string {
  const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0, // Removes the .00 for cleaner dashboard display
  }).format(Number.isFinite(numericAmount) ? numericAmount : 0);
}
