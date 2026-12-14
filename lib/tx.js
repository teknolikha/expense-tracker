import { q } from './db';
import { HttpError } from './auth';
import { text, money, date, id, optId } from './validate';

// Validate a transaction payload against the database.
export async function parseTx(b) {
  const kind = ['expense', 'income', 'transfer'].includes(b.kind) ? b.kind : null;
  if (!kind) throw new HttpError(400, 'Invalid type');
  const t = {
    kind,
    amount: money(b.amount),
    account_id: id(b.account_id, kind === 'transfer' ? 'From account' : 'Money source'),
    to_account_id: kind === 'transfer' ? id(b.to_account_id, 'To account') : null,
    category_id: kind === 'transfer' ? null : optId(b.category_id, 'Category'),
    note: text(b.note, 'Note', { max: 200, required: false }),
    date: date(b.date),
  };
  if (kind !== 'transfer' && !t.category_id) throw new HttpError(400, 'Category is required');
  if (t.to_account_id && t.to_account_id === t.account_id) throw new HttpError(400, 'Choose two different accounts');

  const ids = [t.account_id, t.to_account_id].filter(Boolean);
  const found = await q(`SELECT id FROM accounts WHERE id = ANY($1::int[])`, [ids]);
  if (found.length !== ids.length) throw new HttpError(400, 'Account not found');
  if (t.category_id) {
    const [c] = await q(`SELECT kind FROM categories WHERE id = $1`, [t.category_id]);
    if (!c || c.kind !== kind) throw new HttpError(400, 'Category not found');
  }
  return t;
}

export const TX_SELECT = `
  SELECT t.id, t.kind, t.amount::float AS amount, t.account_id, t.to_account_id, t.category_id,
         t.note, to_char(t.date, 'YYYY-MM-DD') AS date, t.user_id, t.created_at,
         a.name AS account_name, ta.name AS to_account_name,
         c.name AS category_name, c.icon AS category_icon, u.name AS user_name
  FROM transactions t
  JOIN accounts a ON a.id = t.account_id
  LEFT JOIN accounts ta ON ta.id = t.to_account_id
  LEFT JOIN categories c ON c.id = t.category_id
  JOIN users u ON u.id = t.user_id`;
