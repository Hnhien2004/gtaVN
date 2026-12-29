import { Flame, Gauge, Shield, Sparkles, Wrench, X, RefreshCw } from 'lucide-react';
import { SAIGON_GARAGE_PAINTS, VehicleUpgrades } from '../game/types';

interface GarageModalProps {
  cash: number;
  vehicleName: string;
  vehicleHealth: number;
  wantedStars: number;
  upgrades: VehicleUpgrades;
  onRepair: () => void;
  onPaint: (hex: number) => void;
  onUpgrade: (kind: 'engine' | 'nitro' | 'armor') => void;
  onSwapPlate: () => void;
  onClose: () => void;
}

const UPGRADE_COSTS = [800, 1600, 2800];

const UPGRADE_ROWS: Array<{
  kind: 'engine' | 'nitro' | 'armor';
  key: keyof VehicleUpgrades;
  label: string;
  desc: string;
  color: string;
  Icon: typeof Gauge;
}> = [
  {
    kind: 'engine',
    key: 'engineLevel',
    label: 'Động Cơ',
    desc: '+8% tốc độ & +12% gia tốc mỗi cấp',
    color: '#ff914d',
    Icon: Gauge,
  },
  {
    kind: 'nitro',
    key: 'nitroLevel',
    label: 'Bình Nitro',
    desc: 'Giảm hao hụt & hồi nhanh hơn mỗi cấp',
    color: '#38e8ff',
    Icon: Flame,
  },
  {
    kind: 'armor',
    key: 'armorLevel',
    label: 'Giáp Thân Xe',
    desc: '+25% độ bền & giảm sát thương va chạm',
    color: '#4ade80',
    Icon: Shield,
  },
];

export function GarageModal({
  cash,
  vehicleName,
  vehicleHealth,
  wantedStars,
  upgrades,
  onRepair,
  onPaint,
  onUpgrade,
  onSwapPlate,
  onClose,
}: GarageModalProps) {
  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#090612]/78 p-4">
      <div className="w-full max-w-lg rounded-xl border border-white/20 bg-[#141022] p-5 text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-white/10 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <Wrench className="h-5 w-5 text-[#4ade80]" />
              <h2 className="font-display text-2xl font-bold tracking-wide text-white">
                Garage Sài Gòn
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-white/60">
              {vehicleName || 'Phương tiện'} · Độ bền {vehicleHealth}%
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

        {/* Quick Repair & Swap Plate (Car Wash moved to its own bay modal) */}
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={onRepair}
            disabled={cash < 250}
            className="flex items-center justify-between rounded-lg border border-[#4ade80]/50 bg-[#0e1f17] px-3.5 py-2.5 text-left transition-colors hover:bg-[#142d21] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            <div>
              <div className="text-xs font-bold text-[#4ade80]">Sửa Xe Toàn Bộ</div>
              <div className="text-[10px] text-white/60">100% bền + kính nguyên</div>
            </div>
            <span className="font-mono-num text-xs font-bold text-white">$250</span>
          </button>

          <button
            type="button"
            onClick={onSwapPlate}
            disabled={wantedStars <= 0 || cash < 1200}
            className="flex items-center justify-between rounded-lg border border-[#ffd26d]/50 bg-[#211a0c] px-3.5 py-2.5 text-left transition-colors hover:bg-[#2f2410] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            <div className="flex items-center gap-1.5">
              <RefreshCw className="h-3.5 w-3.5 shrink-0 text-[#ffd26d]" />
              <div>
                <div className="text-xs font-bold text-[#ffd26d]">Đổi Biển Số</div>
                <div className="text-[10px] text-white/60">
                  {wantedStars > 0 ? 'Giảm 2★ truy nã' : 'Không truy nã'}
                </div>
              </div>
            </div>
            <span className="font-mono-num text-xs font-bold text-white">$1,200</span>
          </button>
        </div>

        {/* Custom Paint Colors */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs font-semibold text-white/80">
            <span className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#38e8ff]" />
              Sơn Màu Cao Cấp
            </span>
            <span className="font-mono-num text-white/55">$200 / lần</span>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {SAIGON_GARAGE_PAINTS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onPaint(p.hex)}
                disabled={cash < 200}
                className="flex flex-col items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2 py-2 transition-colors hover:border-white/45 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
              >
                <span
                  className="h-6 w-6 rounded-full border border-white/40 shadow"
                  style={{ backgroundColor: p.swatch }}
                />
                <span className="text-[10px] font-medium text-white/80 whitespace-nowrap">
                  {p.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Performance Upgrades */}
        <div className="mt-4 space-y-2">
          <div className="text-xs font-semibold text-white/80">
            Độ & Lắp Ráp Chi Tiết (cắt cảnh 16 giây cùng 2 thợ máy)
          </div>
          {UPGRADE_ROWS.map(({ kind, key, label, desc, color, Icon }) => {
            const lvl = upgrades[key];
            const isMax = lvl >= 3;
            const cost = isMax ? 0 : UPGRADE_COSTS[lvl];
            return (
              <div
                key={kind}
                className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/[0.04] px-3.5 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" style={{ color }} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white">{label}</span>
                      <div className="flex gap-1">
                        {[0, 1, 2].map((idx) => (
                          <span
                            key={idx}
                            className="h-1.5 w-4 rounded-full"
                            style={{
                              backgroundColor: idx < lvl ? color : 'rgba(255,255,255,0.16)',
                            }}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="truncate text-[10px] text-white/55">{desc}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onUpgrade(kind)}
                  disabled={isMax || cash < cost}
                  className="font-mono-num shrink-0 rounded-md border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                >
                  {isMax ? 'Tối Đa' : `$${cost.toLocaleString('en-US')}`}
                </button>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <button
          type="button"
          onClick={onClose}
          className="font-display mt-4 w-full rounded-lg bg-gradient-to-r from-[#ff3f72] to-[#ff914d] py-2.5 text-sm font-bold text-white shadow-lg cursor-pointer"
        >
          Đóng Xưởng Độ [Esc]
        </button>
      </div>
    </div>
  );
}
