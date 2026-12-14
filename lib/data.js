import { q, num } from './db';

export async function accountsWithBalance() {
  const rows = await q(`
    SELECT a.id, a.name, a.owner_id, a.opening_balance, a.archived, a.sort,
      a.opening_balance
      + COALESCE((SELECT SUM(CASE WHEN t.kind = 'income' THEN t.amount ELSE -t.amount END)
                  FROM transactions t WHERE t.account_id = a.id), 0)
      + COALESCE((SELECT SUM(t.amount) FROM transactions t
                  WHERE t.to_account_id = a.id AND t.kind = 'transfer'), 0) AS balance
    FROM accounts a ORDER BY a.archived, a.sort, a.id`);
  return rows.map((r) => ({ ...r, opening_balance: num(r.opening_balance), balance: num(r.balance) }));
}

export async function categories() {
  return q(`SELECT id, name, kind, icon, archived FROM categories ORDER BY archived, kind, sort, name`);
}

export const DEFAULT_EXPENSE_CATEGORIES = [
  ['Food & Groceries', '🛒'], ['Dining Out', '🍜'], ['Transportation', '🚌'], ['Fuel', '⛽'],
  ['Electricity', '💡'], ['Water', '🚰'], ['Internet & Load', '📶'], ['Rent / Housing', '🏠'],
  ['Household', '🧺'], ['Health & Medicine', '💊'], ['Education', '📚'], ['Kids', '🧸'],
  ['Clothing', '👕'], ['Personal Care', '🧴'], ['Entertainment', '🎬'], ['Gifts & Donations', '🎁'],
  ['Bills & Fees', '🧾'], ['Others', '📦'],
];
export const DEFAULT_INCOME_CATEGORIES = [
  ['Salary', '💼'], ['Business', '🏪'], ['Allowance', '💵'], ['Gift', '🎁'], ['Interest', '🏦'], ['Others', '📦'],
];
