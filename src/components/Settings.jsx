import React from 'react';
import { Bell, BellOff, UserX, Shield, ExternalLink } from 'lucide-react';

function Section({ title, children }) {
  return (
    <div className="card" style={{ marginBottom: 12 }}>
      <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)' }}>
        <h2 style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          {title}
        </h2>
      </div>
      <div style={{ padding: '6px 0' }}>
        {children}
      </div>
    </div>
  );
}

function Row({ label, description, action }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      gap: 16, padding: '10px 18px'
    }}>
      <div>
        <div style={{ fontSize: 14, fontWeight: 500 }}>{label}</div>
        {description && <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>{description}</div>}
      </div>
      <div style={{ flexShrink: 0 }}>{action}</div>
    </div>
  );
}

export default function Settings({
  currentUser, onChangeStatus,
  notificationMuted, onToggleNotifications,
  blockedUsersDetail, onUnblockUser,
  onClose, onNavigateAdmin
}) {
  return (
    <div className="page fade-up" style={{ maxWidth: 560 }}>
      <h1 style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>Settings</h1>

      {/* Profile */}
      <Section title="Profile">
        <Row
          label={currentUser.nickname}
          description="Your anonymous identity for this session"
          action={
            <select
              value={currentUser.status}
              onChange={e => onChangeStatus(e.target.value)}
              className="input"
              style={{ width: 'auto', padding: '6px 10px', fontSize: 13 }}
            >
              <option value="available" style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}>Available</option>
              <option value="busy" style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}>Busy</option>
            </select>
          }
        />
      </Section>

      {/* Notifications */}
      <Section title="Notifications">
        <Row
          label="Sound alerts"
          description="Play a tone when you receive a new message"
          action={
            <button
              className={`btn ${notificationMuted ? 'btn--ghost' : 'btn--primary'}`}
              onClick={onToggleNotifications}
              style={{ fontSize: 12, gap: 6 }}
            >
              {notificationMuted
                ? <><BellOff size={14} /> Muted</>
                : <><Bell size={14} /> On</>
              }
            </button>
          }
        />
      </Section>

      {/* Block list */}
      <Section title="Blocked users">
        {blockedUsersDetail.length === 0 ? (
          <div style={{ padding: '16px 18px', fontSize: 13, color: 'var(--text-secondary)' }}>
            Your block list is empty.
          </div>
        ) : (
          blockedUsersDetail.map(b => (
            <Row
              key={b.socketId}
              label={b.nickname}
              description={`Session: ${b.socketId.slice(0, 12)}…`}
              action={
                <button
                  className="btn btn--ghost"
                  onClick={() => onUnblockUser(b.socketId)}
                  style={{ fontSize: 12 }}
                >
                  <UserX size={13} />
                  Unblock
                </button>
              }
            />
          ))
        )}
      </Section>

      {/* Admin */}
      <Section title="Administration">
        <Row
          label="Admin dashboard"
          description="View and resolve user-submitted reports"
          action={
            <button className="btn btn--ghost" onClick={onNavigateAdmin} style={{ fontSize: 12 }}>
              <ExternalLink size={13} />
              Open
            </button>
          }
        />
      </Section>
    </div>
  );
}
