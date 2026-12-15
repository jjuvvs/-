import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  FileCheck2,
  KeyRound,
  Plus,
  ShieldAlert,
  X,
  XCircle,
} from 'lucide-react';
import { Booking, BookingStatus, Equipment, Room, ScheduleItem, User } from '../types';
import {
  formatRussianDate,
  getBookingStatusLabel,
  validateBookingRequest,
} from '../utils/bookingLogic';

interface MyBookingsViewProps {
  currentUser: User;
  rooms: Room[];
  equipment: Equipment[];
  schedule: ScheduleItem[];
  bookings: Booking[];
  onOpenPass: (booking: Booking) => void;
  onCancelBooking: (bookingId: string, reason: string) => void;
  onRescheduleBooking: (params: {
    bookingId: string;
    date: string;
    startTime: string;
    endTime: string;
    bumpedBookings: Booking[];
  }) => void;
  onStartNewBooking: () => void;
}

export const MyBookingsView: React.FC<MyBookingsViewProps> = ({
  currentUser,
  rooms,
  equipment,
  schedule,
  bookings,
  onOpenPass,
  onCancelBooking,
  onRescheduleBooking,
  onStartNewBooking,
}) => {
  const [statusTab, setStatusTab] = useState<'all' | BookingStatus>('all');
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancelReasonText, setCancelReasonText] = useState<string>('');

  // Reschedule modal state
  const [rescheduleTarget, setRescheduleTarget] = useState<Booking | null>(null);
  const [newDate, setNewDate] = useState<string>('');
  const [newStart, setNewStart] = useState<string>('');
  const [newEnd, setNewEnd] = useState<string>('');
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);
  const [rescheduleOverride, setRescheduleOverride] = useState<{
    warning: string;
    bumpedBookings: Booking[];
  } | null>(null);

  const roomById = useMemo(() => new Map(rooms.map((r) => [r.id, r])), [rooms]);

  const userBookings = useMemo(
    () =>
      bookings
        .filter((b) => b.userId === currentUser.id)
        .sort((a, b) => `${b.date} ${b.startTime}`.localeCompare(`${a.date} ${a.startTime}`)),
    [bookings, currentUser.id],
  );

  const counts = useMemo(
    () => ({
      all: userBookings.length,
      active: userBookings.filter((b) => b.status === 'active').length,
      completed: userBookings.filter((b) => b.status === 'completed').length,
      cancelled: userBookings.filter((b) => b.status === 'cancelled').length,
    }),
    [userBookings],
  );

  const filteredBookings = useMemo(() => {
    if (statusTab === 'all') return userBookings;
    return userBookings.filter((b) => b.status === statusTab);
  }, [userBookings, statusTab]);

  const openRescheduleModal = (booking: Booking) => {
    setRescheduleTarget(booking);
    setNewDate(booking.date);
    setNewStart(booking.startTime);
    setNewEnd(booking.endTime);
    setRescheduleError(null);
    setRescheduleOverride(null);
  };

  const handleRescheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    setRescheduleError(null);
    setRescheduleOverride(null);

    const validation = validateBookingRequest({
      roomId: rescheduleTarget.roomId,
      date: newDate,
      startTime: newStart,
      endTime: newEnd,
      equipmentIds: rescheduleTarget.equipmentIds,
      currentUser,
      rooms,
      equipment,
      schedule,
      bookings,
      excludeBookingId: rescheduleTarget.id,
    });

    if (validation.requiresTeacherOverride && validation.bumpedBookings && validation.overrideWarning) {
      setRescheduleOverride({
        warning: validation.overrideWarning,
        bumpedBookings: validation.bumpedBookings,
      });
      return;
    }

    if (!validation.ok) {
      setRescheduleError(validation.error || 'Выбранное время недоступно.');
      return;
    }

    onRescheduleBooking({
      bookingId: rescheduleTarget.id,
      date: newDate,
      startTime: newStart,
      endTime: newEnd,
      bumpedBookings: [],
    });
    setRescheduleTarget(null);
  };

  const confirmRescheduleOverride = () => {
    if (!rescheduleTarget || !rescheduleOverride) return;
    onRescheduleBooking({
      bookingId: rescheduleTarget.id,
      date: newDate,
      startTime: newStart,
      endTime: newEnd,
      bumpedBookings: rescheduleOverride.bumpedBookings,
    });
    setRescheduleTarget(null);
    setRescheduleOverride(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Личный кабинет</h1>
          <p className="mt-1 text-sm text-slate-600">
            {currentUser.name} · {currentUser.roleLabel} · управление собственными бронированиями.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartNewBooking}
          className="inline-flex items-center gap-2 self-start rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0 sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Новое бронирование
        </button>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1 w-fit">
        {(
          [
            ['all', 'Все', counts.all],
            ['active', 'Активные', counts.active],
            ['completed', 'Завершённые', counts.completed],
            ['cancelled', 'Отменённые', counts.cancelled],
          ] as ['all' | BookingStatus, string, number][]
        ).map(([key, label, count]) => (
          <button
            key={key}
            type="button"
            onClick={() => setStatusTab(key)}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
              statusTab === key
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>{label}</span>
            <span className="font-mono text-[11px] text-slate-500 tabular-nums">{count}</span>
          </button>
        ))}
      </div>

      {/* Bookings List */}
      {filteredBookings.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-base font-semibold text-slate-900">Бронирований в этом разделе нет</p>
          <p className="mt-1 text-sm text-slate-500">
            Вы можете подобрать свободную аудиторию и оформить новое бронирование.
          </p>
          <button
            type="button"
            onClick={onStartNewBooking}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
          >
            <Plus className="h-4 w-4" />
            Забронировать аудиторию
          </button>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {filteredBookings.map((booking) => {
            const room = roomById.get(booking.roomId);
            const bookedEq = equipment.filter((e) => booking.equipmentIds.includes(e.id));
            const isConfirmingCancel = confirmCancelId === booking.id;

            return (
              <div key={booking.id} className="p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                      <span className="font-mono font-semibold text-slate-800 tabular-nums">
                        {booking.bookingNumber}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      {booking.status === 'active' && (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {getBookingStatusLabel(booking.status)}
                        </span>
                      )}
                      {booking.status === 'completed' && (
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-600">
                          <KeyRound className="h-3.5 w-3.5" />
                          {getBookingStatusLabel(booking.status)}
                        </span>
                      )}
                      {booking.status === 'cancelled' && (
                        <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                          <XCircle className="h-3.5 w-3.5" />
                          {getBookingStatusLabel(booking.status)}
                        </span>
                      )}
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="text-slate-500">
                        Код вахты: <span className="font-mono text-slate-700">{booking.passCode}</span>
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-slate-900">
                      Аудитория {room?.number || booking.roomId}
                      <span className="ml-2 text-sm font-normal text-slate-500">
                        {room?.building}
                      </span>
                    </h2>

                    <p className="text-sm font-medium text-slate-800 tabular-nums">
                      {formatRussianDate(booking.date, true)} ·{' '}
                      <span className="font-mono text-blue-800">
                        {booking.startTime}–{booking.endTime}
                      </span>
                    </p>

                    <p className="text-sm text-slate-600">{booking.purpose}</p>

                    {bookedEq.length > 0 && (
                      <p className="text-xs text-slate-500">
                        Оборудование: {bookedEq.map((e) => e.name).join(', ')}
                      </p>
                    )}

                    {booking.cancelReason && (
                      <p className="pt-1 text-xs font-medium text-red-700">
                        {booking.cancelReason}
                      </p>
                    )}
                  </div>

                  {/* Row Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenPass(booking)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/70 px-3.5 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100/80 whitespace-nowrap"
                    >
                      <FileCheck2 className="h-4 w-4" />
                      Цифровое разрешение
                    </button>

                    {booking.status === 'active' && (
                      <>
                        <button
                          type="button"
                          onClick={() => openRescheduleModal(booking)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                        >
                          <CalendarClock className="h-4 w-4 text-slate-500" />
                          Перенести
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmCancelId(isConfirmingCancel ? null : booking.id);
                            setCancelReasonText('');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 whitespace-nowrap"
                        >
                          Отменить
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Inline Cancel Confirmation */}
                {isConfirmingCancel && (
                  <div className="mt-4 flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50/70 p-4 sm:flex-row sm:items-end sm:justify-between">
                    <div className="flex-1">
                      <label
                        htmlFor={`cancel-reason-${booking.id}`}
                        className="block text-xs font-semibold text-red-900"
                      >
                        Подтвердите отмену бронирования {booking.bookingNumber}
                      </label>
                      <input
                        id={`cancel-reason-${booking.id}`}
                        type="text"
                        value={cancelReasonText}
                        onChange={(e) => setCancelReasonText(e.target.value)}
                        placeholder="Причина отмены (необязательно)"
                        className="mt-1.5 w-full rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-red-500 focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onCancelBooking(
                            booking.id,
                            cancelReasonText.trim()
                              ? `Отменена пользователем: ${cancelReasonText.trim()}`
                              : 'Отменена по инициативе пользователя',
                          );
                          setConfirmCancelId(null);
                          setCancelReasonText('');
                        }}
                        className="rounded-md bg-red-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-800 whitespace-nowrap"
                      >
                        Подтвердить отмену
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmCancelId(null)}
                        className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                      >
                        Не отменять
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reschedule-title"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <p className="font-mono text-xs text-slate-500">{rescheduleTarget.bookingNumber}</p>
                <h2 id="reschedule-title" className="text-lg font-bold text-slate-900">
                  Перенос бронирования
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                aria-label="Закрыть окно переноса"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleRescheduleSubmit} className="space-y-4 p-6">
              <p className="text-sm text-slate-600">
                Аудитория{' '}
                <strong className="font-semibold text-slate-900">
                  {roomById.get(rescheduleTarget.roomId)?.number || rescheduleTarget.roomId}
                </strong>
                . При сохранении система повторно проверит учебное расписание, занятость аудитории и оборудования.
              </p>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="reschedule-date" className="block text-xs font-semibold text-slate-800">
                    Новая дата
                  </label>
                  <input
                    id="reschedule-date"
                    type="date"
                    value={newDate}
                    onChange={(e) => {
                      setNewDate(e.target.value);
                      setRescheduleError(null);
                      setRescheduleOverride(null);
                    }}
                    required
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="reschedule-start" className="block text-xs font-semibold text-slate-800">
                    Начало
                  </label>
                  <input
                    id="reschedule-start"
                    type="time"
                    min="08:00"
                    max="20:45"
                    value={newStart}
                    onChange={(e) => {
                      setNewStart(e.target.value);
                      setRescheduleError(null);
                      setRescheduleOverride(null);
                    }}
                    required
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="reschedule-end" className="block text-xs font-semibold text-slate-800">
                    Окончание
                  </label>
                  <input
                    id="reschedule-end"
                    type="time"
                    min="08:15"
                    max="21:00"
                    value={newEnd}
                    onChange={(e) => {
                      setNewEnd(e.target.value);
                      setRescheduleError(null);
                      setRescheduleOverride(null);
                    }}
                    required
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              {rescheduleError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-red-300 bg-red-50 px-3.5 py-3 text-xs text-red-900"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                  <span>{rescheduleError}</span>
                </div>
              )}

              {rescheduleOverride && (
                <div
                  role="alert"
                  className="space-y-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3.5 text-xs text-amber-950"
                >
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                    <p>{rescheduleOverride.warning}</p>
                  </div>
                  <div className="flex items-center gap-2 pl-6">
                    <button
                      type="button"
                      onClick={confirmRescheduleOverride}
                      className="rounded-md bg-amber-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
                    >
                      Подтвердить перенос
                    </button>
                    <button
                      type="button"
                      onClick={() => setRescheduleOverride(null)}
                      className="rounded-md border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-900"
                    >
                      Отмена
                    </button>
                  </div>
                </div>
              )}

              {!rescheduleOverride && (
                <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => setRescheduleTarget(null)}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Отмена
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                  >
                    Проверить и перенести
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
