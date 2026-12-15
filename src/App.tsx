import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  Building2,
  Calendar,
  CalendarRange,
  ChevronDown,
  ClipboardList,
  DoorOpen,
  FilePlus2,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  MonitorCog,
  RotateCcw,
  Search,
  UserCheck,
  UserCircle2,
  X,
} from 'lucide-react';
import { BookingFormView } from './components/BookingFormView';
import { CalendarView } from './components/CalendarView';
import { DashboardView } from './components/DashboardView';
import { DigitalPassModal } from './components/DigitalPassModal';
import { MyBookingsView } from './components/MyBookingsView';
import { NotificationsView } from './components/NotificationsView';
import { RoomSearchView } from './components/RoomSearchView';
import { DispatcherBookingsView } from './components/dispatcher/DispatcherBookingsView';
import { DispatcherEquipmentView } from './components/dispatcher/DispatcherEquipmentView';
import { DispatcherReportsView } from './components/dispatcher/DispatcherReportsView';
import { DispatcherRoomsView } from './components/dispatcher/DispatcherRoomsView';
import { DispatcherScheduleView } from './components/dispatcher/DispatcherScheduleView';
import { USERS, createInitialState, loadAppState, saveAppState } from './data/seedData';
import {
  AppNotification,
  AppState,
  Booking,
  BookingDraftPrefill,
  BookingStatus,
  DispatcherNavSection,
  Equipment,
  EquipmentStatus,
  NavSection,
  Room,
  RoomStatus,
  ScheduleItem,
  User,
} from './types';
import {
  DAY_NAMES_FULL,
  formatShortDate,
  generateBookingNumber,
  generatePassCode,
  getEquipmentStatusLabel,
} from './utils/bookingLogic';

const SECTION_LABELS: Record<NavSection, string> = {
  dashboard: 'Главная',
  rooms: 'Поиск аудиторий',
  calendar: 'Календарь',
  book: 'Бронирование',
  'my-bookings': 'Личный кабинет',
  notifications: 'Уведомления',
  'dispatcher-rooms': 'Управление аудиториями',
  'dispatcher-equipment': 'Управление оборудованием',
  'dispatcher-schedule': 'Расписание занятий',
  'dispatcher-bookings': 'Управление бронированиями',
  'dispatcher-reports': 'Отчёты и аналитика',
};

function isDispatcherSection(section: NavSection): section is DispatcherNavSection {
  return section.startsWith('dispatcher-');
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [showLoginScreen, setShowLoginScreen] = useState(false);

  const [bookingPrefill, setBookingPrefill] = useState<BookingDraftPrefill | null>(null);
  const [calendarRoomFilter, setCalendarRoomFilter] = useState<string>('all');
  const [activePassBookingId, setActivePassBookingId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const currentUser: User = useMemo(
    () => USERS.find((u) => u.id === state.currentUserId) || USERS[0],
    [state.currentUserId],
  );

  const userNotifications = useMemo(
    () => state.notifications.filter((n) => n.userId === currentUser.id),
    [state.notifications, currentUser.id],
  );

  const unreadCount = useMemo(
    () => userNotifications.filter((n) => !n.read).length,
    [userNotifications],
  );

  const activePassBooking = useMemo(
    () => state.bookings.find((b) => b.id === activePassBookingId) || null,
    [state.bookings, activePassBookingId],
  );

  const switchUser = (userId: string) => {
    const targetUser = USERS.find((u) => u.id === userId);
    if (!targetUser) return;

    setState((prev) => ({ ...prev, currentUserId: userId }));
    setUserMenuOpen(false);
    setShowLoginScreen(false);
    if (isDispatcherSection(activeSection) && targetUser.role !== 'dispatcher') {
      setActiveSection('dashboard');
    }
    setToastMessage(`Выполнен вход: ${targetUser.name} (${targetUser.roleLabel})`);
  };

  const handleResetDemoData = () => {
    const fresh = createInitialState();
    setState({ ...fresh, currentUserId: currentUser.id });
    setActivePassBookingId(null);
    setUserMenuOpen(false);
    setToastMessage('Демонстрационные данные сброшены к исходному состоянию.');
  };

  const handleNavigate = (section: NavSection) => {
    if (isDispatcherSection(section) && currentUser.role !== 'dispatcher') {
      return;
    }
    setActiveSection(section);
    setMobileMenuOpen(false);
    if (section !== 'calendar') {
      setCalendarRoomFilter('all');
    }
  };

  const handleStartBooking = (prefill?: BookingDraftPrefill) => {
    setBookingPrefill(prefill || null);
    setActiveSection('book');
    setMobileMenuOpen(false);
  };

  const handleViewRoomInCalendar = (roomId: string) => {
    setCalendarRoomFilter(roomId);
    setActiveSection('calendar');
    setMobileMenuOpen(false);
  };

  // --- Booking Handlers (Student / Teacher / Dispatcher) ---
  const handleCreateBooking = (params: {
    roomId: string;
    date: string;
    startTime: string;
    endTime: string;
    purpose: string;
    equipmentIds: string[];
    bumpedBookings: Booking[];
  }) => {
    const room = state.rooms.find((r) => r.id === params.roomId);
    const nowIso = new Date().toISOString();
    const bookingNumber = generateBookingNumber(state.bookings);
    const passCode = generatePassCode(room?.number || '000');
    const newBookingId = `booking-${Date.now()}`;

    const newBooking: Booking = {
      id: newBookingId,
      bookingNumber,
      passCode,
      roomId: params.roomId,
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      date: params.date,
      startTime: params.startTime,
      endTime: params.endTime,
      purpose: params.purpose,
      equipmentIds: params.equipmentIds,
      status: 'active',
      createdAt: nowIso,
    };

    const bumpedIds = new Set(params.bumpedBookings.map((b) => b.id));
    const newNotifications: AppNotification[] = [];

    for (const bumped of params.bumpedBookings) {
      newNotifications.push({
        id: `notif-bump-${Date.now()}-${bumped.id}`,
        userId: bumped.userId,
        type: 'bumped',
        title: `Бронирование ${bumped.bookingNumber} отменено по приоритету преподавателя`,
        message: `Ваша бронь аудитории ${room?.number || bumped.roomId} на ${formatShortDate(
          bumped.date,
        )} (${bumped.startTime}–${bumped.endTime}) автоматически отменена, так как слот перебронирован преподавателем ${
          currentUser.name
        }. Вы можете выбрать другую свободную аудиторию.`,
        createdAt: nowIso,
        read: false,
        bookingId: bumped.id,
      });
    }

    const eqNames = state.equipment
      .filter((e) => params.equipmentIds.includes(e.id))
      .map((e) => e.name);

    newNotifications.push({
      id: `notif-create-${Date.now()}`,
      userId: currentUser.id,
      type: 'created',
      title: `Бронирование ${bookingNumber} зарегистрировано`,
      message: `Аудитория ${room?.number || params.roomId} (${room?.building || ''}) на ${formatShortDate(
        params.date,
      )}, ${params.startTime}–${params.endTime}.${
        eqNames.length > 0 ? ` Оборудование: ${eqNames.join(', ')}.` : ''
      } Цифровое разрешение ${passCode} готово к предъявлению на вахте.`,
      createdAt: nowIso,
      read: false,
      bookingId: newBookingId,
    });

    setState((prev) => ({
      ...prev,
      bookings: [
        newBooking,
        ...prev.bookings.map((b) =>
          bumpedIds.has(b.id)
            ? {
                ...b,
                status: 'cancelled' as const,
                cancelReason: `Автоматически отменена в связи с приоритетным бронированием преподавателя ${currentUser.name}`,
                bumpedByTeacherName: currentUser.name,
              }
            : b,
        ),
      ],
      notifications: [...newNotifications, ...prev.notifications],
    }));

    setBookingPrefill(null);
    setActivePassBookingId(newBookingId);
    setActiveSection('my-bookings');
    setToastMessage(
      params.bumpedBookings.length > 0
        ? `Бронь ${bookingNumber} оформлена с приоритетом преподавателя. Студенту отправлено уведомление.`
        : `Бронирование ${bookingNumber} успешно зарегистрировано.`,
    );
  };

  const handleCompleteBooking = (bookingId: string) => {
    const target = state.bookings.find((b) => b.id === bookingId);
    if (!target || target.status !== 'active') return;
    const room = state.rooms.find((r) => r.id === target.roomId);
    const nowIso = new Date().toISOString();

    const notif: AppNotification = {
      id: `notif-complete-${Date.now()}`,
      userId: target.userId,
      type: 'completed',
      title: `Возврат ключа отмечен (${target.bookingNumber})`,
      message: `Бронирование аудитории ${room?.number || target.roomId} (${formatShortDate(
        target.date,
      )}, ${target.startTime}–${target.endTime}) завершено.`,
      createdAt: nowIso,
      read: false,
      bookingId: target.id,
    };

    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === bookingId ? { ...b, status: 'completed', completedAt: nowIso } : b,
      ),
      notifications: [notif, ...prev.notifications],
    }));
    setToastMessage(`Возврат ключа отмечен. Бронирование ${target.bookingNumber} завершено.`);
  };

  const handleCancelBooking = (bookingId: string, reason: string) => {
    const target = state.bookings.find((b) => b.id === bookingId);
    if (!target || target.status !== 'active') return;
    const room = state.rooms.find((r) => r.id === target.roomId);
    const nowIso = new Date().toISOString();

    const notif: AppNotification = {
      id: `notif-cancel-${Date.now()}`,
      userId: target.userId,
      type: 'cancelled',
      title: `Бронирование ${target.bookingNumber} отменено`,
      message: `Бронь аудитории ${room?.number || target.roomId} на ${formatShortDate(
        target.date,
      )} (${target.startTime}–${target.endTime}) отменена. ${reason}.`,
      createdAt: nowIso,
      read: false,
      bookingId: target.id,
    };

    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === bookingId ? { ...b, status: 'cancelled', cancelReason: reason } : b,
      ),
      notifications: [notif, ...prev.notifications],
    }));
    setToastMessage(`Бронирование ${target.bookingNumber} отменено.`);
  };

  const handleRescheduleBooking = (params: {
    bookingId: string;
    date: string;
    startTime: string;
    endTime: string;
    bumpedBookings: Booking[];
  }) => {
    const target = state.bookings.find((b) => b.id === params.bookingId);
    if (!target) return;
    const room = state.rooms.find((r) => r.id === target.roomId);
    const nowIso = new Date().toISOString();
    const bumpedIds = new Set(params.bumpedBookings.map((b) => b.id));

    const newNotifications: AppNotification[] = [
      {
        id: `notif-reschedule-${Date.now()}`,
        userId: target.userId,
        type: 'rescheduled',
        title: `Время бронирования ${target.bookingNumber} перенесено`,
        message: `Аудитория ${room?.number || target.roomId}: новое время — ${formatShortDate(
          params.date,
        )}, ${params.startTime}–${params.endTime}. Цифровой пропуск ${target.passCode} обновлён автоматически.`,
        createdAt: nowIso,
        read: false,
        bookingId: target.id,
      },
    ];

    for (const bumped of params.bumpedBookings) {
      newNotifications.push({
        id: `notif-bump-resch-${Date.now()}-${bumped.id}`,
        userId: bumped.userId,
        type: 'bumped',
        title: `Бронирование ${bumped.bookingNumber} отменено по приоритету преподавателя`,
        message: `Слот в аудитории ${room?.number || bumped.roomId} на ${formatShortDate(
          bumped.date,
        )} (${bumped.startTime}–${bumped.endTime}) перебронирован преподавателем ${
          currentUser.name
        }.`,
        createdAt: nowIso,
        read: false,
        bookingId: bumped.id,
      });
    }

    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => {
        if (b.id === params.bookingId) {
          return {
            ...b,
            date: params.date,
            startTime: params.startTime,
            endTime: params.endTime,
          };
        }
        if (bumpedIds.has(b.id)) {
          return {
            ...b,
            status: 'cancelled' as const,
            cancelReason: `Автоматически отменена при приоритетном переносе брони преподавателя ${currentUser.name}`,
            bumpedByTeacherName: currentUser.name,
          };
        }
        return b;
      }),
      notifications: [...newNotifications, ...prev.notifications],
    }));

    setToastMessage(
      `Бронирование ${target.bookingNumber} перенесено на ${formatShortDate(params.date)}, ${params.startTime}–${params.endTime}.`,
    );
  };

  // --- Dispatcher Handlers ---
  const handleAddRoom = (roomData: Omit<Room, 'id'>) => {
    const newRoom: Room = { ...roomData, id: `room-${Date.now()}` };
    setState((prev) => ({ ...prev, rooms: [...prev.rooms, newRoom] }));
    setToastMessage(`Аудитория ${newRoom.number} (${newRoom.building}) добавлена в фонд.`);
  };

  const handleUpdateRoom = (updated: Room) => {
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) => (r.id === updated.id ? updated : r)),
    }));
    setToastMessage(`Параметры аудитории ${updated.number} обновлены.`);
  };

  const handleToggleRoomStatus = (
    roomId: string,
    status: RoomStatus,
    maintenanceNote?: string,
  ) => {
    const room = state.rooms.find((r) => r.id === roomId);
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) =>
        r.id === roomId
          ? {
              ...r,
              status,
              maintenanceNote: status === 'maintenance' ? maintenanceNote : undefined,
            }
          : r,
      ),
    }));
    if (room) {
      setToastMessage(
        status === 'maintenance'
          ? `Аудитория ${room.number} переведена на ремонт и закрыта для новых броней.`
          : `Аудитория ${room.number} снова открыта для бронирования.`,
      );
    }
  };

  const handleAddEquipment = (itemData: Omit<Equipment, 'id'>) => {
    const newItem: Equipment = { ...itemData, id: `eq-${Date.now()}` };
    setState((prev) => ({ ...prev, equipment: [...prev.equipment, newItem] }));
    setToastMessage(`Оборудование «${newItem.name}» добавлено в реестр.`);
  };

  const handleUpdateEquipment = (updated: Equipment) => {
    setState((prev) => ({
      ...prev,
      equipment: prev.equipment.map((e) => (e.id === updated.id ? updated : e)),
    }));
    setToastMessage(`Карточка оборудования «${updated.name}» обновлена.`);
  };

  const handleChangeEquipmentStatus = (equipmentId: string, status: EquipmentStatus) => {
    const item = state.equipment.find((e) => e.id === equipmentId);
    setState((prev) => ({
      ...prev,
      equipment: prev.equipment.map((e) => (e.id === equipmentId ? { ...e, status } : e)),
    }));
    if (item) {
      setToastMessage(
        `Состояние «${item.name}» изменено на «${getEquipmentStatusLabel(status)}».`,
      );
    }
  };

  const handleAddScheduleItem = (itemData: Omit<ScheduleItem, 'id'>) => {
    const newItem: ScheduleItem = { ...itemData, id: `sch-${Date.now()}` };
    const room = state.rooms.find((r) => r.id === newItem.roomId);
    setState((prev) => ({ ...prev, schedule: [...prev.schedule, newItem] }));
    setToastMessage(
      `Занятие группы ${newItem.groupName} (${DAY_NAMES_FULL[newItem.dayOfWeek - 1]}, ${
        newItem.startTime
      }–${newItem.endTime}, ауд. ${room?.number || newItem.roomId}) добавлено в расписание.`,
    );
  };

  const handleDeleteScheduleItem = (scheduleId: string) => {
    const item = state.schedule.find((s) => s.id === scheduleId);
    setState((prev) => ({
      ...prev,
      schedule: prev.schedule.filter((s) => s.id !== scheduleId),
    }));
    if (item) {
      setToastMessage(
        `Занятие группы ${item.groupName} (${item.startTime}–${item.endTime}) удалено из расписания.`,
      );
    }
  };

  const handleForceCancelBooking = (bookingId: string, reason: string) => {
    const target = state.bookings.find((b) => b.id === bookingId);
    if (!target) return;
    const room = state.rooms.find((r) => r.id === target.roomId);
    const nowIso = new Date().toISOString();
    const formattedReason = `Отменена диспетчером (${currentUser.name}): ${reason}`;

    const notif: AppNotification = {
      id: `notif-force-cancel-${Date.now()}`,
      userId: target.userId,
      type: 'cancelled',
      title: `Бронирование ${target.bookingNumber} отменено диспетчером`,
      message: `Ваша бронь аудитории ${room?.number || target.roomId} на ${formatShortDate(
        target.date,
      )} (${target.startTime}–${target.endTime}) была принудительно отменена диспетчером ${
        currentUser.name
      }. Причина: ${reason}.`,
      createdAt: nowIso,
      read: false,
      bookingId: target.id,
    };

    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === bookingId
          ? { ...b, status: 'cancelled', cancelReason: formattedReason }
          : b,
      ),
      notifications: [notif, ...prev.notifications],
    }));
    setToastMessage(
      `Бронирование ${target.bookingNumber} отменено. Уведомление отправлено пользователю ${target.userName}.`,
    );
  };

  const handleDispatcherEditBooking = (params: {
    bookingId: string;
    roomId: string;
    date: string;
    startTime: string;
    endTime: string;
    purpose: string;
    equipmentIds: string[];
    status: BookingStatus;
    dispatcherNote?: string;
  }) => {
    const target = state.bookings.find((b) => b.id === params.bookingId);
    if (!target) return;
    const room = state.rooms.find((r) => r.id === params.roomId);
    const nowIso = new Date().toISOString();

    const notif: AppNotification = {
      id: `notif-disp-edit-${Date.now()}`,
      userId: target.userId,
      type: params.status === 'cancelled' ? 'cancelled' : 'rescheduled',
      title: `Диспетчер обновил бронирование ${target.bookingNumber}`,
      message: `Новые параметры: ауд. ${room?.number || params.roomId}, ${formatShortDate(
        params.date,
      )}, ${params.startTime}–${params.endTime}.${
        params.dispatcherNote ? ` Комментарий диспетчера: ${params.dispatcherNote}.` : ''
      }`,
      createdAt: nowIso,
      read: false,
      bookingId: target.id,
    };

    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === params.bookingId
          ? {
              ...b,
              roomId: params.roomId,
              date: params.date,
              startTime: params.startTime,
              endTime: params.endTime,
              purpose: params.purpose,
              equipmentIds: params.equipmentIds,
              status: params.status,
              completedAt:
                params.status === 'completed' ? b.completedAt || nowIso : undefined,
              cancelReason:
                params.status === 'cancelled'
                  ? params.dispatcherNote
                    ? `Отменена диспетчером (${currentUser.name}): ${params.dispatcherNote}`
                    : b.cancelReason || `Отменена диспетчером (${currentUser.name})`
                  : undefined,
            }
          : b,
      ),
      notifications: [notif, ...prev.notifications],
    }));

    setToastMessage(
      `Бронирование ${target.bookingNumber} обновлено. Пользователю ${target.userName} отправлено уведомление.`,
    );
  };

  // --- Notifications Handlers ---
  const handleMarkNotificationRead = (notificationId: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === notificationId ? { ...n, read: true } : n,
      ),
    }));
  };

  const handleMarkAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.userId === currentUser.id ? { ...n, read: true } : n,
      ),
    }));
  };

  const generalNavItems: {
    id: NavSection;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }[] = [
    { id: 'dashboard', label: 'Главная', Icon: LayoutDashboard },
    { id: 'rooms', label: 'Поиск аудиторий', Icon: Search },
    { id: 'calendar', label: 'Календарь', Icon: Calendar },
    { id: 'book', label: 'Бронирование', Icon: FilePlus2 },
    { id: 'my-bookings', label: 'Личный кабинет', Icon: UserCircle2 },
    {
      id: 'notifications',
      label: 'Уведомления',
      Icon: Bell,
      count: unreadCount > 0 ? unreadCount : undefined,
    },
  ];

  const dispatcherNavItems: {
    id: DispatcherNavSection;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'dispatcher-rooms', label: 'Аудитории', Icon: DoorOpen },
    { id: 'dispatcher-equipment', label: 'Оборудование', Icon: MonitorCog },
    { id: 'dispatcher-schedule', label: 'Расписание занятий', Icon: CalendarRange },
    { id: 'dispatcher-bookings', label: 'Все бронирования', Icon: ClipboardList },
    { id: 'dispatcher-reports', label: 'Отчёты и аналитика', Icon: BarChart3 },
  ];

  if (showLoginScreen) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-7">
          <div className="flex items-center gap-3 border-b border-slate-200 pb-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-700 text-white shrink-0">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">Аудиторный фонд</h1>
              <p className="text-xs text-slate-500">Портал бронирования учебного заведения</p>
            </div>
          </div>

          <div className="mt-5">
            <h2 className="text-sm font-semibold text-slate-900">
              Выберите тестовую учётную запись
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Все данные и изменения сохраняются локально в браузере.
            </p>

            <div className="mt-4 space-y-2.5">
              {USERS.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => switchUser(u.id)}
                  className="flex w-full items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3.5 text-left hover:border-blue-400 hover:bg-blue-50/40"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 font-mono text-xs font-semibold text-slate-700 shrink-0">
                      {u.initials}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{u.name}</p>
                      <p className="truncate text-xs text-slate-500">
                        {u.roleLabel} · {u.department}
                      </p>
                    </div>
                  </div>
                  <UserCheck className="h-4 w-4 shrink-0 text-blue-700" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden no-print"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar Navigation */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-150 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 shrink-0">
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="flex items-center gap-2.5 text-left"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-700 text-white shrink-0">
              <Building2 className="h-4 w-4" />
            </span>
            <span className="text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap">
              Аудиторный фонд
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Закрыть меню"
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Основная навигация" className="flex-1 overflow-y-auto px-3 py-4">
          <div className="space-y-1">
            {generalNavItems.map(({ id, label, Icon, count }) => {
              const isActive = activeSection === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleNavigate(id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium whitespace-nowrap ${
                    isActive
                      ? 'bg-blue-50 text-blue-800'
                      : 'text-slate-700 hover:bg-slate-100/80 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${isActive ? 'text-blue-700' : 'text-slate-400'}`}
                    />
                    <span className="truncate">{label}</span>
                  </span>
                  {count !== undefined && (
                    <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Dispatcher-Only Menu Section */}
          {currentUser.role === 'dispatcher' && (
            <div className="mt-6 border-t border-slate-200 pt-4">
              <p className="px-3 pb-2 text-xs font-semibold text-slate-500">
                Панель диспетчера
              </p>
              <div className="space-y-1">
                {dispatcherNavItems.map(({ id, label, Icon }) => {
                  const isActive = activeSection === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleNavigate(id)}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium whitespace-nowrap ${
                        isActive
                          ? 'bg-blue-50 text-blue-800'
                          : 'text-slate-700 hover:bg-slate-100/80 hover:text-slate-900'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${isActive ? 'text-blue-700' : 'text-slate-400'}`}
                      />
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </nav>

        {/* Sidebar Footer */}
        <div className="border-t border-slate-200 p-4 text-xs text-slate-500 shrink-0">
          <p className="font-medium text-slate-700">{currentUser.name}</p>
          <p className="mt-0.5 text-slate-500">{currentUser.roleLabel}</p>
          <div className="mt-3 flex items-center gap-3 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={handleResetDemoData}
              className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-800 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Сбросить демо
            </button>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <button
              type="button"
              onClick={() => setShowLoginScreen(true)}
              className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              Вход
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header Bar */}
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Открыть навигацию"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden text-slate-400 sm:inline whitespace-nowrap">
                {isDispatcherSection(activeSection) ? 'Панель диспетчера' : 'Портал'}
              </span>
              <span className="hidden text-slate-300 sm:inline" aria-hidden="true">/</span>
              <span className="truncate font-semibold text-slate-900">
                {SECTION_LABELS[activeSection]}
              </span>
            </div>
          </div>

          <div className="relative flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleNavigate('notifications')}
              aria-label={`Уведомления (${unreadCount} непрочитанных)`}
              className="relative inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <Bell className="h-4 w-4 text-slate-500" />
              {unreadCount > 0 && (
                <span className="font-mono font-semibold text-blue-700 tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                aria-expanded={userMenuOpen}
                className="inline-flex items-center gap-2.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-left hover:bg-slate-50 whitespace-nowrap"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-700 font-mono text-[11px] font-semibold text-white shrink-0">
                  {currentUser.initials}
                </span>
                <span className="hidden sm:block leading-tight">
                  <span className="block text-xs font-semibold text-slate-900">
                    {currentUser.name}
                  </span>
                  <span className="block text-[11px] text-slate-500">{currentUser.roleLabel}</span>
                </span>
                <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
              </button>

              {userMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setUserMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 z-50 mt-2 w-72 rounded-xl border border-slate-200 bg-white py-2 shadow-lg">
                    <div className="border-b border-slate-100 px-4 py-2">
                      <p className="text-xs font-semibold text-slate-900">Переключить роль</p>
                      <p className="text-[11px] text-slate-500">
                        Тестовые учётные записи портала
                      </p>
                    </div>
                    <div className="py-1">
                      {USERS.map((user) => {
                        const selected = user.id === currentUser.id;
                        return (
                          <button
                            key={user.id}
                            type="button"
                            onClick={() => switchUser(user.id)}
                            className={`flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left ${
                              selected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                            }`}
                          >
                            <div className="min-w-0">
                              <p
                                className={`text-sm font-medium ${
                                  selected ? 'text-blue-800' : 'text-slate-900'
                                }`}
                              >
                                {user.name}
                              </p>
                              <p className="truncate text-xs text-slate-500">{user.roleLabel}</p>
                            </div>
                            {selected && (
                              <span className="text-xs font-semibold text-blue-700 shrink-0">
                                Активен
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    <div className="border-t border-slate-100 px-4 pt-2 pb-1 flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          setShowLoginScreen(true);
                        }}
                        className="text-slate-600 hover:text-slate-900"
                      >
                        Экран входа
                      </button>
                      <button
                        type="button"
                        onClick={handleResetDemoData}
                        className="text-slate-600 hover:text-blue-700"
                      >
                        Сбросить данные
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Feedback Banner */}
        {toastMessage && (
          <div className="no-print border-b border-blue-200 bg-blue-50 px-4 py-2.5 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 text-xs font-medium text-blue-950">
              <span>{toastMessage}</span>
              <button
                type="button"
                onClick={() => setToastMessage(null)}
                aria-label="Скрыть сообщение"
                className="text-blue-700 hover:text-blue-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            {activeSection === 'dashboard' && (
              <DashboardView
                currentUser={currentUser}
                rooms={state.rooms}
                equipment={state.equipment}
                schedule={state.schedule}
                bookings={state.bookings}
                unreadCount={unreadCount}
                onNavigate={handleNavigate}
                onStartBooking={handleStartBooking}
                onOpenPass={(b) => setActivePassBookingId(b.id)}
              />
            )}

            {activeSection === 'rooms' && (
              <RoomSearchView
                rooms={state.rooms}
                schedule={state.schedule}
                bookings={state.bookings}
                onBookRoom={handleStartBooking}
                onViewRoomInCalendar={handleViewRoomInCalendar}
              />
            )}

            {activeSection === 'calendar' && (
              <CalendarView
                rooms={state.rooms}
                schedule={state.schedule}
                bookings={state.bookings}
                currentUser={currentUser}
                initialRoomFilter={calendarRoomFilter}
                onStartBooking={handleStartBooking}
                onOpenPass={(b) => setActivePassBookingId(b.id)}
              />
            )}

            {activeSection === 'book' && (
              <BookingFormView
                currentUser={currentUser}
                rooms={state.rooms}
                equipment={state.equipment}
                schedule={state.schedule}
                bookings={state.bookings}
                prefill={bookingPrefill}
                onCreateBooking={handleCreateBooking}
              />
            )}

            {activeSection === 'my-bookings' && (
              <MyBookingsView
                currentUser={currentUser}
                rooms={state.rooms}
                equipment={state.equipment}
                schedule={state.schedule}
                bookings={state.bookings}
                onOpenPass={(b) => setActivePassBookingId(b.id)}
                onCancelBooking={handleCancelBooking}
                onRescheduleBooking={handleRescheduleBooking}
                onStartNewBooking={() => handleStartBooking()}
              />
            )}

            {activeSection === 'notifications' && (
              <NotificationsView
                notifications={userNotifications}
                bookings={state.bookings}
                onMarkAsRead={handleMarkNotificationRead}
                onMarkAllAsRead={handleMarkAllNotificationsRead}
                onOpenBookingPass={(b) => setActivePassBookingId(b.id)}
              />
            )}

            {/* Dispatcher-only sections */}
            {activeSection === 'dispatcher-rooms' && currentUser.role === 'dispatcher' && (
              <DispatcherRoomsView
                rooms={state.rooms}
                bookings={state.bookings}
                onAddRoom={handleAddRoom}
                onUpdateRoom={handleUpdateRoom}
                onToggleRoomStatus={handleToggleRoomStatus}
              />
            )}

            {activeSection === 'dispatcher-equipment' && currentUser.role === 'dispatcher' && (
              <DispatcherEquipmentView
                equipment={state.equipment}
                rooms={state.rooms}
                onAddEquipment={handleAddEquipment}
                onUpdateEquipment={handleUpdateEquipment}
                onChangeEquipmentStatus={handleChangeEquipmentStatus}
              />
            )}

            {activeSection === 'dispatcher-schedule' && currentUser.role === 'dispatcher' && (
              <DispatcherScheduleView
                rooms={state.rooms}
                schedule={state.schedule}
                onAddScheduleItem={handleAddScheduleItem}
                onDeleteScheduleItem={handleDeleteScheduleItem}
              />
            )}

            {activeSection === 'dispatcher-bookings' && currentUser.role === 'dispatcher' && (
              <DispatcherBookingsView
                currentUser={currentUser}
                rooms={state.rooms}
                equipment={state.equipment}
                schedule={state.schedule}
                bookings={state.bookings}
                onOpenPass={(b) => setActivePassBookingId(b.id)}
                onForceCancelBooking={handleForceCancelBooking}
                onDispatcherEditBooking={handleDispatcherEditBooking}
              />
            )}

            {activeSection === 'dispatcher-reports' && currentUser.role === 'dispatcher' && (
              <DispatcherReportsView
                currentUser={currentUser}
                rooms={state.rooms}
                equipment={state.equipment}
                schedule={state.schedule}
                bookings={state.bookings}
              />
            )}
          </div>
        </main>
      </div>

      {/* Digital Pass Modal */}
      {activePassBooking && (
        <DigitalPassModal
          booking={activePassBooking}
          room={state.rooms.find((r) => r.id === activePassBooking.roomId)}
          equipmentList={state.equipment}
          currentUser={currentUser}
          onClose={() => setActivePassBookingId(null)}
          onCompleteBooking={handleCompleteBooking}
        />
      )}
    </div>
  );
}
