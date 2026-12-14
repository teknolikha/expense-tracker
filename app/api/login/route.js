import bcrypt from 'bcryptjs';
import { q } from '@/lib/db';
import { handler, body, createSession, HttpError } from '@/lib/auth';
import { id } from '@/lib/validate';

const MAX_TRIES = 5;
const LOCK_MINUTES = 5;

export const POST = handler(async (req) => {
  const b = await body(req);
  const userId = id(b.userId, 'User');
  const p = String(b.pin ?? '');
  const [u] = await q(`SELECT id, pin_hash, failed_attempts, locked_until FROM users WHERE id = $1`, [userId]);
  if (!u) throw new HttpError(404, 'User not found');
  if (u.locked_until && new Date(u.locked_until) > new Date())
    throw new HttpError(429, `Too many wrong PINs. Try again in ${LOCK_MINUTES} minutes.`);

  if (!/^\d{4,6}$/.test(p) || !(await bcrypt.compare(p, u.pin_hash))) {
    const tries = u.failed_attempts + 1;
    if (tries >= MAX_TRIES) {
      await q(`UPDATE users SET failed_attempts = 0, locked_until = now() + interval '${LOCK_MINUTES} minutes' WHERE id = $1`, [u.id]);
      throw new HttpError(429, `Too many wrong PINs. Try again in ${LOCK_MINUTES} minutes.`);
    }
    await q(`UPDATE users SET failed_attempts = $1 WHERE id = $2`, [tries, u.id]);
    throw new HttpError(401, `Wrong PIN (${MAX_TRIES - tries} tries left)`);
  }
  await q(`UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = $1`, [u.id]);
  await createSession(u.id);
  return { ok: true };
});
