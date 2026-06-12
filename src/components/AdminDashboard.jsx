import React, { useState } from 'react';
import { RefreshCw, CheckCheck, Lock } from 'lucide-react';
import { getBackendUrl } from '../utils/config';

export default function AdminDashboard({ onClose }) {
  const [authed, setAuthed] = useState(false);
  const [pwd, setPwd] = useState('');
  const [error, setError] = useState('');
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);

  const login = (e) => {
    e.preventDefault();
    if (pwd === 'admin123') {
      setAuthed(true);
      setError('');
      fetchReports();
    } else {
      setError('Wrong passphrase.');
    }
  };

  const fetchReports = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${getBackendUrl()}/api/reports`);
      if (res.ok) setReports(await res.json());
    } catch { setError('Could not load reports.'); }
    finally { setLoading(false); }
  };

  const dismiss = async (id) => {
    await fetch(`${getBackendUrl()}/api/reports/${id}`, { method: 'DELETE' });
    setReports(prev => prev.filter(r => r._id !== id));
  };

  if (!authed) {
    return (
      <div className="page page--centered">
        <div className="card fade-up" style={{ width: '100%', maxWidth: 380, padding: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
            <Lock size={18} style={{ color: 'var(--accent)' }} />
            <h1 style={{ fontSize: 18, fontWeight: 700 }}>Admin Dashboard</h1>
          </div>
          <form onSubmit={login}>
            <div style={{ marginBottom: 12 }}>
              <label className="label">Passphrase</label>
              <input
                type="password"
                className="input"
                value={pwd}
                onChange={e => setPwd(e.target.value)}
                placeholder="Enter passphrase…"
                required
              />
            </div>
            {error && <p style={{ color: 'var(--red)', fontSize: 13, marginBottom: 10 }}>{error}</p>}
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn--ghost" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn--primary" style={{ flex: 1 }}>Authorize</button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="page fade-up">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <h1 style={{ fontSize: 18, fontWeight: 700 }}>Reports</h1>
        <button className="btn btn--ghost" onClick={fetchReports} disabled={loading} style={{ fontSize: 12 }}>
          <RefreshCw size={14} className={loading ? 'spin' : ''} />
          Refresh
        </button>
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Loading…</p>
      ) : reports.length === 0 ? (
        <div className="card" style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: 14 }}>
          <CheckCheck size={28} style={{ marginBottom: 10, opacity: 0.4 }} />
          <p>No pending reports.</p>
        </div>
      ) : (
        <div className="card" style={{ overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['Time', 'Reporter', 'Reported', 'Reason', ''].map(h => (
                  <th key={h} style={{ padding: '10px 14px', textAlign: 'left', color: 'var(--text-secondary)', fontWeight: 600, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.4px' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {reports.map((r, i) => (
                <tr
                  key={r._id}
                  style={{ borderBottom: i < reports.length - 1 ? '1px solid var(--border)' : 'none' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <td style={{ padding: '10px 14px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                    {new Date(r.time).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                  </td>
                  <td style={{ padding: '10px 14px', fontWeight: 500 }}>{r.reporterNickname}</td>
                  <td style={{ padding: '10px 14px', fontWeight: 500, color: 'var(--red)' }}>{r.reportedNickname}</td>
                  <td style={{ padding: '10px 14px' }}>
                    <span style={{
                      display: 'inline-block', padding: '2px 8px', borderRadius: 4,
                      background: 'var(--red-muted)', color: 'var(--red)',
                      fontSize: 11, fontWeight: 600
                    }}>
                      {r.reason}
                    </span>
                  </td>
                  <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                    <button className="btn btn--ghost" onClick={() => dismiss(r._id)} style={{ fontSize: 11 }}>
                      Dismiss
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
