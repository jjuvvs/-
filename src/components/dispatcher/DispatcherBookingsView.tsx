import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Ban,
  CheckCircle2,
  FileCheck2,
  KeyRound,
  Pencil,
  RotateCcw,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import {
  Booking,
  BookingStatus,
  Equipment,
  Room,
  ScheduleItem,
  User,
  UserRole,
} from '../../types';
import {
  formatShortDate,
  getBookingStatusLabel,
  getRoleLabel,
  intervalsOverlap,
  timeToMinutes,
} from '../../utils/bookingLogic';

interface DispatcherBookingsViewProps {
  currentUser: User;
  rooms: Room[];
  equipment: Equipment[];
  schedule: ScheduleItem[];
  bookings: Booking[];
  onOpenPass: (booking: Booking) => void;
  onForceCancelBooking: (bookingId: string, reason: string) => void;
  onDispatcherEditBooking: (params: {
    bookingId: string;
    roomId: string;
    date: string;
    startTime: string;
    endTime: string;
    purpose: string;
    equipmentIds: string[];
    status: BookingStatus;
    dispatcherNote?: string;
  }) => void;
}

const FORCE_CANCEL_TEMPLATES = [
  'Проведение общеуниверситетского мероприятия',
  'Внеплановые технические работы в аудитории',
  'Изменение учебного расписания по распоряжению деканата',
];

export const DispatcherBookingsView: React.FC<DispatcherBookingsViewProps> = ({
  rooms,
  equipment,
  schedule,
  bookings,
  onOpenPass,
  onForceCancelBooking,
  onDispatcherEditBooking,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [roomFilter, setRoomFilter] = useState<string>('all');

  // Force cancel modal state
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelError, setCancelError] = useState<string | null>(null);

  // Edit booking modal state
  const [editTarget, setEditTarget] = useState<Booking | null>(null);
  const [editRoomId, setEditRoomId] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');
  const [editPurpose, setEditPurpose] = useState('');
  const [editStatus, setEditStatus] = useState<BookingStatus>('active');
  const [editEqIds, setEditEqIds] = useState<string[]>([]);
  const [editNote, setEditNote] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  const roomById = useMemo(() => new Map(rooms.map((r) => [r.id, r])), [rooms]);
  const eqById = useMemo(() => new Map(equipment.map((e) => [e.id, e])), [equipment]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings
      .filter((b) => {
        if (statusFilter !== 'all' && b.status !== statusFilter) return false;
        if (roleFilter !== 'all' && b.userRole !== roleFilter) return false;
        if (roomFilter !== 'all' && b.roomId !== roomFilter) return false;
        if (q) {
          const room = roomById.get(b.roomId);
          const hay = `${b.bookingNumber} ${b.passCode} ${b.userName} ${b.purpose} ${room?.number || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => `${b.date} ${b.startTime}`.localeCompare(`${a.date} ${a.startTime}`));
  }, [bookings, statusFilter, roleFilter, roomFilter, searchQuery, roomById]);

  const hasFilters =
    searchQuery.trim() !== '' ||
    statusFilter !== 'all' ||
    roleFilter !== 'all' ||
    roomFilter !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setRoleFilter('all');
    setRoomFilter('all');
  };

  const openForceCancel = (booking: Booking) => {
    setCancelTarget(booking);
    setCancelReason('');
    setCancelError(null);
  };

  const submitForceCancel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelTarget) return;
    if (!cancelReason.trim()) {
      setCancelError('Укажите причину принудительной отмены — она будет отправлена пользователю.');
      return;
    }
    onForceCancelBooking(cancelTarget.id, cancelReason.trim());
    setCancelTarget(null);
    setCancelReason('');
  };

  const openEditModal = (booking: Booking) => {
    setEditTarget(booking);
    setEditRoomId(booking.roomId);
    setEditDate(booking.date);
    setEditStart(booking.startTime);
    setEditEnd(booking.endTime);
    setEditPurpose(booking.purpose);
    setEditStatus(booking.status);
    setEditEqIds([...booking.equipmentIds]);
    setEditNote('');
    setEditError(null);
  };

  // Live soft warning check when dispatcher edits a booking
  const editConflictWarnings = useMemo(() => {
    if (!editTarget || !editDate || !editStart || !editEnd) return [];
    const warnings: string[] = [];
    const room = roomById.get(editRoomId);
    if (room?.status === 'maintenance') {
      warnings.push(`Аудитория ${room.number} сейчас имеет статус «На ремонте».`);
    }

    const [y, m, d] = editDate.split('-').map(Number);
    const jsDay = new Date(y, (m || 1) - 1, d || 1, 12, 0, 0).getDay();
    const dow = jsDay === 0 ? 7 : jsDay;

    const schOverlap = schedule.find(
      (s) =>
        s.roomId === editRoomId &&
        s.dayOfWeek === dow &&
        intervalsOverlap(editStart, editEnd, s.startTime, s.endTime),
    );
    if (schOverlap) {
      warnings.push(
        `Пересечение с учебным расписанием (${schOverlap.startTime}–${schOverlap.endTime}, группа ${schOverlap.groupName}).`,
      );
    }

    const otherBooking = bookings.find(
      (b) =>
        b.id !== editTarget.id &&
        b.status === 'active' &&
        b.roomId === editRoomId &&
        b.date === editDate &&
        intervalsOverlap(editStart, editEnd, b.startTime, b.endTime),
    );
    if (otherBooking) {
      warnings.push(
        `Пересечение с активной бронью ${otherBooking.bookingNumber} (${otherBooking.userName}, ${otherBooking.startTime}–${otherBooking.endTime}).`,
      );
    }

    return warnings;
  }, [editTarget, editRoomId, editDate, editStart, editEnd, roomById, schedule, bookings]);

  const submitDispatcherEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setEditError(null);

    if (timeToMinutes(editEnd) <= timeToMinutes(editStart)) {
      setEditError('Время окончания должно быть позже времени начала.');
      return;
    }
    if (!editPurpose.trim()) {
      setEditError('Укажите цель использования.');
      return;
    }

    onDispatcherEditBooking({
      bookingId: editTarget.id,
      roomId: editRoomId,
      date: editDate,
      startTime: editStart,
      endTime: editEnd,
      purpose: editPurpose.trim(),
      equipmentIds: editEqIds,
      status: editStatus,
      dispatcherNote: editNote.trim() || undefined,
    });
    setEditTarget(null);
  };

  const toggleEditEq = (eqId: string) => {
    setEditEqIds((prev) =>
      prev.includes(eqId) ? prev.filter((id) => id !== eqId) : [...prev, eqId],
    );
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-5">
        <p className="text-xs font-medium text-blue-700">Панель диспетчера</p>
        <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">
          Управление бронированиями
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Единый реестр всех заявок пользователей. Доступно редактирование параметров и принудительная отмена с уведомлением.
        </p>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Поиск по № брони, ФИО или цели"
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="lg:col-span-3">
            <select
              aria-label="Фильтр по статусу"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | BookingStatus)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value="all">Все статусы</option>
              <option value="active">Активные</option>
              <option value="completed">Завершённые</option>
              <option value="cancelled">Отменённые</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              aria-label="Фильтр по роли"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value="all">Все роли</option>
              <option value="student">Студент</option>
              <option value="teacher">Преподаватель</option>
              <option value="dispatcher">Диспетчер</option>
            </select>
          </div>

          <div className="lg:col-span-3">
            <select
              aria-label="Фильтр по аудитории"
              value={roomFilter}
              onChange={(e) => setRoomFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value="all">Все аудитории</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  Ауд. {r.number} — {r.building}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <span className="tabular-nums">
            Найдено записей: <strong className="font-semibold text-slate-800">{filteredBookings.length}</strong> из{' '}
            {bookings.length}
          </span>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-medium text-blue-700 hover:text-blue-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Сбросить фильтры
            </button>
          )}
        </div>
      </div>

      {/* Unified Bookings Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[960px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
            <tr>
              <th className="px-4 py-3">№ брони / дата</th>
              <th className="px-4 py-3">Пользователь</th>
              <th className="px-4 py-3">Аудитория и техника</th>
              <th className="px-4 py-3">Цель</th>
              <th className="px-4 py-3">Статус</th>
              <th className="px-4 py-3 text-right">Действия</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filteredBookings.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                  Бронирования по заданным критериям не найдены.
                </td>
              </tr>
            ) : (
              filteredBookings.map((b) => {
                const room = roomById.get(b.roomId);
                const eqNames = b.equipmentIds
                  .map((id) => eqById.get(id)?.name)
                  .filter(Boolean);

                return (
                  <tr key={b.id} className="hover:bg-slate-50/70 align-top">
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        {b.bookingNumber}
                      </div>
                      <div className="mt-0.5 text-xs font-medium text-slate-700 tabular-nums">
                        {formatShortDate(b.date)} · {b.startTime}–{b.endTime}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-900">{b.userName}</div>
                      <div className="text-xs text-slate-500">{getRoleLabel(b.userRole)}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900 tabular-nums">
                        Ауд. {room?.number || b.roomId}
                      </div>
                      <div className="text-xs text-slate-500">{room?.building}</div>
                      {eqNames.length > 0 && (
                        <div className="mt-1 text-xs text-blue-800">
                          + {eqNames.join(', ')}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 max-w-[240px]">
                      <p className="text-xs leading-relaxed text-slate-700">{b.purpose}</p>
                      {b.cancelReason && (
                        <p className="mt-1 text-[11px] text-red-700">{b.cancelReason}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {b.status === 'active' && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {getBookingStatusLabel(b.status)}
                        </span>
                      )}
                      {b.status === 'completed' && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                          <KeyRound className="h-3.5 w-3.5" />
                          {getBookingStatusLabel(b.status)}
                        </span>
                      )}
                      {b.status === 'cancelled' && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                          <XCircle className="h-3.5 w-3.5" />
                          {getBookingStatusLabel(b.status)}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenPass(b)}
                          title="Открыть цифровое разрешение"
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <FileCheck2 className="h-3.5 w-3.5 text-blue-700" />
                          Пропуск
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(b)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Pencil className="h-3.5 w-3.5 text-slate-500" />
                          Изменить
                        </button>
                        {b.status === 'active' && (
                          <button
                            type="button"
                            onClick={() => openForceCancel(b)}
                            className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50/60 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100/70"
                          >
                            <Ban className="h-3.5 w-3.5" />
                            Отменить
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Force Cancel Modal */}
      {cancelTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="force-cancel-title"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <p className="font-mono text-xs text-slate-500">{cancelTarget.bookingNumber}</p>
                <h2 id="force-cancel-title" className="text-lg font-bold text-slate-900">
                  Принудительная отмена брони
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                aria-label="Закрыть"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={submitForceCancel} className="space-y-4 p-6">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
                <p className="font-semibold text-slate-900">
                  Ауд. {roomById.get(cancelTarget.roomId)?.number || cancelTarget.roomId} ·{' '}
                  {formatShortDate(cancelTarget.date)}, {cancelTarget.startTime}–{cancelTarget.endTime}
                </p>
                <p className="mt-1">
                  Владелец: <strong>{cancelTarget.userName}</strong> ({getRoleLabel(cancelTarget.userRole)}).
                  После отмены пользователю автоматически придёт уведомление с указанной причиной.
                </p>
              </div>

              <div>
                <label htmlFor="force-cancel-reason" className="block text-xs font-semibold text-slate-800">
                  Причина отмены (обязательно)
                </label>
                <textarea
                  id="force-cancel-reason"
                  rows={3}
                  value={cancelReason}
                  onChange={(e) => {
                    setCancelReason(e.target.value);
                    setCancelError(null);
                  }}
                  placeholder="Опишите причину снятия бронирования..."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {FORCE_CANCEL_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl}
                      type="button"
                      onClick={() => {
                        setCancelReason(tpl);
                        setCancelError(null);
                      }}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100"
                    >
                      {tpl}
                    </button>
                  ))}
                </div>
              </div>

              {cancelError && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                  <span>{cancelError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setCancelTarget(null)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Назад
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
                >
                  Отменить бронь и уведомить
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dispatcher Edit Booking Modal */}
      {editTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="disp-edit-booking-title"
        >
          <div className="my-auto w-full max-w-xl rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <p className="font-mono text-xs text-slate-500">
                  {editTarget.bookingNumber} · {editTarget.userName}
                </p>
                <h2 id="disp-edit-booking-title" className="text-lg font-bold text-slate-900">
                  Редактирование бронирования диспетчером
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                aria-label="Закрыть"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={submitDispatcherEdit} className="space-y-4 p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="disp-edit-room" className="block text-xs font-semibold text-slate-800">
                    Аудитория
                  </label>
                  <select
                    id="disp-edit-room"
                    value={editRoomId}
                    onChange={(e) => setEditRoomId(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        Ауд. {r.number} — {r.building}
                        {r.status === 'maintenance' ? ' (ремонт)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="disp-edit-status" className="block text-xs font-semibold text-slate-800">
                    Статус заявки
                  </label>
                  <select
                    id="disp-edit-status"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as BookingStatus)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option value="active">Активна</option>
                    <option value="completed">Завершена</option>
                    <option value="cancelled">Отменена</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="disp-edit-date" className="block text-xs font-semibold text-slate-800">
                    Дата
                  </label>
                  <input
                    id="disp-edit-date"
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    required
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="disp-edit-start" className="block text-xs font-semibold text-slate-800">
                    Начало
                  </label>
                  <input
                    id="disp-edit-start"
                    type="time"
                    value={editStart}
                    onChange={(e) => setEditStart(e.target.value)}
                    required
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="disp-edit-end" className="block text-xs font-semibold text-slate-800">
                    Окончание
                  </label>
                  <input
                    id="disp-edit-end"
                    type="time"
                    value={editEnd}
                    onChange={(e) => setEditEnd(e.target.value)}
                    required
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="disp-edit-purpose" className="block text-xs font-semibold text-slate-800">
                  Цель использования
                </label>
                <input
                  id="disp-edit-purpose"
                  type="text"
                  value={editPurpose}
                  onChange={(e) => setEditPurpose(e.target.value)}
                  required
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-800">Привязанное оборудование</p>
                <div className="mt-1.5 grid grid-cols-1 gap-1.5 rounded-lg border border-slate-200 p-3 sm:grid-cols-2">
                  {equipment.map((eq) => (
                    <label key={eq.id} className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={editEqIds.includes(eq.id)}
                        onChange={() => toggleEditEq(eq.id)}
                        className="h-3.5 w-3.5 rounded border-slate-300 text-blue-700"
                      />
                      <span className="truncate">{eq.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="disp-edit-note" className="block text-xs font-semibold text-slate-800">
                  Комментарий диспетчера для пользователя (необязательно)
                </label>
                <input
                  id="disp-edit-note"
                  type="text"
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder="Например: перенесено в ауд. 412 по просьбе кафедры"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              {editConflictWarnings.length > 0 && editStatus === 'active' && (
                <div className="space-y-1 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-3 text-xs text-amber-950">
                  <div className="flex items-center gap-1.5 font-semibold text-amber-800">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    Обнаружены потенциальные пересечения (режим ручной корректировки диспетчера)
                  </div>
                  <ul className="list-disc pl-5 text-amber-900">
                    {editConflictWarnings.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              {editError && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                  <span>{editError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                >
                  Сохранить и уведомить
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
