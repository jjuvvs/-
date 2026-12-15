import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Wrench,
} from 'lucide-react';
import { Booking, BookingDraftPrefill, Room, ScheduleItem, User } from '../types';
import {
  DAY_NAMES_SHORT,
  MONTH_NAMES_NOM,
  addDaysISO,
  formatDateISO,
  formatRussianDate,
  getDayOfWeekMon1,
  minutesToTime,
  parseISODate,
  timeToMinutes,
} from '../utils/bookingLogic';

type CalendarMode = 'day' | 'week' | 'month';

interface CalendarEvent {
  id: string;
  kind: 'schedule' | 'booking';
  roomId: string;
  roomNumber: string;
  date: string;
  startTime: string;
  endTime: string;
  title: string;
  subtitle: string;
  isOwnBooking?: boolean;
  booking?: Booking;
}

interface CalendarViewProps {
  rooms: Room[];
  schedule: ScheduleItem[];
  bookings: Booking[];
  currentUser: User;
  initialRoomFilter?: string;
  onStartBooking: (prefill: BookingDraftPrefill) => void;
  onOpenPass: (booking: Booking) => void;
}

const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

export const CalendarView: React.FC<CalendarViewProps> = ({
  rooms,
  schedule,
  bookings,
  currentUser,
  initialRoomFilter = 'all',
  onStartBooking,
  onOpenPass,
}) => {
  const todayStr = formatDateISO(new Date());
  const [mode, setMode] = useState<CalendarMode>('day');
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [roomFilter, setRoomFilter] = useState<string>(initialRoomFilter);

  const roomById = useMemo(() => new Map(rooms.map((r) => [r.id, r])), [rooms]);

  const visibleRooms = useMemo(() => {
    if (roomFilter === 'all') return rooms;
    return rooms.filter((r) => r.id === roomFilter);
  }, [rooms, roomFilter]);

  const getEventsForDate = (dateStr: string, targetRoomId: string | 'all'): CalendarEvent[] => {
    const dow = getDayOfWeekMon1(dateStr);
    const events: CalendarEvent[] = [];

    for (const cls of schedule) {
      if (cls.dayOfWeek !== dow) continue;
      if (targetRoomId !== 'all' && cls.roomId !== targetRoomId) continue;
      const room = roomById.get(cls.roomId);
      events.push({
        id: `${cls.id}-${dateStr}`,
        kind: 'schedule',
        roomId: cls.roomId,
        roomNumber: room?.number || cls.roomId,
        date: dateStr,
        startTime: cls.startTime,
        endTime: cls.endTime,
        title: `${cls.groupName} · ${cls.subject}`,
        subtitle: `Учебное занятие · ${cls.lecturer}`,
      });
    }

    for (const b of bookings) {
      if (b.status !== 'active' || b.date !== dateStr) continue;
      if (targetRoomId !== 'all' && b.roomId !== targetRoomId) continue;
      const room = roomById.get(b.roomId);
      events.push({
        id: b.id,
        kind: 'booking',
        roomId: b.roomId,
        roomNumber: room?.number || b.roomId,
        date: dateStr,
        startTime: b.startTime,
        endTime: b.endTime,
        title: b.purpose,
        subtitle: `${b.userName} (${b.userRole === 'teacher' ? 'преп.' : b.userRole === 'student' ? 'студ.' : 'дисп.'})`,
        isOwnBooking: b.userId === currentUser.id,
        booking: b,
      });
    }

    return events.sort((a, b) => a.startTime.localeCompare(b.startTime));
  };

  const shiftDate = (direction: -1 | 1) => {
    const d = parseISODate(selectedDate);
    if (mode === 'day') {
      setSelectedDate(addDaysISO(d, direction));
    } else if (mode === 'week') {
      setSelectedDate(addDaysISO(d, direction * 7));
    } else {
      const nextMonth = new Date(d.getFullYear(), d.getMonth() + direction, 1, 12, 0, 0);
      setSelectedDate(formatDateISO(nextMonth));
    }
  };

  // Compute week days (Mon..Sun) containing selectedDate
  const weekDates = useMemo(() => {
    const dow = getDayOfWeekMon1(selectedDate);
    const base = parseISODate(selectedDate);
    const mondayOffset = -(dow - 1);
    return Array.from({ length: 7 }, (_, i) => addDaysISO(base, mondayOffset + i));
  }, [selectedDate]);

  // Compute month grid (6 rows x 7 cols starting Monday)
  const monthGrid = useMemo(() => {
    const d = parseISODate(selectedDate);
    const year = d.getFullYear();
    const month = d.getMonth();
    const firstOfMonth = new Date(year, month, 1, 12, 0, 0);
    const firstDow = getDayOfWeekMon1(formatDateISO(firstOfMonth));
    const gridStartOffset = -(firstDow - 1);
    return Array.from({ length: 42 }, (_, idx) => {
      const iso = addDaysISO(firstOfMonth, gridStartOffset + idx);
      const cellDate = parseISODate(iso);
      return {
        iso,
        dayNum: cellDate.getDate(),
        inCurrentMonth: cellDate.getMonth() === month,
      };
    });
  }, [selectedDate]);

  const headerPeriodLabel = useMemo(() => {
    if (mode === 'day') {
      return formatRussianDate(selectedDate, true);
    }
    if (mode === 'week') {
      const start = parseISODate(weekDates[0]);
      const end = parseISODate(weekDates[6]);
      return `${start.getDate()}.${String(start.getMonth() + 1).padStart(2, '0')} — ${end.getDate()}.${String(
        end.getMonth() + 1,
      ).padStart(2, '0')}.${end.getFullYear()}`;
    }
    const d = parseISODate(selectedDate);
    return `${MONTH_NAMES_NOM[d.getMonth()]} ${d.getFullYear()}`;
  }, [mode, selectedDate, weekDates]);

  const handleEventClick = (ev: CalendarEvent) => {
    if (ev.kind === 'booking' && ev.booking) {
      onOpenPass(ev.booking);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Календарь занятости</h1>
          <p className="mt-1 text-sm text-slate-600">
            Учебное расписание и активные бронирования аудиторного фонда.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onStartBooking({
              roomId: roomFilter !== 'all' ? roomFilter : undefined,
              date: selectedDate,
            })
          }
          className="inline-flex items-center gap-2 self-start rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0 lg:self-auto"
        >
          <Plus className="h-4 w-4" />
          Забронировать слот
        </button>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Date Navigation */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white">
            <button
              type="button"
              onClick={() => shiftDate(-1)}
              aria-label="Предыдущий период"
              className="p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(todayStr)}
              className="border-x border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              Сегодня
            </button>
            <button
              type="button"
              onClick={() => shiftDate(1)}
              aria-label="Следующий период"
              className="p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <span className="ml-1 text-sm font-semibold text-slate-900 tabular-nums">
            {headerPeriodLabel}
          </span>
        </div>

        {/* Room filter + View Mode */}
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Фильтр по аудитории"
            value={roomFilter}
            onChange={(e) => setRoomFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
          >
            <option value="all">Все аудитории ({rooms.length})</option>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                Ауд. {r.number} — {r.building}
                {r.status === 'maintenance' ? ' (на ремонте)' : ''}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(
              [
                ['day', 'День'],
                ['week', 'Неделя'],
                ['month', 'Месяц'],
              ] as [CalendarMode, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setMode(key)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                  mode === key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600">
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded-xs border border-slate-400 bg-slate-200" />
          Учебное расписание (высший приоритет)
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded-xs border border-blue-600 bg-blue-100" />
          Ваши бронирования
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded-xs border border-sky-400 bg-sky-50" />
          Бронирования других пользователей
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded-xs border border-red-300 bg-red-50" />
          Аудитория на ремонте
        </span>
      </div>

      {/* DAY VIEW */}
      {mode === 'day' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <div
            className="grid min-w-[760px]"
            style={{
              gridTemplateColumns: `72px repeat(${visibleRooms.length}, minmax(150px, 1fr))`,
            }}
          >
            {/* Header Row */}
            <div className="border-b border-r border-slate-200 bg-slate-50 px-3 py-3 text-xs font-medium text-slate-500">
              Время
            </div>
            {visibleRooms.map((room) => (
              <div
                key={room.id}
                className={`border-b border-r border-slate-200 px-3 py-3 last:border-r-0 ${
                  room.status === 'maintenance' ? 'bg-red-50/50' : 'bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 tabular-nums">Ауд. {room.number}</span>
                  {room.status === 'maintenance' ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-red-700">
                      <Wrench className="h-3 w-3" />
                      Ремонт
                    </span>
                  ) : (
                    <span className="font-mono text-xs text-slate-500 tabular-nums">{room.capacity} м.</span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-xs text-slate-500">{room.building}</p>
              </div>
            ))}

            {/* Body Grid: Time column + Room columns */}
            <div className="relative border-r border-slate-200 bg-slate-50/40">
              {HOURS.map((hour) => (
                <div
                  key={hour}
                  className="h-14 border-b border-slate-100 px-2.5 pt-1 font-mono text-xs text-slate-500 tabular-nums"
                >
                  {String(hour).padStart(2, '0')}:00
                </div>
              ))}
            </div>

            {visibleRooms.map((room) => {
              const events = getEventsForDate(selectedDate, room.id);
              const isMaintenance = room.status === 'maintenance';
              const dayStartMin = HOURS[0] * 60;
              const pxPerMin = 56 / 60; // h-14 = 56px per hour

              return (
                <div
                  key={room.id}
                  className={`relative border-r border-slate-200 last:border-r-0 ${
                    isMaintenance ? 'bg-red-50/30' : 'bg-white'
                  }`}
                >
                  {/* Clickable hourly slots */}
                  {HOURS.map((hour) => {
                    const startStr = `${String(hour).padStart(2, '0')}:00`;
                    const endStr = minutesToTime(Math.min(hour * 60 + 90, 21 * 60));
                    return (
                      <button
                        key={hour}
                        type="button"
                        disabled={isMaintenance}
                        onClick={() =>
                          onStartBooking({
                            roomId: room.id,
                            date: selectedDate,
                            startTime: startStr,
                            endTime: endStr,
                          })
                        }
                        title={
                          isMaintenance
                            ? 'Аудитория на ремонте'
                            : `Забронировать ауд. ${room.number} с ${startStr}`
                        }
                        className={`block h-14 w-full border-b border-slate-100 text-left ${
                          isMaintenance ? 'cursor-not-allowed' : 'hover:bg-blue-50/40'
                        }`}
                      />
                    );
                  })}

                  {/* Maintenance notice overlay */}
                  {isMaintenance && (
                    <div className="pointer-events-none absolute inset-x-2 top-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                      <p className="font-semibold">Аудитория на ремонте</p>
                      <p className="mt-0.5 text-red-700">{room.maintenanceNote}</p>
                    </div>
                  )}

                  {/* Scheduled & Booked Blocks */}
                  {events.map((ev) => {
                    const top = Math.max(0, (timeToMinutes(ev.startTime) - dayStartMin) * pxPerMin);
                    const height = Math.max(
                      32,
                      (timeToMinutes(ev.endTime) - timeToMinutes(ev.startTime)) * pxPerMin,
                    );

                    const styleClass =
                      ev.kind === 'schedule'
                        ? 'border-slate-300 bg-slate-100 text-slate-900'
                        : ev.isOwnBooking
                          ? 'border-blue-600 bg-blue-50 text-blue-950 hover:bg-blue-100/80 cursor-pointer'
                          : 'border-sky-300 bg-sky-50/90 text-slate-900 hover:bg-sky-100/70 cursor-pointer';

                    return (
                      <div
                        key={ev.id}
                        role={ev.kind === 'booking' ? 'button' : undefined}
                        tabIndex={ev.kind === 'booking' ? 0 : undefined}
                        onClick={() => handleEventClick(ev)}
                        onKeyDown={(e) => {
                          if (ev.kind === 'booking' && (e.key === 'Enter' || e.key === ' ')) {
                            e.preventDefault();
                            handleEventClick(ev);
                          }
                        }}
                        style={{ top: `${top + 2}px`, height: `${height - 4}px` }}
                        className={`absolute inset-x-1.5 overflow-hidden rounded-md border px-2 py-1 text-left ${styleClass}`}
                      >
                        <div className="font-mono text-[11px] font-medium opacity-80 tabular-nums">
                          {ev.startTime}–{ev.endTime}
                        </div>
                        <div className="truncate text-xs font-semibold">{ev.title}</div>
                        {height >= 54 && (
                          <div className="truncate text-[11px] opacity-75">{ev.subtitle}</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* WEEK VIEW */}
      {mode === 'week' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <div className="grid min-w-[840px] grid-cols-7 divide-x divide-slate-200">
            {weekDates.map((iso, idx) => {
              const d = parseISODate(iso);
              const isToday = iso === todayStr;
              const events = getEventsForDate(iso, roomFilter);

              return (
                <div key={iso} className="flex min-h-[380px] flex-col">
                  <div
                    className={`border-b border-slate-200 px-3 py-3 ${
                      isToday ? 'bg-blue-50/70' : 'bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-500">{DAY_NAMES_SHORT[idx]}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDate(iso);
                          setMode('day');
                        }}
                        className={`font-mono text-sm font-semibold tabular-nums ${
                          isToday ? 'text-blue-700' : 'text-slate-900 hover:text-blue-700'
                        }`}
                      >
                        {d.getDate()}.{String(d.getMonth() + 1).padStart(2, '0')}
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 space-y-2 p-2.5">
                    {events.length === 0 ? (
                      <p className="py-4 text-center text-xs text-slate-400">Свободно</p>
                    ) : (
                      events.map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() =>
                            ev.kind === 'booking'
                              ? handleEventClick(ev)
                              : (setSelectedDate(iso), setMode('day'))
                          }
                          className={`block w-full rounded-md border px-2.5 py-2 text-left text-xs ${
                            ev.kind === 'schedule'
                              ? 'border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200/70'
                              : ev.isOwnBooking
                                ? 'border-blue-500 bg-blue-50 text-blue-950 hover:bg-blue-100/70'
                                : 'border-sky-300 bg-sky-50 text-slate-900 hover:bg-sky-100/70'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 font-mono text-[11px] tabular-nums">
                            <span>{ev.startTime}–{ev.endTime}</span>
                            <span className="font-semibold">А.{ev.roomNumber}</span>
                          </div>
                          <p className="mt-1 line-clamp-2 font-medium leading-snug">{ev.title}</p>
                          <p className="mt-0.5 truncate text-[11px] opacity-75">{ev.subtitle}</p>
                        </button>
                      ))
                    )}
                  </div>

                  <div className="border-t border-slate-100 p-2">
                    <button
                      type="button"
                      onClick={() =>
                        onStartBooking({
                          roomId: roomFilter !== 'all' ? roomFilter : undefined,
                          date: iso,
                        })
                      }
                      className="w-full rounded-md py-1 text-xs font-medium text-slate-500 hover:bg-slate-50 hover:text-blue-700"
                    >
                      + Бронь
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MONTH VIEW */}
      {mode === 'month' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <div className="min-w-[760px]">
            <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-xs font-medium text-slate-500">
              {DAY_NAMES_SHORT.map((day) => (
                <div key={day} className="border-r border-slate-200 py-2.5 last:border-r-0">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 divide-x divide-y divide-slate-200">
              {monthGrid.map((cell) => {
                const events = getEventsForDate(cell.iso, roomFilter);
                const isToday = cell.iso === todayStr;
                const isSelected = cell.iso === selectedDate;

                return (
                  <div
                    key={cell.iso}
                    className={`min-h-[112px] p-2 ${
                      !cell.inCurrentMonth
                        ? 'bg-slate-50/70 text-slate-400'
                        : isToday
                          ? 'bg-blue-50/40'
                          : 'bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDate(cell.iso);
                          setMode('day');
                        }}
                        className={`font-mono text-xs font-semibold tabular-nums ${
                          isToday
                            ? 'text-blue-700 underline underline-offset-2'
                            : isSelected
                              ? 'text-slate-900'
                              : cell.inCurrentMonth
                                ? 'text-slate-700 hover:text-blue-700'
                                : 'text-slate-400'
                        }`}
                      >
                        {cell.dayNum}
                      </button>
                      {events.length > 0 && (
                        <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                          {events.length}
                        </span>
                      )}
                    </div>

                    <div className="mt-1.5 space-y-1">
                      {events.slice(0, 3).map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() =>
                            ev.kind === 'booking'
                              ? handleEventClick(ev)
                              : (setSelectedDate(cell.iso), setMode('day'))
                          }
                          className={`block w-full truncate rounded-xs border px-1.5 py-0.5 text-left text-[11px] ${
                            ev.kind === 'schedule'
                              ? 'border-slate-300 bg-slate-100 text-slate-700'
                              : ev.isOwnBooking
                                ? 'border-blue-500 bg-blue-50 text-blue-900'
                                : 'border-sky-300 bg-sky-50 text-slate-800'
                          }`}
                        >
                          <span className="font-mono tabular-nums">{ev.startTime}</span>{' '}
                          А.{ev.roomNumber} · {ev.kind === 'schedule' ? 'Пара' : 'Бронь'}
                        </button>
                      ))}
                      {events.length > 3 && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDate(cell.iso);
                            setMode('day');
                          }}
                          className="block text-[11px] font-medium text-blue-700 hover:underline"
                        >
                          Ещё {events.length - 3}…
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
