import bcrypt from 'bcryptjs';
import { q } from '@/lib/db';
import { handler, body, createSession, HttpError } from '@/lib/auth';
import { text, pin } from '@/lib/validate';
import { DEFAULT_EXPENSE_CATEGORIES, DEFAULT_INCOME_CATEGORIES } from '@/lib/data';

// First-run setup: creates the two family members, default money sources and categories.
export const POST = handler(async (req) => {
  const b = await body(req);
  // On the live site, setup requires the SETUP_CODE so a stranger can't claim the app first.
  if (process.env.SETUP_CODE && String(b.setup_code ?? '').trim() !== process.env.SETUP_CODE)
    throw new HttpError(403, 'Wrong setup code');
  const people = (b.users || []).slice(0, 2).map((u, i) => ({
    name: text(u.name, `Name ${i + 1}`, { max: 30 }),
    pin: pin(u.pin),
  }));
  if (people.length !== 2) throw new HttpError(400, 'Enter both names and PINs');

  const [{ count }] = await q(`SELECT COUNT(*)::int AS count FROM users`);
  if (count > 0) throw new HttpError(409, 'Setup is already done');

  const ids = [];
  for (const p of people) {
    const [u] = await q(`INSERT INTO users (name, pin_hash) VALUES ($1, $2) RETURNING id`, [p.name, await bcrypt.hash(p.pin, 10)]);
    ids.push(u.id);
  }
  const acct = async (name, owner, sort) =>
    (await q(`INSERT INTO accounts (name, owner_id, sort) VALUES ($1, $2, $3) RETURNING id`, [name, owner, sort]))[0].id;
  const cash1 = await acct(`Cash on Hand (${people[0].name})`, ids[0], 1);
  const cash2 = await acct(`Cash on Hand (${people[1].name})`, ids[1], 2);
  await acct('Passbook', null, 3);
  await acct(`ATM (${people[0].name})`, ids[0], 4);
  await acct(`ATM (${people[1].name})`, ids[1], 5);
  await q(`UPDATE users SET default_account_id = $1 WHERE id = $2`, [cash1, ids[0]]);
  await q(`UPDATE users SET default_account_id = $1 WHERE id = $2`, [cash2, ids[1]]);

  let i = 0;
  for (const [name, icon] of DEFAULT_EXPENSE_CATEGORIES)
    await q(`INSERT INTO categories (name, kind, icon, sort) VALUES ($1, 'expense', $2, $3)`, [name, icon, i++]);
  for (const [name, icon] of DEFAULT_INCOME_CATEGORIES)
    await q(`INSERT INTO categories (name, kind, icon, sort) VALUES ($1, 'income', $2, $3)`, [name, icon, i++]);

  await createSession(ids[0]);
  return { ok: true };
});
