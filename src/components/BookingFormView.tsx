import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import {
  Booking,
  BookingDraftPrefill,
  Equipment,
  Room,
  ScheduleItem,
  User,
} from '../types';
import {
  BookingValidationResult,
  DAY_NAMES_FULL,
  formatDateISO,
  formatRussianDate,
  getDayOfWeekMon1,
  validateBookingRequest,
} from '../utils/bookingLogic';

interface BookingFormViewProps {
  currentUser: User;
  rooms: Room[];
  equipment: Equipment[];
  schedule: ScheduleItem[];
  bookings: Booking[];
  prefill?: BookingDraftPrefill | null;
  onCreateBooking: (params: {
    roomId: string;
    date: string;
    startTime: string;
    endTime: string;
    purpose: string;
    equipmentIds: string[];
    bumpedBookings: Booking[];
  }) => void;
}

const TIME_SLOTS = [
  { label: '1 пара · 09:00–10:30', start: '09:00', end: '10:30' },
  { label: '2 пара · 10:45–12:15', start: '10:45', end: '12:15' },
  { label: '3 пара · 13:00–14:30', start: '13:00', end: '14:30' },
  { label: '4 пара · 15:00–16:30', start: '15:00', end: '16:30' },
  { label: 'Вечер · 17:00–18:30', start: '17:00', end: '18:30' },
];

const PURPOSE_PRESETS = [
  'Подготовка к защите курсового проекта',
  'Заседание студенческого научного общества',
  'Дополнительная консультация со студентами',
  'Репетиция презентации и защита диплома',
];

export const BookingFormView: React.FC<BookingFormViewProps> = ({
  currentUser,
  rooms,
  equipment,
  schedule,
  bookings,
  prefill,
  onCreateBooking,
}) => {
  const todayStr = formatDateISO(new Date());
  const defaultRoomId = prefill?.roomId || rooms[0]?.id || '';

  const [roomId, setRoomId] = useState<string>(defaultRoomId);
  const [date, setDate] = useState<string>(prefill?.date || todayStr);
  const [startTime, setStartTime] = useState<string>(prefill?.startTime || '15:00');
  const [endTime, setEndTime] = useState<string>(prefill?.endTime || '16:30');
  const [purpose, setPurpose] = useState<string>('');
  const [selectedEquipmentIds, setSelectedEquipmentIds] = useState<string[]>([]);

  const [validationError, setValidationError] = useState<string | null>(null);
  const [overrideState, setOverrideState] = useState<{
    warning: string;
    bumpedBookings: Booking[];
  } | null>(null);

  useEffect(() => {
    if (prefill) {
      if (prefill.roomId) setRoomId(prefill.roomId);
      if (prefill.date) setDate(prefill.date);
      if (prefill.startTime) setStartTime(prefill.startTime);
      if (prefill.endTime) setEndTime(prefill.endTime);
      setValidationError(null);
      setOverrideState(null);
    }
  }, [prefill]);

  const selectedRoom = useMemo(
    () => rooms.find((r) => r.id === roomId) || null,
    [rooms, roomId],
  );

  const selectedDow = date ? getDayOfWeekMon1(date) : 1;

  const dayScheduleForRoom = useMemo(
    () =>
      schedule
        .filter((s) => s.roomId === roomId && s.dayOfWeek === selectedDow)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [schedule, roomId, selectedDow],
  );

  const dayBookingsForRoom = useMemo(
    () =>
      bookings
        .filter((b) => b.roomId === roomId && b.date === date && b.status === 'active')
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [bookings, roomId, date],
  );

  const toggleEquipment = (eqId: string) => {
    setValidationError(null);
    setOverrideState(null);
    setSelectedEquipmentIds((prev) =>
      prev.includes(eqId) ? prev.filter((id) => id !== eqId) : [...prev, eqId],
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    setOverrideState(null);

    if (!purpose.trim()) {
      setValidationError('Укажите цель использования аудитории.');
      return;
    }

    const result: BookingValidationResult = validateBookingRequest({
      roomId,
      date,
      startTime,
      endTime,
      equipmentIds: selectedEquipmentIds,
      currentUser,
      rooms,
      equipment,
      schedule,
      bookings,
    });

    if (result.requiresTeacherOverride && result.bumpedBookings && result.overrideWarning) {
      setOverrideState({
        warning: result.overrideWarning,
        bumpedBookings: result.bumpedBookings,
      });
      return;
    }

    if (!result.ok) {
      setValidationError(result.error || 'Не удалось оформить бронирование из-за конфликта.');
      return;
    }

    onCreateBooking({
      roomId,
      date,
      startTime,
      endTime,
      purpose: purpose.trim(),
      equipmentIds: selectedEquipmentIds,
      bumpedBookings: [],
    });
  };

  const handleConfirmTeacherOverride = () => {
    if (!overrideState) return;
    onCreateBooking({
      roomId,
      date,
      startTime,
      endTime,
      purpose: purpose.trim(),
      equipmentIds: selectedEquipmentIds,
      bumpedBookings: overrideState.bumpedBookings,
    });
    setOverrideState(null);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Бронирование аудитории</h1>
        <p className="mt-1 text-sm text-slate-600">
          При отсутствии конфликтов с учебным расписанием и другими бронями разрешение выдаётся автоматически.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
        {/* Form Column */}
        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 xl:col-span-7"
        >
          {/* Role priority hint */}
          <div className="flex items-start gap-3 rounded-lg border border-blue-200 bg-blue-50/60 px-4 py-3 text-xs text-blue-950">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
            <div>
              <p className="font-semibold">
                Заявитель: {currentUser.name} ({currentUser.roleLabel})
              </p>
              <p className="mt-0.5 text-blue-900/80">
                {currentUser.role === 'teacher'
                  ? 'Действует приоритет преподавателя: вы можете перебронировать слот, занятый студентом (с автоматическим уведомлением студенту). Учебное расписание перекрыть нельзя.'
                  : 'Учебное расписание имеет высший приоритет. Аудитории и техника на ремонте недоступны для бронирования.'}
              </p>
            </div>
          </div>

          {/* Room Selection */}
          <div>
            <label htmlFor="booking-room" className="block text-sm font-semibold text-slate-900">
              Аудитория
            </label>
            <select
              id="booking-room"
              value={roomId}
              onChange={(e) => {
                setRoomId(e.target.value);
                setValidationError(null);
                setOverrideState(null);
              }}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            >
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  Ауд. {r.number} — {r.building} · {r.capacity} мест
                  {r.hasProjector ? ' · проектор' : ''}
                  {r.status === 'maintenance' ? ' [НА РЕМОНТЕ]' : ''}
                </option>
              ))}
            </select>

            {selectedRoom && (
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                <span>{selectedRoom.type}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{selectedRoom.floor} этаж</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">Вместимость {selectedRoom.capacity} чел.</span>
                <span aria-hidden="true">·</span>
                <span>{selectedRoom.hasProjector ? 'Стационарный проектор' : 'Без проектора'}</span>
              </div>
            )}

            {selectedRoom?.status === 'maintenance' && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
                <Wrench className="h-3.5 w-3.5 shrink-0" />
                Статус «На ремонте»: {selectedRoom.maintenanceNote || 'бронирование заблокировано'}
              </p>
            )}
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="booking-date" className="block text-sm font-semibold text-slate-900">
                Дата
              </label>
              <input
                id="booking-date"
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setValidationError(null);
                  setOverrideState(null);
                }}
                required
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>

            <div>
              <label htmlFor="booking-start" className="block text-sm font-semibold text-slate-900">
                Время начала
              </label>
              <input
                id="booking-start"
                type="time"
                min="08:00"
                max="20:45"
                value={startTime}
                onChange={(e) => {
                  setStartTime(e.target.value);
                  setValidationError(null);
                  setOverrideState(null);
                }}
                required
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>

            <div>
              <label htmlFor="booking-end" className="block text-sm font-semibold text-slate-900">
                Время окончания
              </label>
              <input
                id="booking-end"
                type="time"
                min="08:15"
                max="21:00"
                value={endTime}
                onChange={(e) => {
                  setEndTime(e.target.value);
                  setValidationError(null);
                  setOverrideState(null);
                }}
                required
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>
          </div>

          {/* Quick Time Slots */}
          <div>
            <p className="text-xs font-medium text-slate-500">Быстрый выбор интервала:</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {TIME_SLOTS.map((slot) => {
                const isSelected = startTime === slot.start && endTime === slot.end;
                return (
                  <button
                    key={slot.label}
                    type="button"
                    onClick={() => {
                      setStartTime(slot.start);
                      setEndTime(slot.end);
                      setValidationError(null);
                      setOverrideState(null);
                    }}
                    className={`rounded-md border px-2.5 py-1.5 text-xs font-medium tabular-nums whitespace-nowrap ${
                      isSelected
                        ? 'border-blue-700 bg-blue-50 text-blue-800'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {slot.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Purpose */}
          <div>
            <label htmlFor="booking-purpose" className="block text-sm font-semibold text-slate-900">
              Цель использования
            </label>
            <input
              id="booking-purpose"
              type="text"
              value={purpose}
              onChange={(e) => {
                setPurpose(e.target.value);
                setValidationError(null);
              }}
              placeholder="Например: подготовка к защите дипломного проекта"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
              {PURPOSE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setPurpose(preset)}
                  className="text-slate-500 underline decoration-slate-300 underline-offset-2 hover:text-blue-700 hover:decoration-blue-400"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Portable Equipment */}
          <div>
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-semibold text-slate-900">
                Дополнительное переносное оборудование (опционально)
              </span>
              <span className="text-xs text-slate-500 tabular-nums">
                Выбрано: {selectedEquipmentIds.length}
              </span>
            </div>

            <div className="mt-2.5 divide-y divide-slate-200 rounded-lg border border-slate-200">
              {equipment.map((item) => {
                const checked = selectedEquipmentIds.includes(item.id);
                const isMaintenance = item.status === 'maintenance';
                const isWrittenOff = item.status === 'written_off';
                return (
                  <label
                    key={item.id}
                    className={`flex cursor-pointer items-start justify-between gap-3 px-4 py-3 ${
                      checked ? 'bg-blue-50/50' : 'hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleEquipment(item.id)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                      />
                      <div>
                        <p className={`text-sm font-medium ${isWrittenOff ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
                          {item.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {item.category} · {item.locationNote}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      {isWrittenOff ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 whitespace-nowrap">
                          Списано
                        </span>
                      ) : isMaintenance ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700 whitespace-nowrap">
                          <Wrench className="h-3.5 w-3.5" />
                          В ремонте
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 whitespace-nowrap">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Исправно
                        </span>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Validation Error Banner */}
          {validationError && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-lg border border-red-300 bg-red-50 px-4 py-3.5 text-sm text-red-900"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
              <div>
                <p className="font-semibold">Бронирование отклонено</p>
                <p className="mt-1 text-red-800">{validationError}</p>
              </div>
            </div>
          )}

          {/* Teacher Priority Override Confirmation */}
          {overrideState && (
            <div
              role="alert"
              className="space-y-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-4 text-sm text-amber-950"
            >
              <div className="flex items-start gap-3">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <div>
                  <p className="font-semibold">Приоритетное перебронирование преподавателя</p>
                  <p className="mt-1 text-amber-900">{overrideState.warning}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 pl-8">
                <button
                  type="button"
                  onClick={handleConfirmTeacherOverride}
                  className="rounded-lg bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 whitespace-nowrap"
                >
                  Подтвердить перебронирование
                </button>
                <button
                  type="button"
                  onClick={() => setOverrideState(null)}
                  className="rounded-lg border border-amber-300 bg-white px-4 py-2 text-xs font-medium text-amber-900 hover:bg-amber-100/50 whitespace-nowrap"
                >
                  Отмена
                </button>
              </div>
            </div>
          )}

          {/* Submit */}
          {!overrideState && (
            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="submit"
                className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 whitespace-nowrap"
              >
                Проверить и забронировать
              </button>
            </div>
          )}
        </form>

        {/* Right Side: Live Occupancy Context for Selected Room & Date */}
        <aside className="space-y-5 xl:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-slate-900">
              Занятость {selectedRoom ? `ауд. ${selectedRoom.number}` : 'аудитории'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {date ? `${formatRussianDate(date)} · ${DAY_NAMES_FULL[selectedDow - 1]}` : 'Выберите дату'}
            </p>

            {selectedRoom?.status === 'maintenance' ? (
              <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50/70 p-3.5 text-xs text-red-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                <div>
                  <p className="font-semibold">Помещение закрыто на ремонт</p>
                  <p className="mt-0.5 text-red-800">
                    {selectedRoom.maintenanceNote || 'Проводятся плановые технические работы.'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {/* Academic schedule block */}
                <div>
                  <p className="text-xs font-semibold text-slate-700">
                    Учебное расписание ({dayScheduleForRoom.length})
                  </p>
                  {dayScheduleForRoom.length === 0 ? (
                    <p className="mt-1.5 text-xs text-slate-500">
                      По расписанию учебных занятий в этот день нет.
                    </p>
                  ) : (
                    <ul className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200 bg-slate-50/60">
                      {dayScheduleForRoom.map((cls) => (
                        <li key={cls.id} className="px-3.5 py-2.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-semibold text-slate-800 tabular-nums">
                              {cls.startTime}–{cls.endTime}
                            </span>
                            <span className="font-medium text-slate-600">Гр. {cls.groupName}</span>
                          </div>
                          <p className="mt-1 text-slate-800">{cls.subject}</p>
                          <p className="text-slate-500">{cls.lecturer}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Active bookings block */}
                <div>
                  <p className="text-xs font-semibold text-slate-700">
                    Активные бронирования ({dayBookingsForRoom.length})
                  </p>
                  {dayBookingsForRoom.length === 0 ? (
                    <p className="mt-1.5 text-xs text-slate-500">
                      На выбранную дату бронирований пока нет.
                    </p>
                  ) : (
                    <ul className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
                      {dayBookingsForRoom.map((b) => (
                        <li key={b.id} className="px-3.5 py-2.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 font-mono font-semibold text-blue-800 tabular-nums">
                              <Clock className="h-3.5 w-3.5" />
                              {b.startTime}–{b.endTime}
                            </span>
                            <span className="text-slate-600">
                              {b.userName} ({b.userRole === 'teacher' ? 'преп.' : 'студ.'})
                            </span>
                          </div>
                          <p className="mt-1 text-slate-700">{b.purpose}</p>
                          {currentUser.role === 'teacher' && b.userRole === 'student' && (
                            <p className="mt-1 text-[11px] font-medium text-amber-700">
                              Доступно для приоритетного перебронирования преподавателем
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs text-slate-600">
            <h3 className="text-sm font-semibold text-slate-900">Правила проверки</h3>
            <ul className="mt-2.5 space-y-2 leading-relaxed">
              <li>1. Учебное расписание имеет высший приоритет — его нельзя перекрыть.</li>
              <li>2. Аудитории «На ремонте» и техника «В ремонте» блокируются автоматически.</li>
              <li>3. Если слот занят студентом, преподаватель может перебронировать его с уведомлением студенту.</li>
              <li>4. При отсутствии конфликтов сразу формируется цифровое разрешение для вахты.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
};
