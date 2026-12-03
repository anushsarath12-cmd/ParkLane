import React, { useRef, useEffect, useCallback, useMemo } from 'react';
import { ChevronUp, ChevronDown, Calendar, Clock, Hourglass, Sparkles } from 'lucide-react';

interface WheelItem {
  value: string | number;
  label: string;
  sublabel?: string;
  disabled?: boolean;
}

interface WheelColumnProps {
  title: string;
  icon: React.ReactNode;
  items: WheelItem[];
  selectedValue: string | number;
  onSelect: (value: any) => void;
  itemHeight?: number;
}

const WheelColumn: React.FC<WheelColumnProps> = ({
  title,
  icon,
  items,
  selectedValue,
  onSelect,
  itemHeight = 44,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const isUserScrolling = useRef(false);
  const scrollTimeout = useRef<any>(null);

  const selectedIndex = useMemo(() => {
    const idx = items.findIndex((it) => it.value === selectedValue);
    return idx >= 0 ? idx : 0;
  }, [items, selectedValue]);

  // Center the selected item in the viewport
  const scrollToIndex = useCallback(
    (index: number, smooth = true) => {
      if (!containerRef.current) return;
      const targetScrollTop = index * itemHeight;
      if (Math.abs(containerRef.current.scrollTop - targetScrollTop) > 2) {
        containerRef.current.scrollTo({
          top: targetScrollTop,
          behavior: smooth ? 'smooth' : 'auto',
        });
      }
    },
    [itemHeight]
  );

  // Sync scroll position when selectedIndex changes externally
  useEffect(() => {
    if (!isUserScrolling.current) {
      scrollToIndex(selectedIndex, true);
    }
  }, [selectedIndex, scrollToIndex]);

  // Handle scroll snap detection
  const handleScroll = () => {
    if (!containerRef.current) return;
    isUserScrolling.current = true;
    if (scrollTimeout.current) clearTimeout(scrollTimeout.current);

    scrollTimeout.current = setTimeout(() => {
      if (!containerRef.current) return;
      const scrollTop = containerRef.current.scrollTop;
      const rawIndex = Math.round(scrollTop / itemHeight);
      const clampedIndex = Math.max(0, Math.min(items.length - 1, rawIndex));

      if (items[clampedIndex] && !items[clampedIndex].disabled) {
        onSelect(items[clampedIndex].value);
      }
      scrollToIndex(clampedIndex, true);
      isUserScrolling.current = false;
    }, 90);
  };

  const handleStep = (direction: -1 | 1) => {
    let nextIndex = selectedIndex + direction;
    while (nextIndex >= 0 && nextIndex < items.length && items[nextIndex].disabled) {
      nextIndex += direction;
    }
    if (nextIndex >= 0 && nextIndex < items.length) {
      onSelect(items[nextIndex].value);
      scrollToIndex(nextIndex, true);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center select-none min-w-[100px]">
      {/* Column Header */}
      <div className="flex items-center gap-1.5 text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">
        {icon}
        <span>{title}</span>
      </div>

      {/* Up Button */}
      <button
        type="button"
        onClick={() => handleStep(-1)}
        disabled={selectedIndex <= 0}
        aria-label={`Previous ${title}`}
        className="w-full py-1 flex items-center justify-center text-gray-400 hover:text-blue-600 disabled:opacity-20 disabled:hover:text-gray-400 transition-colors cursor-pointer"
      >
        <ChevronUp size={16} />
      </button>

      {/* Wheel Roller Window */}
      <div className="relative w-full h-[176px] rounded-2xl bg-gray-50/90 border border-gray-200/90 overflow-hidden shadow-inner">
        {/* Top/Bottom Gradient Shadows for 3D Roller Cylindrical Feel */}
        <div className="absolute top-0 inset-x-0 h-14 bg-gradient-to-b from-gray-100 via-gray-100/70 to-transparent pointer-events-none z-10" />
        <div className="absolute bottom-0 inset-x-0 h-14 bg-gradient-to-t from-gray-100 via-gray-100/70 to-transparent pointer-events-none z-10" />

        {/* Center Selection Lens Bar */}
        <div 
          className="absolute inset-x-1.5 top-1/2 -translate-y-1/2 h-[44px] bg-blue-600/10 border-y-2 border-blue-600/40 rounded-xl pointer-events-none z-10 shadow-xs shadow-blue-500/10" 
        />

        {/* Scrollable Container with Snap */}
        <div
          ref={containerRef}
          onScroll={handleScroll}
          className="h-full overflow-y-auto scrollbar-none snap-y snap-mandatory py-[66px] relative z-0"
        >
          {items.map((item, idx) => {
            const isSelected = idx === selectedIndex;
            const distance = Math.abs(idx - selectedIndex);

            return (
              <div
                key={`${item.value}-${idx}`}
                onClick={() => {
                  if (!item.disabled) {
                    onSelect(item.value);
                    scrollToIndex(idx, true);
                  }
                }}
                className={`h-[44px] snap-center flex flex-col items-center justify-center px-1.5 transition-all duration-150 cursor-pointer ${
                  item.disabled
                    ? 'opacity-25 cursor-not-allowed text-gray-400'
                    : isSelected
                    ? 'text-blue-600 font-extrabold scale-105'
                    : distance === 1
                    ? 'text-gray-600 font-medium opacity-70 scale-95'
                    : 'text-gray-400 font-normal opacity-40 scale-90'
                }`}
              >
                <span className="text-xs sm:text-sm truncate leading-tight tracking-tight">
                  {item.label}
                </span>
                {item.sublabel && (
                  <span
                    className={`text-[10px] leading-tight truncate ${
                      isSelected ? 'text-blue-500 font-semibold' : 'text-gray-400'
                    }`}
                  >
                    {item.sublabel}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Down Button */}
      <button
        type="button"
        onClick={() => handleStep(1)}
        disabled={selectedIndex >= items.length - 1}
        aria-label={`Next ${title}`}
        className="w-full py-1 flex items-center justify-center text-gray-400 hover:text-blue-600 disabled:opacity-20 disabled:hover:text-gray-400 transition-colors cursor-pointer"
      >
        <ChevronDown size={16} />
      </button>
    </div>
  );
};

export interface WheelTimePickerProps {
  startTime: string; // ISO string without seconds e.g. "2026-11-19T14:00"
  endTime: string;   // ISO string without seconds e.g. "2026-11-19T16:00"
  pricePerHour?: number;
  onChange: (startTime: string, endTime: string, durationHours: number) => void;
}

export const WheelTimePicker: React.FC<WheelTimePickerProps> = ({
  startTime,
  endTime,
  pricePerHour = 0,
  onChange,
}) => {
  // Parse incoming startTime or initialize defaults
  const parsedStart = useMemo(() => {
    if (startTime) {
      const d = new Date(startTime);
      if (!isNaN(d.getTime())) return d;
    }
    // Default to the next upcoming whole hour
    const now = new Date();
    now.setMinutes(0, 0, 0);
    now.setHours(now.getHours() + 1);
    return now;
  }, [startTime]);

  const parsedDuration = useMemo(() => {
    if (startTime && endTime) {
      const s = new Date(startTime).getTime();
      const e = new Date(endTime).getTime();
      if (!isNaN(s) && !isNaN(e) && e > s) {
        const diffHours = Math.round((e - s) / 3600000);
        if (diffHours >= 1 && diffHours <= 24) return diffHours;
      }
    }
    return 2; // Default 2 hours duration
  }, [startTime, endTime]);

  // Generate Date Items (Next 14 days)
  const dateItems: WheelItem[] = useMemo(() => {
    const list: WheelItem[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < 14; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);

      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const dateKey = `${year}-${month}-${day}`;

      let label = '';
      let sublabel = '';
      if (i === 0) {
        label = 'Today';
        sublabel = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      } else if (i === 1) {
        label = 'Tomorrow';
        sublabel = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      } else {
        label = d.toLocaleDateString(undefined, { weekday: 'short' });
        sublabel = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      }

      list.push({
        value: dateKey,
        label,
        sublabel,
      });
    }
    return list;
  }, []);

  // Selected date key (YYYY-MM-DD)
  const selectedDateKey = useMemo(() => {
    const year = parsedStart.getFullYear();
    const month = String(parsedStart.getMonth() + 1).padStart(2, '0');
    const day = String(parsedStart.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }, [parsedStart]);

  const selectedHour = parsedStart.getHours();

  // Generate 24 Hourly Slots (Zero Minutes: Strictly Hourly Booking)
  const hourItems: WheelItem[] = useMemo(() => {
    const items: WheelItem[] = [];
    const now = new Date();
    const isToday =
      now.getFullYear() === parsedStart.getFullYear() &&
      now.getMonth() === parsedStart.getMonth() &&
      now.getDate() === parsedStart.getDate();
    const currentHour = now.getHours();

    for (let h = 0; h < 24; h++) {
      // 12-hour display format: e.g. "2:00 PM" (no minutes!)
      const period = h >= 12 ? 'PM' : 'AM';
      const displayHour = h % 12 === 0 ? 12 : h % 12;
      const hourStr = `${displayHour}:00 ${period}`;
      const militaryStr = `${String(h).padStart(2, '0')}:00`;

      // Disable past hours if date is today
      const isPast = isToday && h <= currentHour;

      items.push({
        value: h,
        label: hourStr,
        sublabel: militaryStr,
        disabled: isPast,
      });
    }
    return items;
  }, [parsedStart]);

  // Generate Duration Options (Hourly durations: 1 hr, 2 hrs, 3 hrs ... up to 24 hrs)
  const durationItems: WheelItem[] = useMemo(() => {
    const durations = [1, 2, 3, 4, 5, 6, 8, 10, 12, 18, 24];
    return durations.map((hours) => {
      // Calculate end time label
      const endD = new Date(parsedStart);
      endD.setHours(parsedStart.getHours() + hours);

      const endPeriod = endD.getHours() >= 12 ? 'PM' : 'AM';
      const endDisplayHour = endD.getHours() % 12 === 0 ? 12 : endD.getHours() % 12;
      const endTimeLabel = `${endDisplayHour}:00 ${endPeriod}`;

      return {
        value: hours,
        label: `${hours} ${hours === 1 ? 'Hour' : 'Hours'}`,
        sublabel: `ends at ${endTimeLabel}`,
      };
    });
  }, [parsedStart]);

  // Emit updated values to parent
  const emitChange = useCallback(
    (newDateKey: string, newHour: number, newDuration: number) => {
      const [year, month, day] = newDateKey.split('-').map(Number);
      const startObj = new Date(year, month - 1, day, newHour, 0, 0);

      const endObj = new Date(startObj);
      endObj.setHours(startObj.getHours() + newDuration);

      const formatISOWithoutSeconds = (d: Date) => {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const dayStr = String(d.getDate()).padStart(2, '0');
        const h = String(d.getHours()).padStart(2, '0');
        return `${y}-${m}-${dayStr}T${h}:00`;
      };

      const startISO = formatISOWithoutSeconds(startObj);
      const endISO = formatISOWithoutSeconds(endObj);

      onChange(startISO, endISO, newDuration);
    },
    [onChange]
  );

  // Handlers for wheel selection
  const handleDateChange = (dateKey: string) => {
    emitChange(dateKey, selectedHour, parsedDuration);
  };

  const handleHourChange = (hour: number) => {
    emitChange(selectedDateKey, hour, parsedDuration);
  };

  const handleDurationChange = (duration: number) => {
    emitChange(selectedDateKey, selectedHour, duration);
  };

  // Ensure initial emission if empty
  useEffect(() => {
    if (!startTime || !endTime) {
      emitChange(selectedDateKey, selectedHour, parsedDuration);
    }
  }, [startTime, endTime, selectedDateKey, selectedHour, parsedDuration, emitChange]);

  // Computed summary
  const endDateTime = useMemo(() => {
    const end = new Date(parsedStart);
    end.setHours(parsedStart.getHours() + parsedDuration);
    return end;
  }, [parsedStart, parsedDuration]);

  const totalCalculated = useMemo(() => {
    return parsedDuration * pricePerHour;
  }, [parsedDuration, pricePerHour]);

  return (
    <div className="space-y-4">
      {/* Visual Wheel Picker 3-Column Roller */}
      <div className="bg-white p-3 sm:p-4 rounded-2xl border border-gray-200/90 shadow-xs">
        <div className="flex items-center justify-between mb-3 px-1">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
              <Clock size={16} />
            </span>
            <div>
              <p className="text-xs font-bold text-gray-800">Hourly Time Wheel</p>
              <p className="text-[11px] text-gray-500">Scroll or click items to select hour</p>
            </div>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full border border-blue-200/60">
            Hourly Only &bull; 00 Mins
          </span>
        </div>

        {/* 3 Wheel Columns Side-by-Side */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {/* Column 1: Date Wheel */}
          <WheelColumn
            title="Date"
            icon={<Calendar size={13} className="text-blue-600" />}
            items={dateItems}
            selectedValue={selectedDateKey}
            onSelect={handleDateChange}
          />

          {/* Column 2: Start Hour Wheel */}
          <WheelColumn
            title="Start Hour"
            icon={<Clock size={13} className="text-blue-600" />}
            items={hourItems}
            selectedValue={selectedHour}
            onSelect={handleHourChange}
          />

          {/* Column 3: Duration (Hours) Wheel */}
          <WheelColumn
            title="Duration"
            icon={<Hourglass size={13} className="text-blue-600" />}
            items={durationItems}
            selectedValue={parsedDuration}
            onSelect={handleDurationChange}
          />
        </div>
      </div>

      {/* Booking Period & Rate Live Calculation Pill */}
      <div className="p-3.5 bg-slate-50/90 rounded-2xl border border-gray-200/90 space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div>
            <span className="text-gray-400 font-medium block text-[10px] uppercase tracking-wider">
              Selected Schedule
            </span>
            <div className="font-bold text-gray-800 flex items-center gap-1.5 flex-wrap">
              <span>
                {parsedStart.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} at{' '}
                {parsedStart.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
              </span>
              <span className="text-gray-400">&rarr;</span>
              <span>
                {endDateTime.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} at{' '}
                {endDateTime.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
              </span>
            </div>
          </div>

          <div className="sm:text-right shrink-0">
            <span className="text-gray-400 font-medium block text-[10px] uppercase tracking-wider">
              Total Duration
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-black bg-blue-100 text-blue-800">
              {parsedDuration} {parsedDuration === 1 ? 'Hour' : 'Hours'}
            </span>
          </div>
        </div>

        {pricePerHour > 0 && (
          <div className="pt-2 border-t border-gray-200/80 flex items-center justify-between text-xs">
            <span className="text-gray-600 font-medium">
              Rate Breakdown ({parsedDuration} hrs &times; ${pricePerHour.toFixed(2)}/hr):
            </span>
            <span className="text-sm font-extrabold text-blue-600">
              ${totalCalculated.toFixed(2)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
