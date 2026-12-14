import { q } from '@/lib/db';
import { handler, body, requireUser } from '@/lib/auth';
import { parseTx, TX_SELECT } from '@/lib/tx';

export const dynamic = 'force-dynamic';

export const GET = handler(async (req) => {
  await requireUser();
  const p = new URL(req.url).searchParams;
  const where = [];
  const args = [];
  const arg = (v) => { args.push(v); return `$${args.length}`; };

  if (/^\d{4}-\d{2}$/.test(p.get('month') || '')) where.push(`to_char(t.date, 'YYYY-MM') = ${arg(p.get('month'))}`);
  const account = Number(p.get('account'));
  if (account) { const a = arg(account); where.push(`(t.account_id = ${a} OR t.to_account_id = ${a})`); }
  if (Number(p.get('category'))) where.push(`t.category_id = ${arg(Number(p.get('category')))}`);
  if (Number(p.get('user'))) where.push(`t.user_id = ${arg(Number(p.get('user')))}`);
  if (['expense', 'income', 'transfer'].includes(p.get('kind'))) where.push(`t.kind = ${arg(p.get('kind'))}`);
  if (p.get('search')) where.push(`t.note ILIKE ${arg(`%${p.get('search').slice(0, 50)}%`)}`);
  const limit = Math.min(Number(p.get('limit')) || 500, 1000);

  const rows = await q(
    `${TX_SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
     ORDER BY t.date DESC, t.id DESC LIMIT ${limit}`, args);
  return { transactions: rows };
});

export const POST = handler(async (req) => {
  const uid = await requireUser();
  const t = await parseTx(await body(req));
  const [row] = await q(
    `INSERT INTO transactions (kind, amount, account_id, to_account_id, category_id, note, date, user_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
    [t.kind, t.amount, t.account_id, t.to_account_id, t.category_id, t.note, t.date, uid]);
  return { id: row.id };
});
