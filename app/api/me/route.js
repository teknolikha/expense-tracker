import bcrypt from 'bcryptjs';
import { q } from '@/lib/db';
import { handler, body, requireUser, HttpError } from '@/lib/auth';
import { text, pin, optId } from '@/lib/validate';

// Update your own name, default money source, or PIN.
export const PUT = handler(async (req) => {
  const uid = await requireUser();
  const b = await body(req);
  if (b.new_pin !== undefined) {
    const [u] = await q(`SELECT pin_hash FROM users WHERE id = $1`, [uid]);
    if (!(await bcrypt.compare(String(b.current_pin ?? ''), u.pin_hash))) throw new HttpError(400, 'Current PIN is wrong');
    await q(`UPDATE users SET pin_hash = $1 WHERE id = $2`, [await bcrypt.hash(pin(b.new_pin), 10), uid]);
  }
  if (b.name !== undefined) await q(`UPDATE users SET name = $1 WHERE id = $2`, [text(b.name, 'Name', { max: 30 }), uid]);
  if (b.default_account_id !== undefined) {
    const acc = optId(b.default_account_id, 'Account');
    if (acc && !(await q(`SELECT 1 FROM accounts WHERE id = $1 AND NOT archived`, [acc])).length)
      throw new HttpError(400, 'Account not found');
    await q(`UPDATE users SET default_account_id = $1 WHERE id = $2`, [acc, uid]);
  }
  return { ok: true };
});
