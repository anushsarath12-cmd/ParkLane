import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../providers/AuthProvider';
import { Send, X, MessageCircle } from 'lucide-react';
import { apiClient } from '../../services/apiClient';

interface ChatMessage {
  id?: string;
  reservationId: string;
  senderId: string;
  content: string;
  createdAt?: string;
}

interface ChatBoxProps {
  reservationId: string;
  isOpen: boolean;
  onClose: () => void;
}

export const ChatBox: React.FC<ChatBoxProps> = ({ reservationId, isOpen, onClose }) => {
  const auth = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [userId, setUserId] = useState<string | null>(null);
  const ws = useRef<WebSocket | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (auth.user?.access_token) {
      apiClient.get('/users/me').then(res => setUserId(res.data.id));
    }
  }, [auth.user]);

  useEffect(() => {
    if (isOpen && reservationId) {
      // 1. Fetch History
      apiClient.get(`/chat/history/${reservationId}`).then(res => {
        setMessages(res.data);
      });

      // 2. Connect WebSocket
      const socket = new WebSocket('ws://localhost:8081/ws/chat');
      ws.current = socket;

      socket.onopen = () => {
        socket.send(JSON.stringify({ type: 'JOIN', reservationId }));
      };

      socket.onmessage = (event) => {
        const msg: ChatMessage = JSON.parse(event.data);
        setMessages(prev => [...prev, msg]);
      };

      return () => {
        socket.close();
      };
    }
  }, [isOpen, reservationId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !ws.current || !userId) return;

    ws.current.send(JSON.stringify({
      type: 'CHAT',
      reservationId,
      senderId: userId,
      content: input.trim()
    }));
    setInput('');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-0 right-8 sm:right-24 w-84 h-[440px] bg-white rounded-t-3xl shadow-2xl border border-gray-200 flex flex-col z-[10000] overflow-hidden animate-in slide-in-from-bottom-10">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-3.5 flex justify-between items-center shadow-sm">
        <div className="flex items-center">
          <MessageCircle size={18} className="mr-2 text-blue-200" />
          <h3 className="font-extrabold text-sm tracking-tight">Booking Chat</h3>
        </div>
        <button onClick={onClose} className="text-blue-100 hover:text-white p-1 rounded-full hover:bg-white/10 transition-colors cursor-pointer">
          <X size={18} />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 bg-gray-50 flex flex-col gap-3" ref={scrollRef}>
        {messages.map((msg, idx) => {
          const isMe = msg.senderId?.toLowerCase() === userId?.toLowerCase();
          return (
            <div key={idx} className={`max-w-[85%] p-2.5 rounded-lg text-sm shadow-sm ${
              isMe 
                ? 'bg-blue-600 text-white self-end rounded-br-none' 
                : 'bg-white text-gray-800 self-start rounded-bl-none border border-gray-200'
            }`}>
              {msg.content}
            </div>
          );
        })}
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-full text-gray-400 text-sm text-center italic px-4">
            No messages yet. Send a message to coordinate check-in!
          </div>
        )}
      </div>

      {/* Input Form */}
      <form onSubmit={sendMessage} className="p-3 bg-white border-t border-gray-100 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Type a message..."
          className="flex-1 border border-gray-200 rounded-full px-4 py-2 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-gray-50"
        />
        <button 
          type="submit" 
          disabled={!input.trim()}
          className="bg-blue-600 text-white p-2 rounded-full hover:bg-blue-700 disabled:opacity-50 disabled:bg-gray-300 transition-colors shadow-sm"
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
};
