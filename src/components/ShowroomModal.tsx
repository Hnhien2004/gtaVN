import { Check, Car, Shield, Gauge, Zap, X } from 'lucide-react';
import { SHOWROOM_CATALOG, VEHICLE_SPECS, VehicleType } from '../game/types';

interface ShowroomModalProps {
  cash: number;
  ownedVehicles: VehicleType[];
  onBuy: (type: VehicleType, price: number) => void;
  onSelect: (type: VehicleType) => void;
  onTestDrive: (type: VehicleType) => void;
  onClose: () => void;
}

export function ShowroomModal({
  cash,
  ownedVehicles,
  onBuy,
  onSelect,
  onTestDrive,
  onClose,
}: ShowroomModalProps) {
  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#090612]/80 p-4">
      <div className="flex max-h-[86vh] w-full max-w-2xl flex-col rounded-xl border border-[#fbbf24]/35 bg-[#121021] p-5 text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-white/10 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <Car className="h-5 w-5 text-[#fbbf24]" />
              <h2 className="font-display text-2xl font-bold tracking-wide text-white">
                Showroom Saigon Auto
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-white/60">
              Xem thông số · Mua xe mới · Đổi xe đã sở hữu ({ownedVehicles.length} xe trong kho)
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="font-mono-num rounded-lg border border-[#4ade80]/30 bg-[#0d1a14] px-3 py-1 text-lg font-bold text-[#4ade80]">
              ${cash.toLocaleString('en-US')}
            </div>
            <button
              type="button"
              onClick={onClose}
              title="Đóng (Esc)"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/75 hover:bg-white/15 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Showroom Catalog */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
          {SHOWROOM_CATALOG.map((entry) => {
            const spec = VEHICLE_SPECS[entry.type];
            const owned = ownedVehicles.includes(entry.type);
            const canAfford = cash >= entry.price;
            const speedPct = Math.min(100, Math.round((spec.maxSpeed / 66) * 100));
            const accelPct = Math.min(100, Math.round((spec.accel / 42) * 100));
            const armorPct = Math.min(100, Math.round((spec.length / 9.5) * 65 + (spec.width / 4) * 35));

            return (
              <div
                key={entry.type}
                className={`flex flex-col justify-between rounded-lg border p-3 ${
                  owned
                    ? 'border-[#4ade80]/40 bg-[#0f1d17]'
                    : 'border-white/12 bg-white/[0.04]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-white">{spec.name}</div>
                      <div className="text-[11px] text-white/55">{entry.desc}</div>
                    </div>
                    <span className="shrink-0 rounded bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-[#fbbf24]">
                      {entry.tag}
                    </span>
                  </div>

                  {/* Specs bars */}
                  <div className="mt-2.5 space-y-1.5 text-[10px] text-white/65">
                    <div className="flex items-center gap-2">
                      <Gauge className="h-3 w-3 text-[#38e8ff]" />
                      <span className="w-12">Tốc độ</span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/12">
                        <div className="h-full rounded-full bg-[#38e8ff]" style={{ width: `${speedPct}%` }} />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Zap className="h-3 w-3 text-[#ff914d]" />
                      <span className="w-12">Gia tốc</span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/12">
                        <div className="h-full rounded-full bg-[#ff914d]" style={{ width: `${accelPct}%` }} />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Shield className="h-3 w-3 text-[#4ade80]" />
                      <span className="w-12">Độ đầm</span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/12">
                        <div className="h-full rounded-full bg-[#4ade80]" style={{ width: `${armorPct}%` }} />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5 border-t border-white/10 pt-2.5">
                  {owned ? (
                    <>
                      <span className="flex items-center gap-1 text-[11px] font-semibold text-[#4ade80]">
                        <Check className="h-3.5 w-3.5" />
                        Đã sở hữu
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onTestDrive(entry.type)}
                          className="rounded-md border border-[#38bdf8]/50 bg-[#0b1f2e] px-2.5 py-1.5 text-[11px] font-semibold text-[#38bdf8] hover:bg-[#113148] whitespace-nowrap cursor-pointer"
                        >
                          Lái Thử 30s
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelect(entry.type)}
                          className="rounded-md bg-[#4ade80] px-2.5 py-1.5 text-[11px] font-bold text-[#08150f] hover:brightness-110 whitespace-nowrap cursor-pointer"
                        >
                          Lấy Xe
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <span className="font-mono-num text-sm font-bold text-[#fbbf24]">
                        ${entry.price.toLocaleString('en-US')}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onTestDrive(entry.type)}
                          className="rounded-md border border-[#38bdf8]/50 bg-[#0b1f2e] px-2.5 py-1.5 text-[11px] font-semibold text-[#38bdf8] hover:bg-[#113148] whitespace-nowrap cursor-pointer"
                        >
                          Lái Thử 30s
                        </button>
                        <button
                          type="button"
                          onClick={() => onBuy(entry.type, entry.price)}
                          disabled={!canAfford}
                          className="rounded-md bg-gradient-to-r from-[#ff3f72] to-[#ff914d] px-2.5 py-1.5 text-[11px] font-bold text-white hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap cursor-pointer"
                        >
                          Mua Xe
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <button
          type="button"
          onClick={onClose}
          className="font-display mt-4 w-full rounded-lg border border-white/20 bg-white/10 py-2.5 text-sm font-bold text-white hover:bg-white/15 cursor-pointer"
        >
          Đóng Showroom [Esc]
        </button>
      </div>
    </div>
  );
}
