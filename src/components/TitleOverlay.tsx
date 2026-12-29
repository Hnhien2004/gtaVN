import { useState } from 'react';
import { Play, RotateCcw, Settings, Sun, Sunset, Moon } from 'lucide-react';
import { CHARACTERS, SavedStats, SaveSummary, TimeOfDay } from '../game/types';

interface TitleOverlayProps {
  timeOfDay: TimeOfDay;
  savedStats: SavedStats;
  hasSave: boolean;
  saveSummary: SaveSummary | null;
  onContinue: () => void;
  onNewGame: () => void;
  onChangeTime: (mode: TimeOfDay) => void;
  onOpenSettings: () => void;
}

const TIME_OPTIONS: Array<{ id: TimeOfDay; label: string; Icon: typeof Sunset }> = [
  { id: 'day', label: 'Ban Ngày', Icon: Sun },
  { id: 'sunset', label: 'Hoàng Hôn', Icon: Sunset },
  { id: 'night', label: 'Đêm Sài Gòn', Icon: Moon },
];

export function TitleOverlay({
  timeOfDay,
  savedStats,
  hasSave,
  saveSummary,
  onContinue,
  onNewGame,
  onChangeTime,
  onOpenSettings,
}: TitleOverlayProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-6 sm:p-10">
      {/* Subtle scrim so title stays razor-legible over sunset horizon */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            'linear-gradient(90deg, rgba(13,10,22,0.72) 0%, rgba(13,10,22,0.34) 45%, rgba(13,10,22,0.08) 100%)',
        }}
      />

      {/* Top row: subtle time-of-day switch */}
      <div className="pointer-events-auto flex items-center justify-between gap-4">
        <span className="text-xs font-medium tracking-wide text-white/85">
          Quận 1 · Sông Sài Gòn · Landmark 81
        </span>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-white/15 bg-[#120e1c]/80 p-1">
            {TIME_OPTIONS.map(({ id, label, Icon }) => {
              const active = timeOfDay === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeTime(id)}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-[#ff4f7a] to-[#ff9b54] text-white'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#120e1c]/80 px-3 py-2 text-xs font-medium text-white/85 transition-colors hover:border-white/30 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Cài Đặt</span>
          </button>
        </div>
      </div>

      {/* Main Focal Anchor: Left-aligned Vice Coast VI logo & primary action */}
      <div className="pointer-events-auto max-w-xl pb-4 sm:pb-8">
        <h1 className="font-display text-6xl font-bold italic leading-[0.92] tracking-tight text-white sm:text-8xl">
          Sài Gòn{' '}
          <span
            className="bg-gradient-to-r from-[#da251d] via-[#ff6b35] to-[#ffcd00] bg-clip-text text-transparent"
          >
            VI
          </span>
        </h1>

        <p className="mt-4 max-w-md text-sm leading-relaxed text-white/85 sm:text-base">
          Khám phá TP.HCM rực nắng qua Phố đi bộ Nguyễn Huệ, Chợ Bến Thành, Nhà thờ Đức Bà, Tháp Bitexco, vượt Cầu Ba Son tới Landmark 81 bên sông Sài Gòn ngập tràn cờ đỏ sao vàng.
        </p>

        <div className="mt-7 flex flex-col items-start gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {hasSave ? (
              <>
                <button
                  type="button"
                  onClick={onContinue}
                  className="font-display flex items-center gap-2.5 rounded-lg bg-gradient-to-r from-[#ff3f72] to-[#ff914d] px-7 py-3.5 text-lg font-bold tracking-wide text-white shadow-xl transition-transform hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="h-5 w-5 fill-current" />
                  <span>Tiếp Tục Chơi</span>
                </button>
                {confirmReset ? (
                  <div className="flex items-center gap-2 rounded-lg border border-[#ff526f]/55 bg-[#240e17]/92 px-3 py-2">
                    <span className="text-xs text-white/85">Xóa bản lưu cũ?</span>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmReset(false);
                        onNewGame();
                      }}
                      className="rounded bg-[#ff3f64] px-2.5 py-1 text-xs font-bold text-white cursor-pointer"
                    >
                      Chơi Mới
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="rounded bg-white/10 px-2 py-1 text-xs text-white/75 cursor-pointer"
                    >
                      Hủy
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="font-display flex items-center gap-2 rounded-lg border border-white/25 bg-[#120e1c]/85 px-5 py-3.5 text-sm font-bold text-white transition-colors hover:bg-white/15 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Chơi Mới</span>
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={onNewGame}
                className="font-display flex items-center gap-2.5 rounded-lg bg-gradient-to-r from-[#ff3f72] to-[#ff914d] px-8 py-3.5 text-lg font-bold tracking-wide text-white shadow-xl transition-transform hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>Chơi Mới</span>
              </button>
            )}
          </div>

          {hasSave && saveSummary ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/80 font-mono-num">
              <span className="text-[#4ade80] font-bold">
                ${saveSummary.cash.toLocaleString('en-US')}
              </span>
              <span aria-hidden="true">·</span>
              <span>{CHARACTERS[saveSummary.character].name}</span>
              <span aria-hidden="true">·</span>
              <span>{saveSummary.ownedCount} xe đã mua</span>
              <span aria-hidden="true">·</span>
              <span>Lưu: {saveSummary.savedAt}</span>
            </div>
          ) : (
            <div className="flex items-center gap-3 text-xs text-white/75 font-mono-num">
              <span>Kỷ lục: ${savedStats.bestCash.toLocaleString('en-US')}</span>
              <span aria-hidden="true">·</span>
              <span>Nhiệm vụ: {savedStats.missionsCompleted}</span>
            </div>
          )}
        </div>
      </div>

      {/* Quiet bottom keybind line */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/65">
        <span>WASD: Di chuyển / Lái xe</span>
        <span aria-hidden="true">·</span>
        <span>Chuột: Xoay camera</span>
        <span aria-hidden="true">·</span>
        <span>Chuột phải: Ngắm &amp; Khóa mục tiêu</span>
        <span aria-hidden="true">·</span>
        <span>Chuột trái: Đấm / Bắn</span>
        <span aria-hidden="true">·</span>
        <span>Lăn chuột: Đổi vũ khí</span>
        <span aria-hidden="true">·</span>
        <span>F: Lên / Xuống xe</span>
      </div>
    </div>
  );
}
