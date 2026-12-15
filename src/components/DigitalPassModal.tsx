import React, { useMemo } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Printer,
  X,
  XCircle,
} from 'lucide-react';
import { Booking, Equipment, Room, User } from '../types';
import {
  formatDateTimeRu,
  formatRussianDate,
  getBookingStatusLabel,
  getRoleLabel,
} from '../utils/bookingLogic';

interface DigitalPassModalProps {
  booking: Booking;
  room: Room | undefined;
  equipmentList: Equipment[];
  currentUser: User;
  onClose: () => void;
  onCompleteBooking: (bookingId: string) => void;
}

/** Deterministic 21x21 QR-like SVG matrix derived from the pass code */
function buildQrMatrix(seedText: string): boolean[][] {
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  const reserved: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const drawFinder = (r0: number, c0: number) => {
    for (let r = -1; r <= 7; r += 1) {
      for (let c = -1; c <= 7; c += 1) {
        const rr = r0 + r;
        const cc = c0 + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        reserved[rr][cc] = true;
        if (r === -1 || r === 7 || c === -1 || c === 7) {
          grid[rr][cc] = false;
        } else if (
          r === 0 ||
          r === 6 ||
          c === 0 ||
          c === 6 ||
          (r >= 2 && r <= 4 && c >= 2 && c <= 4)
        ) {
          grid[rr][cc] = true;
        }
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i += 1) {
    reserved[6][i] = true;
    reserved[i][6] = true;
    grid[6][i] = i % 2 === 0;
    grid[i][6] = i % 2 === 0;
  }

  // Deterministic PRNG seeded by pass code
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (reserved[r][c]) continue;
      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = ((hash >>> 16) & 1) === 1;
    }
  }

  return grid;
}

export const DigitalPassModal: React.FC<DigitalPassModalProps> = ({
  booking,
  room,
  equipmentList,
  currentUser,
  onClose,
  onCompleteBooking,
}) => {
  const bookedEquipment = useMemo(
    () => equipmentList.filter((e) => booking.equipmentIds.includes(e.id)),
    [equipmentList, booking.equipmentIds],
  );

  const qrMatrix = useMemo(
    () => buildQrMatrix(`${booking.bookingNumber}|${booking.passCode}|${booking.date}`),
    [booking.bookingNumber, booking.passCode, booking.date],
  );

  const canComplete =
    booking.status === 'active' &&
    (booking.userId === currentUser.id || currentUser.role === 'dispatcher');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="digital-pass-title"
    >
      <div className="my-auto w-full max-w-xl rounded-xl border border-slate-200 bg-white shadow-xl">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <p className="text-xs font-medium text-slate-500">Электронный пропуск на вахту</p>
            <h2 id="digital-pass-title" className="text-lg font-bold text-slate-900">
              Цифровое разрешение
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Printable Pass Body */}
        <div id="digital-pass-printable" className="p-6">
          {/* Status & Pass Code Header */}
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between border-b border-slate-200 pb-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {booking.bookingNumber}
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                {booking.status === 'active' && (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {getBookingStatusLabel(booking.status)}
                  </span>
                )}
                {booking.status === 'completed' && (
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-600">
                    <KeyRound className="h-3.5 w-3.5" />
                    {getBookingStatusLabel(booking.status)} (ключ возвращён)
                  </span>
                )}
                {booking.status === 'cancelled' && (
                  <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                    <XCircle className="h-3.5 w-3.5" />
                    {getBookingStatusLabel(booking.status)}
                  </span>
                )}
              </div>

              <div>
                <p className="text-2xl font-bold text-slate-900 tabular-nums">
                  Аудитория {room?.number || booking.roomId}
                </p>
                <p className="text-sm text-slate-600">
                  {room ? `${room.building}, ${room.floor} этаж · ${room.type}` : ''}
                </p>
              </div>

              <div className="pt-1">
                <p className="text-xs text-slate-500">Код для предъявления на вахте</p>
                <p className="mt-0.5 font-mono text-lg font-semibold tracking-wider text-blue-800 tabular-nums">
                  {booking.passCode}
                </p>
              </div>
            </div>

            {/* Deterministic SVG QR Code */}
            <div className="flex flex-col items-center self-start rounded-lg border border-slate-200 bg-white p-2.5 shrink-0">
              <svg
                viewBox="0 0 21 21"
                className="h-28 w-28 text-slate-900"
                role="img"
                aria-label={`QR-код пропуска ${booking.passCode}`}
              >
                <rect width="21" height="21" fill="#ffffff" />
                {qrMatrix.map((row, rIdx) =>
                  row.map((filled, cIdx) =>
                    filled ? (
                      <rect
                        key={`${rIdx}-${cIdx}`}
                        x={cIdx}
                        y={rIdx}
                        width="1"
                        height="1"
                        fill="currentColor"
                      />
                    ) : null,
                  ),
                )}
              </svg>
              <span className="mt-1.5 font-mono text-[10px] text-slate-500 tabular-nums">
                {booking.passCode}
              </span>
            </div>
          </div>

          {/* Structured Pass Details */}
          <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-slate-500">Владелец пропуска</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">{booking.userName}</dd>
              <dd className="text-xs text-slate-500">{getRoleLabel(booking.userRole)}</dd>
            </div>

            <div>
              <dt className="text-xs text-slate-500">Дата и время</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {formatRussianDate(booking.date, true)}
              </dd>
              <dd className="font-mono text-sm font-medium text-blue-800 tabular-nums">
                {booking.startTime} — {booking.endTime}
              </dd>
            </div>

            <div className="sm:col-span-2">
              <dt className="text-xs text-slate-500">Цель использования</dt>
              <dd className="mt-0.5 text-slate-900">{booking.purpose}</dd>
            </div>

            <div className="sm:col-span-2">
              <dt className="text-xs text-slate-500">Переносное оборудование к выдаче</dt>
              {bookedEquipment.length === 0 ? (
                <dd className="mt-0.5 text-slate-600">Не запрашивалось</dd>
              ) : (
                <dd className="mt-1 space-y-1">
                  {bookedEquipment.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between border-b border-slate-100 py-1 text-slate-800 last:border-b-0"
                    >
                      <span className="font-medium">{item.name}</span>
                      <span className="font-mono text-xs text-slate-500 tabular-nums">
                        {item.inventoryNumber}
                      </span>
                    </div>
                  ))}
                </dd>
              )}
            </div>

            {booking.completedAt && (
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-500">Отметка о возврате ключа</dt>
                <dd className="mt-0.5 text-emerald-800 tabular-nums">
                  Ключ сдан · {formatDateTimeRu(booking.completedAt)}
                </dd>
              </div>
            )}

            {booking.cancelReason && (
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-500">Причина отмены</dt>
                <dd className="mt-0.5 text-red-700">{booking.cancelReason}</dd>
              </div>
            )}
          </dl>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4 rounded-b-xl">
          <button
            type="button"
            onClick={() => {
              document.body.classList.add('printing-pass');
              window.print();
              window.setTimeout(() => document.body.classList.remove('printing-pass'), 300);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Printer className="h-4 w-4 text-slate-500" />
            Печать
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            {canComplete && (
              <button
                type="button"
                onClick={() => onCompleteBooking(booking.id)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
              >
                <KeyRound className="h-4 w-4" />
                Отметить возврат ключа / Завершить бронь
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              Закрыть
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
