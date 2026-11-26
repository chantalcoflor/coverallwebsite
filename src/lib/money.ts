/**
 * Money helpers. All amounts in the app are integer CENTAVOS (₱1.00 = 100).
 */

const phpFormatter = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const phpWholeFormatter = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/** 98000 → "₱980.00" */
export function formatPHP(centavos: number): string {
  assertCentavos(centavos);
  return phpFormatter.format(centavos / 100);
}

/** 98000 → "₱980"; keeps decimals when the amount has centavos (e.g. "₱6.50"). */
export function formatPHPCompact(centavos: number): string {
  assertCentavos(centavos);
  return centavos % 100 === 0
    ? phpWholeFormatter.format(centavos / 100)
    : phpFormatter.format(centavos / 100);
}

/** 980 → 98000. Accepts up to 2 decimal places; rounds half away from zero. */
export function pesosToCentavos(pesos: number): number {
  if (!Number.isFinite(pesos)) throw new RangeError(`Invalid peso amount: ${pesos}`);
  return Math.sign(pesos) * Math.round(Math.abs(pesos) * 100);
}

export function assertCentavos(value: number): void {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`Money must be an integer number of centavos, got ${value}`);
  }
}
