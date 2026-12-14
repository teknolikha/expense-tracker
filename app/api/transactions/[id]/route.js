import { q } from '@/lib/db';
import { handler, body, requireUser, HttpError } from '@/lib/auth';
import { parseTx } from '@/lib/tx';
import { id } from '@/lib/validate';

export const PUT = handler(async (req, ctx) => {
  await requireUser();
  const txId = id((await ctx.params).id, 'Id');
  const t = await parseTx(await body(req));
  const rows = await q(
    `UPDATE transactions SET kind=$1, amount=$2, account_id=$3, to_account_id=$4, category_id=$5, note=$6, date=$7
     WHERE id=$8 RETURNING id`,
    [t.kind, t.amount, t.account_id, t.to_account_id, t.category_id, t.note, t.date, txId]);
  if (!rows.length) throw new HttpError(404, 'Entry not found');
  return { ok: true };
});

export const DELETE = handler(async (req, ctx) => {
  await requireUser();
  const txId = id((await ctx.params).id, 'Id');
  const rows = await q(`DELETE FROM transactions WHERE id = $1 RETURNING id`, [txId]);
  if (!rows.length) throw new HttpError(404, 'Entry not found');
  return { ok: true };
});
