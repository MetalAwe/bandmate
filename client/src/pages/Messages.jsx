import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useParams, useLocation } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import Icon from '../components/Icon';
import ProfileCard from '../components/ProfileCard';
import toast from 'react-hot-toast';



const ChatWindow = () => {
  const { userId } = useParams();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [otherUser, setOtherUser] = useState(null);
  const { user } = useAuth();
  const messagesEndRef = React.useRef(null);
  const fileInputRef = React.useRef(null);
  const textInputRef = React.useRef(null);
  const location = useLocation();
  const fromMatch = Boolean(location.state?.fromMatch);
  const [loaded, setLoaded] = useState(false);

  const [showProfile, setShowProfile] = useState(false);

  useEffect(() => {
    // Fetch user details for header
    const fetchUser = async () => {
      try {
        const res = await api.get('/messages/conversations');
        const found = res.data.find(c => c.id === parseInt(userId));
        if (found) setOtherUser(found);
      } catch (error) {
        console.error('Error fetching user details', error);
      }
    };
    fetchUser();
    
    setLoaded(false);
    fetchMessages();
    const interval = setInterval(fetchMessages, 3000);
    return () => clearInterval(interval);
  }, [userId]);

  const fetchMessages = async () => {
    try {
      const res = await api.get(`/messages/${userId}`);
      setMessages(res.data);
    } catch (error) {
      console.error('Error fetching messages', error);
    } finally {
      setLoaded(true);
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    try {
      const res = await api.post('/messages', {
        receiver_id: userId,
        content: newMessage,
        type: 'text'
      });
      setMessages([...messages, res.data]);
      setNewMessage('');
      
      // Log Analytics
      api.logEvent('message_sent', { receiver_id: userId, type: 'text' });
    } catch (error) {
      console.error('Error sending message', error);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('audio', file);
    formData.append('receiver_id', userId);
    formData.append('type', 'audio');

    try {
      const res = await api.post('/messages', formData);
      setMessages([...messages, res.data]);
    } catch (error) {
      console.error('Error uploading audio', error);
      toast.error('Failed to upload audio');
    } finally {
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="flex flex-col h-full bg-dark relative">
      {/* Profile Modal */}
      {showProfile && otherUser && (
        <div className="absolute inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center sm:p-4" onClick={() => setShowProfile(false)}>
          <div onClick={e => e.stopPropagation()} className="w-full sm:max-w-sm max-h-full overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-0">
            <ProfileCard user={otherUser} isPreview={true} />
            <button
              type="button"
              onClick={() => setShowProfile(false)}
              className="mt-4 w-full min-h-12 py-3 bg-white/10 hover:bg-white/20 rounded-xl text-white font-semibold transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* WhatsApp-style Header */}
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
            className="flex-1 min-w-0 flex items-center gap-3 lg:gap-4 p-2 lg:p-3 rounded-xl lg:rounded-none text-left hover:bg-white/5 transition-colors"
          >
            <img
              src={otherUser.profile_picture || `https://ui-avatars.com/api/?name=${encodeURIComponent(otherUser.username)}&background=random`}
              alt=""
              className="w-10 h-10 rounded-full object-cover"
            />
            <span className="min-w-0">
              <span className="block font-bold text-white truncate">{otherUser.nickname || otherUser.username}</span>
              <span className="block text-xs text-gray-400">View profile</span>
            </span>
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-black/20">
        {loaded && messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center px-6 py-10">
            <h2 className="text-5xl text-white">Open with a riff</h2>
            <p className="mt-3 max-w-xs text-gray-300">
              {fromMatch ? "You just matched. " : ''}Send {otherUser ? (otherUser.nickname || otherUser.username) : 'them'} a short clip of what you play, or just say hi.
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
        {messages.map(msg => {
          const isMe = msg.sender_id === user.id;
          return (
            <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] sm:max-w-[70%] rounded-2xl px-4 py-2 ${
                isMe ? 'bg-primary text-ink rounded-br-none' : 'bg-dark-light text-gray-200 rounded-bl-none'
              }`}>
                {msg.type === 'audio' ? (
                     <div className="flex items-center gap-2">
                     <span className="text-2xl">🎵</span>
                     <audio controls src={`/uploads/${msg.content}`} className="w-48 sm:w-56 max-w-full h-10" />
                   </div>
                ) : (
                  <p>{msg.content}</p>
                )}
                <span className="text-xs tabular-nums opacity-70 block text-right mt-1">
                  {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          );
        })}
        {messages.length > 0 && <div ref={messagesEndRef} />}
      </div>

      <form onSubmit={handleSend} className="p-2 sm:p-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] bg-dark-light border-t border-white/10 flex gap-1.5 sm:gap-2 items-center shrink-0">
        <input
          type="file"
          accept="audio/*"
          ref={fileInputRef}
          onChange={handleFileUpload}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          aria-label="Send an audio clip"
          title="Send an audio clip"
          className="w-11 h-11 shrink-0 flex items-center justify-center text-gray-300 hover:text-white transition-colors rounded-full hover:bg-white/10"
        >
          <Icon name="attach" />
        </button>
        
        <input
          ref={textInputRef}
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Type a message..."
          aria-label={`Message ${otherUser?.nickname || otherUser?.username || ''}`.trim()}
          className="flex-1 min-w-0 min-h-11 px-4 py-2 text-base bg-dark border border-gray-700 rounded-full focus:ring-2 focus:ring-primary outline-none text-white"
        />
        <button
          type="submit"
          aria-label="Send message"
          className="w-11 h-11 shrink-0 bg-primary text-ink rounded-full hover:bg-primary-hover transition-colors flex items-center justify-center shadow-lg"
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
  const { user } = useAuth();

  // Poll for conversations
  useEffect(() => {
    const fetchConversations = async () => {
      try {
        const res = await api.get('/messages/conversations');
        setConversations(res.data);
      } catch (error) {
        console.error('Error fetching conversations', error);
      }
    };

    fetchConversations();
    const interval = setInterval(fetchConversations, 3000);
    return () => clearInterval(interval);
  }, [userId]);

  return (
    <div className="flex h-full bg-dark overflow-hidden lg:rounded-2xl lg:border lg:border-white/10">
      {/* Conversation list: the whole screen on phones until a chat is open */}
      <div className={`${userId ? 'hidden lg:flex' : 'flex'} w-full lg:w-80 lg:shrink-0 lg:border-r border-white/10 flex-col bg-dark-light/50`}>
        <div className="p-4 border-b border-white/10">
          <h2 className="text-4xl text-white">Messages</h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          {conversations.map(conv => (
            <Link
              key={conv.id}
              to={`/messages/${conv.id}`}
              aria-current={parseInt(userId) === conv.id ? 'page' : undefined}
              className={`flex items-center gap-3 min-h-16 px-4 py-3 hover:bg-white/5 border-b border-white/5 transition-colors ${
                parseInt(userId) === conv.id ? 'bg-white/10' : ''
              }`}
            >
              <img
                src={conv.profile_picture || `https://ui-avatars.com/api/?name=${conv.username}&background=random`}
                alt={conv.username}
                className="w-10 h-10 rounded-full object-cover"
              />
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-baseline">
                  <h3 className="font-semibold truncate text-white text-sm">{conv.nickname || conv.username}</h3>
                  <span className="text-xs tabular-nums text-gray-400">
                    {conv.last_message_time ? new Date(conv.last_message_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                  </span>
                </div>
                <p className="text-xs text-gray-400 truncate">{conv.last_message || 'Start a conversation'}</p>
              </div>
            </Link>
          ))}
          {conversations.length === 0 && (
            <div className="p-8 text-center text-gray-400">
              <p>No matches yet.</p>
              <Link to="/" className="text-primary hover:underline mt-2 inline-flex items-center min-h-11 px-2">Go swipe!</Link>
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
            <div className="text-6xl mb-4">💬</div>
            <p className="text-xl">Select a conversation to start chatting</p>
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
