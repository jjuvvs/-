import React, { useMemo, useState } from 'react';
import {
  Download,
  Printer,
} from 'lucide-react';
import { Booking, Equipment, Room, ScheduleItem, User } from '../../types';
import {
  formatDateISO,
  formatRussianDate,
  getEquipmentStatusLabel,
  timeToMinutes,
} from '../../utils/bookingLogic';

interface DispatcherReportsViewProps {
  currentUser: User;
  rooms: Room[];
  equipment: Equipment[];
  schedule: ScheduleItem[];
  bookings: Booking[];
}

/** Standard weekly operating capacity for a room: 5 study days × 12 hours (08:00–20:00) = 60 hours */
const WEEKLY_OPERATING_HOURS = 60;

function calcDurationHours(start: string, end: string): number {
  const diffMin = Math.max(0, timeToMinutes(end) - timeToMinutes(start));
  return diffMin / 60;
}

function formatHours(hours: number): string {
  return Number.isInteger(hours) ? `${hours}` : hours.toFixed(1).replace('.', ',');
}

export const DispatcherReportsView: React.FC<DispatcherReportsViewProps> = ({
  currentUser,
  rooms,
  equipment,
  schedule,
  bookings,
}) => {
  const [includeCancelled, setIncludeCancelled] = useState(false);

  const reportDateISO = formatDateISO(new Date());

  const effectiveBookings = useMemo(
    () =>
      includeCancelled
        ? bookings
        : bookings.filter((b) => b.status === 'active' || b.status === 'completed'),
    [bookings, includeCancelled],
  );

  const roomStats = useMemo(() => {
    return rooms
      .map((room) => {
        const roomBookings = effectiveBookings.filter((b) => b.roomId === room.id);
        const bookedHours = roomBookings.reduce(
          (sum, b) => sum + calcDurationHours(b.startTime, b.endTime),
          0,
        );
        const roomSchedule = schedule.filter((s) => s.roomId === room.id);
        const academicHoursPerWeek = roomSchedule.reduce(
          (sum, s) => sum + calcDurationHours(s.startTime, s.endTime),
          0,
        );
        const totalLoadHours = bookedHours + academicHoursPerWeek;
        const utilizationPct =
          room.status === 'maintenance' && totalLoadHours === 0
            ? 0
            : Math.min(100, Math.round((totalLoadHours / WEEKLY_OPERATING_HOURS) * 100));

        return {
          room,
          bookingsCount: roomBookings.length,
          bookedHours,
          academicClassesCount: roomSchedule.length,
          academicHoursPerWeek,
          totalLoadHours,
          utilizationPct,
        };
      })
      .sort((a, b) => b.utilizationPct - a.utilizationPct || b.bookedHours - a.bookedHours);
  }, [rooms, effectiveBookings, schedule]);

  const equipmentStats = useMemo(() => {
    const totalUsagesAll = effectiveBookings.reduce((sum, b) => sum + b.equipmentIds.length, 0);

    return equipment
      .map((item) => {
        const usedIn = effectiveBookings.filter((b) => b.equipmentIds.includes(item.id));
        const hoursUsed = usedIn.reduce(
          (sum, b) => sum + calcDurationHours(b.startTime, b.endTime),
          0,
        );
        const sharePct =
          totalUsagesAll > 0 ? Math.round((usedIn.length / totalUsagesAll) * 100) : 0;

        return {
          item,
          usesCount: usedIn.length,
          hoursUsed,
          sharePct,
        };
      })
      .sort((a, b) => b.usesCount - a.usesCount || b.hoursUsed - a.hoursUsed);
  }, [equipment, effectiveBookings]);

  const totals = useMemo(() => {
    const totalBookings = effectiveBookings.length;
    const totalBookedHours = effectiveBookings.reduce(
      (sum, b) => sum + calcDurationHours(b.startTime, b.endTime),
      0,
    );
    const activeRooms = roomStats.filter((r) => r.room.status === 'available');
    const avgUtilization =
      activeRooms.length > 0
        ? Math.round(
            activeRooms.reduce((sum, r) => sum + r.utilizationPct, 0) / activeRooms.length,
          )
        : 0;
    const totalEqUsages = equipmentStats.reduce((sum, e) => sum + e.usesCount, 0);
    const maxEqUses = Math.max(1, ...equipmentStats.map((e) => e.usesCount));

    return {
      totalBookings,
      totalBookedHours,
      avgUtilization,
      totalEqUsages,
      maxEqUses,
    };
  }, [effectiveBookings, roomStats, equipmentStats]);

  const handleExportCSV = () => {
    const escapeCell = (val: string | number) => {
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const lines: string[] = [];
    lines.push([escapeCell('Отчёт по загруженности аудиторного фонда и оборудования'), escapeCell(formatRussianDate(reportDateISO))].join(';'));
    lines.push([escapeCell('Сформировал'), escapeCell(`${currentUser.name} (${currentUser.roleLabel})`)].join(';'));
    lines.push([escapeCell('Учёт отменённых броней'), escapeCell(includeCancelled ? 'Да' : 'Нет (только активные и завершённые)')].join(';'));
    lines.push('');

    lines.push(escapeCell('1. ЗАГРУЖЕННОСТЬ АУДИТОРИЙ'));
    lines.push(
      [
        'Аудитория',
        'Корпус',
        'Вместимость',
        'Статус',
        'Кол-во броней',
        'Часов по броням',
        'Учебных часов/нед',
        'Суммарно часов',
        'Загрузка (%)',
      ]
        .map(escapeCell)
        .join(';'),
    );

    for (const r of roomStats) {
      lines.push(
        [
          `Ауд. ${r.room.number}`,
          r.room.building,
          r.room.capacity,
          r.room.status === 'available' ? 'Доступна' : 'На ремонте',
          r.bookingsCount,
          formatHours(r.bookedHours),
          formatHours(r.academicHoursPerWeek),
          formatHours(r.totalLoadHours),
          `${r.utilizationPct}%`,
        ]
          .map(escapeCell)
          .join(';'),
      );
    }

    lines.push('');
    lines.push(escapeCell('2. ИСПОЛЬЗОВАНИЕ ПЕРЕНОСНОГО ОБОРУДОВАНИЯ'));
    lines.push(
      [
        'Наименование',
        'Инв. номер',
        'Категория',
        'Состояние',
        'Кол-во выдач',
        'Часов использования',
        'Доля выдач (%)',
      ]
        .map(escapeCell)
        .join(';'),
    );

    for (const e of equipmentStats) {
      lines.push(
        [
          e.item.name,
          e.item.inventoryNumber,
          e.item.category,
          getEquipmentStatusLabel(e.item.status),
          e.usesCount,
          formatHours(e.hoursUsed),
          `${e.sharePct}%`,
        ]
          .map(escapeCell)
          .join(';'),
      );
    }

    const csvContent = '\uFEFF' + lines.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `otchet-auditorny-fond-${reportDateISO}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrintPDF = () => {
    document.body.classList.add('printing-report');
    window.print();
    window.setTimeout(() => document.body.classList.remove('printing-report'), 300);
  };

  return (
    <div className="space-y-6">
      {/* Header & Export Buttons */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-end lg:justify-between no-print">
        <div>
          <p className="text-xs font-medium text-blue-700">Панель диспетчера</p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">
            Отчёты и аналитика
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Статистика загруженности аудиторного фонда и востребованности переносного оборудования.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4 text-slate-500" />
            Экспорт в CSV (Excel)
          </button>
          <button
            type="button"
            onClick={handlePrintPDF}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
          >
            <Printer className="h-4 w-4" />
            Печать / PDF
          </button>
        </div>
      </div>

      {/* Scope Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 no-print">
        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setIncludeCancelled(false)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
              !includeCancelled
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Активные и завершённые
          </button>
          <button
            type="button"
            onClick={() => setIncludeCancelled(true)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
              includeCancelled
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Включая отменённые
          </button>
        </div>
        <p className="text-xs text-slate-500">
          База расчёта загрузки: {WEEKLY_OPERATING_HOURS} рабочих часов в неделю (5 дн. × 12 ч)
        </p>
      </div>

      {/* Printable Report Body */}
      <div id="dispatcher-report-printable" className="space-y-8">
        {/* Print-only formal institutional header */}
        <div className="hidden print:block border-b border-slate-300 pb-4">
          <h1 className="text-xl font-bold text-slate-900">
            Сводный отчёт по использованию аудиторного фонда и оборудования
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Дата формирования: {formatRussianDate(reportDateISO)} · Ответственный: {currentUser.name} ({currentUser.roleLabel})
          </p>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Учтённых бронирований</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
              {totals.totalBookings}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Всего в журнале: {bookings.length}
            </p>
          </div>

          <div className="p-5 sm:border-l sm:border-slate-200 lg:border-l-0">
            <p className="text-xs font-medium text-slate-500">Забронировано часов</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-blue-700 tabular-nums">
              {formatHours(totals.totalBookedHours)} ч
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Поверх регулярного расписания
            </p>
          </div>

          <div className="p-5 sm:border-t sm:border-slate-200 lg:border-t-0">
            <p className="text-xs font-medium text-slate-500">Средняя загрузка аудиторий</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
              {totals.avgUtilization}%
            </p>
            <p className="mt-1 text-xs text-slate-500">
              По доступным помещениям ({rooms.filter((r) => r.status === 'available').length} ауд.)
            </p>
          </div>

          <div className="p-5 sm:border-l sm:border-t sm:border-slate-200 lg:border-l-0 lg:border-t-0">
            <p className="text-xs font-medium text-slate-500">Выдач оборудования</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
              {totals.totalEqUsages}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Учётных единиц техники: {equipment.length}
            </p>
          </div>
        </div>

        {/* Section 1: Room Utilization Chart & Table */}
        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Загруженность аудиторий
            </h2>
            <p className="text-xs text-slate-500">
              Учитываются часы регулярного учебного расписания и зарегистрированных бронирований относительно недельного фонда ({WEEKLY_OPERATING_HOURS} ч).
            </p>
          </div>

          {/* Horizontal Bar Chart */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="space-y-4">
              {roomStats.map((r) => {
                const academicWidth = Math.min(
                  100,
                  (r.academicHoursPerWeek / WEEKLY_OPERATING_HOURS) * 100,
                );
                const bookedWidth = Math.min(
                  100 - academicWidth,
                  (r.bookedHours / WEEKLY_OPERATING_HOURS) * 100,
                );
                return (
                  <div key={r.room.id} className="space-y-1.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                      <div className="font-semibold text-slate-900 tabular-nums">
                        Ауд. {r.room.number}
                        <span className="ml-2 font-normal text-slate-500">
                          {r.room.building}
                          {r.room.status === 'maintenance' ? ' · На ремонте' : ''}
                        </span>
                      </div>
                      <div className="font-mono text-slate-700 tabular-nums">
                        {formatHours(r.totalLoadHours)} ч ({r.bookingsCount} бр.) ·{' '}
                        <strong className="font-semibold text-blue-800">{r.utilizationPct}%</strong>
                      </div>
                    </div>
                    <div className="flex h-3 w-full overflow-hidden rounded-xs bg-slate-100">
                      {academicWidth > 0 && (
                        <div
                          style={{ width: `${academicWidth}%` }}
                          className="bg-slate-400"
                          title={`Учебное расписание: ${formatHours(r.academicHoursPerWeek)} ч/нед`}
                        />
                      )}
                      {bookedWidth > 0 && (
                        <div
                          style={{ width: `${bookedWidth}%` }}
                          className="bg-blue-700"
                          title={`Бронирования: ${formatHours(r.bookedHours)} ч`}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-5 border-t border-slate-100 pt-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-slate-400" />
                Учебное расписание (ч/нед)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-blue-700" />
                Индивидуальные бронирования (ч)
              </span>
            </div>
          </div>

          {/* Summary Table for Rooms */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-4 py-3">Аудитория</th>
                  <th className="px-4 py-3">Корпус</th>
                  <th className="px-4 py-3 text-right">Броней</th>
                  <th className="px-4 py-3 text-right">Часов по броням</th>
                  <th className="px-4 py-3 text-right">Учебных ч/нед</th>
                  <th className="px-4 py-3 text-right">Загрузка</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {roomStats.map((r) => (
                  <tr key={r.room.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-semibold text-slate-900 tabular-nums">
                      Ауд. {r.room.number}
                      {r.room.status === 'maintenance' && (
                        <span className="ml-2 text-xs font-normal text-red-700">(ремонт)</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{r.room.building}</td>
                    <td className="px-4 py-3 text-right font-mono text-slate-800 tabular-nums">
                      {r.bookingsCount}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-800 tabular-nums">
                      {formatHours(r.bookedHours)} ч
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-600 tabular-nums">
                      {formatHours(r.academicHoursPerWeek)} ч
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-blue-800 tabular-nums">
                      {r.utilizationPct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 2: Equipment Usage Chart & Table */}
        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Частота использования переносного оборудования
            </h2>
            <p className="text-xs text-slate-500">
              Количество выдач по бронированиям и суммарное время эксплуатации каждой единицы техники.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Bar Chart */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
              <h3 className="text-xs font-semibold text-slate-500">Сравнение по числу выдач</h3>
              <div className="mt-4 space-y-4">
                {equipmentStats.map((e) => {
                  const widthPct =
                    totals.maxEqUses > 0 ? Math.round((e.usesCount / totals.maxEqUses) * 100) : 0;
                  return (
                    <div key={e.item.id} className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="truncate font-medium text-slate-900">{e.item.name}</span>
                        <span className="font-mono font-semibold text-slate-700 tabular-nums shrink-0">
                          {e.usesCount} выд. · {formatHours(e.hoursUsed)} ч
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-xs bg-slate-100">
                        <div
                          style={{ width: `${widthPct}%` }}
                          className={`h-full ${
                            e.item.status === 'operational' ? 'bg-sky-700' : 'bg-slate-400'
                          }`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Equipment Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white lg:col-span-7">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Оборудование</th>
                    <th className="px-4 py-3">Состояние</th>
                    <th className="px-4 py-3 text-right">Выдач</th>
                    <th className="px-4 py-3 text-right">Часов</th>
                    <th className="px-4 py-3 text-right">Доля</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {equipmentStats.map((e) => (
                    <tr key={e.item.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{e.item.name}</div>
                        <div className="font-mono text-xs text-slate-500 tabular-nums">
                          {e.item.inventoryNumber} · {e.item.category}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium whitespace-nowrap">
                        <span
                          className={
                            e.item.status === 'operational'
                              ? 'text-emerald-700'
                              : e.item.status === 'maintenance'
                                ? 'text-red-700'
                                : 'text-slate-500'
                          }
                        >
                          {getEquipmentStatusLabel(e.item.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-900 tabular-nums">
                        {e.usesCount}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-700 tabular-nums">
                        {formatHours(e.hoursUsed)} ч
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-blue-800 tabular-nums">
                        {e.sharePct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
