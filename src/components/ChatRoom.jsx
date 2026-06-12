import React, { useState, useEffect, useRef } from 'react';
import { Send, AlertTriangle, ShieldOff, Check, CheckCheck, Loader2, X } from 'lucide-react';
import { containsProfanity } from '../utils/profanity';
import { getBackendUrl } from '../utils/config';

const REPORT_REASONS = [
  'Spam', 'Harassment', 'Sexual content', 'Abusive language', 'Fake behavior', 'Other'
];

export default function ChatRoom({
  socket, currentUser, activePartner, onClose, onBlockUser
}) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [partnerTyping, setPartnerTyping] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('Harassment');
  const [blocked, setBlocked] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const bottomRef = useRef(null);
  const typingTimer = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, partnerTyping]);

  useEffect(() => {
    if (!socket || !activePartner) return;

    const onMsg = (msg) => {
      if (msg.sender !== activePartner.socketId) return;
      setMessages(prev => [...prev, { ...msg, status: 'seen' }]);
      socket.emit('message_seen', { senderSocketId: activePartner.socketId, messageId: msg._id });
    };

    const onSent = (msg) => {
      if (msg.receiver !== activePartner.socketId) return;
      setMessages(prev => [...prev, { ...msg, sender: currentUser.socketId, status: 'delivered' }]);
    };

    const onStatus = ({ messageId, status }) => {
      setMessages(prev => prev.map(m => m._id === messageId ? { ...m, status } : m));
    };

    const onTyping = ({ senderSocketId, isTyping }) => {
      if (senderSocketId === activePartner.socketId) setPartnerTyping(isTyping);
    };

    const onDisconnect = ({ senderSocketId }) => {
      if (senderSocketId !== activePartner.socketId) return;
      setMessages(prev => [...prev, {
        _id: 'sys-' + Date.now(), system: true,
        message: `${activePartner.nickname} left the chat.`
      }]);
      setPartnerTyping(false);
    };

    socket.on('private_message', onMsg);
    socket.on('private_message_sent', onSent);
    socket.on('message_status_update', onStatus);
    socket.on('user_typing', onTyping);
    socket.on('chat_disconnected', onDisconnect);

    return () => {
      socket.off('private_message', onMsg);
      socket.off('private_message_sent', onSent);
      socket.off('message_status_update', onStatus);
      socket.off('user_typing', onTyping);
      socket.off('chat_disconnected', onDisconnect);
    };
  }, [socket, activePartner, currentUser]);

  const sendMessage = (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    if (containsProfanity(input)) {
      setBlocked(true);
      setTimeout(() => setBlocked(false), 3500);
      return;
    }

    if (typingTimer.current) {
      clearTimeout(typingTimer.current);
      socket.emit('typing', { receiverSocketId: activePartner.socketId, isTyping: false });
    }

    socket.emit('private_message', { receiverSocketId: activePartner.socketId, message: input });
    setInput('');
  };

  const handleInputChange = (e) => {
    setInput(e.target.value);
    if (!socket || !activePartner) return;
    socket.emit('typing', { receiverSocketId: activePartner.socketId, isTyping: true });
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      socket.emit('typing', { receiverSocketId: activePartner.socketId, isTyping: false });
    }, 2000);
  };

  const handleDisconnect = () => {
    if (socket) socket.emit('disconnect_chat', { receiverSocketId: activePartner.socketId });
    onClose();
  };

  const submitReport = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch(`${getBackendUrl()}/api/reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reporter: currentUser.socketId,
          reporterNickname: currentUser.nickname,
          reportedUser: activePartner.socketId,
          reportedNickname: activePartner.nickname,
          reason: reportReason
        })
      });
      if (res.ok) {
        setShowReport(false);
        onBlockUser(activePartner.socketId, activePartner.nickname);
      }
    } catch { /* ignore */ }
    finally { setSubmitting(false); }
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: 'calc(100vh - 56px)', overflow: 'hidden' }}>

      {/* ── Chat header ── */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '12px 20px', borderBottom: '1px solid var(--border)',
        background: 'var(--bg-card)', flexShrink: 0
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="avatar">{activePartner.nickname.charAt(0).toUpperCase()}</div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontWeight: 600, fontSize: 14 }}>{activePartner.nickname}</span>
              <span className={`status-dot status-dot--${activePartner.status || 'available'}`} />
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Anonymous session</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <button className="btn btn--ghost" onClick={() => setShowReport(true)} style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            <AlertTriangle size={14} />
            <span className="hide-mobile">Report</span>
          </button>
          <button className="btn btn--danger" onClick={() => onBlockUser(activePartner.socketId, activePartner.nickname)} style={{ fontSize: 12 }}>
            <ShieldOff size={14} />
            <span className="hide-mobile">Block</span>
          </button>
          <button className="btn btn--ghost" onClick={handleDisconnect} style={{ fontSize: 12 }}>
            Leave
          </button>
        </div>
      </div>

      {/* ── Profanity alert ── */}
      {blocked && (
        <div style={{
          background: 'var(--red-muted)', borderBottom: '1px solid rgba(239,68,68,0.2)',
          padding: '10px 20px', fontSize: 13, color: 'var(--red)', fontWeight: 500
        }}>
          ⚠️ Message blocked — please keep it respectful.
        </div>
      )}

      {/* ── Messages ── */}
      <div
        className="scroller"
        style={{
          flex: 1, padding: '20px 20px 4px',
          display: 'flex', flexDirection: 'column', gap: 8,
          background: 'var(--bg)'
        }}
      >
        {messages.length === 0 && (
          <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-secondary)', fontSize: 14 }}>
            <p>Say hello to <strong>{activePartner.nickname}</strong></p>
          </div>
        )}

        {messages.map(msg => {
          if (msg.system) {
            return (
              <div key={msg._id} style={{ textAlign: 'center', padding: '4px 0' }}>
                <span style={{
                  display: 'inline-block', fontSize: 11, color: 'var(--text-secondary)',
                  background: 'var(--bg-card)', border: '1px solid var(--border)',
                  padding: '3px 10px', borderRadius: 99
                }}>
                  {msg.message}
                </span>
              </div>
            );
          }

          const isMe = msg.sender === currentUser.socketId;

          return (
            <div key={msg._id} style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start' }} className="fade-up">
              <div style={{
                maxWidth: '68%',
                padding: '9px 13px',
                borderRadius: 12,
                borderTopRightRadius: isMe ? 3 : 12,
                borderTopLeftRadius: isMe ? 12 : 3,
                background: isMe ? 'var(--accent)' : 'var(--bg-card)',
                border: isMe ? 'none' : '1px solid var(--border)',
                color: isMe ? '#fff' : 'var(--text-primary)',
              }}>
                <div style={{ fontSize: 14, lineHeight: 1.45, wordBreak: 'break-word' }}>
                  {msg.message}
                </div>
                <div style={{
                  display: 'flex', justifyContent: 'flex-end', alignItems: 'center',
                  gap: 3, marginTop: 4, fontSize: 10,
                  color: isMe ? 'rgba(255,255,255,0.6)' : 'var(--text-secondary)'
                }}>
                  <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  {isMe && (
                    msg.status === 'seen'
                      ? <CheckCheck size={11} style={{ color: isMe ? 'rgba(255,255,255,0.85)' : 'var(--green)' }} />
                      : <Check size={11} />
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Typing indicator */}
        {partnerTyping && (
          <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
            <div style={{
              padding: '9px 13px', borderRadius: 12, borderTopLeftRadius: 3,
              background: 'var(--bg-card)', border: '1px solid var(--border)',
              fontSize: 13, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6
            }}>
              <span>{activePartner.nickname} is typing</span>
              <span style={{ display: 'flex', gap: 3 }}>
                {[0, 1, 2].map(i => (
                  <span key={i} style={{
                    width: 4, height: 4, borderRadius: '50%', background: 'currentColor',
                    animation: `blink 1.2s ${i * 0.2}s infinite`
                  }} />
                ))}
              </span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* ── Input bar ── */}
      <form onSubmit={sendMessage} style={{
        display: 'flex', gap: 8, padding: '12px 20px',
        borderTop: '1px solid var(--border)', background: 'var(--bg-card)', flexShrink: 0
      }}>
        <input
          className="input"
          value={input}
          onChange={handleInputChange}
          placeholder="Type a message…"
          style={{ flex: 1 }}
        />
        <button type="submit" className="btn btn--primary btn--icon" style={{ flexShrink: 0, padding: '10px 14px' }}>
          <Send size={16} />
        </button>
      </form>

      {/* ── Report Modal ── */}
      {showReport && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 20
        }}>
          <div className="card fade-up" style={{ width: '100%', maxWidth: 380, padding: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <h2 style={{ fontSize: 16, fontWeight: 600 }}>Report user</h2>
              <button className="btn btn--ghost btn--icon" onClick={() => setShowReport(false)}><X size={16} /></button>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>
              Reporting <strong style={{ color: 'var(--text-primary)' }}>{activePartner.nickname}</strong>.
              The report will be reviewed by admins.
            </p>
            <form onSubmit={submitReport}>
              <div style={{ marginBottom: 16 }}>
                <label className="label">Reason</label>
                <select
                  className="input"
                  value={reportReason}
                  onChange={e => setReportReason(e.target.value)}
                  style={{ background: 'var(--bg-input)' }}
                >
                  {REPORT_REASONS.map(r => (
                    <option key={r} value={r} style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn--ghost" onClick={() => setShowReport(false)} disabled={submitting}>Cancel</button>
                <button type="submit" className="btn btn--danger" disabled={submitting}>
                  {submitting ? <Loader2 size={14} style={{ animation: 'blink 1s infinite' }} /> : 'Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
