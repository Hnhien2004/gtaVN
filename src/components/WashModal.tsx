import { Droplets, Sparkles, Wind, X } from 'lucide-react';

interface WashModalProps {
  cash: number;
  vehicleName: string;
  vehicleDirt: number;
  washActive?: boolean;
  onStartWash: () => void;
  onClose: () => void;
}

const WASH_STEPS = [
  {
    step: '01',
    title: 'Phun nước áp lực cao',
    desc: 'Xịt toàn thân xe, đẩy trôi bụi bẩn & bùn đất',
    duration: '0–6s',
    Icon: Droplets,
    color: '#38bdf8',
  },
  {
    step: '02',
    title: 'Phủ bọt tuyết chuyên sâu',
    desc: 'Vòm rửa xả bọt dày kết hợp 2 nhân viên chà kỹ hai bên',
    duration: '6–12s',
    Icon: Sparkles,
    color: '#e0f2fe',
  },
  {
    step: '03',
    title: 'Xả sạch & chùi khô đánh bóng',
    desc: 'Phun xả full xe và lau khô bằng khăn microfiber sáng bóng',
    duration: '12–18s',
    Icon: Wind,
    color: '#4ade80',
  },
];

export function WashModal({
  cash,
  vehicleName,
  vehicleDirt,
  washActive,
  onStartWash,
  onClose,
}: WashModalProps) {
  const dirtPct = Math.round(Math.max(0, Math.min(100, vehicleDirt)));
  const cost = 120;

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#070b14]/80 p-4">
      <div className="w-full max-w-md rounded-xl border border-[#38bdf8]/35 bg-[#0c1424] p-5 text-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-white/10 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <Droplets className="h-5 w-5 text-[#38bdf8]" />
              <h2 className="font-display text-2xl font-bold tracking-wide text-white">
                Rửa Xe Bọt Nước
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-white/60">
              {vehicleName || 'Phương tiện'} · Độ bám bụi {dirtPct}%
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="font-mono-num rounded-lg border border-[#38bdf8]/35 bg-[#071928] px-3 py-1 text-lg font-bold text-[#38bdf8]">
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

        {/* Dirt indicator bar */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs text-white/70">
            <span>Tình trạng thân vỏ & lớp sơn</span>
            <span className="font-mono-num font-semibold text-[#38bdf8]">
              {dirtPct >= 60 ? 'Bám bụi nhiều' : dirtPct >= 25 ? 'Hơi bẩn' : 'Khá sạch'} · {dirtPct}%
            </span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/12">
            <div
              className="h-full rounded-full transition-[width] duration-200"
              style={{
                width: `${dirtPct}%`,
                backgroundColor: dirtPct >= 60 ? '#f59e0b' : dirtPct >= 25 ? '#38bdf8' : '#4ade80',
              }}
            />
          </div>
        </div>

        {/* 3-Stage Detailing Trailer Preview */}
        <div className="mt-4 space-y-2">
          <div className="text-xs font-semibold text-white/75">
            Quy trình 3 bước cùng 2 nhân viên (cắt cảnh 18 giây)
          </div>
          {WASH_STEPS.map(({ step, title, desc, duration, Icon, color }) => (
            <div
              key={step}
              className="flex items-start gap-3 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2.5"
            >
              <Icon className="mt-0.5 h-4 w-4 shrink-0" style={{ color }} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">
                    {step}. {title}
                  </span>
                  <span className="font-mono-num text-[10px] text-white/50">{duration}</span>
                </div>
                <p className="mt-0.5 text-[11px] text-white/55">{desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={onStartWash}
            disabled={cash < cost || !!washActive}
            className="font-display flex-1 rounded-lg bg-[#0ea5e9] py-2.5 text-sm font-bold text-white shadow-lg transition-colors hover:bg-[#38bdf8] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            {washActive ? 'Đang rửa xe...' : `Bắt Đầu Rửa Xe · $${cost}`}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white/80 hover:bg-white/12 cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
