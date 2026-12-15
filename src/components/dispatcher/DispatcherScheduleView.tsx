import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Room, ScheduleItem } from '../../types';
import {
  DAY_NAMES_FULL,
  intervalsOverlap,
  timeToMinutes,
} from '../../utils/bookingLogic';

interface DispatcherScheduleViewProps {
  rooms: Room[];
  schedule: ScheduleItem[];
  onAddScheduleItem: (item: Omit<ScheduleItem, 'id'>) => void;
  onDeleteScheduleItem: (id: string) => void;
}

const PAIR_PRESETS = [
  { label: '1 пара (09:00–10:30)', start: '09:00', end: '10:30' },
  { label: '2 пара (10:45–12:15)', start: '10:45', end: '12:15' },
  { label: '3 пара (13:00–14:30)', start: '13:00', end: '14:30' },
  { label: '4 пара (15:00–16:30)', start: '15:00', end: '16:30' },
];

export const DispatcherScheduleView: React.FC<DispatcherScheduleViewProps> = ({
  rooms,
  schedule,
  onAddScheduleItem,
  onDeleteScheduleItem,
}) => {
  const [roomFilter, setRoomFilter] = useState<string>('all');
  const [dayFilter, setDayFilter] = useState<string>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Add schedule item modal
  const [modalOpen, setModalOpen] = useState(false);
  const [roomId, setRoomId] = useState<string>(rooms[0]?.id || '');
  const [dayOfWeek, setDayOfWeek] = useState<number>(1);
  const [startTime, setStartTime] = useState<string>('09:00');
  const [endTime, setEndTime] = useState<string>('10:30');
  const [groupName, setGroupName] = useState<string>('');
  const [subject, setSubject] = useState<string>('');
  const [lecturer, setLecturer] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  const roomById = useMemo(() => new Map(rooms.map((r) => [r.id, r])), [rooms]);

  const filteredSchedule = useMemo(() => {
    return schedule
      .filter((item) => {
        if (roomFilter !== 'all' && item.roomId !== roomFilter) return false;
        if (dayFilter !== 'all' && item.dayOfWeek !== Number(dayFilter)) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.dayOfWeek !== b.dayOfWeek) return a.dayOfWeek - b.dayOfWeek;
        if (a.startTime !== b.startTime) return a.startTime.localeCompare(b.startTime);
        return a.roomId.localeCompare(b.roomId);
      });
  }, [schedule, roomFilter, dayFilter]);

  const openCreateModal = () => {
    setRoomId(roomFilter !== 'all' ? roomFilter : rooms[0]?.id || '');
    setDayOfWeek(dayFilter !== 'all' ? Number(dayFilter) : 1);
    setStartTime('09:00');
    setEndTime('10:30');
    setGroupName('');
    setSubject('');
    setLecturer('');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!roomId) {
      setFormError('Выберите аудиторию.');
      return;
    }
    if (!groupName.trim()) {
      setFormError('Укажите учебную группу.');
      return;
    }
    const startMin = timeToMinutes(startTime);
    const endMin = timeToMinutes(endTime);
    if (endMin <= startMin) {
      setFormError('Время окончания должно быть позже времени начала.');
      return;
    }
    if (startMin < 8 * 60 || endMin > 21 * 60) {
      setFormError('Учебные занятия должны находиться в интервале 08:00–21:00.');
      return;
    }

    const overlap = schedule.find(
      (s) =>
        s.roomId === roomId &&
        s.dayOfWeek === dayOfWeek &&
        intervalsOverlap(startTime, endTime, s.startTime, s.endTime),
    );
    if (overlap) {
      setFormError(
        `В этой аудитории на ${DAY_NAMES_FULL[dayOfWeek - 1].toLowerCase()} уже стоит занятие (${overlap.startTime}–${overlap.endTime}, группа ${overlap.groupName}).`,
      );
      return;
    }

    onAddScheduleItem({
      roomId,
      dayOfWeek,
      startTime,
      endTime,
      groupName: groupName.trim(),
      subject: subject.trim() || 'Учебное занятие по расписанию',
      lecturer: lecturer.trim() || 'Преподаватель кафедры',
    });

    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-blue-700">Панель диспетчера</p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">
            Управление расписанием занятий
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Регулярные учебные пары сразу отражаются в календаре и имеют высший приоритет при бронировании.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 self-start rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0 sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Добавить занятие
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Фильтр по аудитории"
            value={roomFilter}
            onChange={(e) => setRoomFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
          >
            <option value="all">Все аудитории</option>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                Ауд. {r.number} — {r.building}
              </option>
            ))}
          </select>

          <select
            aria-label="Фильтр по дню недели"
            value={dayFilter}
            onChange={(e) => setDayFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
          >
            <option value="all">Все дни недели</option>
            {DAY_NAMES_FULL.map((day, idx) => (
              <option key={day} value={String(idx + 1)}>
                {day}
              </option>
            ))}
          </select>
        </div>

        <span className="text-xs text-slate-500 tabular-nums">
          Занятий в списке: <strong className="font-semibold text-slate-800">{filteredSchedule.length}</strong>
        </span>
      </div>

      {/* Schedule Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[780px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
            <tr>
              <th className="px-4 py-3">День недели</th>
              <th className="px-4 py-3">Время</th>
              <th className="px-4 py-3">Аудитория</th>
              <th className="px-4 py-3">Группа</th>
              <th className="px-4 py-3">Дисциплина и преподаватель</th>
              <th className="px-4 py-3 text-right">Удаление</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filteredSchedule.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                  Учебных занятий по заданным фильтрам нет.
                </td>
              </tr>
            ) : (
              filteredSchedule.map((item) => {
                const room = roomById.get(item.roomId);
                const isConfirming = confirmDeleteId === item.id;
                return (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-medium text-slate-900">
                      {DAY_NAMES_FULL[item.dayOfWeek - 1]}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-800 tabular-nums whitespace-nowrap">
                      {item.startTime}–{item.endTime}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900 tabular-nums">
                        Ауд. {room?.number || item.roomId}
                      </div>
                      <div className="text-xs text-slate-500">{room?.building}</div>
                    </td>
                    <td className="px-4 py-3.5 font-mono font-semibold text-blue-800 tabular-nums">
                      {item.groupName}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-slate-900">{item.subject}</div>
                      <div className="text-xs text-slate-500">{item.lecturer}</div>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {isConfirming ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteScheduleItem(item.id);
                              setConfirmDeleteId(null);
                            }}
                            className="rounded-md bg-red-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-800 whitespace-nowrap"
                          >
                            Удалить
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                          >
                            Отмена
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 hover:border-red-200 hover:bg-red-50 whitespace-nowrap"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Удалить
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Add Schedule Item Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sch-modal-title"
        >
          <div className="my-auto w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-5 w-5 text-blue-700" />
                <h2 id="sch-modal-title" className="text-lg font-bold text-slate-900">
                  Добавить учебное занятие
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Закрыть окно"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="sch-room" className="block text-xs font-semibold text-slate-800">
                    Аудитория
                  </label>
                  <select
                    id="sch-room"
                    value={roomId}
                    onChange={(e) => {
                      setRoomId(e.target.value);
                      setFormError(null);
                    }}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        Ауд. {r.number} — {r.building}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="sch-day" className="block text-xs font-semibold text-slate-800">
                    День недели
                  </label>
                  <select
                    id="sch-day"
                    value={dayOfWeek}
                    onChange={(e) => {
                      setDayOfWeek(Number(e.target.value));
                      setFormError(null);
                    }}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    {DAY_NAMES_FULL.map((day, idx) => (
                      <option key={day} value={idx + 1}>
                        {day}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="sch-start" className="block text-xs font-semibold text-slate-800">
                    Время начала
                  </label>
                  <input
                    id="sch-start"
                    type="time"
                    min="08:00"
                    max="20:45"
                    value={startTime}
                    onChange={(e) => {
                      setStartTime(e.target.value);
                      setFormError(null);
                    }}
                    required
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="sch-end" className="block text-xs font-semibold text-slate-800">
                    Время окончания
                  </label>
                  <input
                    id="sch-end"
                    type="time"
                    min="08:15"
                    max="21:00"
                    value={endTime}
                    onChange={(e) => {
                      setEndTime(e.target.value);
                      setFormError(null);
                    }}
                    required
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {PAIR_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setStartTime(p.start);
                      setEndTime(p.end);
                      setFormError(null);
                    }}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-100 tabular-nums"
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="sch-group" className="block text-xs font-semibold text-slate-800">
                    Учебная группа
                  </label>
                  <input
                    id="sch-group"
                    type="text"
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    placeholder="Например: ИВТ-301"
                    required
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="sch-lecturer" className="block text-xs font-semibold text-slate-800">
                    Преподаватель
                  </label>
                  <input
                    id="sch-lecturer"
                    type="text"
                    value={lecturer}
                    onChange={(e) => setLecturer(e.target.value)}
                    placeholder="Например: доц. А. В. Смирнова"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="sch-subject" className="block text-xs font-semibold text-slate-800">
                  Дисциплина
                </label>
                <input
                  id="sch-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Например: Математический анализ"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              {formError && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                >
                  Добавить в расписание
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
