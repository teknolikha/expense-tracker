'use client';
import { useEffect } from 'react';

export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Network error');
    err.status = res.status;
    throw err;
  }
  return data;
}

const peso = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });
export const money = (n) => peso.format(Number(n) || 0);

export const today = () => new Date().toLocaleDateString('en-CA');
export const thisMonth = () => today().slice(0, 7);

export function shiftMonth(m, delta) {
  const [y, mo] = m.split('-').map(Number);
  const d = new Date(y, mo - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
export const monthLabel = (m, short = false) =>
  new Date(`${m}-01T00:00:00`).toLocaleDateString('en-PH', { month: short ? 'short' : 'long', year: 'numeric' });

export function dayLabel(d) {
  if (d === today()) return 'Today';
  const y = new Date(); y.setDate(y.getDate() - 1);
  if (d === y.toLocaleDateString('en-CA')) return 'Yesterday';
  return new Date(`${d}T00:00:00`).toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

export function MonthPicker({ month, onChange }) {
  return (
    <div className="month-picker">
      <button className="icon-btn" aria-label="Previous month" onClick={() => onChange(shiftMonth(month, -1))}>‹</button>
      <span>{monthLabel(month)}</span>
      <button className="icon-btn" aria-label="Next month" disabled={month >= thisMonth()} onClick={() => onChange(shiftMonth(month, 1))}>›</button>
    </div>
  );
}

export function Sheet({ title, onClose, children, footer }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose]);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="icon-btn" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        <div className="sheet-body">{children}</div>
        {footer && <div className="sheet-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Field({ label, children, hint }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

export function Segmented({ value, options, onChange }) {
  return (
    <div className="segmented" role="tablist">
      {options.map(([v, label]) => (
        <button key={v} role="tab" aria-selected={value === v} className={value === v ? `on ${v}` : ''} onClick={() => onChange(v)}>
          {label}
        </button>
      ))}
    </div>
  );
}

export function Empty({ icon = '🗒️', children }) {
  return <div className="empty"><div className="empty-icon">{icon}</div><p>{children}</p></div>;
}

export function TxRow({ t, onClick }) {
  const sign = t.kind === 'expense' ? '−' : t.kind === 'income' ? '+' : '';
  const title = t.kind === 'transfer' ? 'Transfer' : t.category_name;
  const sub = t.kind === 'transfer' ? `${t.account_name} → ${t.to_account_name}` : t.account_name;
  return (
    <button className="tx-row" onClick={onClick}>
      <span className={`tx-icon ${t.kind}`}>{t.kind === 'transfer' ? '⇄' : t.category_icon}</span>
      <span className="tx-main">
        <span className="tx-title">{title}{t.note ? <em> · {t.note}</em> : null}</span>
        <span className="tx-sub">{sub} · {t.user_name}</span>
      </span>
      <span className={`tx-amt ${t.kind}`}>{sign}{money(t.amount)}</span>
    </button>
  );
}
