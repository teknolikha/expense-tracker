import { q } from '@/lib/db';
import { handler, body, requireUser, HttpError } from '@/lib/auth';
import { text, money, optId, id } from '@/lib/validate';

export const PUT = handler(async (req, ctx) => {
  await requireUser();
  const accId = id((await ctx.params).id, 'Id');
  const b = await body(req);
  const rows = await q(
    `UPDATE accounts SET name=$1, owner_id=$2, opening_balance=$3, archived=$4 WHERE id=$5 RETURNING id`,
    [text(b.name, 'Name'), optId(b.owner_id, 'Owner'),
     money(b.opening_balance ?? 0, 'Starting balance', { allowZero: true, allowNegative: true }),
     Boolean(b.archived), accId]);
  if (!rows.length) throw new HttpError(404, 'Account not found');
  if (b.archived) await q(`UPDATE users SET default_account_id = NULL WHERE default_account_id = $1`, [accId]);
  return { ok: true };
});

// Only accounts with no entries can be deleted; others should be hidden (archived).
export const DELETE = handler(async (req, ctx) => {
  await requireUser();
  const accId = id((await ctx.params).id, 'Id');
  const [{ n }] = await q(
    `SELECT COUNT(*)::int AS n FROM transactions WHERE account_id = $1 OR to_account_id = $1`, [accId]);
  if (n > 0) throw new HttpError(409, 'This account has entries. Hide it instead.');
  await q(`UPDATE users SET default_account_id = NULL WHERE default_account_id = $1`, [accId]);
  await q(`DELETE FROM accounts WHERE id = $1`, [accId]);
  return { ok: true };
});
