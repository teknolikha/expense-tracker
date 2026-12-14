'use client';
import { useCallback, useEffect, useState } from 'react';
import { api, money, monthLabel, TxRow, Empty } from './ui';
import TxSheet from './TxSheet';
import History from './History';
import Reports from './Reports';
import Settings from './Settings';

export default function App() {
  const [state, setState] = useState(null);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    try { setState(await api('/api/state')); setError(''); }
    catch (e) { setError(e.message); }
  }, []);

  useEffect(() => {
    reload();
    if ('serviceWorker' in navigator) {
      // Offline cache only on the live site; in development it would serve stale code.
      if (process.env.NODE_ENV === 'production') navigator.serviceWorker.register('/sw.js').catch(() => {});
      else navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister()));
    }
  }, [reload]);

  if (error && !state) return <div className="center-screen"><p>{error}</p><button className="btn" onClick={reload}>Try again</button></div>;
  if (!state) return <div className="center-screen"><div className="spinner" aria-label="Loading" /></div>;
  if (state.setupNeeded) return <Setup onDone={reload} />;
  if (!state.me) return <Login users={state.users} onDone={reload} />;
  return <Main state={state} reload={reload} />;
}

/* ---------- First-run setup ---------- */
function Setup({ onDone }) {
  const [users, setUsers] = useState([{ name: '', pin: '' }, { name: '', pin: '' }]);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (i, k, v) => setUsers((u) => u.map((x, j) => (j === i ? { ...x, [k]: v } : x)));

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try { await api('/api/setup', { method: 'POST', body: { users, setup_code: code } }); await onDone(); }
    catch (err) { setError(err.message); setBusy(false); }
  }

  return (
    <form className="auth" onSubmit={submit}>
      <div className="brand">₱</div>
      <h1>Family Expense</h1>
      <p className="muted">Set up the two of you. Each person gets their own 4–6 digit PIN.</p>
      {users.map((u, i) => (
        <div className="card setup-card" key={i}>
          <h3>{i === 0 ? 'You' : 'Your wife'}</h3>
          <input className="input" placeholder="Name" value={u.name} maxLength={30} onChange={(e) => set(i, 'name', e.target.value)} />
          <input className="input" placeholder="PIN (4–6 digits)" inputMode="numeric" type="password" maxLength={6}
            value={u.pin} onChange={(e) => set(i, 'pin', e.target.value.replace(/\D/g, ''))} />
        </div>
      ))}
      <input className="input" placeholder="Setup code (if you were given one)" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" />
      <p className="muted small">We'll create: Cash on Hand and ATM for each of you, plus a shared Passbook. You can add more later.</p>
      {error && <p className="error">{error}</p>}
      <button className="btn primary block" disabled={busy}>{busy ? 'Setting up…' : 'Start'}</button>
    </form>
  );
}

/* ---------- PIN login ---------- */
function Login({ users, onDone }) {
  const [user, setUser] = useState(() => {
    const last = Number(typeof window !== 'undefined' && localStorage.getItem('fe_last_user'));
    return users.find((u) => u.id === last) || null;
  });
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function tryLogin(p) {
    setBusy(true); setError('');
    try {
      await api('/api/login', { method: 'POST', body: { userId: user.id, pin: p } });
      localStorage.setItem('fe_last_user', user.id);
      await onDone();
    } catch (e) { setError(e.message); setPin(''); setBusy(false); }
  }

  const press = (k) => {
    if (busy) return;
    if (k === '⌫') return setPin((p) => p.slice(0, -1));
    if (k === '✓') return pin.length >= 4 && tryLogin(pin);
    if (pin.length < 6) setPin(pin + k);
  };

  if (!user) {
    return (
      <div className="auth">
        <div className="brand">₱</div>
        <h1>Who's using the app?</h1>
        <div className="who">
          {users.map((u) => (
            <button key={u.id} className="who-btn" onClick={() => setUser(u)}>
              <span className="avatar">{u.name[0]?.toUpperCase()}</span>{u.name}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="auth">
      <span className="avatar big">{user.name[0]?.toUpperCase()}</span>
      <h1>Hi, {user.name}</h1>
      <p className="muted">Enter your PIN</p>
      <div className="pin-dots" aria-label={`${pin.length} digits entered`}>
        {Array.from({ length: 6 }, (_, i) => <span key={i} className={i < pin.length ? 'on' : ''} />)}
      </div>
      <p className="error" role="alert">{error}</p>
      <div className="keypad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓'].map((k) => (
          <button key={k} className={k === '✓' ? 'ok' : ''} onClick={() => press(k)} disabled={busy}
            aria-label={k === '⌫' ? 'Delete' : k === '✓' ? 'Log in' : k}>{k}</button>
        ))}
      </div>
      <button className="link" onClick={() => { setUser(null); setPin(''); setError(''); }}>Not {user.name}?</button>
    </div>
  );
}

/* ---------- Logged-in app ---------- */
function Main({ state, reload }) {
  const [tab, setTab] = useState('home');
  const [sheet, setSheet] = useState(null); // {tx?} for add/edit
  const [historyFilter, setHistoryFilter] = useState({});
  const [version, setVersion] = useState(0); // bump to refresh lists

  const saved = async () => { setSheet(null); setVersion((v) => v + 1); await reload(); };
  const openAccount = (a) => { setHistoryFilter({ account: a.id }); setTab('history'); };

  return (
    <div className="app">
      <main className="content">
        {tab === 'home' && <Home state={state} version={version} onEdit={(tx) => setSheet({ tx })} onAccount={openAccount} onAll={() => { setHistoryFilter({}); setTab('history'); }} />}
        {tab === 'history' && <History state={state} version={version} filter={historyFilter} setFilter={setHistoryFilter} onEdit={(tx) => setSheet({ tx })} />}
        {tab === 'reports' && <Reports state={state} version={version} />}
        {tab === 'settings' && <Settings state={state} reload={async () => { setVersion((v) => v + 1); await reload(); }} />}
      </main>

      <nav className="tabbar">
        <TabBtn id="home" tab={tab} setTab={setTab} icon="🏠" label="Home" />
        <TabBtn id="history" tab={tab} setTab={(t) => { setHistoryFilter({}); setTab(t); }} icon="📜" label="History" />
        <button className="fab" aria-label="Add entry" onClick={() => setSheet({})}>＋</button>
        <TabBtn id="reports" tab={tab} setTab={setTab} icon="📊" label="Reports" />
        <TabBtn id="settings" tab={tab} setTab={setTab} icon="⚙️" label="Settings" />
      </nav>

      {sheet && <TxSheet state={state} tx={sheet.tx} onClose={() => setSheet(null)} onSaved={saved} />}
    </div>
  );
}

function TabBtn({ id, tab, setTab, icon, label }) {
  return (
    <button className={`tab ${tab === id ? 'on' : ''}`} onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined}>
      <span aria-hidden>{icon}</span>{label}
    </button>
  );
}

function Home({ state, version, onEdit, onAccount, onAll }) {
  const [recent, setRecent] = useState(null);
  useEffect(() => { api('/api/transactions?limit=8').then((d) => setRecent(d.transactions)).catch(() => setRecent([])); }, [version]);

  const active = state.accounts.filter((a) => !a.archived);
  const total = active.reduce((s, a) => s + a.balance, 0);
  const owner = (a) => state.users.find((u) => u.id === a.owner_id)?.name || 'Shared';

  return (
    <>
      <header className="hero">
        <p className="hello">Hi, {state.me.name} 👋</p>
        <p className="hero-label">Total money</p>
        <p className="hero-total">{money(total)}</p>
        <div className="hero-month">
          <div><span>Spent · {monthLabel(state.month.month, true)}</span><strong>{money(state.month.expense)}</strong></div>
          <div><span>Income · {monthLabel(state.month.month, true)}</span><strong>{money(state.month.income)}</strong></div>
        </div>
      </header>

      <section className="section">
        <h2 className="section-title">Money sources</h2>
        <div className="card list">
          {active.map((a) => (
            <button key={a.id} className="acct-row" onClick={() => onAccount(a)}>
              <span className="acct-icon">{/atm|card/i.test(a.name) ? '💳' : /passbook|bank|savings/i.test(a.name) ? '🏦' : /cash/i.test(a.name) ? '💵' : '👛'}</span>
              <span className="acct-main"><span>{a.name}</span><small>{owner(a)}</small></span>
              <span className={`acct-bal ${a.balance < 0 ? 'neg' : ''}`}>{money(a.balance)}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Recent</h2>
          <button className="link" onClick={onAll}>See all</button>
        </div>
        <div className="card list">
          {recent === null ? <div className="pad"><div className="spinner small" /></div>
            : recent.length === 0 ? <Empty icon="🧾">No entries yet. Tap ＋ to add your first expense.</Empty>
            : recent.map((t) => <TxRow key={t.id} t={t} onClick={() => onEdit(t)} />)}
        </div>
      </section>
    </>
  );
}
