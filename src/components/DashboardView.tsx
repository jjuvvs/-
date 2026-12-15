import React from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  FileCheck2,
  Monitor,
  Plus,
  Search,
  Wrench,
} from 'lucide-react';
import {
  Booking,
  BookingDraftPrefill,
  Equipment,
  NavSection,
  Room,
  ScheduleItem,
  User,
} from '../types';
import {
  formatDateISO,
  formatRussianDate,
  formatShortDate,
  getCurrentTimeHHMM,
  getRoomOccupancyAt,
} from '../utils/bookingLogic';

interface DashboardViewProps {
  currentUser: User;
  rooms: Room[];
  equipment: Equipment[];
  schedule: ScheduleItem[];
  bookings: Booking[];
  unreadCount: number;
  onNavigate: (section: NavSection) => void;
  onStartBooking: (prefill?: BookingDraftPrefill) => void;
  onOpenPass: (booking: Booking) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  currentUser,
  rooms,
  equipment,
  schedule,
  bookings,
  unreadCount,
  onNavigate,
  onStartBooking,
  onOpenPass,
}) => {
  const todayStr = formatDateISO(new Date());
  const nowTime = getCurrentTimeHHMM();

  const roomStates = rooms.map((room) => ({
    room,
    occupancy: getRoomOccupancyAt(room, todayStr, nowTime, schedule, bookings),
  }));

  const freeRoomsCount = roomStates.filter((r) => r.occupancy.state === 'free').length;
  const availableRoomsTotal = rooms.filter((r) => r.status === 'available').length;
  const maintenanceRoomsCount = rooms.filter((r) => r.status === 'maintenance').length;

  const operationalEquipment = equipment.filter((e) => e.status === 'operational');
  const currentlyBookedEqIds = new Set(
    bookings
      .filter(
        (b) =>
          b.status === 'active' &&
          b.date === todayStr &&
          b.startTime <= nowTime &&
          nowTime < b.endTime,
      )
      .flatMap((b) => b.equipmentIds),
  );
  const freeEquipmentCount = operationalEquipment.filter((e) => !currentlyBookedEqIds.has(e.id)).length;

  const userActiveBookings = bookings
    .filter((b) => b.userId === currentUser.id && b.status === 'active')
    .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));

  const roomById = new Map(rooms.map((r) => [r.id, r]));

  return (
    <div className="space-y-8">
      {/* Page Header & Quick Actions */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm text-slate-500">
            {formatRussianDate(todayStr, true)} · {currentUser.roleLabel}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Добро пожаловать, {currentUser.name}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">{currentUser.department}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onStartBooking()}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Забронировать аудиторию
          </button>
          <button
            type="button"
            onClick={() => onNavigate('rooms')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 whitespace-nowrap shrink-0"
          >
            <Search className="h-4 w-4 text-slate-500" />
            Поиск аудиторий
          </button>
          <button
            type="button"
            onClick={() => onNavigate('calendar')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 whitespace-nowrap shrink-0"
          >
            <Calendar className="h-4 w-4 text-slate-500" />
            Календарь
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <section aria-label="Сводка по системе">
        <div className="grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Свободно аудиторий сейчас</p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                {freeRoomsCount}
              </span>
              <span className="text-sm text-slate-500 tabular-nums">из {availableRoomsTotal} доступных</span>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {maintenanceRoomsCount > 0
                ? `На ремонте: ${maintenanceRoomsCount}`
                : 'Все аудитории в рабочем состоянии'}
            </p>
          </div>

          <div className="p-5 sm:border-l sm:border-slate-200 lg:border-l-0">
            <p className="text-xs font-medium text-slate-500">Свободное оборудование</p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                {freeEquipmentCount}
              </span>
              <span className="text-sm text-slate-500 tabular-nums">из {equipment.length} единиц</span>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Исправно: {operationalEquipment.length} · В ремонте:{' '}
              {equipment.filter((e) => e.status === 'maintenance').length}
              {equipment.some((e) => e.status === 'written_off')
                ? ` · Списано: ${equipment.filter((e) => e.status === 'written_off').length}`
                : ''}
            </p>
          </div>

          <div className="p-5 sm:border-t sm:border-slate-200 lg:border-t-0">
            <p className="text-xs font-medium text-slate-500">Ваши активные брони</p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-semibold text-blue-700 tabular-nums">
                {userActiveBookings.length}
              </span>
              <span className="text-sm text-slate-500">
                {userActiveBookings.length === 1 ? 'бронирование' : 'бронирований'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('my-bookings')}
              className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800"
            >
              Перейти в личный кабинет
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="p-5 sm:border-l sm:border-t sm:border-slate-200 lg:border-l-0 lg:border-t-0">
            <p className="text-xs font-medium text-slate-500">Уведомления и приоритет</p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                {unreadCount}
              </span>
              <span className="text-sm text-slate-500">непрочитанных</span>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {currentUser.role === 'teacher'
                ? 'Права преподавателя: приоритет над бронями студентов'
                : currentUser.role === 'dispatcher'
                  ? 'Права диспетчера учебного отдела'
                  : 'Автоподтверждение при отсутствии конфликтов'}
            </p>
          </div>
        </div>
      </section>

      {/* Main Two-Column Content */}
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
        {/* Left: User's Active Bookings */}
        <section className="xl:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Ближайшие бронирования</h2>
            <button
              type="button"
              onClick={() => onNavigate('my-bookings')}
              className="text-sm font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              Все бронирования
            </button>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            {userActiveBookings.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-medium text-slate-800">У вас пока нет активных бронирований</p>
                <p className="mt-1 text-sm text-slate-500">
                  Выберите свободную аудиторию и оформите цифровое разрешение за минуту.
                </p>
                <button
                  type="button"
                  onClick={() => onStartBooking()}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                >
                  <Plus className="h-4 w-4" />
                  Создать бронирование
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {userActiveBookings.slice(0, 4).map((booking) => {
                  const room = roomById.get(booking.roomId);
                  const bookedEq = equipment.filter((e) => booking.equipmentIds.includes(e.id));
                  return (
                    <div
                      key={booking.id}
                      className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between hover:bg-slate-50/70"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                          <span className="font-mono font-medium text-slate-700 tabular-nums">
                            {booking.bookingNumber}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {booking.date === todayStr ? 'Сегодня' : formatShortDate(booking.date)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-slate-700 tabular-nums">
                            {booking.startTime}–{booking.endTime}
                          </span>
                        </div>
                        <p className="text-base font-semibold text-slate-900">
                          Аудитория {room?.number || booking.roomId}
                          <span className="ml-2 text-sm font-normal text-slate-500">
                            {room?.building}
                          </span>
                        </p>
                        <p className="text-sm text-slate-600">{booking.purpose}</p>
                        {bookedEq.length > 0 && (
                          <p className="text-xs text-slate-500">
                            Оборудование: {bookedEq.map((e) => e.name).join(', ')}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenPass(booking)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/60 px-3.5 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100/70 whitespace-nowrap shrink-0"
                        >
                          <FileCheck2 className="h-4 w-4" />
                          Цифровой пропуск
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Right: Room Status Overview & Equipment */}
        <section className="space-y-6 xl:col-span-5">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Состояние аудиторий</h2>
              <button
                type="button"
                onClick={() => onNavigate('rooms')}
                className="text-sm font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
              >
                Каталог ({rooms.length})
              </button>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Аудитория</th>
                    <th className="px-4 py-2.5 text-right">Мест</th>
                    <th className="px-4 py-2.5">Статус сейчас</th>
                    <th className="px-4 py-2.5 text-right">Действие</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {roomStates.map(({ room, occupancy }) => (
                    <tr key={room.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900 tabular-nums">Ауд. {room.number}</div>
                        <div className="text-xs text-slate-500">{room.building}</div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-700 tabular-nums">
                        {room.capacity}
                      </td>
                      <td className="px-4 py-3">
                        {occupancy.state === 'free' && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            Свободна
                          </span>
                        )}
                        {occupancy.state === 'occupied' && (
                          <div>
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
                              <Clock className="h-3.5 w-3.5 shrink-0" />
                              Занята
                            </span>
                            {occupancy.detail && (
                              <p className="mt-0.5 text-xs text-slate-500">{occupancy.detail}</p>
                            )}
                          </div>
                        )}
                        {occupancy.state === 'maintenance' && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
                            <Wrench className="h-3.5 w-3.5 shrink-0" />
                            На ремонте
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {room.status === 'available' ? (
                          <button
                            type="button"
                            onClick={() => onStartBooking({ roomId: room.id })}
                            className="text-xs font-semibold text-blue-700 hover:text-blue-900 whitespace-nowrap"
                          >
                            Выбрать
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">Недоступна</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Portable Equipment Quick Status */}
          <div>
            <h2 className="mb-3 text-lg font-semibold text-slate-900">Переносное оборудование</h2>
            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {equipment.map((item) => {
                const isMaintenance = item.status === 'maintenance';
                const isWrittenOff = item.status === 'written_off';
                const isBookedNow =
                  item.status === 'operational' && currentlyBookedEqIds.has(item.id);
                return (
                  <div key={item.id} className="flex items-start justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <p className={`text-sm font-medium ${isWrittenOff ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
                        {item.name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {item.category} · {item.locationNote}
                      </p>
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
                      ) : isBookedNow ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 whitespace-nowrap">
                          <Clock className="h-3.5 w-3.5" />
                          На руках
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 whitespace-nowrap">
                          <Monitor className="h-3.5 w-3.5" />
                          Исправно
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
