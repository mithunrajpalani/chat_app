import React, { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import { generateSingleNickname, generateNicknamePresets } from '../utils/nameGenerator';

export default function LandingPage({ onEnter }) {
  const [nickname, setNickname] = useState('');
  const [presets, setPresets] = useState([]);
  const [status, setStatus] = useState('available');

  useEffect(() => {
    setNickname(generateSingleNickname());
    setPresets(generateNicknamePresets(6));
  }, []);

  const regenerate = () => {
    setNickname(generateSingleNickname());
    setPresets(generateNicknamePresets(6));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (nickname.trim()) onEnter(nickname.trim(), status);
  };

  return (
    <div className="page page--centered">
      <div className="fade-up" style={{ width: '100%', maxWidth: 420 }}>

        {/* Brand */}
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            marginBottom: 12
          }}>
            <span style={{
              width: 10, height: 10, borderRadius: '50%',
              background: 'var(--accent)', display: 'inline-block'
            }} />
            <span style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.4px' }}>
              StrangerNest
            </span>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
            Anonymous real-time chat. No signup. No identity.
          </p>
        </div>

        {/* Card */}
        <form onSubmit={handleSubmit} className="card" style={{ padding: 24 }}>

          {/* Nickname input */}
          <div style={{ marginBottom: 20 }}>
            <label className="label">Your anonymous nickname</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="input input--lg"
                value={nickname}
                onChange={e => setNickname(e.target.value)}
                maxLength={25}
                placeholder="Pick or type a name…"
                required
                style={{ color: 'var(--accent-text)', fontWeight: 600 }}
              />
              <button
                type="button"
                className="btn btn--ghost btn--icon"
                onClick={regenerate}
                title="Regenerate"
                style={{ flexShrink: 0, padding: '10px 12px' }}
              >
                <RefreshCw size={16} />
              </button>
            </div>
          </div>

          {/* Preset chips */}
          <div style={{ marginBottom: 24 }}>
            <label className="label">Quick picks</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {presets.map(p => (
                <button
                  key={p}
                  type="button"
                  className={`chip ${nickname === p ? 'chip--active' : ''}`}
                  onClick={() => setNickname(p)}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Status */}
          <div style={{ marginBottom: 24 }}>
            <label className="label">Start as</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {['available', 'busy'].map(s => (
                <button
                  key={s}
                  type="button"
                  className={`chip ${status === s ? 'chip--active' : ''}`}
                  onClick={() => setStatus(s)}
                  style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, justifyContent: 'center' }}
                >
                  <span className={`status-dot status-dot--${s}`} />
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <button type="submit" className="btn btn--primary" style={{ width: '100%', padding: '11px 0', fontSize: 14 }}>
            Enter Chatroom
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 16, fontSize: 12, color: 'var(--text-placeholder)' }}>
          No data is ever stored beyond your session.
        </p>
      </div>
    </div>
  );
}
