import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import LandingPage from './components/LandingPage';
import OnlineUsers from './components/OnlineUsers';
import ChatRoom from './components/ChatRoom';
import Settings from './components/Settings';
import AdminDashboard from './components/AdminDashboard';
import { Settings as SettingsIcon, LogOut, Sun, Moon } from 'lucide-react';

export default function App() {
  const [page, setPage] = useState('landing');
  const [socket, setSocket] = useState(null);

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('sn_theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  });

  const [currentUser, setCurrentUser] = useState({
    socketId: '',
    nickname: '',
    status: 'available'
  });

  const [onlineUsers, setOnlineUsers] = useState([]);
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [blockedUsersDetail, setBlockedUsersDetail] = useState([]);
  const [activePartner, setActivePartner] = useState(null);
  const [unreadMsgs, setUnreadMsgs] = useState({});
  const [notificationMuted, setNotificationMuted] = useState(false);

  // Restore preferences from localStorage
  useEffect(() => {
    const savedBlocks = localStorage.getItem('sn_blockedUsers');
    const savedBlocksDetail = localStorage.getItem('sn_blockedUsersDetail');
    const savedMute = localStorage.getItem('sn_notificationMuted');
    if (savedBlocks) setBlockedUsers(JSON.parse(savedBlocks));
    if (savedBlocksDetail) setBlockedUsersDetail(JSON.parse(savedBlocksDetail));
    if (savedMute) setNotificationMuted(savedMute === 'true');
  }, []);

  // Theme change sync
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const metaColorScheme = document.querySelector('meta[name="color-scheme"]');
    if (metaColorScheme) {
      metaColorScheme.content = theme;
    }
    localStorage.setItem('sn_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const playNotificationSound = () => {
    if (notificationMuted) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(480, ctx.currentTime);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
      osc.start();
      osc.stop(ctx.currentTime + 0.18);
    } catch (e) { /* silently ignore */ }
  };

  const handleEnterApp = (nickname, initialStatus) => {
    const host = window.location.hostname;
    const socketUrl = `${window.location.protocol}//${host}:5001`;
    const newSocket = io(socketUrl, { transports: ['websocket', 'polling'] });

    newSocket.on('connect', () => {
      const updatedUser = { socketId: newSocket.id, nickname, status: initialStatus };
      setCurrentUser(updatedUser);
      setPage('online');
      newSocket.emit('register', { nickname, status: initialStatus, blockedUsers });
    });

    newSocket.on('update_user_list', (users) => setOnlineUsers(users));

    newSocket.on('private_message', (msg) => {
      setUnreadMsgs((prev) => {
        // only badge if not currently chatting with that sender
        const chatting = activePartner?.socketId === msg.sender;
        if (chatting) return prev;
        playNotificationSound();
        return { ...prev, [msg.sender]: (prev[msg.sender] || 0) + 1 };
      });
    });

    setSocket(newSocket);
  };

  const handleChangeStatus = (status) => {
    setCurrentUser(prev => ({ ...prev, status }));
    if (socket) socket.emit('update_status', { status });
  };

  const handleToggleNotifications = () => {
    const next = !notificationMuted;
    setNotificationMuted(next);
    localStorage.setItem('sn_notificationMuted', String(next));
  };

  const handleStartChat = (user) => {
    setActivePartner(user);
    setUnreadMsgs(prev => ({ ...prev, [user.socketId]: 0 }));
    setPage('chat');
  };

  const handleCloseChat = () => {
    setActivePartner(null);
    setPage('online');
  };

  const handleBlockUser = (socketId, nickname) => {
    const newBlocks = [...blockedUsers, socketId];
    const newDetail = [...blockedUsersDetail, { socketId, nickname }];
    setBlockedUsers(newBlocks);
    setBlockedUsersDetail(newDetail);
    localStorage.setItem('sn_blockedUsers', JSON.stringify(newBlocks));
    localStorage.setItem('sn_blockedUsersDetail', JSON.stringify(newDetail));
    if (socket) {
      socket.emit('sync_blocked_users', { blockedUsers: newBlocks });
      socket.emit('disconnect_chat', { receiverSocketId: socketId });
    }
    setActivePartner(null);
    setPage('online');
  };

  const handleUnblockUser = (socketId) => {
    const newBlocks = blockedUsers.filter(id => id !== socketId);
    const newDetail = blockedUsersDetail.filter(b => b.socketId !== socketId);
    setBlockedUsers(newBlocks);
    setBlockedUsersDetail(newDetail);
    localStorage.setItem('sn_blockedUsers', JSON.stringify(newBlocks));
    localStorage.setItem('sn_blockedUsersDetail', JSON.stringify(newDetail));
    if (socket) socket.emit('sync_blocked_users', { blockedUsers: newBlocks });
  };

  const handleLeave = () => {
    if (socket) { socket.disconnect(); setSocket(null); }
    setCurrentUser({ socketId: '', nickname: '', status: 'available' });
    setOnlineUsers([]);
    setActivePartner(null);
    setPage('landing');
  };

  return (
    <div id="root">
      {/* ── Top Navigation Bar ── */}
      <header className="topbar">
        {page === 'landing' ? (
          <div className="topbar__brand">
            <span className="dot" />
            StrangerNest
          </div>
        ) : (
          <button className="topbar__brand" onClick={handleLeave} style={{ background: 'none', border: 'none', padding: 0 }}>
            <span className="dot" />
            StrangerNest
          </button>
        )}

        <div className="topbar__actions">
          {/* Always show the theme toggle button */}
          <button
            className="btn btn--ghost btn--icon"
            onClick={toggleTheme}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            style={{ marginRight: page === 'landing' ? 0 : 4 }}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          {page === 'online' && (
            <>
              <span style={{ fontSize: 12, color: 'var(--text-secondary)', marginRight: 4 }} className="hide-mobile">
                {onlineUsers.length} online
              </span>
              <button className="btn btn--ghost btn--icon" onClick={() => setPage('settings')} title="Settings">
                <SettingsIcon size={16} />
              </button>
              <button className="btn btn--ghost btn--icon" onClick={handleLeave} title="Leave">
                <LogOut size={16} />
              </button>
            </>
          )}
          {(page === 'settings' || page === 'admin' || page === 'chat') && (
            <button className="btn btn--ghost" onClick={
              page === 'chat' ? handleCloseChat :
              page === 'admin' ? () => setPage('settings') :
              () => setPage('online')
            }>
              ← Back
            </button>
          )}
        </div>
      </header>

      {/* ── Pages ── */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {page === 'landing' && <LandingPage onEnter={handleEnterApp} />}

        {page === 'online' && (
          <OnlineUsers
            users={onlineUsers}
            currentUser={currentUser}
            onStartChat={handleStartChat}
            blockedUsers={blockedUsers}
            onChangeStatus={handleChangeStatus}
            unreadMsgs={unreadMsgs}
          />
        )}

        {page === 'chat' && (
          <ChatRoom
            socket={socket}
            currentUser={currentUser}
            activePartner={activePartner}
            onClose={handleCloseChat}
            onBlockUser={handleBlockUser}
          />
        )}

        {page === 'settings' && (
          <Settings
            currentUser={currentUser}
            onChangeStatus={handleChangeStatus}
            notificationMuted={notificationMuted}
            onToggleNotifications={handleToggleNotifications}
            blockedUsersDetail={blockedUsersDetail}
            onUnblockUser={handleUnblockUser}
            onClose={() => setPage('online')}
            onNavigateAdmin={() => setPage('admin')}
          />
        )}

        {page === 'admin' && (
          <AdminDashboard onClose={() => setPage('settings')} />
        )}
      </main>
    </div>
  );
}
