import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Matching from './Matching';
import Messages from './Messages';
import Notifications from './Notifications';
import Profile from './Profile';
import Settings from './Settings';
import api from '../api';
import toast from 'react-hot-toast';
import Icon from '../components/Icon';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const location = useLocation();

  // Global Notification Polling
  useEffect(() => {
    let lastData = [];
    const fetchConversations = async () => {
      try {
        const res = await api.get('/messages/conversations');
        const newData = res.data;
        
        if (lastData.length > 0) {
          newData.forEach(conv => {
            const oldConv = lastData.find(c => c.id === conv.id);
            // Check if there is a new message AND we are not currently viewing this conversation
            // We check location.pathname to see if we are in this specific chat
            const isViewingChat = location.pathname === `/messages/${conv.id}`;
            
            if (oldConv && conv.last_message !== oldConv.last_message && !isViewingChat) {
              toast.success(`New message from ${conv.nickname || conv.username}: ${conv.last_message}`, {
                icon: '💬',
                duration: 4000,
                onClick: () => window.location.href = `/messages/${conv.id}` // Simple redirect
              });
            }
          });
        }
        
        lastData = newData;
      } catch (error) {
        console.error('Error fetching conversations', error);
      }
    };

    // Initial fetch
    fetchConversations();
    const interval = setInterval(fetchConversations, 3000);
    return () => clearInterval(interval);
  }, [location.pathname]); // Re-run check when path changes to update "isViewingChat" logic

  const navItems = [
    { path: '/', label: 'Discover', icon: 'discover' },
    { path: '/messages', label: 'Messages', icon: 'messages' },
    { path: '/notifications', label: 'Matches', icon: 'matches' },
    { path: '/profile', label: 'Profile', icon: 'profile' },
  ];

  const isActive = (path) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  // Inside a conversation on a phone, the chat takes the whole screen and
  // its own back button replaces the tab bar.
  const inChat = /^\/messages\/[^/]+/.test(location.pathname);
  const isMessages = location.pathname.startsWith('/messages');

  return (
    <div className="flex h-dvh bg-dark">
      {/* Sidebar navigation: tablets and up */}
      <aside className="hidden md:flex w-60 lg:w-64 shrink-0 bg-dark-light border-r border-white/10 flex-col">
        <div className="p-6">
          <h1 className="text-4xl text-center text-primary">
            Bandmate
          </h1>
        </div>

        <nav aria-label="Main" className="flex-1 px-4 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              aria-current={isActive(item.path) ? 'page' : undefined}
              className={`flex items-center gap-3 min-h-11 px-4 py-3 rounded-xl transition-colors ${
                isActive(item.path)
                  ? 'bg-primary/10 text-primary'
                  : 'text-gray-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon name={item.icon} />
              <span className="font-medium">{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-4">
          <div className="flex items-center gap-3 px-2">
            <img
              src={user?.profile_picture || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.username || '')}&background=random`}
              alt=""
              className="w-10 h-10 rounded-full object-cover border border-white/10"
            />
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">{user?.nickname || user?.username}</p>
              <p className="text-xs text-gray-400 truncate">@{user?.username}</p>
            </div>
          </div>

          <div className="space-y-1">
            <Link
              to="/settings"
              aria-current={location.pathname === '/settings' ? 'page' : undefined}
              className={`w-full min-h-11 px-4 py-2 text-sm rounded-lg transition-colors text-left flex items-center gap-3 ${
                location.pathname === '/settings' ? 'text-white bg-white/5' : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon name="settings" className="w-5 h-5" />
              Settings
            </Link>
            <button
              type="button"
              onClick={logout}
              className="w-full min-h-11 px-4 py-2 text-sm text-gray-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors text-left flex items-center gap-3"
            >
              <Icon name="logout" className="w-5 h-5" />
              Log out
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        {/* Phone top bar: the wordmark and the way to settings */}
        {!inChat && (
          <header className="md:hidden flex items-center justify-between h-14 shrink-0 pl-4 pr-1.5 bg-dark-light border-b border-white/10">
            <span className="font-display uppercase text-3xl leading-none tracking-wide text-primary">Bandmate</span>
            <Link
              to="/settings"
              aria-label="Settings"
              aria-current={location.pathname === '/settings' ? 'page' : undefined}
              className={`w-11 h-11 flex items-center justify-center rounded-full transition-colors ${
                location.pathname === '/settings' ? 'text-primary' : 'text-gray-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon name="settings" />
            </Link>
          </header>
        )}

        <main className={`flex-1 min-h-0 overflow-y-auto ${isMessages ? 'lg:p-6' : 'p-4 md:p-6'}`}>
          <Routes>
            <Route path="/" element={<Matching />} />
            <Route path="/messages/*" element={<Messages />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>

        {/* Phone tab bar: thumb reach, labels always shown */}
        {!inChat && (
          <nav
            aria-label="Main"
            className="md:hidden shrink-0 grid grid-cols-4 bg-dark-light border-t border-white/10 pb-[env(safe-area-inset-bottom)]"
          >
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                aria-current={isActive(item.path) ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-1 min-h-14 pt-2 pb-1.5 text-xs font-semibold transition-colors ${
                  isActive(item.path) ? 'text-primary' : 'text-gray-400 hover:text-white'
                }`}
              >
                <Icon name={item.icon} />
                {item.label}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
