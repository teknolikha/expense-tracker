import { q, num, monthPH } from '@/lib/db';
import { handler, requireUser, HttpError } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export const GET = handler(async (req) => {
  await requireUser();
  const month = new URL(req.url).searchParams.get('month') || monthPH();
  if (!/^\d{4}-\d{2}$/.test(month)) throw new HttpError(400, 'Invalid month');

  const [byCategory, byUser, byAccount, trend] = await Promise.all([
    q(`SELECT c.id, c.name, c.icon, SUM(t.amount) AS total, COUNT(*)::int AS count
       FROM transactions t JOIN categories c ON c.id = t.category_id
       WHERE t.kind = 'expense' AND to_char(t.date, 'YYYY-MM') = $1
       GROUP BY c.id ORDER BY total DESC`, [month]),
    q(`SELECT u.id, u.name,
         COALESCE(SUM(t.amount) FILTER (WHERE t.kind = 'expense'), 0) AS expense,
         COALESCE(SUM(t.amount) FILTER (WHERE t.kind = 'income'), 0) AS income
       FROM users u LEFT JOIN transactions t ON t.user_id = u.id AND to_char(t.date, 'YYYY-MM') = $1
       GROUP BY u.id ORDER BY u.id`, [month]),
    q(`SELECT a.id, a.name, SUM(t.amount) AS total
       FROM transactions t JOIN accounts a ON a.id = t.account_id
       WHERE t.kind = 'expense' AND to_char(t.date, 'YYYY-MM') = $1
       GROUP BY a.id ORDER BY total DESC`, [month]),
    q(`SELECT to_char(date, 'YYYY-MM') AS month,
         COALESCE(SUM(amount) FILTER (WHERE kind = 'expense'), 0) AS expense,
         COALESCE(SUM(amount) FILTER (WHERE kind = 'income'), 0) AS income
       FROM transactions
       WHERE date >= (to_date($1, 'YYYY-MM') - interval '5 months') AND date < (to_date($1, 'YYYY-MM') + interval '1 month')
       GROUP BY 1 ORDER BY 1`, [month]),
  ]);

  return {
    month,
    byCategory: byCategory.map((r) => ({ ...r, total: num(r.total) })),
    byUser: byUser.map((r) => ({ ...r, expense: num(r.expense), income: num(r.income) })),
    byAccount: byAccount.map((r) => ({ ...r, total: num(r.total) })),
    trend: trend.map((r) => ({ ...r, expense: num(r.expense), income: num(r.income) })),
  };
});
