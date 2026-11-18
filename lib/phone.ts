// Indian mobile: 10 digits starting 6-9. Returned in E.164.
export function normalizeIndianMobile(raw: string): string | null {
  const digits = raw.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
  return /^[6-9]\d{9}$/.test(digits) ? `+91${digits}` : null;
}

export const maskPhone = (e164: string) =>
  e164.replace(/^\+91(\d{2})\d{5}(\d{3})$/, '+91 $1•••••$2');

// Input filter: digits only, max 10. Strips a pasted/autofilled +91 or 0 prefix.
export function toTenDigits(raw: string): string {
  let d = raw.replace(/\D/g, '');
  if (d.length > 10) d = d.replace(/^(91|0)/, '');
  return d.slice(0, 10);
}
