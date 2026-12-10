import React, { useState, useEffect, useCallback } from 'react';
import { nodeApi } from '../services/api';
import { Bell, CheckCheck, ShieldAlert, ShieldCheck, Truck, FileText, CheckCircle2 } from 'lucide-react';

export default function NotificationBell({ onNavigate }) {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = useCallback(async () => {
    try {
      const { data } = await nodeApi.get('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Ignore transient polling failures
    }
  }, []);

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(loadNotifications, 8000);
    return () => clearInterval(timer);
  }, [loadNotifications]);

  const markRead = async (notif) => {
    try {
      if (!notif.isRead) {
        await nodeApi.patch(`/notifications/${notif._id}/read`);
        loadNotifications();
      }
      if (notif.type === 'invoice_sent' && onNavigate) onNavigate('invoices');
      else if (notif.relatedTrip && onNavigate) onNavigate('routes');
      setOpen(false);
    } catch {
      setOpen(false);
    }
  };

  const markAllRead = async () => {
    try {
      await nodeApi.patch('/notifications/read-all');
      loadNotifications();
    } catch {
      // ignore
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'sobriety_alert':
        return <ShieldAlert size={15} className="text-rose-600 shrink-0 mt-0.5" />;
      case 'sobriety_verified':
        return <ShieldCheck size={15} className="text-emerald-600 shrink-0 mt-0.5" />;
      case 'trip_completed':
        return <CheckCircle2 size={15} className="text-emerald-600 shrink-0 mt-0.5" />;
      case 'invoice_sent':
        return <FileText size={15} className="text-indigo-600 shrink-0 mt-0.5" />;
      default:
        return <Truck size={15} className="text-indigo-600 shrink-0 mt-0.5" />;
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition"
        aria-label="Notifications"
      >
        <Bell size={16} />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed left-3 right-3 top-16 sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96 bg-white text-slate-900 rounded-xl shadow-2xl border border-slate-200 z-50 overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Live Alerts ({unreadCount} Unread)
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
              >
                <CheckCheck size={13} /> Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-500">No notifications yet.</p>
            ) : (
              notifications.map((n) => (
                <button
                  key={n._id}
                  type="button"
                  onClick={() => markRead(n)}
                  className={`w-full text-left p-3.5 hover:bg-slate-50 transition flex gap-2.5 ${
                    n.isRead ? 'opacity-75' : 'bg-indigo-50/40'
                  }`}
                >
                  {getIcon(n.type)}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-slate-800 truncate">{n.title}</p>
                      {!n.isRead && <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0" />}
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{n.message}</p>
                    <p className="text-[10px] text-slate-400 mt-1">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
