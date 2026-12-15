export type UserRole = 'student' | 'teacher' | 'dispatcher';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  roleLabel: string;
  department: string;
  email: string;
  initials: string;
}

export type RoomStatus = 'available' | 'maintenance';

export interface Room {
  id: string;
  number: string;
  name: string;
  building: string;
  floor: number;
  capacity: number;
  hasProjector: boolean;
  type: string;
  status: RoomStatus;
  maintenanceNote?: string;
}

export type EquipmentStatus = 'operational' | 'maintenance' | 'written_off';

export interface Equipment {
  id: string;
  name: string;
  category: string;
  status: EquipmentStatus;
  assignedRoomId: string | null;
  locationNote: string;
  inventoryNumber: string;
}

export interface ScheduleItem {
  id: string;
  roomId: string;
  /** 1 = Понедельник ... 7 = Воскресенье */
  dayOfWeek: number;
  startTime: string; // HH:MM
  endTime: string;   // HH:MM
  groupName: string;
  subject: string;
  lecturer: string;
}

export type BookingStatus = 'active' | 'completed' | 'cancelled';

export interface Booking {
  id: string;
  bookingNumber: string;
  passCode: string;
  roomId: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  date: string;      // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string;   // HH:MM
  purpose: string;
  equipmentIds: string[];
  status: BookingStatus;
  createdAt: string;
  completedAt?: string;
  cancelReason?: string;
  bumpedByTeacherName?: string;
}

export type NotificationType =
  | 'created'
  | 'rescheduled'
  | 'cancelled'
  | 'bumped'
  | 'completed'
  | 'reminder';

export interface AppNotification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  bookingId?: string;
}

export type DispatcherNavSection =
  | 'dispatcher-rooms'
  | 'dispatcher-equipment'
  | 'dispatcher-schedule'
  | 'dispatcher-bookings'
  | 'dispatcher-reports';

export type NavSection =
  | 'dashboard'
  | 'rooms'
  | 'calendar'
  | 'book'
  | 'my-bookings'
  | 'notifications'
  | DispatcherNavSection;

export interface AppState {
  currentUserId: string;
  rooms: Room[];
  equipment: Equipment[];
  schedule: ScheduleItem[];
  bookings: Booking[];
  notifications: AppNotification[];
}

export interface BookingDraftPrefill {
  roomId?: string;
  date?: string;
  startTime?: string;
  endTime?: string;
}
