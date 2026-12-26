import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { io } from 'socket.io-client';
import { Send, MessageSquare, User, Home, Calendar } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function MessagesPage() {
  const { user } = useAuth();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [inputText, setInputText] = useState('');
  const [socket, setSocket] = useState(null);
  const messagesEndRef = useRef(null);

  // Initialize socket.io client
  useEffect(() => {
    const s = io('http://localhost:5001', { withCredentials: true });
    setSocket(s);

    if (user?._id) {
      s.emit('join_user', user._id);
    }

    return () => s.disconnect();
  }, [user]);

  // Fetch conversations
  const { data: convData, isLoading: isConvLoading } = useQuery({
    queryKey: ['conversations'],
    queryFn: async () => {
      const res = await api.get('/conversations');
      return res.data.conversations;
    },
  });

  const conversations = convData || [];

  // Auto-select initial conversation from query param or first conversation
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const convId = params.get('conversationId');

    if (convId && conversations.length > 0) {
      const found = conversations.find((c) => c._id === convId);
      if (found) setSelectedConversation(found);
    } else if (!selectedConversation && conversations.length > 0) {
      setSelectedConversation(conversations[0]);
    }
  }, [conversations, location.search]);

  // Fetch messages for selected conversation
  const { data: messagesData, refetch: refetchMessages } = useQuery({
    queryKey: ['messages', selectedConversation?._id],
    enabled: Boolean(selectedConversation?._id),
    queryFn: async () => {
      const res = await api.get(`/conversations/${selectedConversation._id}/messages`);
      return res.data.messages;
    },
  });

  const messages = messagesData || [];

  // Listen to live socket messages
  useEffect(() => {
    if (!socket || !selectedConversation) return;

    socket.emit('join_conversation', selectedConversation._id);

    const handleNewMessage = (msg) => {
      if (msg.conversationId === selectedConversation._id) {
        queryClient.setQueryData(['messages', selectedConversation._id], (old = []) => [...old, msg]);
      }
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    };

    socket.on('new_message', handleNewMessage);

    return () => {
      socket.emit('leave_conversation', selectedConversation._id);
      socket.off('new_message', handleNewMessage);
    };
  }, [socket, selectedConversation, queryClient]);

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputText.trim() || !selectedConversation) return;

    const textToSend = inputText.trim();
    setInputText('');

    try {
      await api.post(`/conversations/${selectedConversation._id}/messages`, {
        text: textToSend,
      });
      refetchMessages();
    } catch (err) {
      alert('Failed to send message.');
    }
  };

  const getOtherParticipant = (conv) => {
    return conv.participants?.find((p) => p._id !== user?._id) || { firstName: 'Host', lastName: 'Member' };
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-black text-charcoal-900 tracking-tight mb-6">Messages</h1>

      <div className="bg-white rounded-3xl shadow-elevated border border-warm-200 overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[620px] max-h-[750px]">
        {/* Left Pane: Conversations List */}
        <div className="md:col-span-4 border-r border-warm-200 overflow-y-auto">
          <div className="p-4 border-b border-warm-200 bg-stone-50/50">
            <h2 className="font-bold text-sm text-charcoal-900">All Conversations</h2>
          </div>

          {isConvLoading && (
            <div className="p-4 space-y-4 animate-pulse">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex gap-3">
                  <div className="w-12 h-12 bg-stone-200 rounded-full"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-stone-200 rounded w-1/2"></div>
                    <div className="h-3 bg-stone-200 rounded w-3/4"></div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!isConvLoading && conversations.length === 0 && (
            <div className="p-8 text-center text-stone-400">
              <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-xs">No conversations yet.</p>
            </div>
          )}

          <div className="divide-y divide-warm-200">
            {conversations.map((conv) => {
              const other = getOtherParticipant(conv);
              const isSelected = selectedConversation?._id === conv._id;

              return (
                <div
                  key={conv._id}
                  onClick={() => setSelectedConversation(conv)}
                  className={`p-4 flex items-center gap-3.5 cursor-pointer transition-colors ${
                    isSelected ? 'bg-stone-100/80' : 'hover:bg-stone-50'
                  }`}
                >
                  <img
                    src={other.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'}
                    alt={other.firstName}
                    className="w-12 h-12 rounded-full object-cover border border-warm-200 flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <p className="font-bold text-sm text-charcoal-900 truncate">
                        {other.firstName} {other.lastName}
                      </p>
                      <span className="text-[10px] text-stone-400">
                        {conv.lastMessageAt ? new Date(conv.lastMessageAt).toLocaleDateString([], { month: 'short', day: 'numeric' }) : ''}
                      </span>
                    </div>

                    <p className="text-xs font-semibold text-coral-600 truncate">
                      {conv.listingId?.title || 'Trip inquiry'}
                    </p>

                    <p className="text-xs text-stone-500 truncate mt-0.5">
                      {conv.lastMessageText || 'Started conversation'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Pane: Message Thread */}
        <div className="md:col-span-8 flex flex-col justify-between h-[650px] bg-warm-50/30">
          {selectedConversation ? (
            <>
              {/* Thread Header */}
              <div className="p-4 px-6 border-b border-warm-200 bg-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={getOtherParticipant(selectedConversation).avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'}
                    alt="avatar"
                    className="w-10 h-10 rounded-full object-cover"
                  />
                  <div>
                    <h3 className="font-bold text-sm text-charcoal-900">
                      {getOtherParticipant(selectedConversation).firstName}{' '}
                      {getOtherParticipant(selectedConversation).lastName}
                    </h3>
                    <p className="text-xs text-stone-400">
                      {selectedConversation.listingId?.title}
                    </p>
                  </div>
                </div>

                {selectedConversation.bookingId && (
                  <span className="text-xs font-mono font-bold bg-stone-100 text-stone-700 px-3 py-1 rounded-full">
                    Stay: {selectedConversation.bookingId.code}
                  </span>
                )}
              </div>

              {/* Messages Body */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {messages.map((m) => {
                  const isMine = m.senderId?._id === user?._id || m.senderId === user?._id;

                  return (
                    <div
                      key={m._id}
                      className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-md p-3.5 px-4 rounded-2xl text-sm leading-relaxed shadow-sm ${
                          isMine
                            ? 'bg-charcoal-900 text-white rounded-br-none'
                            : 'bg-white border border-warm-200 text-charcoal-900 rounded-bl-none'
                        }`}
                      >
                        <p>{m.text}</p>
                        <span
                          className={`block text-[10px] mt-1 text-right ${
                            isMine ? 'text-stone-300' : 'text-stone-400'
                          }`}
                        >
                          {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Chat Input Bar */}
              <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-warm-200 flex items-center gap-3">
                <input
                  type="text"
                  placeholder="Type a message to your host or guest..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  className="flex-1 px-4 py-3 rounded-2xl border border-warm-200 text-sm focus:outline-none focus:ring-2 focus:ring-coral-500"
                />
                <button
                  type="submit"
                  disabled={!inputText.trim()}
                  className="w-11 h-11 rounded-2xl bg-coral-500 hover:bg-coral-600 text-white flex items-center justify-center shadow-md disabled:opacity-40 transition-all cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-stone-400">
              <MessageSquare className="w-12 h-12 mb-2 opacity-40" />
              <p className="text-sm font-semibold">Select a conversation to start chatting</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
