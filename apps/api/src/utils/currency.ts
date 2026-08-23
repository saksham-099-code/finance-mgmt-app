import Decimal from 'decimal.js';

// Wraps any DB Decimal / string / number into a safe Decimal.js instance
export function toDecimal(value: unknown): Decimal {
  if (value === null || value === undefined) return new Decimal(0);
  return new Decimal(value.toString());
}

export function sumDecimals(values: unknown[]): Decimal {
  return values.reduce((acc: Decimal, v) => acc.plus(toDecimal(v)), new Decimal(0));
}
