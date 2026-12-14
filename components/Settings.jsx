'use client';
import { useState } from 'react';
import { api, money, Sheet, Field, Segmented } from './ui';

export default function Settings({ state, reload }) {
  const [edit, setEdit] = useState(null); // {type:'account'|'category'|'pin'|'profile', item}
  const [catKind, setCatKind] = useState('expense');
  const close = () => setEdit(null);
  const done = async () => { setEdit(null); await reload(); };

  async function logout() {
    await api('/api/logout', { method: 'POST' }).catch(() => {});
    location.reload();
  }

  const owner = (a) => state.users.find((u) => u.id === a.owner_id)?.name || 'Shared';
  const defaultAcct = state.accounts.find((a) => a.id === state.me.default_account_id);

  return (
    <>
      <header className="page-head"><h1>Settings</h1></header>

      <section className="section">
        <h2 className="section-title">My profile</h2>
        <div className="card list">
          <button className="set-row" onClick={() => setEdit({ type: 'profile' })}>
            <span className="avatar sm">{state.me.name[0]?.toUpperCase()}</span>
            <span className="grow">{state.me.name}<small>Default source: {defaultAcct?.name || 'none'}</small></span><span className="chev">›</span>
          </button>
          <button className="set-row" onClick={() => setEdit({ type: 'pin' })}><span className="grow">Change PIN</span><span className="chev">›</span></button>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Money sources</h2>
          <button className="link" onClick={() => setEdit({ type: 'account', item: {} })}>＋ Add</button>
        </div>
        <div className="card list">
          {state.accounts.map((a) => (
            <button key={a.id} className={`set-row ${a.archived ? 'dim' : ''}`} onClick={() => setEdit({ type: 'account', item: a })}>
              <span className="grow">{a.name}<small>{owner(a)}{a.archived ? ' · hidden' : ''}</small></span>
              <span className="muted">{money(a.balance)}</span><span className="chev">›</span>
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Categories</h2>
          <button className="link" onClick={() => setEdit({ type: 'category', item: { kind: catKind } })}>＋ Add</button>
        </div>
        <Segmented value={catKind} onChange={setCatKind} options={[['expense', 'Expense'], ['income', 'Income']]} />
        <div className="card list" style={{ marginTop: 8 }}>
          {state.categories.filter((c) => c.kind === catKind).map((c) => (
            <button key={c.id} className={`set-row ${c.archived ? 'dim' : ''}`} onClick={() => setEdit({ type: 'category', item: c })}>
              <span className="cat-ico">{c.icon}</span><span className="grow">{c.name}{c.archived ? <small>hidden</small> : null}</span><span className="chev">›</span>
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <button className="btn block ghost-danger" onClick={logout}>Log out</button>
        <p className="muted small center">Family Expense · amounts in Philippine Peso</p>
      </section>

      {edit?.type === 'account' && <AccountSheet state={state} item={edit.item} onClose={close} onDone={done} />}
      {edit?.type === 'category' && <CategorySheet item={edit.item} onClose={close} onDone={done} />}
      {edit?.type === 'pin' && <PinSheet onClose={close} onDone={done} />}
      {edit?.type === 'profile' && <ProfileSheet state={state} onClose={close} onDone={done} />}
    </>
  );
}

function useSubmit(onDone) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (fn) => {
    setBusy(true); setError('');
    try { await fn(); await onDone(); } catch (e) { setError(e.message); setBusy(false); }
  };
  return { busy, error, run };
}

function Footer({ busy, error, onSave, extra }) {
  return (
    <>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row gap">{extra}<button className="btn primary grow" disabled={busy} onClick={onSave}>{busy ? 'Saving…' : 'Save'}</button></div>
    </>
  );
}

function AccountSheet({ state, item, onClose, onDone }) {
  const isNew = !item.id;
  const [name, setName] = useState(item.name || '');
  const [ownerId, setOwnerId] = useState(item.owner_id ?? '');
  const [opening, setOpening] = useState(String(item.opening_balance ?? ''));
  const [archived, setArchived] = useState(Boolean(item.archived));
  const { busy, error, run } = useSubmit(onDone);
  const body = { name, owner_id: ownerId, opening_balance: opening || 0, archived };

  return (
    <Sheet title={isNew ? 'New money source' : 'Edit money source'} onClose={onClose}
      footer={<Footer busy={busy} error={error}
        onSave={() => run(() => api(isNew ? '/api/accounts' : `/api/accounts/${item.id}`, { method: isNew ? 'POST' : 'PUT', body }))}
        extra={!isNew && <button className="btn ghost-danger" disabled={busy} onClick={() => run(() => api(`/api/accounts/${item.id}`, { method: 'DELETE' }))}>Delete</button>} />}>
      <Field label="Name"><input className="input" value={name} maxLength={60} placeholder="e.g. GCash, Savings, Maya" onChange={(e) => setName(e.target.value)} autoFocus={isNew} /></Field>
      <Field label="Belongs to">
        <select className="input" value={ownerId} onChange={(e) => setOwnerId(e.target.value ? Number(e.target.value) : '')}>
          <option value="">Shared (both)</option>
          {state.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
      </Field>
      <Field label="Starting balance (₱)" hint="The amount already in this source before you started using the app.">
        <input className="input" inputMode="decimal" value={opening} placeholder="0.00" onChange={(e) => setOpening(e.target.value.replace(/[^\d.-]/g, ''))} />
      </Field>
      {!isNew && (
        <label className="check"><input type="checkbox" checked={archived} onChange={(e) => setArchived(e.target.checked)} /> Hide this source (keeps its history)</label>
      )}
      {!isNew && <p className="muted small">Current balance: {money(item.balance)}. A source with entries can't be deleted, only hidden.</p>}
    </Sheet>
  );
}

const ICONS = ['🛒', '🍜', '🚌', '⛽', '💡', '🚰', '📶', '🏠', '🧺', '💊', '📚', '🧸', '👕', '🧴', '🎬', '🎁', '🧾', '📦', '💼', '🏪', '💵', '🏦', '🐶', '✈️', '🎓', '⛪', '🍼', '🔧', '📱', '💇'];

function CategorySheet({ item, onClose, onDone }) {
  const isNew = !item.id;
  const [name, setName] = useState(item.name || '');
  const [icon, setIcon] = useState(item.icon || '📦');
  const [archived, setArchived] = useState(Boolean(item.archived));
  const { busy, error, run } = useSubmit(onDone);

  return (
    <Sheet title={isNew ? `New ${item.kind} category` : 'Edit category'} onClose={onClose}
      footer={<Footer busy={busy} error={error}
        onSave={() => run(() => isNew
          ? api('/api/categories', { method: 'POST', body: { name, icon, kind: item.kind } })
          : api(`/api/categories/${item.id}`, { method: 'PUT', body: { name, icon, archived } }))}
        extra={!isNew && <button className="btn ghost-danger" disabled={busy} onClick={() => run(() => api(`/api/categories/${item.id}`, { method: 'DELETE' }))}>Delete</button>} />}>
      <Field label="Name"><input className="input" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} autoFocus={isNew} /></Field>
      <div className="field">
        <span className="field-label">Icon</span>
        <div className="icon-grid">
          {ICONS.map((i) => <button key={i} type="button" className={icon === i ? 'on' : ''} onClick={() => setIcon(i)}>{i}</button>)}
        </div>
      </div>
      {!isNew && <label className="check"><input type="checkbox" checked={archived} onChange={(e) => setArchived(e.target.checked)} /> Hide this category</label>}
    </Sheet>
  );
}

function PinSheet({ onClose, onDone }) {
  const [cur, setCur] = useState('');
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const { busy, error, run } = useSubmit(onDone);
  const digits = (set) => (e) => set(e.target.value.replace(/\D/g, '').slice(0, 6));
  return (
    <Sheet title="Change PIN" onClose={onClose}
      footer={<Footer busy={busy} error={error} onSave={() => run(async () => {
        if (pin !== pin2) throw new Error('New PINs do not match');
        await api('/api/me', { method: 'PUT', body: { current_pin: cur, new_pin: pin } });
      })} />}>
      <Field label="Current PIN"><input className="input" type="password" inputMode="numeric" value={cur} onChange={digits(setCur)} /></Field>
      <Field label="New PIN (4–6 digits)"><input className="input" type="password" inputMode="numeric" value={pin} onChange={digits(setPin)} /></Field>
      <Field label="Repeat new PIN"><input className="input" type="password" inputMode="numeric" value={pin2} onChange={digits(setPin2)} /></Field>
    </Sheet>
  );
}

function ProfileSheet({ state, onClose, onDone }) {
  const [name, setName] = useState(state.me.name);
  const [acc, setAcc] = useState(state.me.default_account_id || '');
  const { busy, error, run } = useSubmit(onDone);
  return (
    <Sheet title="My profile" onClose={onClose}
      footer={<Footer busy={busy} error={error} onSave={() => run(() => api('/api/me', { method: 'PUT', body: { name, default_account_id: acc || null } }))} />}>
      <Field label="Name"><input className="input" value={name} maxLength={30} onChange={(e) => setName(e.target.value)} /></Field>
      <Field label="Default money source" hint="Pre-selected when you add an expense.">
        <select className="input" value={acc} onChange={(e) => setAcc(Number(e.target.value) || '')}>
          {state.accounts.filter((a) => !a.archived).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </Field>
    </Sheet>
  );
}
