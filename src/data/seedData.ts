import { AppNotification, AppState, Booking, Equipment, Room, ScheduleItem, User } from '../types';
import { addDaysISO, formatDateISO, getDayOfWeekMon1 } from '../utils/bookingLogic';

export const STORAGE_KEY = 'university_room_booking_portal_v1';

export const USERS: User[] = [
  {
    id: 'user-student',
    name: 'Иван Петров',
    role: 'student',
    roleLabel: 'Студент',
    department: 'Группа ИВТ-301 · Факультет информационных технологий',
    email: 'i.petrov@edu.university.ru',
    initials: 'ИП',
  },
  {
    id: 'user-teacher',
    name: 'Анна Смирнова',
    role: 'teacher',
    roleLabel: 'Преподаватель',
    department: 'Доцент кафедры прикладной информатики',
    email: 'a.smirnova@edu.university.ru',
    initials: 'АС',
  },
  {
    id: 'user-dispatcher',
    name: 'Елена Соколова',
    role: 'dispatcher',
    roleLabel: 'Диспетчер',
    department: 'Учебный отдел · Управление аудиторным фондом',
    email: 'e.sokolova@edu.university.ru',
    initials: 'ЕС',
  },
];

export const INITIAL_ROOMS: Room[] = [
  {
    id: 'room-304',
    number: '304',
    name: 'Аудитория 304',
    building: 'Главный корпус (А)',
    floor: 3,
    capacity: 60,
    hasProjector: true,
    type: 'Лекционная',
    status: 'available',
  },
  {
    id: 'room-215',
    number: '215',
    name: 'Аудитория 215',
    building: 'Лабораторный корпус (Б)',
    floor: 2,
    capacity: 28,
    hasProjector: true,
    type: 'Компьютерный класс',
    status: 'available',
  },
  {
    id: 'room-108',
    number: '108',
    name: 'Аудитория 108',
    building: 'Гуманитарный корпус (В)',
    floor: 1,
    capacity: 36,
    hasProjector: false,
    type: 'Семинарская',
    status: 'available',
  },
  {
    id: 'room-412',
    number: '412',
    name: 'Аудитория 412',
    building: 'Главный корпус (А)',
    floor: 4,
    capacity: 90,
    hasProjector: true,
    type: 'Поточная аудитория',
    status: 'available',
  },
  {
    id: 'room-203',
    number: '203',
    name: 'Аудитория 203',
    building: 'Лабораторный корпус (Б)',
    floor: 2,
    capacity: 24,
    hasProjector: true,
    type: 'Учебная лаборатория',
    status: 'maintenance',
    maintenanceNote: 'Плановая замена электропроводки и проекционного экрана',
  },
];

export const INITIAL_EQUIPMENT: Equipment[] = [
  {
    id: 'eq-projector',
    name: 'Проектор Epson EB-2250U',
    category: 'Проекционное оборудование',
    status: 'operational',
    assignedRoomId: null,
    locationNote: 'Выдача на вахте · Главный корпус (А)',
    inventoryNumber: 'ИНВ-00412',
  },
  {
    id: 'eq-laptop',
    name: 'Ноутбук Lenovo ThinkPad E15',
    category: 'Компьютерная техника',
    status: 'operational',
    assignedRoomId: 'room-215',
    locationNote: 'Привязан к ауд. 215 (доступен для переноса)',
    inventoryNumber: 'ИНВ-00839',
  },
  {
    id: 'eq-audio',
    name: 'Акустическая система JBL EON',
    category: 'Аудиооборудование',
    status: 'operational',
    assignedRoomId: null,
    locationNote: 'Выдача на вахте · Главный корпус (А)',
    inventoryNumber: 'ИНВ-00274',
  },
  {
    id: 'eq-doccam',
    name: 'Документ-камера AVerVision F50',
    category: 'Демонстрационная техника',
    status: 'maintenance',
    assignedRoomId: 'room-304',
    locationNote: 'Привязана к ауд. 304 · На диагностике в сервисном отделе',
    inventoryNumber: 'ИНВ-00591',
  },
];

export function createInitialSchedule(): ScheduleItem[] {
  // Academic schedule strictly for 2 rooms: Ауд. 304 and Ауд. 215 across the study week (Mon-Sat)
  const items: ScheduleItem[] = [
    // Аудитория 304
    {
      id: 'sch-304-1',
      roomId: 'room-304',
      dayOfWeek: 1,
      startTime: '09:00',
      endTime: '10:30',
      groupName: 'ИВТ-301',
      subject: 'Алгоритмы и структуры данных',
      lecturer: 'доц. А. В. Смирнова',
    },
    {
      id: 'sch-304-2',
      roomId: 'room-304',
      dayOfWeek: 1,
      startTime: '13:00',
      endTime: '14:30',
      groupName: 'ИВТ-302',
      subject: 'Операционные системы',
      lecturer: 'проф. Д. Н. Волков',
    },
    {
      id: 'sch-304-3',
      roomId: 'room-304',
      dayOfWeek: 2,
      startTime: '10:45',
      endTime: '12:15',
      groupName: 'ПИ-202',
      subject: 'Проектирование баз данных',
      lecturer: 'доц. А. В. Смирнова',
    },
    {
      id: 'sch-304-4',
      roomId: 'room-304',
      dayOfWeek: 3,
      startTime: '09:00',
      endTime: '10:30',
      groupName: 'ИВТ-301',
      subject: 'Алгоритмы и структуры данных',
      lecturer: 'доц. А. В. Смирнова',
    },
    {
      id: 'sch-304-5',
      roomId: 'room-304',
      dayOfWeek: 4,
      startTime: '10:45',
      endTime: '12:15',
      groupName: 'ПИ-202',
      subject: 'Архитектура информационных систем',
      lecturer: 'доц. С. А. Морозов',
    },
    {
      id: 'sch-304-6',
      roomId: 'room-304',
      dayOfWeek: 5,
      startTime: '09:00',
      endTime: '10:30',
      groupName: 'ИВТ-301',
      subject: 'Дискретная математика',
      lecturer: 'проф. Д. Н. Волков',
    },
    // Аудитория 215
    {
      id: 'sch-215-1',
      roomId: 'room-215',
      dayOfWeek: 1,
      startTime: '10:45',
      endTime: '12:15',
      groupName: 'ПИ-201',
      subject: 'Веб-технологии (лаб.)',
      lecturer: 'ст. преп. О. И. Лебедев',
    },
    {
      id: 'sch-215-2',
      roomId: 'room-215',
      dayOfWeek: 2,
      startTime: '09:00',
      endTime: '10:30',
      groupName: 'ПИ-201',
      subject: 'Веб-технологии (лаб.)',
      lecturer: 'ст. преп. О. И. Лебедев',
    },
    {
      id: 'sch-215-3',
      roomId: 'room-215',
      dayOfWeek: 3,
      startTime: '10:45',
      endTime: '12:15',
      groupName: 'ИВТ-301',
      subject: 'Компьютерные сети (практикум)',
      lecturer: 'доц. С. А. Морозов',
    },
    {
      id: 'sch-215-4',
      roomId: 'room-215',
      dayOfWeek: 4,
      startTime: '09:00',
      endTime: '10:30',
      groupName: 'ИВТ-302',
      subject: 'Тестирование ПО (лаб.)',
      lecturer: 'доц. А. В. Смирнова',
    },
    {
      id: 'sch-215-5',
      roomId: 'room-215',
      dayOfWeek: 5,
      startTime: '10:45',
      endTime: '12:15',
      groupName: 'ИВТ-301',
      subject: 'Компьютерные сети (практикум)',
      lecturer: 'доц. С. А. Морозов',
    },
    {
      id: 'sch-215-6',
      roomId: 'room-215',
      dayOfWeek: 6,
      startTime: '10:00',
      endTime: '11:30',
      groupName: 'ИВТ-401',
      subject: 'Информационная безопасность',
      lecturer: 'доц. С. А. Морозов',
    },
  ];

  // Ensure today's day of week (if Sunday) isn't completely empty when browsing Mon-Sat
  const todayDow = getDayOfWeekMon1(formatDateISO(new Date()));
  if (todayDow === 7) {
    items.push({
      id: 'sch-304-sun',
      roomId: 'room-304',
      dayOfWeek: 7,
      startTime: '10:00',
      endTime: '11:30',
      groupName: 'Олимпиадная сборная',
      subject: 'Тренировка по спортивному программированию',
      lecturer: 'доц. А. В. Смирнова',
    });
  }

  return items;
}

export function createInitialState(): AppState {
  const now = new Date();
  const today = formatDateISO(now);
  const tomorrow = addDaysISO(now, 1);
  const yesterday = addDaysISO(now, -1);
  const inTwoDays = addDaysISO(now, 2);
  const year = now.getFullYear();

  const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString();
  const fifteenMinAgo = new Date(now.getTime() - 15 * 60 * 1000).toISOString();
  const yesterdayIso = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();

  const initialBookings: Booking[] = [
    {
      id: 'booking-1',
      bookingNumber: `БР-${year}-1041`,
      passCode: 'KEY-304-7F2A',
      roomId: 'room-304',
      userId: 'user-student',
      userName: 'Иван Петров',
      userRole: 'student',
      date: today,
      startTime: '15:00',
      endTime: '16:30',
      purpose: 'Подготовка к защите курсового проекта по алгоритмам',
      equipmentIds: ['eq-laptop'],
      status: 'active',
      createdAt: twoHoursAgo,
    },
    {
      id: 'booking-2',
      bookingNumber: `БР-${year}-1042`,
      passCode: 'KEY-108-4M9K',
      roomId: 'room-108',
      userId: 'user-student',
      userName: 'Иван Петров',
      userRole: 'student',
      date: tomorrow,
      startTime: '14:00',
      endTime: '15:30',
      purpose: 'Заседание студенческого научного общества',
      equipmentIds: ['eq-projector'],
      status: 'active',
      createdAt: twoHoursAgo,
    },
    {
      id: 'booking-3',
      bookingNumber: `БР-${year}-1043`,
      passCode: 'KEY-412-9R5C',
      roomId: 'room-412',
      userId: 'user-teacher',
      userName: 'Анна Смирнова',
      userRole: 'teacher',
      date: today,
      startTime: '13:00',
      endTime: '14:30',
      purpose: 'Открытый методический семинар кафедры прикладной информатики',
      equipmentIds: ['eq-audio'],
      status: 'active',
      createdAt: yesterdayIso,
    },
    {
      id: 'booking-4',
      bookingNumber: `БР-${year}-1038`,
      passCode: 'KEY-215-2P8N',
      roomId: 'room-215',
      userId: 'user-student',
      userName: 'Иван Петров',
      userRole: 'student',
      date: yesterday,
      startTime: '16:00',
      endTime: '17:30',
      purpose: 'Практикум по проектированию реляционных баз данных',
      equipmentIds: [],
      status: 'completed',
      createdAt: new Date(now.getTime() - 48 * 60 * 60 * 1000).toISOString(),
      completedAt: new Date(now.getTime() - 22 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'booking-5',
      bookingNumber: `БР-${year}-1039`,
      passCode: 'KEY-108-6V3T',
      roomId: 'room-108',
      userId: 'user-teacher',
      userName: 'Анна Смирнова',
      userRole: 'teacher',
      date: inTwoDays,
      startTime: '11:00',
      endTime: '12:30',
      purpose: 'Консультация перед промежуточной аттестацией',
      equipmentIds: [],
      status: 'cancelled',
      createdAt: yesterdayIso,
      cancelReason: 'Отменена пользователем: перенос консультации в онлайн-формат',
    },
  ];

  const initialNotifications: AppNotification[] = [
    {
      id: 'notif-reminder-student',
      userId: 'user-student',
      type: 'reminder',
      title: 'Напоминание: через 15 минут начало бронирования',
      message: `Аудитория 304 (Главный корпус А), сегодня с 15:00 до 16:30. Не забудьте предъявить цифровое разрешение БР-${year}-1041 на вахте для получения ключа и ноутбука Lenovo ThinkPad E15.`,
      createdAt: fifteenMinAgo,
      read: false,
      bookingId: 'booking-1',
    },
    {
      id: 'notif-created-student',
      userId: 'user-student',
      type: 'created',
      title: `Бронирование БР-${year}-1042 подтверждено`,
      message: 'Аудитория 108 (Гуманитарный корпус В) и проектор Epson EB-2250U автоматически зарезервированы на завтра, 14:00–15:30.',
      createdAt: twoHoursAgo,
      read: true,
      bookingId: 'booking-2',
    },
    {
      id: 'notif-completed-student',
      userId: 'user-student',
      type: 'completed',
      title: `Возврат ключа отмечен (БР-${year}-1038)`,
      message: 'Бронирование аудитории 215 успешно завершено. Спасибо за своевременную сдачу ключа.',
      createdAt: yesterdayIso,
      read: true,
      bookingId: 'booking-4',
    },
    {
      id: 'notif-reminder-teacher',
      userId: 'user-teacher',
      type: 'reminder',
      title: 'Напоминание: через 15 минут начало бронирования',
      message: `Аудитория 412 (Главный корпус А), сегодня с 13:00 до 14:30. Цифровое разрешение БР-${year}-1043 готово к предъявлению на вахте (включая акустическую систему JBL EON).`,
      createdAt: fifteenMinAgo,
      read: false,
      bookingId: 'booking-3',
    },
    {
      id: 'notif-cancelled-teacher',
      userId: 'user-teacher',
      type: 'cancelled',
      title: `Бронирование БР-${year}-1039 отменено`,
      message: 'Бронь аудитории 108 на 11:00–12:30 отменена. Слот снова доступен для других пользователей.',
      createdAt: twoHoursAgo,
      read: true,
      bookingId: 'booking-5',
    },
  ];

  return {
    currentUserId: USERS[0].id,
    rooms: INITIAL_ROOMS,
    equipment: INITIAL_EQUIPMENT,
    schedule: createInitialSchedule(),
    bookings: initialBookings,
    notifications: initialNotifications,
  };
}

export function loadAppState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createInitialState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || !Array.isArray(parsed.rooms) || !Array.isArray(parsed.bookings)) {
      const seed = createInitialState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return parsed;
  } catch {
    return createInitialState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}
