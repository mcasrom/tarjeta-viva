export function whatsappDigits(phone) {
  let digits = String(phone || '').replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (/^[679]\d{8}$/.test(digits)) return `34${digits}`;
  if (/^34\d{9}$/.test(digits)) return digits;
  return digits;
}
