/**
 * נרמול מספר טלפון ישראלי לתצוגה: +972/972 → 0
 */
export function formatPhone(phone: string): string {
    return phone.replace(/^\+?972/, '0');
}
