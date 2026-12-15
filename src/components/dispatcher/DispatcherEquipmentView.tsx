import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Pencil,
  Plus,
  Wrench,
  X,
} from 'lucide-react';
import { Equipment, EquipmentStatus, Room } from '../../types';

interface DispatcherEquipmentViewProps {
  equipment: Equipment[];
  rooms: Room[];
  onAddEquipment: (item: Omit<Equipment, 'id'>) => void;
  onUpdateEquipment: (item: Equipment) => void;
  onChangeEquipmentStatus: (equipmentId: string, status: EquipmentStatus) => void;
}

const CATEGORIES = [
  'Проекционное оборудование',
  'Компьютерная техника',
  'Аудиооборудование',
  'Демонстрационная техника',
  'Видеоконференцсвязь',
  'Лабораторные приборы',
];

export const DispatcherEquipmentView: React.FC<DispatcherEquipmentViewProps> = ({
  equipment,
  rooms,
  onAddEquipment,
  onUpdateEquipment,
  onChangeEquipmentStatus,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | EquipmentStatus>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Equipment | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [inventoryNumber, setInventoryNumber] = useState('');
  const [assignedRoomId, setAssignedRoomId] = useState<string>('');
  const [locationNote, setLocationNote] = useState('');
  const [status, setStatus] = useState<EquipmentStatus>('operational');
  const [formError, setFormError] = useState<string | null>(null);

  const roomById = useMemo(() => new Map(rooms.map((r) => [r.id, r])), [rooms]);

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return equipment;
    return equipment.filter((e) => e.status === statusFilter);
  }, [equipment, statusFilter]);

  const counts = useMemo(
    () => ({
      operational: equipment.filter((e) => e.status === 'operational').length,
      maintenance: equipment.filter((e) => e.status === 'maintenance').length,
      written_off: equipment.filter((e) => e.status === 'written_off').length,
    }),
    [equipment],
  );

  const openCreateModal = () => {
    setEditingItem(null);
    setName('');
    setCategory(CATEGORIES[0]);
    setInventoryNumber(`ИНВ-00${Math.floor(100 + Math.random() * 899)}`);
    setAssignedRoomId('');
    setLocationNote('');
    setStatus('operational');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (item: Equipment) => {
    setEditingItem(item);
    setName(item.name);
    setCategory(CATEGORIES.includes(item.category) ? item.category : CATEGORIES[0]);
    setInventoryNumber(item.inventoryNumber);
    setAssignedRoomId(item.assignedRoomId || '');
    setLocationNote(item.locationNote);
    setStatus(item.status);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim()) {
      setFormError('Укажите наименование оборудования.');
      return;
    }
    if (!inventoryNumber.trim()) {
      setFormError('Укажите инвентарный номер.');
      return;
    }

    const assignedRoom = assignedRoomId ? roomById.get(assignedRoomId) : null;
    const computedNote =
      locationNote.trim() ||
      (assignedRoom
        ? `Привязано к ауд. ${assignedRoom.number} (${assignedRoom.building})`
        : 'Выдача на вахте · Главный корпус (А)');

    const payload: Omit<Equipment, 'id'> = {
      name: name.trim(),
      category: category.trim(),
      inventoryNumber: inventoryNumber.trim(),
      assignedRoomId: assignedRoomId || null,
      locationNote: computedNote,
      status,
    };

    if (editingItem) {
      onUpdateEquipment({ ...payload, id: editingItem.id });
    } else {
      onAddEquipment(payload);
    }

    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-blue-700">Панель диспетчера</p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">
            Управление оборудованием
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Исправно: <span className="font-mono font-semibold text-emerald-700 tabular-nums">{counts.operational}</span> ·
            В ремонте: <span className="font-mono font-semibold text-red-700 tabular-nums">{counts.maintenance}</span> ·
            Списано: <span className="font-mono font-semibold text-slate-600 tabular-nums">{counts.written_off}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 self-start rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0 sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Добавить оборудование
        </button>
      </div>

      {/* Status Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          {(
            [
              ['all', 'Вся техника', equipment.length],
              ['operational', 'Исправно', counts.operational],
              ['maintenance', 'В ремонте', counts.maintenance],
              ['written_off', 'Списано', counts.written_off],
            ] as ['all' | EquipmentStatus, string, number][]
          ).map(([key, label, count]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                statusFilter === key
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>{label}</span>
              <span className="font-mono text-[11px] text-slate-500 tabular-nums">{count}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Equipment Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
            <tr>
              <th className="px-4 py-3">Наименование и инв. №</th>
              <th className="px-4 py-3">Категория</th>
              <th className="px-4 py-3">Привязка к аудитории</th>
              <th className="px-4 py-3">Состояние</th>
              <th className="px-4 py-3 text-right">Действия</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-500">
                  Оборудование с выбранным статусом отсутствует.
                </td>
              </tr>
            ) : (
              filtered.map((item) => {
                const linkedRoom = item.assignedRoomId ? roomById.get(item.assignedRoomId) : null;
                return (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <div
                        className={`font-semibold ${
                          item.status === 'written_off' ? 'text-slate-400 line-through' : 'text-slate-900'
                        }`}
                      >
                        {item.name}
                      </div>
                      <div className="font-mono text-xs text-slate-500 tabular-nums">
                        {item.inventoryNumber}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{item.category}</td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-800">
                        {linkedRoom ? `Ауд. ${linkedRoom.number}` : 'Не привязано (вахта)'}
                      </div>
                      <div className="text-xs text-slate-500">{item.locationNote}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        {item.status === 'operational' && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                        )}
                        {item.status === 'maintenance' && (
                          <Wrench className="h-4 w-4 shrink-0 text-red-700" />
                        )}
                        {item.status === 'written_off' && (
                          <Ban className="h-4 w-4 shrink-0 text-slate-500" />
                        )}
                        <select
                          aria-label={`Состояние ${item.name}`}
                          value={item.status}
                          onChange={(e) =>
                            onChangeEquipmentStatus(item.id, e.target.value as EquipmentStatus)
                          }
                          className={`rounded-md border px-2.5 py-1 text-xs font-medium focus:border-blue-600 focus:outline-none ${
                            item.status === 'operational'
                              ? 'border-emerald-200 bg-emerald-50/60 text-emerald-800'
                              : item.status === 'maintenance'
                                ? 'border-red-200 bg-red-50/60 text-red-800'
                                : 'border-slate-300 bg-slate-100 text-slate-700'
                          }`}
                        >
                          <option value="operational">Исправно</option>
                          <option value="maintenance">В ремонте</option>
                          <option value="written_off">Списано</option>
                        </select>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                      >
                        <Pencil className="h-3.5 w-3.5 text-slate-500" />
                        Редактировать
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Equipment Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="eq-modal-title"
        >
          <div className="my-auto w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 id="eq-modal-title" className="text-lg font-bold text-slate-900">
                {editingItem ? 'Редактирование оборудования' : 'Новая единица оборудования'}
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

            <form onSubmit={handleSave} className="space-y-4 p-6">
              <div>
                <label htmlFor="disp-eq-name" className="block text-xs font-semibold text-slate-800">
                  Наименование
                </label>
                <input
                  id="disp-eq-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Например: Веб-камера Logitech MeetUp"
                  required
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="disp-eq-cat" className="block text-xs font-semibold text-slate-800">
                    Категория
                  </label>
                  <select
                    id="disp-eq-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="disp-eq-inv" className="block text-xs font-semibold text-slate-800">
                    Инвентарный номер
                  </label>
                  <input
                    id="disp-eq-inv"
                    type="text"
                    value={inventoryNumber}
                    onChange={(e) => setInventoryNumber(e.target.value)}
                    required
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="disp-eq-room" className="block text-xs font-semibold text-slate-800">
                    Привязка к аудитории
                  </label>
                  <select
                    id="disp-eq-room"
                    value={assignedRoomId}
                    onChange={(e) => setAssignedRoomId(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option value="">Без привязки (выдача на вахте)</option>
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        Ауд. {r.number} — {r.building}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="disp-eq-status" className="block text-xs font-semibold text-slate-800">
                    Состояние
                  </label>
                  <select
                    id="disp-eq-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as EquipmentStatus)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option value="operational">Исправно</option>
                    <option value="maintenance">В ремонте</option>
                    <option value="written_off">Списано</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="disp-eq-note" className="block text-xs font-semibold text-slate-800">
                  Примечание по хранению / выдаче
                </label>
                <input
                  id="disp-eq-note"
                  type="text"
                  value={locationNote}
                  onChange={(e) => setLocationNote(e.target.value)}
                  placeholder="Оставьте пустым для автозаполнения по привязке"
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
                  {editingItem ? 'Сохранить изменения' : 'Добавить единицу'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
