import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Routes, Route, Link, useParams, useLocation } from 'react-router-dom';
import api from '../api';
import Avatar from '../components/Avatar';
import { useAuth } from '../context/AuthContext';
import Icon from '../components/Icon';
import ProfileCard from '../components/ProfileCard';
import Dialog from '../components/Dialog';
import { ChatSkeleton, ListSkeleton } from '../components/Skeleton';
import { useUnread } from '../lib/unread';
import { describeDistance } from '../lib/distance';
import toast from 'react-hot-toast';



const NEAR_BOTTOM = 96; // px from the bottom that still counts as "reading the latest"

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const timeOf = (iso) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const ChatWindow = () => {
  const { userId } = useParams();
  const { user } = useAuth();
  const location = useLocation();
  const fromMatch = Boolean(location.state?.fromMatch);

  const [messages, setMessages] = useState([]);
  const [pending, setPending] = useState([]); // sends not yet confirmed: { tempId, content, status }
  const [newMessage, setNewMessage] = useState('');
  const [otherUser, setOtherUser] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [uploading, setUploading] = useState(false);
  const [unseen, setUnseen] = useState(0);
  const { messages: unreadFrom, markRead } = useUnread();
  const hasUnread = unreadFrom.includes(Number(userId));

  // Reading the chat clears its badge, including messages that arrive while it's open.
  useEffect(() => {
    if (hasUnread) markRead('message', userId);
  }, [hasUnread, userId, markRead]);
  const [showProfile, setShowProfile] = useState(false);

  const scrollRef = useRef(null);
  const fileInputRef = useRef(null);
  const textInputRef = useRef(null);
  const atBottomRef = useRef(true);
  const lastCountRef = useRef(0);
  const forceScrollRef = useRef(true); // first load, and right after I send

  const theirName = otherUser ? (otherUser.nickname || otherUser.username) : 'them';

  const fetchMessages = useCallback(async () => {
    try {
      const res = await api.get(`/messages/${userId}`);
      setMessages(res.data);
      setStatus('ready');
    } catch (error) {
      console.error('Error fetching messages', error);
      setStatus((prev) => (prev === 'ready' ? prev : 'error'));
    }
  }, [userId]);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await api.get('/messages/conversations');
        const found = res.data.find((c) => c.id === parseInt(userId));
        if (found) setOtherUser(found);
      } catch (error) {
        console.error('Error fetching user details', error);
      }
    };
    const first = setTimeout(() => { fetchUser(); fetchMessages(); }, 0);
    const interval = setInterval(fetchMessages, 3000);
    return () => { clearTimeout(first); clearInterval(interval); };
  }, [userId, fetchMessages]);

  const scrollToBottom = (smooth) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth && !reducedMotion() ? 'smooth' : 'auto' });
    setUnseen(0);
  };

  // Only follow new messages when the reader is already at the bottom (or
  // just sent one). Otherwise leave their place alone and offer a jump.
  useEffect(() => {
    const total = messages.length + pending.length;
    const opening = lastCountRef.current === 0; // first messages of this chat
    const grew = total - lastCountRef.current;
    lastCountRef.current = total;
    if (grew <= 0) return;
    if (forceScrollRef.current || atBottomRef.current) {
      forceScrollRef.current = false;
      // Open at the bottom instantly; glide only for messages that arrive later.
      requestAnimationFrame(() => scrollToBottom(!opening));
    } else {
      setUnseen((n) => n + grew);
    }
  }, [messages, pending]);

  const onScroll = () => {
    const el = scrollRef.current;
    atBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM;
    if (atBottomRef.current && unseen) setUnseen(0);
  };

  const sendText = async (content, tempId) => {
    try {
      const res = await api.post('/messages', { receiver_id: userId, content, type: 'text' });
      setPending((list) => list.filter((m) => m.tempId !== tempId));
      setMessages((list) => (list.some((m) => m.id === res.data.id) ? list : [...list, res.data]));
      api.logEvent('message_sent', { receiver_id: userId, type: 'text' });
    } catch (error) {
      console.error('Error sending message', error);
      setPending((list) => list.map((m) => (m.tempId === tempId ? { ...m, status: 'failed' } : m)));
      // Keep the Try again / Delete row in view if the reader is at the bottom.
      if (atBottomRef.current) requestAnimationFrame(() => requestAnimationFrame(() => scrollToBottom(true)));
    }
  };

  const handleSend = (e) => {
    e.preventDefault();
    const content = newMessage.trim();
    if (!content) return;
    const tempId = `tmp-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    forceScrollRef.current = true;
    setPending((list) => [...list, { tempId, content, status: 'sending', created_at: new Date().toISOString() }]);
    setNewMessage('');
    sendText(content, tempId);
  };

  const retry = (item) => {
    setPending((list) => list.map((m) => (m.tempId === item.tempId ? { ...m, status: 'sending' } : m)));
    sendText(item.content, item.tempId);
  };

  const discard = (item) => setPending((list) => list.filter((m) => m.tempId !== item.tempId));

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || uploading) return;

    const formData = new FormData();
    formData.append('audio', file);
    formData.append('receiver_id', userId);
    formData.append('type', 'audio');

    setUploading(true);
    forceScrollRef.current = true;
    try {
      const res = await api.post('/messages', formData);
      setMessages((list) => (list.some((m) => m.id === res.data.id) ? list : [...list, res.data]));
    } catch (error) {
      console.error('Error uploading audio', error);
      toast.error(`Your clip "${file.name}" didn't send. Check the file is audio and try again.`);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const closeProfile = useCallback(() => setShowProfile(false), []);

  const empty = status === 'ready' && messages.length === 0 && pending.length === 0;

  return (
    <div className="flex flex-col h-full bg-dark relative">
      {showProfile && otherUser && (
        <Dialog label={`${theirName}'s profile`} onClose={closeProfile}>
          <ProfileCard user={otherUser} isPreview={true} distance={describeDistance(otherUser.distance_km)} />
          <button
            type="button"
            onClick={closeProfile}
            className="mt-4 w-full min-h-12 py-3 bg-white/10 hover:bg-white/20 rounded-xl text-white font-semibold transition-colors"
          >
            Close
          </button>
        </Dialog>
      )}

      <div className="flex items-center gap-1 px-1.5 lg:px-0 bg-dark-light border-b border-white/10 shrink-0 min-h-16">
        <Link
          to="/messages"
          aria-label="Back to conversations"
          className="lg:hidden w-11 h-11 flex items-center justify-center rounded-full text-gray-300 hover:text-white hover:bg-white/5 transition-colors"
        >
          <Icon name="back" />
        </Link>
        {otherUser && (
          <button
            type="button"
            onClick={() => setShowProfile(true)}
            aria-haspopup="dialog"
            className="flex-1 min-w-0 flex items-center gap-3 lg:gap-4 p-2 lg:p-3 rounded-xl lg:rounded-none text-left hover:bg-white/5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
          >
            <Avatar src={otherUser.profile_picture} name={theirName} />
            <span className="min-w-0">
              <span className="block font-bold text-white truncate">{theirName}</span>
              <span className="block text-xs text-gray-400">View profile</span>
            </span>
          </button>
        )}
      </div>

      <div className="relative flex-1 min-h-0">
        <div
          ref={scrollRef}
          onScroll={onScroll}
          role="log"
          aria-label={`Conversation with ${theirName}`}
          className="h-full overflow-y-auto p-4 space-y-4 bg-black/20"
        >
          {status === 'loading' && <ChatSkeleton />}

          {status === 'error' && (
            <div role="alert" className="max-w-sm mx-auto mt-8 p-4 rounded-xl border border-red-400/40 bg-red-500/10 text-red-200 text-center">
              <p>This conversation didn't load.</p>
              <button
                type="button"
                onClick={() => { setStatus('loading'); fetchMessages(); }}
                className="mt-2 min-h-11 px-4 rounded-lg bg-white/10 hover:bg-white/15 text-white font-semibold transition-colors"
              >
                Try again
              </button>
            </div>
          )}

          {empty && (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 py-10">
              <h2 className="text-5xl text-white">Open with a riff</h2>
              <p className="mt-3 max-w-xs text-gray-300">
                {fromMatch ? 'You just matched. ' : ''}Send {theirName} a short clip of what you play, or just say hi.
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-6 min-h-12 px-6 py-3 rounded-xl bg-primary text-ink font-bold hover:bg-primary-hover transition-colors"
              >
                Send an audio clip
              </button>
              <button
                type="button"
                onClick={() => textInputRef.current?.focus()}
                className="mt-3 min-h-11 px-6 py-2 rounded-xl text-gray-300 font-semibold hover:text-white hover:bg-white/5 transition-colors"
              >
                Write a message instead
              </button>
            </div>
          )}

          {status === 'ready' && messages.map((msg) => {
            const isMe = msg.sender_id === user.id;
            return (
              <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] sm:max-w-[70%] rounded-2xl px-4 py-2 ${
                  isMe ? 'bg-primary text-ink rounded-br-none' : 'bg-dark-light text-gray-200 rounded-bl-none'
                }`}>
                  {msg.type === 'audio' ? (
                    <audio
                      controls
                      preload="metadata"
                      src={`/uploads/${msg.content}`}
                      aria-label={isMe ? 'Your audio clip' : `Audio clip from ${theirName}`}
                      className="w-56 max-w-full h-10"
                    />
                  ) : (
                    <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{msg.content}</p>
                  )}
                  <span className="text-xs tabular-nums opacity-70 block text-right mt-1">
                    {timeOf(msg.created_at)}
                  </span>
                </div>
              </div>
            );
          })}

          {pending.map((item) => (
            <div key={item.tempId} className="flex flex-col items-end">
              <div className={`max-w-[85%] sm:max-w-[70%] rounded-2xl rounded-br-none px-4 py-2 ${
                item.status === 'failed' ? 'bg-primary/25 text-white border border-red-400/60' : 'bg-primary/70 text-ink'
              }`}>
                <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{item.content}</p>
                <span className="text-xs block text-right mt-1 opacity-80">
                  {item.status === 'failed' ? 'Not sent' : 'Sending…'}
                </span>
              </div>
              {item.status === 'failed' && (
                <div className="mt-1 flex items-center gap-1 text-sm" role="alert">
                  <span className="text-red-300 mr-1">Didn't send.</span>
                  <button type="button" onClick={() => retry(item)} className="min-h-11 px-3 rounded-lg text-primary font-semibold hover:bg-white/5">
                    Try again
                  </button>
                  <button type="button" onClick={() => discard(item)} className="min-h-11 px-3 rounded-lg text-gray-300 hover:bg-white/5">
                    Delete
                  </button>
                </div>
              )}
            </div>
          ))}

          {uploading && (
            <div className="flex justify-end" role="status">
              <div className="rounded-2xl rounded-br-none px-4 py-3 bg-primary/70 text-ink text-sm">Sending your clip…</div>
            </div>
          )}
        </div>

        {unseen > 0 && (
          <button
            type="button"
            onClick={() => scrollToBottom(true)}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 min-h-11 px-4 rounded-full bg-primary text-ink text-sm font-bold shadow-lg"
          >
            {unseen === 1 ? '1 new message' : `${unseen} new messages`}
          </button>
        )}
      </div>

      <form onSubmit={handleSend} className="p-2 sm:p-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] bg-dark-light border-t border-white/10 flex gap-1.5 sm:gap-2 items-center shrink-0">
        <input
          type="file"
          accept="audio/*"
          ref={fileInputRef}
          onChange={handleFileUpload}
          className="hidden"
          tabIndex={-1}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          aria-label={uploading ? 'Sending your clip' : 'Send an audio clip'}
          title="Send an audio clip"
          className="w-11 h-11 shrink-0 flex items-center justify-center text-gray-300 hover:text-white transition-colors rounded-full hover:bg-white/10 disabled:opacity-50"
        >
          <Icon name="attach" />
        </button>

        <input
          ref={textInputRef}
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Type a message…"
          maxLength={2000}
          enterKeyHint="send"
          aria-label={`Message ${theirName}`}
          className="flex-1 min-w-0 min-h-11 px-4 py-2 text-base bg-dark border border-gray-500 rounded-full focus:ring-2 focus:ring-primary focus:border-transparent outline-none text-white placeholder:text-gray-400"
        />
        <button
          type="submit"
          disabled={!newMessage.trim()}
          aria-label="Send message"
          className="w-11 h-11 shrink-0 bg-primary text-ink rounded-full hover:bg-primary-hover transition-colors flex items-center justify-center shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Icon name="send" />
        </button>
      </form>
    </div>
  );
};

const MessagesLayout = () => {
  const { userId } = useParams();
  const [conversations, setConversations] = useState([]);
  const [listStatus, setListStatus] = useState('loading'); // loading | ready | error
  const { messages: unreadFrom } = useUnread();

  // Poll for conversations
  useEffect(() => {
    const fetchConversations = async () => {
      try {
        const res = await api.get('/messages/conversations');
        setConversations(res.data);
        setListStatus('ready');
      } catch (error) {
        console.error('Error fetching conversations', error);
        setListStatus((prev) => (prev === 'ready' ? prev : 'error'));
      }
    };

    const first = setTimeout(fetchConversations, 0);
    const interval = setInterval(fetchConversations, 3000);
    return () => { clearTimeout(first); clearInterval(interval); };
  }, [userId]);

  return (
    <div className="flex h-full bg-dark overflow-hidden lg:rounded-2xl lg:border lg:border-white/10">
      {/* Conversation list: the whole screen on phones until a chat is open */}
      <div className={`${userId ? 'hidden lg:flex' : 'flex'} w-full lg:w-80 lg:shrink-0 lg:border-r border-white/10 flex-col bg-dark-light/50`}>
        <div className="p-4 border-b border-white/10">
          <h2 className="text-4xl text-white">Messages</h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          {listStatus === 'loading' && <div className="p-3"><ListSkeleton rows={4} label="Loading conversations…" /></div>}
          {listStatus === 'error' && (
            <p role="alert" className="p-6 text-center text-red-200">Conversations didn't load. They'll retry in a moment.</p>
          )}
          {conversations.map(conv => {
            const unread = unreadFrom.includes(Number(conv.id)) && parseInt(userId) !== conv.id;
            return (
            <Link
              key={conv.id}
              to={`/messages/${conv.id}`}
              aria-label={unread ? `${conv.nickname || conv.username}, unread messages` : undefined}
              aria-current={parseInt(userId) === conv.id ? 'page' : undefined}
              className={`flex items-center gap-3 min-h-16 px-4 py-3 hover:bg-white/5 border-b border-white/5 transition-colors ${
                parseInt(userId) === conv.id ? 'bg-white/10' : ''
              }`}
            >
              <Avatar src={conv.profile_picture} name={conv.nickname || conv.username} />
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-baseline">
                  <h3 className="font-semibold truncate text-white text-sm">{conv.nickname || conv.username}</h3>
                  <span className="text-xs tabular-nums text-gray-400">
                    {conv.last_message_time ? new Date(conv.last_message_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                  </span>
                </div>
                <p className={`text-xs truncate ${unread ? 'text-white font-semibold' : 'text-gray-400'}`}>{conv.last_message || 'Say hello'}</p>
              </div>
              {unread && <span aria-hidden="true" className="w-2.5 h-2.5 shrink-0 rounded-full bg-primary" />}
            </Link>
            );
          })}
          {listStatus === 'ready' && conversations.length === 0 && (
            <div className="p-8 text-center text-gray-400">
              <p>No conversations yet. When someone likes you back, you can message them here.</p>
              <Link to="/" className="text-primary hover:underline mt-2 inline-flex items-center min-h-11 px-2">Go find your bandmates</Link>
            </div>
          )}
        </div>
      </div>

      {/* Main Content - Chat Window */}
      <div className={`${userId ? 'flex' : 'hidden lg:flex'} flex-1 flex-col min-w-0 bg-dark`}>
        {userId ? (
          <ChatWindow key={userId} />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
            <Icon name="messages" className="w-16 h-16 mb-4 text-primary/40" />
            <p className="text-xl">Pick a conversation to read it here</p>
          </div>
        )}
      </div>
    </div>
  );
};

const Messages = () => {
  return (
    <Routes>
      <Route path="/" element={<MessagesLayout />} />
      <Route path="/:userId" element={<MessagesLayout />} />
    </Routes>
  );
};

export default Messages;
