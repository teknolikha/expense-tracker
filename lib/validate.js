import { HttpError } from './auth';

export function text(v, field, { max = 60, required = true } = {}) {
  const s = String(v ?? '').trim();
  if (required && !s) throw new HttpError(400, `${field} is required`);
  if (s.length > max) throw new HttpError(400, `${field} is too long`);
  return s;
}
export function money(v, field = 'Amount', { allowZero = false, allowNegative = false } = {}) {
  const n = Math.round(Number(v) * 100) / 100;
  if (!Number.isFinite(n)) throw new HttpError(400, `${field} must be a number`);
  if (!allowNegative && n < 0) throw new HttpError(400, `${field} cannot be negative`);
  if (!allowZero && n === 0) throw new HttpError(400, `${field} must be more than zero`);
  if (Math.abs(n) > 999999999999) throw new HttpError(400, `${field} is too large`);
  return n;
}
export function pin(v) {
  const s = String(v ?? '');
  if (!/^\d{4,6}$/.test(s)) throw new HttpError(400, 'PIN must be 4 to 6 digits');
  return s;
}
export function date(v) {
  const s = String(v ?? '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || isNaN(Date.parse(s))) throw new HttpError(400, 'Invalid date');
  return s;
}
export function id(v, field) {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(400, `${field} is required`);
  return n;
}
export const optId = (v, field) => (v === null || v === undefined || v === '' ? null : id(v, field));
