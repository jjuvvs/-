import { Booking, Equipment, Room, ScheduleItem, User, UserRole } from '../types';

export const DAY_NAMES_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
export const DAY_NAMES_FULL = [
  'Понедельник',
  'Вторник',
  'Среда',
  'Четверг',
  'Пятница',
  'Суббота',
  'Воскресенье',
];

export const MONTH_NAMES_NOM = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
];

export const MONTH_NAMES_GEN = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

export function formatDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysISO(baseDate: Date, offsetDays: number): string {
  const copy = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + offsetDays, 12, 0, 0);
  return formatDateISO(copy);
}

export function parseISODate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

/** Returns 1 for Monday ... 7 for Sunday */
export function getDayOfWeekMon1(dateStr: string): number {
  const jsDay = parseISODate(dateStr).getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  return jsDay === 0 ? 7 : jsDay;
}

export function formatRussianDate(dateStr: string, includeWeekday = false): string {
  const d = parseISODate(dateStr);
  const day = d.getDate();
  const month = MONTH_NAMES_GEN[d.getMonth()];
  const year = d.getFullYear();
  if (includeWeekday) {
    const weekday = DAY_NAMES_SHORT[getDayOfWeekMon1(dateStr) - 1];
    return `${weekday}, ${day} ${month} ${year}`;
  }
  return `${day} ${month} ${year}`;
}

export function formatShortDate(dateStr: string): string {
  const d = parseISODate(dateStr);
  return `${d.getDate()} ${MONTH_NAMES_GEN[d.getMonth()]}`;
}

export function formatDateTimeRu(isoTimestamp: string): string {
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return isoTimestamp;
  const day = d.getDate();
  const month = MONTH_NAMES_GEN[d.getMonth()];
  const hours = String(d.getHours()).padStart(2, '0');
  const mins = String(d.getMinutes()).padStart(2, '0');
  return `${day} ${month}, ${hours}:${mins}`;
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTime(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function intervalsOverlap(startA: string, endA: string, startB: string, endB: string): boolean {
  const a1 = timeToMinutes(startA);
  const a2 = timeToMinutes(endA);
  const b1 = timeToMinutes(startB);
  const b2 = timeToMinutes(endB);
  return a1 < b2 && b1 < a2;
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case 'student':
      return 'Студент';
    case 'teacher':
      return 'Преподаватель';
    case 'dispatcher':
      return 'Диспетчер';
  }
}

export function getBookingStatusLabel(status: Booking['status']): string {
  switch (status) {
    case 'active':
      return 'Активна';
    case 'completed':
      return 'Завершена';
    case 'cancelled':
      return 'Отменена';
  }
}

export function getEquipmentStatusLabel(status: Equipment['status']): string {
  switch (status) {
    case 'operational':
      return 'Исправно';
    case 'maintenance':
      return 'В ремонте';
    case 'written_off':
      return 'Списано';
  }
}

export function getCurrentTimeHHMM(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export interface RoomOccupancyNow {
  state: 'free' | 'occupied' | 'maintenance';
  label: string;
  detail?: string;
}

export function getRoomOccupancyAt(
  room: Room,
  dateStr: string,
  timeStr: string,
  schedule: ScheduleItem[],
  bookings: Booking[],
): RoomOccupancyNow {
  if (room.status === 'maintenance') {
    return {
      state: 'maintenance',
      label: 'На ремонте',
      detail: room.maintenanceNote || 'Технические работы',
    };
  }

  const dow = getDayOfWeekMon1(dateStr);
  const currentMin = timeToMinutes(timeStr);

  const activeClass = schedule.find(
    (s) =>
      s.roomId === room.id &&
      s.dayOfWeek === dow &&
      timeToMinutes(s.startTime) <= currentMin &&
      currentMin < timeToMinutes(s.endTime),
  );
  if (activeClass) {
    return {
      state: 'occupied',
      label: 'Занята',
      detail: `Занятие ${activeClass.groupName} до ${activeClass.endTime}`,
    };
  }

  const activeBooking = bookings.find(
    (b) =>
      b.roomId === room.id &&
      b.date === dateStr &&
      b.status === 'active' &&
      timeToMinutes(b.startTime) <= currentMin &&
      currentMin < timeToMinutes(b.endTime),
  );
  if (activeBooking) {
    return {
      state: 'occupied',
      label: 'Занята',
      detail: `Бронь до ${activeBooking.endTime} (${activeBooking.userName})`,
    };
  }

  return {
    state: 'free',
    label: 'Свободна',
  };
}

export interface BookingValidationInput {
  roomId: string;
  date: string;
  startTime: string;
  endTime: string;
  equipmentIds: string[];
  currentUser: User;
  rooms: Room[];
  equipment: Equipment[];
  schedule: ScheduleItem[];
  bookings: Booking[];
  excludeBookingId?: string;
}

export interface BookingValidationResult {
  ok: boolean;
  error?: string;
  requiresTeacherOverride?: boolean;
  bumpedBookings?: Booking[];
  overrideWarning?: string;
}

export function validateBookingRequest(input: BookingValidationInput): BookingValidationResult {
  const {
    roomId,
    date,
    startTime,
    endTime,
    equipmentIds,
    currentUser,
    rooms,
    equipment,
    schedule,
    bookings,
    excludeBookingId,
  } = input;

  if (!roomId) {
    return { ok: false, error: 'Выберите аудиторию для бронирования.' };
  }
  if (!date || !startTime || !endTime) {
    return { ok: false, error: 'Укажите дату, время начала и время окончания.' };
  }

  const startMin = timeToMinutes(startTime);
  const endMin = timeToMinutes(endTime);
  if (endMin <= startMin) {
    return { ok: false, error: 'Время окончания должно быть позже времени начала.' };
  }
  if (endMin - startMin < 15) {
    return { ok: false, error: 'Минимальная длительность бронирования — 15 минут.' };
  }
  if (startMin < 8 * 60 || endMin > 21 * 60) {
    return { ok: false, error: 'Бронирование доступно в часы работы учебного заведения: с 08:00 до 21:00.' };
  }

  const room = rooms.find((r) => r.id === roomId);
  if (!room) {
    return { ok: false, error: 'Выбранная аудитория не найдена в справочнике.' };
  }

  // 1. Check room maintenance status
  if (room.status === 'maintenance') {
    return {
      ok: false,
      error: `Аудитория ${room.number} (${room.building}) находится на ремонте и недоступна для бронирования.${
        room.maintenanceNote ? ` Причина: ${room.maintenanceNote}.` : ''
      }`,
    };
  }

  // 2. Check selected equipment status
  for (const eqId of equipmentIds) {
    const eq = equipment.find((e) => e.id === eqId);
    if (!eq) continue;
    if (eq.status === 'maintenance') {
      return {
        ok: false,
        error: `Оборудование «${eq.name}» находится в ремонте и недоступно для выдачи.`,
      };
    }
    if (eq.status === 'written_off') {
      return {
        ok: false,
        error: `Оборудование «${eq.name}» списано и больше не выдаётся для бронирования.`,
      };
    }
  }

  // 3. Check academic schedule (highest priority — cannot be overridden)
  const dayOfWeek = getDayOfWeekMon1(date);
  const scheduleConflict = schedule.find(
    (item) =>
      item.roomId === roomId &&
      item.dayOfWeek === dayOfWeek &&
      intervalsOverlap(startTime, endTime, item.startTime, item.endTime),
  );

  if (scheduleConflict) {
    return {
      ok: false,
      error: `Отказ: выбранный интервал пересекается с учебным расписанием (${scheduleConflict.startTime}–${scheduleConflict.endTime}, группа ${scheduleConflict.groupName}, «${scheduleConflict.subject}»). Учебные занятия имеют высший приоритет и не могут быть перекрыты.`,
    };
  }

  // 4. Check existing active bookings for the room
  const overlappingRoomBookings = bookings.filter(
    (b) =>
      b.status === 'active' &&
      b.id !== excludeBookingId &&
      b.roomId === roomId &&
      b.date === date &&
      intervalsOverlap(startTime, endTime, b.startTime, b.endTime),
  );

  let bumpedBookings: Booking[] = [];

  if (overlappingRoomBookings.length > 0) {
    const ownConflict = overlappingRoomBookings.find((b) => b.userId === currentUser.id);
    if (ownConflict) {
      return {
        ok: false,
        error: `У вас уже оформлена активная бронь аудитории ${room.number} на ${ownConflict.startTime}–${ownConflict.endTime} (${ownConflict.bookingNumber}).`,
      };
    }

    const nonStudentConflict = overlappingRoomBookings.find((b) => b.userRole !== 'student');
    if (currentUser.role !== 'teacher' || nonStudentConflict) {
      const primary = nonStudentConflict || overlappingRoomBookings[0];
      return {
        ok: false,
        error: `Аудитория ${room.number} уже забронирована на ${primary.startTime}–${primary.endTime} (${getRoleLabel(primary.userRole).toLowerCase()} ${primary.userName}). Выберите другое время или свободную аудиторию.`,
      };
    }

    // Teacher overriding one or more student bookings
    bumpedBookings = overlappingRoomBookings;
  }

  // 5. Check equipment conflicts with other active bookings (excluding bookings that will be bumped)
  const bumpedIds = new Set(bumpedBookings.map((b) => b.id));
  for (const eqId of equipmentIds) {
    const eq = equipment.find((e) => e.id === eqId);
    if (!eq) continue;

    const eqConflict = bookings.find(
      (b) =>
        b.status === 'active' &&
        b.id !== excludeBookingId &&
        !bumpedIds.has(b.id) &&
        b.date === date &&
        b.equipmentIds.includes(eqId) &&
        intervalsOverlap(startTime, endTime, b.startTime, b.endTime),
    );

    if (eqConflict) {
      const conflictRoom = rooms.find((r) => r.id === eqConflict.roomId);
      return {
        ok: false,
        error: `Оборудование «${eq.name}» занято на ${eqConflict.startTime}–${eqConflict.endTime} (бронь ауд. ${
          conflictRoom?.number || eqConflict.roomId
        }, ${eqConflict.userName}). Снимите выбор этого оборудования или выберите другой интервал.`,
      };
    }
  }

  // 6. If teacher override is needed, return warning state for confirmation
  if (bumpedBookings.length > 0) {
    const summary = bumpedBookings
      .map((b) => `${b.userName} (${b.startTime}–${b.endTime}, «${b.purpose}»)`)
      .join('; ');
    return {
      ok: false,
      requiresTeacherOverride: true,
      bumpedBookings,
      overrideWarning: `Слот в аудитории ${room.number} на ${formatShortDate(date)} занят студентом: ${summary}. Поскольку у вас роль преподавателя, вы можете перебронировать это время — бронь студента будет автоматически отменена, и ему поступит уведомление.`,
    };
  }

  return { ok: true };
}

export function generateBookingNumber(existingBookings: Booking[]): string {
  const year = new Date().getFullYear();
  let seq = 1045 + existingBookings.length;
  let candidate = `БР-${year}-${seq}`;
  const used = new Set(existingBookings.map((b) => b.bookingNumber));
  while (used.has(candidate)) {
    seq += 1;
    candidate = `БР-${year}-${seq}`;
  }
  return candidate;
}

export function generatePassCode(roomNumber: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `KEY-${roomNumber.replace(/\s+/g, '')}-${suffix}`;
}
