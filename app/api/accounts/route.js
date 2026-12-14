import { q } from '@/lib/db';
import { handler, body, requireUser } from '@/lib/auth';
import { text, money, optId } from '@/lib/validate';

export const POST = handler(async (req) => {
  await requireUser();
  const b = await body(req);
  const [row] = await q(
    `INSERT INTO accounts (name, owner_id, opening_balance, sort)
     VALUES ($1, $2, $3, (SELECT COALESCE(MAX(sort), 0) + 1 FROM accounts)) RETURNING id`,
    [text(b.name, 'Name'), optId(b.owner_id, 'Owner'), money(b.opening_balance ?? 0, 'Starting balance', { allowZero: true, allowNegative: true })]);
  return { id: row.id };
});
