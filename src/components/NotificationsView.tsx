import React, { useMemo, useState } from 'react';
import {
  Bell,
  CalendarClock,
  CheckCheck,
  CheckCircle2,
  Clock,
  FileCheck2,
  KeyRound,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { AppNotification, Booking, NotificationType } from '../types';
import { formatDateTimeRu } from '../utils/bookingLogic';

interface NotificationsViewProps {
  notifications: AppNotification[];
  bookings: Booking[];
  onMarkAsRead: (notificationId: string) => void;
  onMarkAllAsRead: () => void;
  onOpenBookingPass: (booking: Booking) => void;
}

const TYPE_META: Record<
  NotificationType,
  { label: string; colorClass: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  reminder: { label: 'Напоминание за 15 мин', colorClass: 'text-amber-700', Icon: Clock },
  created: { label: 'Новое бронирование', colorClass: 'text-emerald-700', Icon: CheckCircle2 },
  rescheduled: { label: 'Перенос времени', colorClass: 'text-blue-700', Icon: CalendarClock },
  cancelled: { label: 'Отмена брони', colorClass: 'text-slate-600', Icon: XCircle },
  bumped: { label: 'Приоритет преподавателя', colorClass: 'text-red-700', Icon: ShieldAlert },
  completed: { label: 'Возврат ключа', colorClass: 'text-emerald-700', Icon: KeyRound },
};

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  notifications,
  bookings,
  onMarkAsRead,
  onMarkAllAsRead,
  onOpenBookingPass,
}) => {
  const [filter, setFilter] = useState<'all' | 'unread' | 'reminder'>('all');

  const bookingById = useMemo(() => new Map(bookings.map((b) => [b.id, b])), [bookings]);

  const sorted = useMemo(
    () =>
      [...notifications].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [notifications],
  );

  const unreadCount = useMemo(() => sorted.filter((n) => !n.read).length, [sorted]);
  const reminderCount = useMemo(
    () => sorted.filter((n) => n.type === 'reminder').length,
    [sorted],
  );

  const visible = useMemo(() => {
    if (filter === 'unread') return sorted.filter((n) => !n.read);
    if (filter === 'reminder') return sorted.filter((n) => n.type === 'reminder');
    return sorted;
  }, [sorted, filter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Уведомления</h1>
          <p className="mt-1 text-sm text-slate-600">
            Оповещения о создании, переносе, отмене броней и напоминания за 15 минут до начала.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllAsRead}
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 sm:self-auto"
          >
            <CheckCheck className="h-4 w-4 text-slate-500" />
            Отметить все как прочитанные ({unreadCount})
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1 w-fit">
        {(
          [
            ['all', 'Все', sorted.length],
            ['unread', 'Непрочитанные', unreadCount],
            ['reminder', 'Напоминания', reminderCount],
          ] as ['all' | 'unread' | 'reminder', string, number][]
        ).map(([key, label, count]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
              filter === key
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>{label}</span>
            <span className="font-mono text-[11px] text-slate-500 tabular-nums">{count}</span>
          </button>
        ))}
      </div>

      {/* Notifications List */}
      {visible.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <Bell className="mx-auto h-7 w-7 text-slate-300" />
          <p className="mt-3 text-base font-semibold text-slate-900">Уведомлений нет</p>
          <p className="mt-1 text-sm text-slate-500">
            {filter === 'unread'
              ? 'Все уведомления уже прочитаны.'
              : 'Новые оповещения о бронях и напоминания появятся здесь автоматически.'}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {visible.map((item) => {
            const meta = TYPE_META[item.type];
            const Icon = meta.Icon;
            const linkedBooking = item.bookingId ? bookingById.get(item.bookingId) : undefined;

            return (
              <article
                key={item.id}
                className={`p-5 ${!item.read ? 'bg-blue-50/35' : 'bg-white'}`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                      <span className={`inline-flex items-center gap-1.5 font-semibold ${meta.colorClass}`}>
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        {meta.label}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="font-mono text-slate-500 tabular-nums">
                        {formatDateTimeRu(item.createdAt)}
                      </span>
                      {!item.read && (
                        <>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span className="font-semibold text-blue-700">Новое</span>
                        </>
                      )}
                    </div>

                    <h2 className="text-base font-semibold text-slate-900">{item.title}</h2>
                    <p className="max-w-3xl text-sm leading-relaxed text-slate-600">{item.message}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {linkedBooking && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!item.read) onMarkAsRead(item.id);
                          onOpenBookingPass(linkedBooking);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-50 whitespace-nowrap"
                      >
                        <FileCheck2 className="h-3.5 w-3.5" />
                        Открыть пропуск
                      </button>
                    )}
                    {!item.read && (
                      <button
                        type="button"
                        onClick={() => onMarkAsRead(item.id)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                      >
                        Прочитано
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
