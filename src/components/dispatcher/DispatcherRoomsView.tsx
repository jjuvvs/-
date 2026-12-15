import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Pencil,
  Plus,
  Wrench,
  X,
} from 'lucide-react';
import { Booking, Room, RoomStatus } from '../../types';

interface DispatcherRoomsViewProps {
  rooms: Room[];
  bookings: Booking[];
  onAddRoom: (room: Omit<Room, 'id'>) => void;
  onUpdateRoom: (room: Room) => void;
  onToggleRoomStatus: (roomId: string, status: RoomStatus, maintenanceNote?: string) => void;
}

const DEFAULT_BUILDINGS = [
  'Главный корпус (А)',
  'Лабораторный корпус (Б)',
  'Гуманитарный корпус (В)',
];

const ROOM_TYPES = [
  'Лекционная',
  'Семинарская',
  'Компьютерный класс',
  'Поточная аудитория',
  'Учебная лаборатория',
  'Конференц-зал',
];

export const DispatcherRoomsView: React.FC<DispatcherRoomsViewProps> = ({
  rooms,
  bookings,
  onAddRoom,
  onUpdateRoom,
  onToggleRoomStatus,
}) => {
  const [buildingFilter, setBuildingFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | RoomStatus>('all');

  // Add / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [number, setNumber] = useState('');
  const [building, setBuilding] = useState(DEFAULT_BUILDINGS[0]);
  const [customBuilding, setCustomBuilding] = useState('');
  const [floor, setFloor] = useState('1');
  const [capacity, setCapacity] = useState('30');
  const [type, setType] = useState(ROOM_TYPES[0]);
  const [hasProjector, setHasProjector] = useState(true);
  const [status, setStatus] = useState<RoomStatus>('available');
  const [maintenanceNote, setMaintenanceNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Quick maintenance modal
  const [maintenanceModalRoom, setMaintenanceModalRoom] = useState<Room | null>(null);
  const [quickMaintenanceReason, setQuickMaintenanceReason] = useState('');

  const buildings = useMemo(
    () => Array.from(new Set([...DEFAULT_BUILDINGS, ...rooms.map((r) => r.building)])),
    [rooms],
  );

  const filteredRooms = useMemo(() => {
    return rooms.filter((r) => {
      if (buildingFilter !== 'all' && r.building !== buildingFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      return true;
    });
  }, [rooms, buildingFilter, statusFilter]);

  const activeBookingsByRoom = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of bookings) {
      if (b.status === 'active') {
        map.set(b.roomId, (map.get(b.roomId) || 0) + 1);
      }
    }
    return map;
  }, [bookings]);

  const openCreateModal = () => {
    setEditingRoom(null);
    setNumber('');
    setBuilding(DEFAULT_BUILDINGS[0]);
    setCustomBuilding('');
    setFloor('1');
    setCapacity('30');
    setType(ROOM_TYPES[0]);
    setHasProjector(true);
    setStatus('available');
    setMaintenanceNote('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (room: Room) => {
    setEditingRoom(room);
    setNumber(room.number);
    setBuilding(buildings.includes(room.building) ? room.building : '__custom__');
    setCustomBuilding(buildings.includes(room.building) ? '' : room.building);
    setFloor(String(room.floor));
    setCapacity(String(room.capacity));
    setType(room.type);
    setHasProjector(room.hasProjector);
    setStatus(room.status);
    setMaintenanceNote(room.maintenanceNote || '');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveRoom = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedNum = number.trim();
    const resolvedBuilding = building === '__custom__' ? customBuilding.trim() : building.trim();
    const capNum = Number(capacity);
    const floorNum = Number(floor);

    if (!trimmedNum) {
      setFormError('Укажите номер аудитории.');
      return;
    }
    if (!resolvedBuilding) {
      setFormError('Укажите учебный корпус.');
      return;
    }
    if (!Number.isFinite(capNum) || capNum < 1 || capNum > 1000) {
      setFormError('Вместимость должна быть числом от 1 до 1000.');
      return;
    }
    if (!Number.isFinite(floorNum) || floorNum < 1 || floorNum > 30) {
      setFormError('Укажите корректный этаж.');
      return;
    }

    const duplicate = rooms.find(
      (r) =>
        r.number.toLowerCase() === trimmedNum.toLowerCase() &&
        r.building.toLowerCase() === resolvedBuilding.toLowerCase() &&
        r.id !== editingRoom?.id,
    );
    if (duplicate) {
      setFormError(`Аудитория ${trimmedNum} в корпусе «${resolvedBuilding}» уже существует.`);
      return;
    }

    const payload: Omit<Room, 'id'> = {
      number: trimmedNum,
      name: `Аудитория ${trimmedNum}`,
      building: resolvedBuilding,
      floor: floorNum,
      capacity: capNum,
      hasProjector,
      type: type.trim() || 'Учебная',
      status,
      maintenanceNote:
        status === 'maintenance'
          ? maintenanceNote.trim() || 'Технические работы по распоряжению диспетчера'
          : undefined,
    };

    if (editingRoom) {
      onUpdateRoom({ ...payload, id: editingRoom.id });
    } else {
      onAddRoom(payload);
    }

    setModalOpen(false);
  };

  const handleQuickStatusClick = (room: Room) => {
    if (room.status === 'maintenance') {
      onToggleRoomStatus(room.id, 'available');
    } else {
      setMaintenanceModalRoom(room);
      setQuickMaintenanceReason(room.maintenanceNote || '');
    }
  };

  const confirmQuickMaintenance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!maintenanceModalRoom) return;
    onToggleRoomStatus(
      maintenanceModalRoom.id,
      'maintenance',
      quickMaintenanceReason.trim() || 'Закрыта на ремонт диспетчером',
    );
    setMaintenanceModalRoom(null);
    setQuickMaintenanceReason('');
  };

  const availableCount = rooms.filter((r) => r.status === 'available').length;
  const maintenanceCount = rooms.filter((r) => r.status === 'maintenance').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-blue-700">Панель диспетчера</p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">
            Управление аудиториями
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Всего аудиторий: <span className="font-mono font-semibold text-slate-900 tabular-nums">{rooms.length}</span> ·
            Доступно: <span className="font-mono font-semibold text-emerald-700 tabular-nums">{availableCount}</span> ·
            На ремонте: <span className="font-mono font-semibold text-red-700 tabular-nums">{maintenanceCount}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 self-start rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0 sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Добавить аудиторию
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Фильтр по корпусу"
            value={buildingFilter}
            onChange={(e) => setBuildingFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
          >
            <option value="all">Все корпуса</option>
            {buildings.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(
              [
                ['all', 'Все'],
                ['available', 'Доступны'],
                ['maintenance', 'На ремонте'],
              ] as ['all' | RoomStatus, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap ${
                  statusFilter === key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <span className="text-xs text-slate-500 tabular-nums">
          Показано: {filteredRooms.length} из {rooms.length}
        </span>
      </div>

      {/* Rooms Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
            <tr>
              <th className="px-4 py-3">Аудитория</th>
              <th className="px-4 py-3">Корпус / этаж</th>
              <th className="px-4 py-3 text-right">Вместимость</th>
              <th className="px-4 py-3">Проектор</th>
              <th className="px-4 py-3 text-right">Акт. броней</th>
              <th className="px-4 py-3">Статус</th>
              <th className="px-4 py-3 text-right">Управление</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filteredRooms.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                  По заданным фильтрам аудитории не найдены.
                </td>
              </tr>
            ) : (
              filteredRooms.map((room) => {
                const isMaintenance = room.status === 'maintenance';
                const activeCount = activeBookingsByRoom.get(room.id) || 0;
                return (
                  <tr key={room.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900 tabular-nums">Ауд. {room.number}</div>
                      <div className="text-xs text-slate-500">{room.type}</div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      <div>{room.building}</div>
                      <div className="text-xs text-slate-500 tabular-nums">{room.floor} этаж</div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-medium text-slate-900 tabular-nums">
                      {room.capacity}
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      {room.hasProjector ? 'Есть' : 'Нет'}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-slate-700 tabular-nums">
                      {activeCount}
                    </td>
                    <td className="px-4 py-3.5">
                      {isMaintenance ? (
                        <div>
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                            <Wrench className="h-3.5 w-3.5 shrink-0" />
                            На ремонте
                          </span>
                          {room.maintenanceNote && (
                            <p className="mt-0.5 max-w-[220px] truncate text-xs text-slate-500" title={room.maintenanceNote}>
                              {room.maintenanceNote}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          Доступна
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleQuickStatusClick(room)}
                          className={`rounded-md border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                            isMaintenance
                              ? 'border-emerald-300 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100/70'
                              : 'border-amber-300 bg-amber-50/70 text-amber-900 hover:bg-amber-100/70'
                          }`}
                        >
                          {isMaintenance ? 'Открыть доступ' : 'На ремонт'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(room)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                        >
                          <Pencil className="h-3.5 w-3.5 text-slate-500" />
                          Изменить
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Room Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="room-modal-title"
        >
          <div className="my-auto w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 id="room-modal-title" className="text-lg font-bold text-slate-900">
                {editingRoom ? `Редактирование ауд. ${editingRoom.number}` : 'Новая аудитория'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Закрыть окно"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRoom} className="space-y-4 p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="disp-room-num" className="block text-xs font-semibold text-slate-800">
                    Номер аудитории
                  </label>
                  <input
                    id="disp-room-num"
                    type="text"
                    value={number}
                    onChange={(e) => setNumber(e.target.value)}
                    placeholder="Например, 310"
                    required
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="disp-room-type" className="block text-xs font-semibold text-slate-800">
                    Тип помещения
                  </label>
                  <select
                    id="disp-room-type"
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    {ROOM_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="disp-room-building" className="block text-xs font-semibold text-slate-800">
                  Учебный корпус
                </label>
                <select
                  id="disp-room-building"
                  value={building}
                  onChange={(e) => setBuilding(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                >
                  {buildings.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                  <option value="__custom__">Другой корпус…</option>
                </select>
                {building === '__custom__' && (
                  <input
                    type="text"
                    value={customBuilding}
                    onChange={(e) => setCustomBuilding(e.target.value)}
                    placeholder="Введите название корпуса"
                    required
                    className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="disp-room-floor" className="block text-xs font-semibold text-slate-800">
                    Этаж
                  </label>
                  <input
                    id="disp-room-floor"
                    type="number"
                    min={1}
                    max={30}
                    value={floor}
                    onChange={(e) => setFloor(e.target.value)}
                    required
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="disp-room-cap" className="block text-xs font-semibold text-slate-800">
                    Вместимость (мест)
                  </label>
                  <input
                    id="disp-room-cap"
                    type="number"
                    min={1}
                    max={1000}
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    required
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="disp-room-status" className="block text-xs font-semibold text-slate-800">
                    Статус
                  </label>
                  <select
                    id="disp-room-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as RoomStatus)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option value="available">Доступна</option>
                    <option value="maintenance">На ремонте</option>
                  </select>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-800">
                <input
                  type="checkbox"
                  checked={hasProjector}
                  onChange={(e) => setHasProjector(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span>Оснащена стационарным проектором</span>
              </label>

              {status === 'maintenance' && (
                <div>
                  <label htmlFor="disp-room-maint" className="block text-xs font-semibold text-slate-800">
                    Причина ремонта / примечание
                  </label>
                  <input
                    id="disp-room-maint"
                    type="text"
                    value={maintenanceNote}
                    onChange={(e) => setMaintenanceNote(e.target.value)}
                    placeholder="Например: замена проекционного экрана до конца недели"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              )}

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
                  {editingRoom ? 'Сохранить изменения' : 'Добавить аудиторию'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Maintenance Confirmation Modal */}
      {maintenanceModalRoom && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-maint-title"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 id="quick-maint-title" className="text-base font-bold text-slate-900">
                Перевести ауд. {maintenanceModalRoom.number} на ремонт
              </h2>
              <button
                type="button"
                onClick={() => setMaintenanceModalRoom(null)}
                aria-label="Закрыть"
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={confirmQuickMaintenance} className="space-y-4 p-5">
              <p className="text-xs text-slate-600">
                После смены статуса аудитория сразу станет недоступна для новых бронирований во всех разделах портала.
              </p>
              <div>
                <label htmlFor="quick-maint-reason" className="block text-xs font-semibold text-slate-800">
                  Причина закрытия
                </label>
                <input
                  id="quick-maint-reason"
                  type="text"
                  value={quickMaintenanceReason}
                  onChange={(e) => setQuickMaintenanceReason(e.target.value)}
                  placeholder="Например: плановый ремонт освещения"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMaintenanceModalRoom(null)}
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
                >
                  Перевести на ремонт
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
