import { q, num, monthPH } from '@/lib/db';
import { getUserId, handler } from '@/lib/auth';
import { accountsWithBalance, categories } from '@/lib/data';

export const dynamic = 'force-dynamic';

export const GET = handler(async () => {
  const users = await q(`SELECT id, name, default_account_id FROM users ORDER BY id`);
  if (!users.length) return { setupNeeded: true, users: [] };
  const uid = await getUserId();
  const me = users.find((u) => u.id === uid);
  if (!me) return { setupNeeded: false, users: users.map(({ id, name }) => ({ id, name })), me: null };

  const month = monthPH();
  const [accounts, cats, [sum]] = await Promise.all([
    accountsWithBalance(),
    categories(),
    q(`SELECT
         COALESCE(SUM(amount) FILTER (WHERE kind = 'expense'), 0) AS expense,
         COALESCE(SUM(amount) FILTER (WHERE kind = 'income'), 0) AS income
       FROM transactions WHERE to_char(date, 'YYYY-MM') = $1`, [month]),
  ]);
  return {
    setupNeeded: false,
    users: users.map(({ id, name }) => ({ id, name })),
    me,
    accounts,
    categories: cats,
    month: { month, expense: num(sum.expense), income: num(sum.income) },
  };
});
