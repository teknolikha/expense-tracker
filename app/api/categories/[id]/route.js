import { q } from '@/lib/db';
import { handler, body, requireUser, HttpError } from '@/lib/auth';
import { text, id } from '@/lib/validate';

export const PUT = handler(async (req, ctx) => {
  await requireUser();
  const catId = id((await ctx.params).id, 'Id');
  const b = await body(req);
  const rows = await q(
    `UPDATE categories SET name=$1, icon=$2, archived=$3 WHERE id=$4 RETURNING id`,
    [text(b.name, 'Name', { max: 40 }), text(b.icon || '•', 'Icon', { max: 8 }), Boolean(b.archived), catId]);
  if (!rows.length) throw new HttpError(404, 'Category not found');
  return { ok: true };
});

export const DELETE = handler(async (req, ctx) => {
  await requireUser();
  const catId = id((await ctx.params).id, 'Id');
  const [{ n }] = await q(`SELECT COUNT(*)::int AS n FROM transactions WHERE category_id = $1`, [catId]);
  if (n > 0) throw new HttpError(409, 'This category has entries. Hide it instead.');
  await q(`DELETE FROM categories WHERE id = $1`, [catId]);
  return { ok: true };
});
