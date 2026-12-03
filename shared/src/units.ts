export const TINYBARS_PER_HBAR = 100_000_000n;

/** "1.5" -> 150_000_000n. Strings only: floats lose tinybars. */
export function hbarToTinybars(hbar: string): bigint {
  const match = /^(\d+)(?:\.(\d{1,8}))?$/.exec(hbar.trim());
  if (!match) throw new Error(`Not an HBAR amount (max 8 decimals): "${hbar}"`);
  const [, whole = "0", fraction = ""] = match;
  return BigInt(whole) * TINYBARS_PER_HBAR + BigInt(fraction.padEnd(8, "0"));
}

export function tinybarsToHbar(tinybars: bigint): string {
  const sign = tinybars < 0n ? "-" : "";
  const abs = tinybars < 0n ? -tinybars : tinybars;
  const fraction = (abs % TINYBARS_PER_HBAR).toString().padStart(8, "0").replace(/0+$/, "");
  return `${sign}${abs / TINYBARS_PER_HBAR}${fraction ? `.${fraction}` : ""}`;
}
