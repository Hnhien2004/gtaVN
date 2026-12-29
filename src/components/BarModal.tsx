import { Music, Wine, X } from 'lucide-react';
import { BAR_DRINKS, BarDrinkItem } from '../game/types';

interface BarModalProps {
  cash: number;
  dancing: boolean;
  drunkLevel: number;
  onOrderDrink: (drink: BarDrinkItem) => void;
  onToggleDance: () => void;
  onClose: () => void;
}

export function BarModal({
  cash,
  dancing,
  drunkLevel,
  onOrderDrink,
  onToggleDance,
  onClose,
}: BarModalProps) {
  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#090412]/76 p-4">
      <div className="w-full max-w-md rounded-xl border border-[#ff2d85]/45 bg-[#160d24] p-5 text-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-white/10 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <Wine className="h-5 w-5 text-[#ff4f9a]" />
              <h2 className="font-display text-2xl font-bold text-white">
                Sài Gòn Nightclub
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-white/60">
              Quầy Rót Rượu · Độ phê: {Math.round(drunkLevel * 100)}%
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="font-mono-num rounded-lg border border-[#4ade80]/30 bg-[#0d1a14] px-2.5 py-1 text-base font-bold text-[#4ade80]">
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

        <div className="mt-4 space-y-2">
          {BAR_DRINKS.map((drink) => (
            <button
              key={drink.id}
              type="button"
              disabled={cash < drink.price}
              onClick={() => onOrderDrink(drink)}
              className="flex w-full items-center justify-between gap-3 rounded-lg border border-white/12 bg-white/[0.04] px-3.5 py-2.5 text-left transition-colors hover:border-[#ff4f9a]/60 hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="h-3.5 w-3.5 shrink-0 rounded-full"
                  style={{ backgroundColor: drink.color }}
                />
                <div>
                  <div className="text-xs font-bold text-white">{drink.name}</div>
                  <div className="text-[10px] text-white/60">{drink.desc}</div>
                </div>
              </div>
              <span className="font-mono-num shrink-0 text-xs font-bold text-[#ffd26d]">
                ${drink.price}
              </span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onToggleDance}
          className={`mt-4 flex w-full items-center justify-center gap-2 rounded-lg border py-2.5 text-sm font-bold cursor-pointer ${
            dancing
              ? 'border-[#38e8ff]/70 bg-[#0d2838] text-[#38e8ff]'
              : 'border-[#ff4f9a]/60 bg-[#2b0f26] text-[#ff8ac0]'
          }`}
        >
          <Music className="h-4 w-4" />
          <span>{dancing ? 'Dừng Nhảy' : 'Ra Sàn Nhảy Cùng DJ & NPC'}</span>
        </button>

        <button
          type="button"
          onClick={onClose}
          className="font-display mt-2.5 w-full rounded-lg border border-white/15 bg-white/5 py-2 text-xs font-semibold text-white/80 hover:bg-white/10 cursor-pointer"
        >
          Đóng Quầy Bar [Esc]
        </button>
      </div>
    </div>
  );
}
