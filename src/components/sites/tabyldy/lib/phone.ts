/** Returns the number as "+7 701 123 45 67" (or +<digits> for other countries), null if it is not a phone. */
export function normalizePhone(input: string): string | null {
  const international = input.trim().startsWith("+");
  const digits = input.replace(/\D/g, "");
  let local = "";
  if (digits.length === 10 && digits[0] === "7") local = `7${digits}`;
  else if (digits.length === 11 && (digits[0] === "7" || (digits[0] === "8" && !international))) {
    local = `7${digits.slice(1)}`;
  }
  if (local) {
    return `+7 ${local.slice(1, 4)} ${local.slice(4, 7)} ${local.slice(7, 9)} ${local.slice(9)}`;
  }
  const foreign =
    international && digits.length >= 10 && digits.length <= 15 && digits[0] !== "0" && digits[0] !== "7";
  return foreign ? `+${digits}` : null;
}
