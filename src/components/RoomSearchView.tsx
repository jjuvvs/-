import React, { useMemo, useState } from 'react';
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  LayoutGrid,
  List,
  Projector,
  RotateCcw,
  Search,
  Users,
  Wrench,
} from 'lucide-react';
import { Booking, BookingDraftPrefill, Room, ScheduleItem } from '../types';
import {
  DAY_NAMES_SHORT,
  formatDateISO,
  getCurrentTimeHHMM,
  getDayOfWeekMon1,
  getRoomOccupancyAt,
} from '../utils/bookingLogic';

interface RoomSearchViewProps {
  rooms: Room[];
  schedule: ScheduleItem[];
  bookings: Booking[];
  onBookRoom: (prefill: BookingDraftPrefill) => void;
  onViewRoomInCalendar: (roomId: string) => void;
}

export const RoomSearchView: React.FC<RoomSearchViewProps> = ({
  rooms,
  schedule,
  bookings,
  onBookRoom,
  onViewRoomInCalendar,
}) => {
  const [query, setQuery] = useState('');
  const [buildingFilter, setBuildingFilter] = useState<string>('all');
  const [minCapacity, setMinCapacity] = useState<string>('');
  const [projectorOnly, setProjectorOnly] = useState<boolean>(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'available' | 'maintenance'>('all');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  const todayStr = formatDateISO(new Date());
  const nowTime = getCurrentTimeHHMM();
  const todayDow = getDayOfWeekMon1(todayStr);

  const buildings = useMemo(
    () => Array.from(new Set(rooms.map((r) => r.building))),
    [rooms],
  );

  const filteredRooms = useMemo(() => {
    const capNum = minCapacity ? Number(minCapacity) : 0;
    const q = query.trim().toLowerCase();

    return rooms.filter((room) => {
      if (buildingFilter !== 'all' && room.building !== buildingFilter) return false;
      if (capNum > 0 && room.capacity < capNum) return false;
      if (projectorOnly && !room.hasProjector) return false;
      if (statusFilter !== 'all' && room.status !== statusFilter) return false;
      if (q) {
        const hay = `${room.number} ${room.name} ${room.building} ${room.type}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rooms, buildingFilter, minCapacity, projectorOnly, statusFilter, query]);

  const hasActiveFilters =
    query.trim() !== '' ||
    buildingFilter !== 'all' ||
    minCapacity !== '' ||
    projectorOnly ||
    statusFilter !== 'all';

  const resetFilters = () => {
    setQuery('');
    setBuildingFilter('all');
    setMinCapacity('');
    setProjectorOnly(false);
    setStatusFilter('all');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Поиск аудиторий</h1>
          <p className="mt-1 text-sm text-slate-600">
            Подбор помещения по корпусу, вместимости и техническому оснащению.
          </p>
        </div>

        <div className="flex items-center gap-1 self-start rounded-lg bg-slate-200/70 p-1 sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
              viewMode === 'cards'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Карточки
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
              viewMode === 'table'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            Таблица
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <label htmlFor="room-search-query" className="block text-xs font-medium text-slate-700">
              Номер или тип аудитории
            </label>
            <div className="relative mt-1.5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="room-search-query"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Например, 304 или лекционная"
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="room-building" className="block text-xs font-medium text-slate-700">
              Учебный корпус
            </label>
            <select
              id="room-building"
              value={buildingFilter}
              onChange={(e) => setBuildingFilter(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            >
              <option value="all">Все корпуса</option>
              {buildings.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="room-capacity" className="block text-xs font-medium text-slate-700">
              Мин. вместимость
            </label>
            <input
              id="room-capacity"
              type="number"
              min={1}
              max={300}
              value={minCapacity}
              onChange={(e) => setMinCapacity(e.target.value)}
              placeholder="От 1 места"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="room-status-filter" className="block text-xs font-medium text-slate-700">
              Состояние фонда
            </label>
            <select
              id="room-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'available' | 'maintenance')}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            >
              <option value="all">Любое</option>
              <option value="available">Доступна</option>
              <option value="maintenance">На ремонте</option>
            </select>
          </div>

          <div className="flex items-end lg:col-span-2">
            <label className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg border border-slate-300 bg-slate-50/70 px-3 py-2 text-sm text-slate-800 hover:bg-slate-100/70">
              <input
                type="checkbox"
                checked={projectorOnly}
                onChange={(e) => setProjectorOnly(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              <span className="truncate">С проектором</span>
            </label>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <span className="tabular-nums">
            Найдено аудиторий: <strong className="font-semibold text-slate-800">{filteredRooms.length}</strong> из{' '}
            {rooms.length}
          </span>
          {hasActiveFilters && (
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

      {/* Results */}
      {filteredRooms.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-base font-semibold text-slate-900">Подходящих аудиторий не найдено</p>
          <p className="mt-1 text-sm text-slate-500">
            Попробуйте снизить минимальную вместимость или выбрать другой корпус.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Сбросить параметры поиска
          </button>
        </div>
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredRooms.map((room) => {
            const occupancy = getRoomOccupancyAt(room, todayStr, nowTime, schedule, bookings);
            const todayClasses = schedule
              .filter((s) => s.roomId === room.id && s.dayOfWeek === todayDow)
              .sort((a, b) => a.startTime.localeCompare(b.startTime));
            const todayBookings = bookings
              .filter((b) => b.roomId === room.id && b.date === todayStr && b.status === 'active')
              .sort((a, b) => a.startTime.localeCompare(b.startTime));

            const isMaintenance = room.status === 'maintenance';

            return (
              <article
                key={room.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
              >
                <div>
                  {/* Kicker metadata & status */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500">
                        {room.building} · {room.floor} этаж
                      </p>
                      <h2 className="mt-0.5 text-xl font-bold text-slate-900 tabular-nums">
                        Аудитория {room.number}
                      </h2>
                      <p className="text-sm text-slate-600">{room.type}</p>
                    </div>

                    <div className="shrink-0 text-right">
                      {occupancy.state === 'free' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-4 w-4" />
                          Доступна
                        </span>
                      )}
                      {occupancy.state === 'occupied' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                          <Clock className="h-4 w-4" />
                          Занята сейчас
                        </span>
                      )}
                      {occupancy.state === 'maintenance' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                          <Wrench className="h-4 w-4" />
                          На ремонте
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Key attributes */}
                  <dl className="mt-4 grid grid-cols-2 gap-3 border-y border-slate-100 py-3.5 text-sm">
                    <div>
                      <dt className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Users className="h-3.5 w-3.5 text-slate-400" />
                        Вместимость
                      </dt>
                      <dd className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                        {room.capacity} мест
                      </dd>
                    </div>
                    <div>
                      <dt className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Projector className="h-3.5 w-3.5 text-slate-400" />
                        Проектор
                      </dt>
                      <dd className="mt-0.5 font-semibold text-slate-900">
                        {room.hasProjector ? 'Есть (стационарный)' : 'Нет'}
                      </dd>
                    </div>
                  </dl>

                  {/* Maintenance note or today's schedule preview */}
                  <div className="mt-4 text-xs">
                    {isMaintenance ? (
                      <p className="text-red-700">
                        {room.maintenanceNote || 'Аудитория временно закрыта на ремонтные работы.'}
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        <p className="font-medium text-slate-500">
                          Занятость сегодня ({DAY_NAMES_SHORT[todayDow - 1]}):
                        </p>
                        {todayClasses.length === 0 && todayBookings.length === 0 ? (
                          <p className="text-slate-600">Занятий и броней на сегодня нет — свободна весь день.</p>
                        ) : (
                          <ul className="space-y-1 text-slate-700">
                            {todayClasses.map((cls) => (
                              <li key={cls.id} className="flex items-baseline justify-between gap-2">
                                <span className="truncate">
                                  Пара · {cls.groupName}
                                </span>
                                <span className="font-mono text-slate-500 tabular-nums shrink-0">
                                  {cls.startTime}–{cls.endTime}
                                </span>
                              </li>
                            ))}
                            {todayBookings.map((b) => (
                              <li key={b.id} className="flex items-baseline justify-between gap-2">
                                <span className="truncate text-blue-800">
                                  Бронь · {b.userName}
                                </span>
                                <span className="font-mono text-blue-700 tabular-nums shrink-0">
                                  {b.startTime}–{b.endTime}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-5 flex items-center gap-2.5 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={isMaintenance}
                    onClick={() => onBookRoom({ roomId: room.id, date: todayStr })}
                    className={`flex-1 rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap ${
                      isMaintenance
                        ? 'cursor-not-allowed bg-slate-100 text-slate-400'
                        : 'bg-blue-700 text-white hover:bg-blue-800'
                    }`}
                  >
                    {isMaintenance ? 'На ремонте' : 'Забронировать'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onViewRoomInCalendar(room.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                    title="Посмотреть занятость в календаре"
                  >
                    <Calendar className="h-4 w-4 text-slate-500" />
                    График
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[740px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-4 py-3">Аудитория</th>
                <th className="px-4 py-3">Корпус и этаж</th>
                <th className="px-4 py-3 text-right">Вместимость</th>
                <th className="px-4 py-3">Проектор</th>
                <th className="px-4 py-3">Статус</th>
                <th className="px-4 py-3 text-right">Действия</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredRooms.map((room) => {
                const occupancy = getRoomOccupancyAt(room, todayStr, nowTime, schedule, bookings);
                const isMaintenance = room.status === 'maintenance';
                return (
                  <tr key={room.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900 tabular-nums">Ауд. {room.number}</div>
                      <div className="text-xs text-slate-500">{room.type}</div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        {room.building}, {room.floor} эт.
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-medium text-slate-900 tabular-nums">
                      {room.capacity}
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      {room.hasProjector ? 'Есть' : 'Нет'}
                    </td>
                    <td className="px-4 py-3.5">
                      {occupancy.state === 'free' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Доступна
                        </span>
                      )}
                      {occupancy.state === 'occupied' && (
                        <div>
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                            <Clock className="h-3.5 w-3.5" />
                            Занята сейчас
                          </span>
                          {occupancy.detail && (
                            <p className="text-xs text-slate-500">{occupancy.detail}</p>
                          )}
                        </div>
                      )}
                      {occupancy.state === 'maintenance' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                          <Wrench className="h-3.5 w-3.5" />
                          На ремонте
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onViewRoomInCalendar(room.id)}
                          className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                        >
                          График
                        </button>
                        <button
                          type="button"
                          disabled={isMaintenance}
                          onClick={() => onBookRoom({ roomId: room.id, date: todayStr })}
                          className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                            isMaintenance
                              ? 'cursor-not-allowed bg-slate-100 text-slate-400'
                              : 'bg-blue-700 text-white hover:bg-blue-800'
                          }`}
                        >
                          Забронировать
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
