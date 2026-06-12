import React, { useState } from 'react';
import { Search, MessageSquare, Users } from 'lucide-react';

export default function OnlineUsers({
  users, currentUser, onStartChat,
  blockedUsers, onChangeStatus, unreadMsgs = {}
}) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const filtered = users.filter(u => {
    if (u.socketId === currentUser.socketId) return false;
    if (blockedUsers.includes(u.socketId)) return false;
    const matchSearch = u.nickname.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filter === 'all' || u.status === filter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="page fade-up">

      {/* Your profile row */}
      <div className="card" style={{ padding: '14px 18px', marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="avatar avatar--lg">{currentUser.nickname.slice(0, 2).toUpperCase()}</div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{currentUser.nickname}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
              <span className={`status-dot status-dot--${currentUser.status}`} />
              <select
                value={currentUser.status}
                onChange={e => onChangeStatus(e.target.value)}
                style={{
                  background: 'transparent', border: 'none', color: 'var(--text-secondary)',
                  fontSize: 12, cursor: 'pointer', outline: 'none', fontFamily: 'inherit'
                }}
              >
                <option value="available" style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}>Available</option>
                <option value="busy" style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}>Busy</option>
              </select>
            </div>
          </div>
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-placeholder)' }}>
          You
        </div>
      </div>

      {/* Section header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <h1 style={{ fontSize: 16, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Users size={16} style={{ color: 'var(--text-secondary)' }} />
          People online
        </h1>
        <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
          {filtered.length} {filtered.length === 1 ? 'person' : 'people'}
        </span>
      </div>

      {/* Search + filters */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {/* Search */}
        <div style={{ position: 'relative', flex: '1 1 200px' }}>
          <Search size={14} style={{
            position: 'absolute', left: 12, top: '50%',
            transform: 'translateY(-50%)', color: 'var(--text-placeholder)'
          }} />
          <input
            className="input"
            placeholder="Search…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ paddingLeft: 34 }}
          />
        </div>

        {/* Status filter chips */}
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          {['all', 'available', 'busy'].map(f => (
            <button
              key={f}
              className={`chip ${filter === f ? 'chip--active' : ''}`}
              onClick={() => setFilter(f)}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* User list */}
      {filtered.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {filtered.map(user => {
            const unread = unreadMsgs[user.socketId] || 0;
            return (
              <div
                key={user.socketId}
                className="card fade-up"
                style={{
                  padding: '12px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  cursor: 'default',
                  transition: 'background 0.15s',
                  borderRadius: 10
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                onMouseLeave={e => e.currentTarget.style.background = 'var(--bg-card)'}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    <div className="avatar">{user.nickname.charAt(0).toUpperCase()}</div>
                    <span
                      className={`status-dot status-dot--${user.status}`}
                      style={{ position: 'absolute', bottom: -1, right: -1, border: '2px solid var(--bg-card)' }}
                    />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontWeight: 500, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {user.nickname}
                      </span>
                      {unread > 0 && <span className="badge">{unread}</span>}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 1, textTransform: 'capitalize' }}>
                      {user.status}
                    </div>
                  </div>
                </div>

                <button
                  className="btn btn--primary"
                  onClick={() => onStartChat(user)}
                  style={{ flexShrink: 0, padding: '7px 12px' }}
                >
                  <MessageSquare size={14} />
                  <span className="hide-mobile">Chat</span>
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{
          textAlign: 'center', padding: '60px 20px',
          color: 'var(--text-secondary)', fontSize: 14
        }}>
          <Users size={32} style={{ marginBottom: 12, opacity: 0.3 }} />
          <p style={{ fontWeight: 500, marginBottom: 4 }}>No one here yet</p>
          <p style={{ fontSize: 12, color: 'var(--text-placeholder)' }}>
            Open another tab or share the link to start chatting.
          </p>
        </div>
      )}
    </div>
  );
}
