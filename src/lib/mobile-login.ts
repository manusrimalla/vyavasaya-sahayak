/** Farmers sign in with a mobile number; the auth system needs an email, so one is derived from it. */
export function normalizeMobile(input: string): string | null {
  let digits = input.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

export function mobileToLoginEmail(mobile: string): string {
  return `${mobile}@app.local`;
}
