'use client';
import { useEffect, useState } from 'react';
import { api, money, thisMonth, monthLabel, MonthPicker, Empty } from './ui';

export default function Reports({ version }) {
  const [month, setMonth] = useState(thisMonth());
  const [data, setData] = useState(null);

  useEffect(() => {
    setData(null);
    api(`/api/reports?month=${month}`).then(setData).catch(() => setData({ error: true }));
  }, [month, version]);

  const total = data?.byCategory?.reduce((s, c) => s + c.total, 0) || 0;
  const maxTrend = Math.max(1, ...(data?.trend || []).flatMap((t) => [t.expense, t.income]));

  return (
    <>
      <header className="page-head">
        <h1>Reports</h1>
        <MonthPicker month={month} onChange={setMonth} />
      </header>

      {!data ? <div className="pad center"><div className="spinner" /></div>
        : data.error ? <div className="card"><Empty icon="⚠️">Could not load the report.</Empty></div>
        : (
          <>
            <div className="card big-stat">
              <span>Total spent in {monthLabel(month)}</span>
              <strong>{money(total)}</strong>
            </div>

            <section className="section">
              <h2 className="section-title">By category</h2>
              <div className="card pad">
                {data.byCategory.length === 0 ? <Empty icon="🧾">No expenses this month.</Empty> : data.byCategory.map((c) => (
                  <div key={c.id} className="bar-row">
                    <div className="bar-label"><span>{c.icon} {c.name}</span><span>{money(c.total)} <small>{Math.round((c.total / total) * 100)}%</small></span></div>
                    <div className="bar"><div style={{ width: `${(c.total / data.byCategory[0].total) * 100}%` }} /></div>
                  </div>
                ))}
              </div>
            </section>

            <section className="section">
              <h2 className="section-title">By person</h2>
              <div className="card list">
                {data.byUser.map((u) => (
                  <div key={u.id} className="stat-row">
                    <span className="avatar sm">{u.name[0]?.toUpperCase()}</span>
                    <span className="grow">{u.name}</span>
                    <span className="stack-right"><span className="expense">−{money(u.expense)}</span><small className="income">+{money(u.income)}</small></span>
                  </div>
                ))}
              </div>
            </section>

            {data.byAccount.length > 0 && (
              <section className="section">
                <h2 className="section-title">Paid from</h2>
                <div className="card list">
                  {data.byAccount.map((a) => (
                    <div key={a.id} className="stat-row"><span className="grow">{a.name}</span><span className="expense">{money(a.total)}</span></div>
                  ))}
                </div>
              </section>
            )}

            <section className="section">
              <h2 className="section-title">Last 6 months</h2>
              <div className="card pad">
                <div className="trend">
                  {data.trend.map((t) => (
                    <div key={t.month} className="trend-col" title={`${monthLabel(t.month)}: spent ${money(t.expense)}, income ${money(t.income)}`}>
                      <div className="trend-bars">
                        <div className="tb income" style={{ height: `${(t.income / maxTrend) * 100}%` }} />
                        <div className="tb expense" style={{ height: `${(t.expense / maxTrend) * 100}%` }} />
                      </div>
                      <span>{monthLabel(t.month, true).split(' ')[0]}</span>
                    </div>
                  ))}
                </div>
                <div className="legend"><span><i className="income" /> Income</span><span><i className="expense" /> Expenses</span></div>
              </div>
            </section>
          </>
        )}
    </>
  );
}
