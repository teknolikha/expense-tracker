import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

const COOKIE = 'fe_session';
const secret = () => {
  const s = process.env.SESSION_SECRET;
  if (!s && process.env.NODE_ENV === 'production') throw new Error('SESSION_SECRET is not set');
  return new TextEncoder().encode(s || 'dev-only-secret-change-me');
};

export async function createSession(userId) {
  const token = await new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('90d')
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: 'lax', path: '/',
    secure: process.env.NODE_ENV === 'production', maxAge: 60 * 60 * 24 * 90,
  });
}

export async function clearSession() {
  (await cookies()).delete(COOKIE);
}

export async function getUserId() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return Number(payload.uid) || null;
  } catch { return null; }
}

export class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }

export async function requireUser() {
  const id = await getUserId();
  if (!id) throw new HttpError(401, 'Please log in');
  return id;
}

// Wrap a route handler: converts thrown errors into JSON responses.
export function handler(fn) {
  return async (req, ctx) => {
    try { return Response.json(await fn(req, ctx)); }
    catch (e) {
      const status = e.status || 500;
      if (status === 500) console.error(e);
      return Response.json({ error: status === 500 ? 'Something went wrong' : e.message }, { status });
    }
  };
}

export async function body(req) {
  try { return await req.json(); } catch { throw new HttpError(400, 'Invalid request'); }
}
