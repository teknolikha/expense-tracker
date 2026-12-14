'use client';
import { useEffect, useMemo, useState } from 'react';
import { api, money, thisMonth, dayLabel, MonthPicker, TxRow, Empty, Segmented } from './ui';

export default function History({ state, version, filter, setFilter, onEdit }) {
  const [month, setMonth] = useState(thisMonth());
  const [kind, setKind] = useState('all');
  const [user, setUser] = useState('');
  const [rows, setRows] = useState(null);
  const account = filter.account || '';

  useEffect(() => {
    setRows(null);
    const p = new URLSearchParams({ month });
    if (account) p.set('account', account);
    if (kind !== 'all') p.set('kind', kind);
    if (user) p.set('user', user);
    api(`/api/transactions?${p}`).then((d) => setRows(d.transactions)).catch(() => setRows([]));
  }, [month, account, kind, user, version]);

  const groups = useMemo(() => {
    const g = new Map();
    for (const t of rows || []) {
      if (!g.has(t.date)) g.set(t.date, []);
      g.get(t.date).push(t);
    }
    return [...g.entries()];
  }, [rows]);

  // When filtering by one account, a transfer into it counts as money in.
  const signed = (t) => {
    if (t.kind === 'income') return t.amount;
    if (t.kind === 'expense') return -t.amount;
    if (account) return t.to_account_id === Number(account) ? t.amount : -t.amount;
    return 0;
  };
  const totals = (rows || []).reduce((s, t) => {
    if (t.kind === 'expense') s.out += t.amount;
    else if (t.kind === 'income') s.in += t.amount;
    return s;
  }, { in: 0, out: 0 });

  return (
    <>
      <header className="page-head">
        <h1>History</h1>
        <MonthPicker month={month} onChange={setMonth} />
      </header>

      <div className="filters">
        <Segmented value={kind} onChange={setKind} options={[['all', 'All'], ['expense', 'Expense'], ['income', 'Income'], ['transfer', 'Transfer']]} />
        <div className="row gap">
          <select className="input" aria-label="Money source" value={account} onChange={(e) => setFilter({ ...filter, account: Number(e.target.value) || '' })}>
            <option value="">All sources</option>
            {state.accounts.map((a) => <option key={a.id} value={a.id}>{a.name}{a.archived ? ' (hidden)' : ''}</option>)}
          </select>
          <select className="input" aria-label="Person" value={user} onChange={(e) => setUser(e.target.value)}>
            <option value="">Both</option>
            {state.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </div>
      </div>

      <div className="summary-strip">
        <div><span>Income</span><strong className="income">{money(totals.in)}</strong></div>
        <div><span>Expenses</span><strong className="expense">{money(totals.out)}</strong></div>
        <div><span>Net</span><strong>{money(totals.in - totals.out)}</strong></div>
      </div>

      {rows === null ? <div className="pad center"><div className="spinner" /></div>
        : groups.length === 0 ? <div className="card"><Empty icon="🔍">No entries for this month.</Empty></div>
        : groups.map(([d, list]) => {
          const net = list.reduce((s, t) => s + signed(t), 0);
          return (
            <section key={d} className="day">
              <div className="day-head"><span>{dayLabel(d)}</span><span className={net < 0 ? 'expense' : net > 0 ? 'income' : ''}>{net ? money(net) : ''}</span></div>
              <div className="card list">{list.map((t) => <TxRow key={t.id} t={t} onClick={() => onEdit(t)} />)}</div>
            </section>
          );
        })}
    </>
  );
}
