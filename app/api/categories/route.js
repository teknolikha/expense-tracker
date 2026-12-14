import { q } from '@/lib/db';
import { handler, body, requireUser, HttpError } from '@/lib/auth';
import { text } from '@/lib/validate';

export const POST = handler(async (req) => {
  await requireUser();
  const b = await body(req);
  if (!['expense', 'income'].includes(b.kind)) throw new HttpError(400, 'Invalid type');
  const [row] = await q(
    `INSERT INTO categories (name, kind, icon, sort)
     VALUES ($1, $2, $3, (SELECT COALESCE(MAX(sort), 0) + 1 FROM categories)) RETURNING id`,
    [text(b.name, 'Name', { max: 40 }), b.kind, text(b.icon || '•', 'Icon', { max: 8 })]);
  return { id: row.id };
});
