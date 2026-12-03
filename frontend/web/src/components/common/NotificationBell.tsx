import React, { useState, useEffect } from 'react';
import { useAuth } from '../../providers/AuthProvider';
import { Bell, Check, Trash2 } from 'lucide-react';
import { apiClient } from '../../services/apiClient';

interface AppNotification {
  id: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export const NotificationBell: React.FC = () => {
  const auth = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  const fetchNotifications = (uid: string) => {
    apiClient.get(`/notifications/user/${uid}`).then(res => {
      setNotifications(res.data);
    }).catch(err => console.error("Error fetching notifications", err));
  };

  useEffect(() => {
    if (auth.isAuthenticated && auth.user?.access_token) {
      let interval: any = null;
      apiClient.get('/users/me')
        .then(res => {
          setUserId(res.data.id);
          fetchNotifications(res.data.id);
          
          interval = setInterval(() => {
            fetchNotifications(res.data.id);
          }, 15000);
        })
        .catch(() => {
          // Ignore unauthenticated or expired token errors
        });

      return () => {
        if (interval) clearInterval(interval);
      };
    }
  }, [auth.isAuthenticated, auth.user]);

  const markAsRead = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    apiClient.post(`/notifications/${id}/read`).then(() => {
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    });
  };

  const clearAll = () => {
    if (!userId) return;
    apiClient.delete(`/notifications/user/${userId}`).then(() => {
      setNotifications([]);
    });
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2.5 text-gray-600 hover:text-blue-600 hover:bg-blue-50/80 rounded-2xl transition-all cursor-pointer border border-transparent hover:border-blue-100"
      >
        <Bell size={22} />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 bg-rose-500 text-white text-[10px] font-bold h-4 w-4 rounded-full flex items-center justify-center border-2 border-white shadow-xs">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-gray-200/90 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2">
          <div className="bg-gray-50 border-b border-gray-200 p-3 flex justify-between items-center">
            <h3 className="font-bold text-gray-800 text-sm">Notifications</h3>
            <div className="flex gap-2 items-center">
              {unreadCount > 0 && (
                <span className="text-xs text-blue-600 font-semibold bg-blue-100 px-2 py-0.5 rounded-full">
                  {unreadCount} New
                </span>
              )}
              {notifications.length > 0 && (
                <button onClick={clearAll} className="text-gray-400 hover:text-red-500 transition-colors" title="Clear all">
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          </div>
          
          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-gray-500 text-sm">
                You're all caught up!
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {notifications.map(notif => (
                  <div key={notif.id} className={`p-4 hover:bg-gray-50 transition-colors ${!notif.read ? 'bg-blue-50/50' : ''}`}>
                    <div className="flex justify-between items-start mb-1">
                      <h4 className={`text-sm ${!notif.read ? 'font-bold text-gray-900' : 'font-semibold text-gray-700'}`}>
                        {notif.title}
                      </h4>
                      {!notif.read && (
                        <button onClick={(e) => markAsRead(notif.id, e)} className="text-blue-500 hover:text-blue-700 ml-2" title="Mark as read">
                          <Check size={14} />
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed">{notif.message}</p>
                    <p className="text-[10px] text-gray-400 mt-2 font-medium">
                      {new Date(notif.createdAt).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
