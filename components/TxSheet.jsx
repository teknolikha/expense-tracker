'use client';
import { useMemo, useState } from 'react';
import { api, money, today, Sheet, Field, Segmented } from './ui';

// Add or edit an expense / income / transfer.
export default function TxSheet({ state, tx, onClose, onSaved }) {
  const editing = Boolean(tx?.id);
  const active = state.accounts.filter((a) => !a.archived || a.id === tx?.account_id || a.id === tx?.to_account_id);

  const defaultAccount = useMemo(() => {
    const ok = (id) => active.some((a) => a.id === id && !a.archived);
    if (ok(state.me.default_account_id)) return state.me.default_account_id;
    const mine = active.find((a) => a.owner_id === state.me.id && /cash/i.test(a.name) && !a.archived);
    return (mine || active.find((a) => !a.archived))?.id || '';
  }, [active, state.me]);

  const [kind, setKind] = useState(tx?.kind || 'expense');
  const [amount, setAmount] = useState(tx?.amount ? String(tx.amount) : '');
  const [categoryId, setCategoryId] = useState(tx?.category_id || '');
  const [accountId, setAccountId] = useState(tx?.account_id || defaultAccount);
  const [toAccountId, setToAccountId] = useState(tx?.to_account_id || '');
  const [date, setDate] = useState(tx?.date || today());
  const [note, setNote] = useState(tx?.note || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const cats = state.categories.filter((c) => c.kind === kind && (!c.archived || c.id === tx?.category_id));
  const fromAcct = state.accounts.find((a) => a.id === Number(accountId));

  function changeKind(k) {
    setKind(k); setError('');
    if (k !== kind) setCategoryId('');
  }

  async function save() {
    setBusy(true); setError('');
    const body = { kind, amount, account_id: accountId, to_account_id: toAccountId, category_id: categoryId, date, note };
    try {
      if (editing) await api(`/api/transactions/${tx.id}`, { method: 'PUT', body });
      else await api('/api/transactions', { method: 'POST', body });
      await onSaved();
    } catch (e) { setError(e.message); setBusy(false); }
  }

  async function remove() {
    setBusy(true);
    try { await api(`/api/transactions/${tx.id}`, { method: 'DELETE' }); await onSaved(); }
    catch (e) { setError(e.message); setBusy(false); }
  }

  const acctOptions = active.filter((a) => !a.archived || a.id === Number(accountId) || a.id === Number(toAccountId));

  return (
    <Sheet
      title={editing ? 'Edit entry' : 'New entry'}
      onClose={onClose}
      footer={
        <>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="row gap">
            {editing && (confirmDelete
              ? <button className="btn danger" disabled={busy} onClick={remove}>Yes, delete</button>
              : <button className="btn ghost-danger" disabled={busy} onClick={() => setConfirmDelete(true)}>Delete</button>)}
            <button className={`btn primary grow ${kind}`} disabled={busy} onClick={save}>{busy ? 'Saving…' : editing ? 'Save changes' : `Save ${kind}`}</button>
          </div>
        </>
      }
    >
      <Segmented value={kind} onChange={changeKind} options={[['expense', 'Expense'], ['income', 'Income'], ['transfer', 'Transfer']]} />

      <div className={`amount-box ${kind}`}>
        <span>₱</span>
        <input aria-label="Amount" inputMode="decimal" placeholder="0.00" autoFocus={!editing} value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1'))} />
      </div>

      {kind === 'transfer' ? (
        <>
          <Field label="From" hint={fromAcct ? `Balance: ${money(fromAcct.balance)}` : null}>
            <select className="input" value={accountId} onChange={(e) => setAccountId(Number(e.target.value))}>
              {acctOptions.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </Field>
          <Field label="To">
            <select className="input" value={toAccountId} onChange={(e) => setToAccountId(Number(e.target.value))}>
              <option value="">Choose account…</option>
              {acctOptions.filter((a) => a.id !== Number(accountId)).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </Field>
          <p className="muted small">Example: ATM withdrawal → From “ATM”, To “Cash on Hand”.</p>
        </>
      ) : (
        <>
          <Field label={kind === 'expense' ? 'Paid from' : 'Received into'} hint={fromAcct ? `Balance: ${money(fromAcct.balance)}` : null}>
            <select className="input" value={accountId} onChange={(e) => setAccountId(Number(e.target.value))}>
              {acctOptions.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </Field>
          <div className="field">
            <span className="field-label">Category</span>
            <div className="cat-grid">
              {cats.map((c) => (
                <button key={c.id} type="button" className={`cat ${Number(categoryId) === c.id ? 'on' : ''}`} onClick={() => setCategoryId(c.id)}>
                  <span>{c.icon}</span>{c.name}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      <div className="row gap">
        <Field label="Date"><input className="input" type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} /></Field>
      </div>
      <Field label="Note (optional)">
        <input className="input" value={note} maxLength={200} placeholder="e.g. SM groceries" onChange={(e) => setNote(e.target.value)} />
      </Field>
      {editing && <p className="muted small">Added by {tx.user_name}</p>}
    </Sheet>
  );
}
