import React, { useState, useEffect } from 'react';
import { Clock, AlertTriangle, Hourglass, CheckCircle2, XCircle } from 'lucide-react';

interface LiveBookingClockProps {
  startTime: string;
  endTime: string;
  status: string;
}

export const LiveBookingClock: React.FC<LiveBookingClockProps> = ({ startTime, endTime, status }) => {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const startMs = new Date(startTime).getTime();
  const endMs = new Date(endTime).getTime();

  // Helper to format remaining time nicely
  const formatDuration = (ms: number) => {
    if (ms <= 0) return '00:00:00';
    const totalSecs = Math.floor(ms / 1000);
    const days = Math.floor(totalSecs / 86400);
    const hours = Math.floor((totalSecs % 86400) / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;

    const pad = (n: number) => n.toString().padStart(2, '0');

    if (days > 0) {
      return `${days}d ${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`;
    }
    return `${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`;
  };

  // Status is COMPLETED or CANCELLED
  if (status === 'COMPLETED') {
    return (
      <div className="flex items-center gap-2 p-2.5 bg-gray-100 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600">
        <CheckCircle2 size={16} className="text-gray-500 shrink-0" />
        <span>Parking Session Completed</span>
      </div>
    );
  }

  if (status === 'CANCELLED') {
    return (
      <div className="flex items-center gap-2 p-2.5 bg-rose-50 rounded-xl border border-rose-200 text-xs font-semibold text-rose-700">
        <XCircle size={16} className="text-rose-500 shrink-0" />
        <span>Booking Cancelled</span>
      </div>
    );
  }

  const isCurrentlyActive = status === 'ACTIVE' || (status === 'CONFIRMED' && now >= startMs && now <= endMs);
  const isBeforeUtilization = now < startMs && (status === 'CONFIRMED' || status === 'HOLD');
  const isOverstay = (status === 'ACTIVE' || status === 'CONFIRMED') && now > endMs;

  // 1. ACTIVE UTILIZATION: Deadline Clock
  if (isCurrentlyActive && !isOverstay) {
    const remainingMs = endMs - now;
    const totalDuration = endMs - startMs;
    const elapsed = now - startMs;
    const progressPercent = Math.min(100, Math.max(0, (elapsed / totalDuration) * 100));
    const isUrgent = remainingMs < 15 * 60 * 1000; // Less than 15 mins

    return (
      <div className={`p-3.5 rounded-2xl border transition-all ${
        isUrgent 
          ? 'bg-amber-50/90 border-amber-300 text-amber-950 shadow-sm' 
          : 'bg-emerald-50/90 border-emerald-300 text-emerald-950 shadow-sm'
      }`}>
        <div className="flex justify-between items-center mb-1.5">
          <span className="text-[11px] font-extrabold uppercase tracking-wider flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full animate-ping ${isUrgent ? 'bg-amber-500' : 'bg-emerald-500'}`} />
            {isUrgent ? '⚠️ Session Ending Soon' : '🟢 Space In Use &bull; Live Deadline'}
          </span>
          <span className="font-mono text-xs font-black tracking-wider">
            {formatDuration(remainingMs)}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-black/10 rounded-full h-1.5 overflow-hidden mb-1.5">
          <div 
            className={`h-full rounded-full transition-all duration-1000 ${
              isUrgent ? 'bg-amber-500' : 'bg-emerald-600'
            }`} 
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="flex justify-between items-center text-[10px] text-gray-600">
          <span>Started {new Date(startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          <span className="font-semibold text-gray-800">
            Deadline: {new Date(endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>
    );
  }

  // 2. OVERSTAY: Deadline Passed
  if (isOverstay) {
    const overdueMs = now - endMs;
    return (
      <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-300 text-rose-950 shadow-sm animate-pulse">
        <div className="flex justify-between items-center">
          <span className="text-[11px] font-extrabold uppercase tracking-wider flex items-center gap-1.5 text-rose-700">
            <AlertTriangle size={15} className="text-rose-600 shrink-0" />
            Parking Deadline Exceeded
          </span>
          <span className="font-mono text-xs font-black text-rose-700">
            +{formatDuration(overdueMs)}
          </span>
        </div>
        <p className="text-[10px] text-rose-600 mt-1">
          Please vacate the spot or extend your reservation to avoid penalties.
        </p>
      </div>
    );
  }

  // 3. BEFORE UTILIZATION: Pre-arrival Countdown Clock
  if (isBeforeUtilization) {
    const untilStartMs = startMs - now;
    return (
      <div className="p-3.5 rounded-2xl bg-blue-50/90 border border-blue-200 text-blue-950 shadow-sm">
        <div className="flex justify-between items-center mb-1">
          <span className="text-[11px] font-extrabold uppercase tracking-wider flex items-center gap-1.5 text-blue-800">
            <Hourglass size={14} className="text-blue-600 animate-spin" style={{ animationDuration: '6s' }} />
            Time Before Parking
          </span>
          <span className="font-mono text-xs font-black text-blue-900 tracking-wider">
            {formatDuration(untilStartMs)}
          </span>
        </div>
        <div className="flex justify-between items-center text-[10px] text-blue-700 mt-1">
          <span>Arrive by {new Date(startTime).toLocaleDateString()}</span>
          <span className="font-semibold">
            Ready at {new Date(startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 p-2.5 bg-gray-50 rounded-xl border border-gray-200 text-xs text-gray-500 font-mono">
      <Clock size={14} />
      <span>Scheduled Booking</span>
    </div>
  );
};
