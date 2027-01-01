import { useState } from 'react';
import {
  Bike,
  Camera,
  Car,
  CloudRain,
  Crosshair,
  Droplets,
  Flame,
  Gauge,
  Hand,
  Heart,
  Lightbulb,
  LogOut,
  MapPin,
  Moon,
  Music,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Save,
  Settings,
  ShieldAlert,
  Smartphone,
  Ship,
  Star,
  Store,
  Sun,
  Sunset,
  Truck,
  Users,
  Volume2,
  VolumeX,
  Wine,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { formatKeyCode, GameSettings } from '../game/settings';
import {
  CHARACTERS,
  HudSnapshot,
  MinimapFrame,
  RADIO_STATIONS,
  TimeOfDay,
  TouchInputState,
  VEHICLE_CATEGORIES,
  VEHICLE_SPECS,
  VehicleType,
  WeaponId,
  WEAPONS,
} from '../game/types';
import { Minimap } from './Minimap';

interface GameHUDProps {
  hud: HudSnapshot;
  settings: GameSettings;
  getMinimapFrame: () => MinimapFrame | null;
  onPauseToggle: () => void;
  onOpenSettings: () => void;
  onMuteToggle: () => void;
  onCycleRadio: () => void;
  onToggleHeadlights: () => void;
  onReload: () => void;
  onTimeChange: (mode: TimeOfDay) => void;
  onToggleWeather: () => void;
  onCycleGraphicsPreset: () => void;
  onWeaponChange: (w: WeaponId) => void;
  onRestart: () => void;
  onVehicleToggle: () => void;
  onStartMission: () => void;
  onOpenGarage: () => void;
  onOpenWash: () => void;
  onOpenShowroom: () => void;
  onOpenBar: () => void;
  onToggleBarDance: () => void;
  onSaveGame: () => void;
  onReturnLobby: () => void;
  onSkipCinematic: () => void;
  onEndTestDrive: () => void;
  onInteractNguyenHue: () => void;
  onTogglePhone: () => void;
  onBuyFerryTicket: () => void;
  onFerryEarlyDepart: () => void;
  onSkipFerry: () => void;
  onTeleportFerry: () => void;
  onTriggerChase: () => void;
  onSwitchCharacter: () => void;
  onCycleCamera: () => void;
  onSummonVehicle: (type?: VehicleType) => void;
  onToggleFocus: () => void;
  onStartRobbery: () => void;
  onSetWeaponWheel: (open: boolean) => void;
  onTouchChange: (partial: Partial<TouchInputState>) => void;
}

const NEXT_TIME: Record<TimeOfDay, TimeOfDay> = {
  sunset: 'day',
  day: 'night',
  night: 'sunset',
};

const TIME_LABEL: Record<TimeOfDay, string> = {
  sunset: 'Hoàng Hôn',
  day: 'Ban Ngày',
  night: 'Đêm Sài Gòn',
};

const CAM_LABEL = {
  chase: 'Góc Gần',
  far: 'Góc Xa',
  hood: 'Mui Xe',
};

const GRAPHICS_LABEL: Record<GameSettings['graphicsPreset'], string> = {
  low: 'Thấp',
  medium: 'Vừa',
  high: 'Cao',
  ultra: 'Siêu',
};

export function GameHUD({
  hud,
  settings,
  getMinimapFrame,
  onPauseToggle,
  onOpenSettings,
  onMuteToggle,
  onCycleRadio,
  onToggleHeadlights,
  onReload,
  onTimeChange,
  onToggleWeather,
  onCycleGraphicsPreset,
  onWeaponChange,
  onRestart,
  onVehicleToggle,
  onStartMission,
  onOpenGarage,
  onOpenWash,
  onOpenShowroom,
  onOpenBar,
  onToggleBarDance,
  onSaveGame,
  onReturnLobby,
  onSkipCinematic,
  onEndTestDrive,
  onInteractNguyenHue,
  onTogglePhone,
  onBuyFerryTicket,
  onFerryEarlyDepart,
  onSkipFerry,
  onTeleportFerry,
  onTriggerChase,
  onSwitchCharacter,
  onCycleCamera,
  onSummonVehicle,
  onToggleFocus,
  onStartRobbery,
  onSetWeaponWheel,
  onTouchChange,
}: GameHUDProps) {
  const [summonOpen, setSummonOpen] = useState(false);
  const [summonCat, setSummonCat] = useState<'cars' | 'bikes' | 'boats'>('cars');
  const radioInfo = RADIO_STATIONS.find((r) => r.id === hud.radioStation) ?? RADIO_STATIONS[0];
  const weaponInfo = WEAPONS[hud.weapon];
  const charInfo = CHARACTERS[hud.character];
  const TimeIcon = hud.timeOfDay === 'sunset' ? Sunset : hud.timeOfDay === 'day' ? Sun : Moon;
  const kb = settings.keybinds;
  const activeCat = VEHICLE_CATEGORIES.find((c) => c.id === summonCat) ?? VEHICLE_CATEGORIES[0];

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {/* Subtle cyan screen edge vignette during Focus slow-mo */}
      {hud.focusActive && (
        <div
          className="pointer-events-none fixed inset-0"
          style={{
            boxShadow: 'inset 0 0 110px rgba(38, 232, 255, 0.36)',
          }}
        />
      )}

      {/* Zero-cost GTA 6 High-Speed Edge Rush Vignette */}
      {hud.inVehicle && hud.speedKmh > 125 && (
        <div
          className="pointer-events-none fixed inset-0 transition-opacity duration-150"
          style={{
            opacity: Math.min(0.65, (hud.speedKmh - 125) / 110),
            background: hud.slipstreaming
              ? 'radial-gradient(ellipse at center, rgba(0,0,0,0) 56%, rgba(56,232,255,0.22) 100%)'
              : 'radial-gradient(ellipse at center, rgba(0,0,0,0) 58%, rgba(255,112,92,0.18) 100%)',
          }}
        />
      )}

      {/* Hide regular HUD chrome during full-screen Camera viewfinder or Garage/Wash Cinematic */}
      {hud.cinematic && (
        <div className="pointer-events-auto fixed bottom-6 left-1/2 z-30 w-[min(92vw,520px)] -translate-x-1/2 rounded-xl border border-white/20 bg-[#0b0e17]/92 px-5 py-3.5 text-white shadow-2xl">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                {hud.cinematic.title} · Bước {hud.cinematic.stepIndex}/{hud.cinematic.totalSteps}
              </div>
              <div className="truncate text-sm font-bold text-white">
                {hud.cinematic.stepLabel}
              </div>
            </div>
            <button
              type="button"
              onClick={onSkipCinematic}
              className="shrink-0 rounded-md border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-white/20 whitespace-nowrap cursor-pointer"
            >
              Bỏ qua [Esc]
            </button>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full transition-[width] duration-100"
              style={{
                width: `${Math.min(100, Math.round((hud.cinematic.elapsed / Math.max(0.1, hud.cinematic.duration)) * 100))}%`,
                backgroundColor: hud.cinematic.kind === 'wash' ? '#38bdf8' : '#4ade80',
              }}
            />
          </div>
        </div>
      )}

      {/* Showroom 30s Test Drive Top Countdown Bar */}
      {hud.phase === 'playing' && hud.testDrive && !hud.cinematic && (
        <div className="pointer-events-auto fixed left-1/2 top-4 z-30 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-[#38bdf8]/55 bg-[#0a1624]/92 px-4 py-2 text-white shadow-xl">
          <div>
            <div className="text-[10px] font-semibold text-[#38bdf8]">
              Lái thử Showroom · {hud.testDrive.vehicleName}
            </div>
            <div className="mt-1 h-1.5 w-44 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-[#38bdf8] transition-[width] duration-100"
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.testDrive.timeLeft / Math.max(1, hud.testDrive.total)) * 100))}%`,
                }}
              />
            </div>
          </div>
          <div className="font-mono-num text-lg font-bold text-white">
            {Math.ceil(hud.testDrive.timeLeft)}s
          </div>
          <button
            type="button"
            onClick={onEndTestDrive}
            className="rounded-md border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/20 whitespace-nowrap cursor-pointer"
          >
            Thoát [Esc]
          </button>
        </div>
      )}

      {/* Pointer Lock Z Toggle, Clock & Active Event Hint */}
      {hud.phase === 'playing' && !hud.cinematic && !hud.cameraModeActive && (
        <div className="pointer-events-none fixed left-1/2 top-16 -translate-x-1/2 flex flex-col items-center gap-1">
          <div className="rounded bg-[#100d1a]/82 px-3 py-1 text-[11px] font-medium text-white/80">
            {hud.testDrive
              ? 'Đang lái thử · Z khóa/mở chuột · Esc thoát lái thử'
              : hud.pointerLocked
                ? 'Z thoát chuột · M Điện thoại · Esc Tạm dừng'
                : 'Z khóa chuột · M Điện thoại · Esc Tạm dừng'}
          </div>
          {hud.activeEventLabel && (
            <div className="rounded border border-[#fbbf24]/45 bg-[#1b1408]/90 px-3 py-0.5 text-[10px] font-bold tracking-wide text-[#ffd26d]">
              {hud.activeEventLabel}
            </div>
          )}
          {hud.nguyenHueEvent && hud.nguyenHueEvent.phase === 'announcing' && (
            <div className="rounded border border-[#ff4f9a]/50 bg-[#260e1f]/92 px-3 py-0.5 text-[10px] font-bold text-[#ff8ac0]">
              Sắp diễn ra tại Nguyễn Huệ: {hud.nguyenHueEvent.title}
            </div>
          )}
        </div>
      )}

      {/* GTA 6 Tactical Police Helicopter Status (HP + MG/Sniper Gunners + Sniper Laser Warning) */}
      {hud.phase === 'playing' && hud.chopperHud && (
        <div className="pointer-events-none fixed left-1/2 top-[96px] -translate-x-1/2 flex flex-col items-center gap-1">
          <div className="flex items-center gap-2 rounded-md border border-white/15 bg-[#100d1a]/84 px-2.5 py-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-white/85">
              Trực Thăng
            </span>
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-[#ff2d55] transition-[width] duration-75"
                style={{ width: `${Math.max(0, Math.min(100, (hud.chopperHud.hp / hud.chopperHud.maxHp) * 100))}%` }}
              />
            </div>
            <span
              className={`text-[9px] font-bold uppercase tracking-wide ${
                hud.chopperHud.leftGunnerAlive ? 'text-[#ffd24a]' : 'text-white/25 line-through'
              }`}
            >
              MG
            </span>
            <span
              className={`text-[9px] font-bold uppercase tracking-wide ${
                hud.chopperHud.rightGunnerAlive ? 'text-[#ff4d6d]' : 'text-white/25 line-through'
              }`}
            >
              Tỉa
            </span>
          </div>
          {hud.chopperHud.sniperLocking && (
            <div className="rounded bg-[#ff1e42]/92 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-[0_0_12px_rgba(255,30,66,0.75)]">
              ⚠ Súng Tỉa Đang Khóa — Né Ngay!
            </div>
          )}
        </div>
      )}

      {/* Subtle GTA 6 Hit / Low-HP Edge Vignette (pure CSS radial gradient, zero backdrop-blur) */}
      {hud.phase === 'playing' && (() => {
        const lowHp = hud.health < 38 ? (38 - hud.health) / 38 : 0;
        const intensity = Math.min(0.75, Math.max(hud.damageFlash ?? 0, lowHp * 0.42));
        if (intensity <= 0.02) return null;
        return (
          <div
            className="pointer-events-none fixed inset-0 z-10 transition-opacity duration-75"
            style={{
              opacity: intensity,
              background:
                'radial-gradient(ellipse at center, transparent 54%, rgba(220, 28, 56, 0.72) 100%)',
            }}
          />
        );
      })()}

      {/* Authentic Rockstar GTA 5 PC Free-Aim Center Reticle (white dot → red on target, no floating yellow box!) */}
      {hud.phase === 'playing' && settings.showReticle && (() => {
        const hasTarget = hud.crosshairTarget && hud.crosshairTarget !== 'none';
        const dotColor = hasTarget ? '#ff223d' : '#ffffff';
        const spreadPx = Math.round((hud.isAiming ? 5 : 8) + (hud.reticleBloom ?? 0) * 16);
        const hmColor = hud.headshotActive
          ? '#ffd23f'
          : hud.killConfirmActive
            ? '#ff223d'
            : '#ffffff';
        const hmBold = !!(hud.headshotActive || hud.killConfirmActive);
        return (
          <div className="pointer-events-none fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <div className="relative h-14 w-14">
              {/* Crisp Rockstar center dot (exact bullet impact point!) */}
              <div
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-colors duration-75"
                style={{
                  width: hud.isAiming ? '5px' : '4px',
                  height: hud.isAiming ? '5px' : '4px',
                  backgroundColor: dotColor,
                  boxShadow: hasTarget
                    ? '0 0 0 1px rgba(0,0,0,0.85), 0 0 6px rgba(255,34,61,0.8)'
                    : '0 0 0 1px rgba(0,0,0,0.85)',
                }}
              />
              {/* Minimal GTA 5 Complex Reticle ticks only when aiming or blooming */}
              {(hud.isAiming || (hud.reticleBloom ?? 0) > 0.08) && (
                <>
                  <span
                    className="absolute left-1/2 h-1.5 w-[1.5px] -translate-x-1/2 transition-[transform] duration-75"
                    style={{
                      top: '50%',
                      backgroundColor: hasTarget ? 'rgba(255,34,61,0.92)' : 'rgba(255,255,255,0.88)',
                      boxShadow: '0 0 2px rgba(0,0,0,0.9)',
                      transform: `translate(-50%, calc(-100% - ${spreadPx}px))`,
                    }}
                  />
                  <span
                    className="absolute left-1/2 h-1.5 w-[1.5px] -translate-x-1/2 transition-[transform] duration-75"
                    style={{
                      top: '50%',
                      backgroundColor: hasTarget ? 'rgba(255,34,61,0.92)' : 'rgba(255,255,255,0.88)',
                      boxShadow: '0 0 2px rgba(0,0,0,0.9)',
                      transform: `translate(-50%, ${spreadPx}px)`,
                    }}
                  />
                  <span
                    className="absolute top-1/2 h-[1.5px] w-1.5 -translate-y-1/2 transition-[transform] duration-75"
                    style={{
                      left: '50%',
                      backgroundColor: hasTarget ? 'rgba(255,34,61,0.92)' : 'rgba(255,255,255,0.88)',
                      boxShadow: '0 0 2px rgba(0,0,0,0.9)',
                      transform: `translate(calc(-100% - ${spreadPx}px), -50%)`,
                    }}
                  />
                  <span
                    className="absolute top-1/2 h-[1.5px] w-1.5 -translate-y-1/2 transition-[transform] duration-75"
                    style={{
                      left: '50%',
                      backgroundColor: hasTarget ? 'rgba(255,34,61,0.92)' : 'rgba(255,255,255,0.88)',
                      boxShadow: '0 0 2px rgba(0,0,0,0.9)',
                      transform: `translate(${spreadPx}px, -50%)`,
                    }}
                  />
                </>
              )}
              {/* GTA 5 Hitmarker X: White (hit) · Crimson (kill/destroy) · Gold (headshot/rotor crit) */}
              {hud.hitmarkerActive && (
                <>
                  <span
                    className={`absolute left-3 top-3 ${hmBold ? 'h-3 w-[2.5px]' : 'h-2.5 w-[1.5px]'} rotate-[-45deg]`}
                    style={{ backgroundColor: hmColor, boxShadow: `0 0 5px ${hmColor}, 0 0 1px #000` }}
                  />
                  <span
                    className={`absolute right-3 top-3 ${hmBold ? 'h-3 w-[2.5px]' : 'h-2.5 w-[1.5px]'} rotate-[45deg]`}
                    style={{ backgroundColor: hmColor, boxShadow: `0 0 5px ${hmColor}, 0 0 1px #000` }}
                  />
                  <span
                    className={`absolute bottom-3 left-3 ${hmBold ? 'h-3 w-[2.5px]' : 'h-2.5 w-[1.5px]'} rotate-[45deg]`}
                    style={{ backgroundColor: hmColor, boxShadow: `0 0 5px ${hmColor}, 0 0 1px #000` }}
                  />
                  <span
                    className={`absolute bottom-3 right-3 ${hmBold ? 'h-3 w-[2.5px]' : 'h-2.5 w-[1.5px]'} rotate-[-45deg]`}
                    style={{ backgroundColor: hmColor, boxShadow: `0 0 5px ${hmColor}, 0 0 1px #000` }}
                  />
                </>
              )}
            </div>
            {hud.isReloading && (
              <div className="mt-0.5 whitespace-nowrap text-center text-[10px] font-bold uppercase tracking-wider text-[#ffd26d]">
                Nạp đạn...
              </div>
            )}
          </div>
        );
      })()}

      {/* Top-Left: Lucia / Jason Dual Protagonist Switch + ViceTok Live Feed */}
      <div className="pointer-events-auto absolute left-4 top-4 flex flex-col items-start gap-2">
        <div className="flex items-center gap-1 rounded-lg border border-white/15 bg-[#100d1a]/84 p-1">
          {(['lucia', 'jason'] as const).map((cid) => {
            const active = hud.character === cid;
            const info = CHARACTERS[cid];
            return (
              <button
                key={cid}
                type="button"
                onClick={() => {
                  if (!active) onSwitchCharacter();
                }}
                title={`${info.name} (${info.perk}) · Phím Tab`}
                className={`flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? cid === 'lucia'
                      ? 'bg-[#ff4f7a] text-white'
                      : 'bg-[#199fb5] text-white'
                    : 'text-white/65 hover:text-white'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                <span>{info.name}</span>
              </button>
            );
          })}
          <span className="hidden px-2 text-[11px] text-white/55 sm:inline">{charInfo.perk}</span>
        </div>

        {/* Followers, Landmark Check-ins & Cash Truck radar note */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-md border border-white/10 bg-[#100d1a]/80 px-2.5 py-1 text-[11px] text-white/85">
            <Heart className="h-3 w-3 fill-[#ff4f7a] text-[#ff4f7a]" />
            <span className="font-mono-num font-semibold">
              {hud.followers >= 1000
                ? `${(hud.followers / 1000).toFixed(1)}K`
                : hud.followers}
            </span>
            <span className="text-white/50">Sài Gòn Tok</span>
          </div>
          <div className="flex items-center gap-1 rounded-md border border-[#facc15]/35 bg-[#1a1608]/84 px-2 py-1 text-[11px] font-semibold text-[#facc15]">
            <MapPin className="h-3 w-3" />
            <span className="font-mono-num">
              {hud.discoveredCount}/{hud.totalLandmarks}
            </span>
            <span className="text-white/60">Biểu tượng</span>
          </div>
          {hud.cashTruckDist !== null && hud.cashTruckDist < 180 && (
            <div className="flex items-center gap-1 rounded-md border border-[#fbbf24]/45 bg-[#1a1308]/88 px-2 py-1 text-[11px] font-semibold text-[#fbbf24]">
              <Truck className="h-3 w-3" />
              <span className="font-mono-num">Xe tiền {hud.cashTruckDist}m</span>
            </div>
          )}
        </div>

        {/* Live Viral Feed Card */}
        {hud.viceTok && (
          <div
            key={hud.viceTok.id}
            className="toast-enter pointer-events-none max-w-[260px] rounded-lg border border-[#ff4f7a]/45 bg-[#120d1e]/92 px-3 py-2 shadow-lg"
          >
            <div className="flex items-center justify-between gap-2 text-[10px] font-bold">
              <span className="text-[#38e8ff]">{hud.viceTok.handle}</span>
              <span className="font-mono-num text-[#ff6b81]">♥ {hud.viceTok.likes}</span>
            </div>
            <p className="mt-0.5 text-xs font-medium leading-snug text-white">
              {hud.viceTok.caption}
            </p>
          </div>
        )}
      </div>

      {/* Top-Center: Active Mission Banner OR Toast */}
      <div className="absolute left-1/2 top-4 flex w-full max-w-md -translate-x-1/2 flex-col items-center gap-2 px-4 pt-12 sm:pt-0">
        {hud.activeMission && (
          <div className="w-full rounded-lg border border-white/20 bg-[#100d1a]/88 px-4 py-2.5 text-center shadow-lg">
            <div className="flex items-center justify-between text-xs font-medium text-[#ffd26d]">
              <span className="truncate">{hud.activeMission.title}</span>
              <span className="font-mono-num shrink-0 pl-2">
                {Math.ceil(hud.activeMission.timeLeft)}s
                {hud.activeMission.type !== 'escape' ? ` · ${hud.activeMission.targetDist}m` : ''}
              </span>
            </div>
            <p className="mt-1 text-sm font-medium text-white">{hud.activeMission.objective}</p>
          </div>
        )}

        {hud.toast && (
          <div
            key={hud.toast.id}
            className="toast-enter rounded-lg border border-white/15 bg-[#100d1a]/92 px-4 py-2 text-center shadow-lg"
          >
            <div
              className={`font-display text-sm font-bold ${
                hud.toast.tone === 'cash'
                  ? 'text-[#f7c948]'
                  : hud.toast.tone === 'warn'
                    ? 'text-[#ff5c7a]'
                    : hud.toast.tone === 'mission'
                      ? 'text-[#38e8ff]'
                      : 'text-white'
              }`}
            >
              {hud.toast.title}
            </div>
            {hud.toast.subtitle && (
              <div className="mt-0.5 text-xs text-white/75">{hud.toast.subtitle}</div>
            )}
          </div>
        )}

        {hud.bustedProgress > 0.05 && (
          <div className="w-56 rounded-lg border border-[#ff4f6d]/60 bg-[#1a0b12]/90 p-2 text-center">
            <div className="font-display text-xs font-bold tracking-wider text-[#ff4f6d]">
              ĐANG BỊ VÂY BẮT!
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-white/15">
              <div
                className="h-full bg-[#ff4f6d]"
                style={{ width: `${Math.min(100, Math.round(hud.bustedProgress * 100))}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Top-Right: Controls Strip, Wanted Stars, Cash, 3-Weapon Switch */}
      <div className="pointer-events-auto absolute right-4 top-4 flex flex-col items-end gap-2">
        <div className="flex items-center gap-1 rounded-lg border border-white/15 bg-[#100d1a]/84 p-1">
          <button
            type="button"
            onClick={onCycleCamera}
            title="Đổi góc nhìn camera (V)"
            className="flex h-8 items-center gap-1 rounded px-2 text-xs text-white/80 hover:bg-white/10 hover:text-white whitespace-nowrap cursor-pointer"
          >
            <Camera className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">{CAM_LABEL[hud.cameraMode]}</span>
          </button>
          <button
            type="button"
            onClick={onTeleportFerry}
            title="Dịch chuyển nhanh tới Bến Phà Nhà Bè (Bình Khánh)"
            className="flex h-8 items-center gap-1 rounded px-2 text-xs text-[#fde047] hover:bg-white/10 hover:text-white whitespace-nowrap cursor-pointer"
          >
            <Ship className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Tới Phà</span>
          </button>
          <div className="relative">
            <button
              type="button"
              onClick={() => setSummonOpen((prev) => !prev)}
              title="Mở danh sách Gọi 19 dòng Xe & Tàu Thuyền (G)"
              className={`flex h-8 items-center gap-1 rounded px-2 text-xs whitespace-nowrap cursor-pointer ${
                summonOpen
                  ? 'bg-[#38e8ff]/20 text-[#38e8ff]'
                  : 'text-[#38e8ff] hover:bg-white/10'
              }`}
            >
              <Car className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Gọi Xe</span>
            </button>
            {summonOpen && (
              <div className="absolute right-0 top-10 z-40 w-[300px] rounded-xl border border-white/20 bg-[#0d0a18]/95 p-3 shadow-2xl">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="font-display text-xs font-bold uppercase tracking-wider text-white">
                    Gọi Xe & Tàu Thuyền (19)
                  </span>
                  <button
                    type="button"
                    onClick={() => setSummonOpen(false)}
                    className="rounded p-0.5 text-white/60 hover:bg-white/10 hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-1">
                  {VEHICLE_CATEGORIES.map((cat) => {
                    const Icon = cat.id === 'cars' ? Car : cat.id === 'bikes' ? Bike : Ship;
                    const active = summonCat === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSummonCat(cat.id)}
                        className={`flex flex-col items-center gap-0.5 rounded-lg border px-1.5 py-1.5 text-[10px] font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'border-[#38e8ff]/60 bg-[#38e8ff]/18 text-[#38e8ff]'
                            : 'border-white/10 bg-white/5 text-white/65 hover:text-white'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{cat.id === 'cars' ? 'Ô Tô' : cat.id === 'bikes' ? 'Xe Máy' : 'Tàu'}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2.5 max-h-[240px] space-y-1 overflow-y-auto pr-0.5">
                  {activeCat.types.map((vt) => {
                    const spec = VEHICLE_SPECS[vt];
                    const swatch = `#${spec.defaultColor.toString(16).padStart(6, '0')}`;
                    return (
                      <button
                        key={vt}
                        type="button"
                        onClick={() => {
                          onSummonVehicle(vt);
                          setSummonOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-lg border border-white/8 bg-white/[0.04] px-2.5 py-2 text-left transition-colors hover:border-[#38e8ff]/50 hover:bg-[#38e8ff]/12 cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/30"
                            style={{ backgroundColor: swatch }}
                          />
                          <span className="truncate text-xs font-semibold text-white">
                            {spec.name}
                          </span>
                        </div>
                        <span className="font-mono-num shrink-0 pl-2 text-[10px] text-white/55">
                          {Math.round(spec.maxSpeed * 3.1)} km/h
                        </span>
                      </button>
                    );
                  })}
                </div>
                {summonCat === 'boats' && (
                  <p className="mt-2 text-center text-[10px] text-[#38e8ff]/80">
                    Tàu thuyền sẽ neo tại Bến Bạch Đằng (Sông Sài Gòn)
                  </p>
                )}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => onTimeChange(NEXT_TIME[hud.timeOfDay])}
            title={`Đổi thời gian (${TIME_LABEL[hud.timeOfDay]})`}
            className="flex h-8 items-center gap-1 rounded px-2 text-xs text-white/80 hover:bg-white/10 hover:text-white whitespace-nowrap cursor-pointer"
          >
            <TimeIcon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{TIME_LABEL[hud.timeOfDay]}</span>
          </button>
          <button
            type="button"
            onClick={onToggleWeather}
            title={hud.weather === 'rain' ? 'Tắt mưa nhiệt đới (L)' : 'Bật mưa rào nhiệt đới (L)'}
            className={`flex h-8 items-center gap-1 rounded px-2 text-xs hover:bg-white/10 whitespace-nowrap cursor-pointer ${
              hud.weather === 'rain' ? 'text-[#38e8ff]' : 'text-white/80 hover:text-white'
            }`}
          >
            <CloudRain className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">{hud.weather === 'rain' ? 'Mưa Rào' : 'Nắng'}</span>
          </button>
          <button
            type="button"
            onClick={onCycleGraphicsPreset}
            title={`Đổi mức đồ họa (Hiện tại: ${GRAPHICS_LABEL[settings.graphicsPreset]})`}
            className="flex h-8 items-center gap-1 rounded px-2 text-xs text-white/80 hover:bg-white/10 hover:text-white whitespace-nowrap cursor-pointer"
          >
            <Gauge className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Đồ họa: {GRAPHICS_LABEL[settings.graphicsPreset]}</span>
          </button>
          <button
            type="button"
            onClick={onTriggerChase}
            title="Kích hoạt truy đuổi cảnh sát"
            className="flex h-8 items-center gap-1 rounded px-2 text-xs text-[#ff6b81] hover:bg-white/10 whitespace-nowrap cursor-pointer"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Truy Nã</span>
          </button>
          <button
            type="button"
            onClick={onMuteToggle}
            title={hud.muted ? 'Bật âm thanh (M)' : 'Tắt âm thanh (M)'}
            className="flex h-8 w-8 items-center justify-center rounded text-white/80 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            title="Cài đặt game"
            className="flex h-8 w-8 items-center justify-center rounded text-white/80 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <Settings className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onPauseToggle}
            title="Tạm dừng (Esc / P)"
            className="flex h-8 w-8 items-center justify-center rounded text-white/80 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>

        {/* Wanted Stars & GTA 6 Escape Tier Bar */}
        <div className="flex flex-col items-end gap-1 rounded-lg border border-white/10 bg-[#100d1a]/78 px-2.5 py-1.5">
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((starIdx) => {
              const active = starIdx <= hud.wantedStars;
              return (
                <Star
                  key={starIdx}
                  className={`h-5 w-5 ${
                    active
                      ? hud.wantedCooling
                        ? 'wanted-cooldown fill-[#ffd26d] text-[#ffd26d]'
                        : 'wanted-flash fill-current'
                      : 'text-white/20'
                  }`}
                />
              );
            })}
          </div>
          {hud.wantedStars > 0 && (
            <div className="flex w-full flex-col gap-0.5">
              <div className="flex items-center justify-between gap-2 text-[10px] font-semibold tracking-wide">
                <span className={hud.wantedCooling ? 'text-[#ffd26d]' : 'text-[#ff5a7a]'}>
                  {hud.wantedCooling ? 'Đang cắt đuôi...' : hud.wantedTierLabel}
                </span>
                {hud.wantedCooling && (
                  <span className="font-mono-num text-[#ffd26d]">
                    {Math.round(hud.wantedCooldownProgress * 100)}%
                  </span>
                )}
              </div>
              {hud.wantedCooling && (
                <div className="h-1 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full bg-[#ffd26d] transition-all duration-100"
                    style={{ width: `${Math.min(100, Math.round(hud.wantedCooldownProgress * 100))}%` }}
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Cash Counter */}
        <div className="font-mono-num rounded-lg border border-white/10 bg-[#100d1a]/82 px-3 py-1 text-2xl font-bold tracking-tight text-[#4ade80]">
          ${hud.cash.toLocaleString('en-US')}
        </div>

        {/* 4-Slot Weapon Selector (Unarmed + 3 Guns, Mouse Wheel) */}
        <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#100d1a]/82 p-1">
          {(['unarmed', 'pistol', 'smg', 'rifle'] as const).map((wId, idx) => {
            const isMelee = wId === 'unarmed';
            const Icon = isMelee ? Hand : Crosshair;
            const label = isMelee ? 'Đấm' : wId === 'pistol' ? 'Lục' : wId === 'smg' ? 'SMG' : 'AR';
            return (
              <button
                key={wId}
                type="button"
                onClick={() => onWeaponChange(wId)}
                className={`flex items-center gap-1 rounded px-2 py-1 text-xs font-medium whitespace-nowrap cursor-pointer ${
                  hud.weapon === wId ? 'bg-[#ff4f7a] text-white' : 'text-white/65 hover:text-white'
                }`}
              >
                <Icon className="h-3 w-3" />
                <span>
                  {idx}. {label}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2 rounded-md border border-white/10 bg-[#100d1a]/78 px-2.5 py-1 text-[11px] text-white/85">
          <span>{weaponInfo.name}</span>
          <span aria-hidden="true">·</span>
          {hud.weapon === 'unarmed' ? (
            <span className="font-semibold text-[#ffd26d]">Chuột trái: Đấm</span>
          ) : (
            <button
              type="button"
              onClick={onReload}
              className="font-mono-num font-semibold text-[#ffd26d] hover:text-white cursor-pointer"
              title={`Nạp đạn (${formatKeyCode(kb.reload)})`}
            >
              {hud.isReloading ? 'NẠP ĐẠN...' : `${hud.magAmmo} / ${hud.magSize} · ∞`}
            </button>
          )}
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onSetWeaponWheel(!hud.weaponWheelOpen)}
            className="font-semibold text-[#38e8ff] hover:text-white cursor-pointer"
            title="Mở Bánh Xe Vũ Khí (Giữ phím B)"
          >
            Bánh xe [B]
          </button>
        </div>
      </div>

      {/* Bottom-Left: Live Radar Minimap + Health / Armor / Focus Bars */}
      <div className="absolute bottom-4 left-4 flex flex-col gap-1.5">
        {settings.showMinimap && <Minimap getFrame={getMinimapFrame} />}
        <div className="flex w-[176px] gap-1 sm:w-[186px]">
          <div className="h-2.5 flex-1 overflow-hidden rounded border border-white/15 bg-[#100d1a]/90" title="Máu">
            <div
              className="h-full transition-[width] duration-150"
              style={{
                width: `${hud.health}%`,
                background: hud.health < 30 ? '#ff3b5c' : '#34d399',
              }}
            />
          </div>
          <div className="h-2.5 w-12 overflow-hidden rounded border border-white/15 bg-[#100d1a]/90" title="Giáp">
            <div
              className="h-full bg-[#38bdf8] transition-[width] duration-150"
              style={{ width: `${hud.armor}%` }}
            />
          </div>
          <div
            className="h-2.5 w-12 overflow-hidden rounded border border-white/15 bg-[#100d1a]/90"
            title={`Focus Chậm (${formatKeyCode(kb.focus)})`}
          >
            <div
              className="h-full bg-[#fbbf24] transition-[width] duration-150"
              style={{ width: `${hud.focus}%` }}
            />
          </div>
        </div>
        {!hud.inVehicle && (
          <div className="h-1.5 w-[176px] overflow-hidden rounded border border-white/10 bg-[#100d1a]/85 sm:w-[186px]" title="Thể lực chạy nhanh">
            <div
              className="h-full bg-[#a3e635] transition-[width] duration-100"
              style={{ width: `${hud.stamina}%` }}
            />
          </div>
        )}
        <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-white/85 drop-shadow">
          <div className="flex items-center gap-1.5 truncate">
            <span className="truncate">{hud.districtName}</span>
            {hud.isCrouching && (
              <span className="rounded bg-[#38e8ff]/20 px-1 text-[10px] font-bold text-[#38e8ff]">
                CÚI
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onToggleFocus}
            className="pointer-events-auto flex shrink-0 items-center gap-0.5 text-[#fbbf24] hover:text-white cursor-pointer"
          >
            <Zap className="h-3 w-3" />
            <span>[{formatKeyCode(kb.focus)}]</span>
          </button>
        </div>
        <div className="flex items-center justify-between gap-2 text-[10px] text-white/70">
          <span className="font-mono-num">{hud.gameTimeLabel} · {hud.gamePeriodLabel}</span>
          <button
            type="button"
            onClick={onTogglePhone}
            className="pointer-events-auto flex items-center gap-1 rounded bg-[#111626]/90 px-1.5 py-0.5 text-[10px] font-semibold text-[#38bdf8] hover:text-white cursor-pointer"
          >
            <Smartphone className="h-3 w-3" />
            <span>[M]</span>
          </button>
        </div>
      </div>

      {/* Contextual Action Prompts (Bottom Center) */}
      {!hud.cinematic && !hud.cameraModeActive && (hud.nearbyMission || hud.canEnterVehicle || hud.nearGarage || hud.nearWashBay || hud.nearShowroom || hud.nearBar || hud.barDancing || hud.nguyenHueEvent?.canInteract || hud.nearbyStore || hud.activeRobbery || (hud.nearbyNpcPrompt && !hud.inVehicle)) && (
        <div className="pointer-events-auto absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2">
          {hud.nearbyNpcPrompt && !hud.inVehicle && !hud.activeRobbery && (
            <div className="flex items-center gap-2 rounded-lg border border-white/20 bg-[#100d1a]/90 px-3 py-1.5 text-[11px] text-white/90 shadow-lg">
              <span className={hud.nearbyNpcPrompt.isThief ? 'font-bold text-[#fb923c]' : 'font-semibold text-white/75'}>
                {hud.nearbyNpcPrompt.name}
              </span>
              <span className="text-white/30">|</span>
              <span className="text-[#38e8ff] font-semibold">[H] {hud.nearbyNpcPrompt.greetLabel}</span>
              <span className="text-white/30">·</span>
              <span className="text-[#ffd26d] font-semibold">[G] {hud.nearbyNpcPrompt.intimidateLabel}</span>
            </div>
          )}
          {hud.activeRobbery && (
            <div className="w-64 rounded-lg border border-[#ffc83d]/70 bg-[#1a1308]/95 px-4 py-2.5 text-center shadow-xl">
              <div className="flex items-center justify-between text-xs font-bold text-[#ffc83d]">
                <span className="truncate">Đang cướp {hud.activeRobbery.name}</span>
                <span className="font-mono-num shrink-0 pl-2">
                  +${hud.activeRobbery.reward.toLocaleString('en-US')}
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded bg-white/15">
                <div
                  className="h-full bg-gradient-to-r from-[#ff4f7a] to-[#ffc83d] transition-[width] duration-75"
                  style={{ width: `${Math.round(hud.activeRobbery.progress * 100)}%` }}
                />
              </div>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {hud.nearGarage && (
              <button
                type="button"
                onClick={onOpenGarage}
                className="font-display flex items-center gap-1.5 rounded-lg border border-[#4ade80]/70 bg-[#0d1a14]/94 px-4 py-2 text-xs font-bold text-[#4ade80] shadow-lg whitespace-nowrap cursor-pointer"
              >
                <Wrench className="h-4 w-4" />
                <span>[E] Xưởng Độ &amp; Sửa Xe</span>
              </button>
            )}
            {hud.nearWashBay && (
              <button
                type="button"
                onClick={onOpenWash}
                className="font-display flex items-center gap-1.5 rounded-lg border border-[#38bdf8]/70 bg-[#0a1c2e]/94 px-4 py-2 text-xs font-bold text-[#38bdf8] shadow-lg whitespace-nowrap cursor-pointer"
              >
                <Droplets className="h-4 w-4" />
                <span>[E] Rửa Xe Bọt Nước ({Math.round(hud.vehicleDirt)}% bụi)</span>
              </button>
            )}
            {hud.nguyenHueEvent?.canInteract && hud.nguyenHueEvent.interactLabel && (
              <button
                type="button"
                onClick={onInteractNguyenHue}
                className="font-display flex items-center gap-1.5 rounded-lg border border-[#ff4f9a]/75 bg-[#281022]/94 px-4 py-2 text-xs font-bold text-[#ff8ac0] shadow-lg whitespace-nowrap cursor-pointer"
              >
                <span>[E] {hud.nguyenHueEvent.interactLabel}</span>
              </button>
            )}
            {hud.nearShowroom && (
              <button
                type="button"
                onClick={onOpenShowroom}
                className="font-display flex items-center gap-1.5 rounded-lg border border-[#fbbf24]/70 bg-[#1f1809]/94 px-4 py-2 text-xs font-bold text-[#fbbf24] shadow-lg whitespace-nowrap cursor-pointer"
              >
                <Car className="h-4 w-4" />
                <span>[E] Showroom Mua &amp; Đổi Xe</span>
              </button>
            )}
            {hud.nearBar && hud.barZone === 'counter' && (
              <button
                type="button"
                onClick={onOpenBar}
                className="font-display flex items-center gap-1.5 rounded-lg border border-[#ff2d85]/70 bg-[#240d1d]/94 px-4 py-2 text-xs font-bold text-[#ff8ac0] shadow-lg whitespace-nowrap cursor-pointer"
              >
                <Wine className="h-4 w-4" />
                <span>[E] Quầy Rót Rượu</span>
              </button>
            )}
            {(hud.barZone === 'dance' || hud.barDancing) && (
              <button
                type="button"
                onClick={onToggleBarDance}
                className="font-display flex items-center gap-1.5 rounded-lg border border-[#38e8ff]/70 bg-[#0c1f2b]/94 px-4 py-2 text-xs font-bold text-[#38e8ff] shadow-lg whitespace-nowrap cursor-pointer"
              >
                <Music className="h-4 w-4" />
                <span>[E] {hud.barDancing ? 'Dừng Nhảy' : 'Nhảy Cùng DJ & NPC'}</span>
              </button>
            )}
            {hud.nearbyStore && !hud.activeRobbery && (
              <button
                type="button"
                onClick={onStartRobbery}
                disabled={!hud.nearbyStore.ready}
                className={`font-display flex items-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-bold shadow-lg whitespace-nowrap cursor-pointer ${
                  hud.nearbyStore.ready
                    ? 'border-[#ffc83d]/70 bg-[#1a1308]/94 text-[#ffc83d]'
                    : 'border-white/15 bg-[#100d1a]/88 text-white/50'
                }`}
              >
                <Store className="h-4 w-4" />
                <span>
                  {hud.nearbyStore.ready
                    ? `[E] Cướp ${hud.nearbyStore.name} ($${hud.nearbyStore.reward.toLocaleString('en-US')})`
                    : `${hud.nearbyStore.name} (${hud.nearbyStore.cooldown}s)`}
                </span>
              </button>
            )}
            {hud.nearbyMission && !hud.nearGarage && !hud.nearbyStore && (
              <button
                type="button"
                onClick={onStartMission}
                className="font-display rounded-lg border border-[#38e8ff]/60 bg-[#100d1a]/92 px-4 py-2 text-xs font-bold text-[#38e8ff] shadow-lg whitespace-nowrap cursor-pointer"
              >
                [E] Nhận: {hud.nearbyMission.title} (${hud.nearbyMission.reward.toLocaleString('en-US')})
              </button>
            )}
            {hud.canEnterVehicle && !hud.inVehicle && (
              <button
              type="button"
              onClick={onVehicleToggle}
              className={`font-display flex items-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-bold text-white shadow-lg whitespace-nowrap cursor-pointer ${
                hud.nearbyVehicleHasDriver
                  ? 'border-[#ff526f]/70 bg-[#2b0c16]/94'
                  : 'border-white/25 bg-[#100d1a]/92'
              }`}
            >
              <Car className={`h-4 w-4 ${hud.nearbyVehicleHasDriver ? 'text-[#ff526f]' : 'text-[#ff8f59]'}`} />
              <span>
                [{formatKeyCode(kb.enterVehicle)}] {hud.nearbyVehicleHasDriver ? 'Cướp' : 'Mở cửa lên'} {hud.nearbyVehicleName}
              </span>
            </button>
          )}
            {hud.ferry && hud.ferry.nearBooth !== 'none' && !hud.ferry.ticketPaid && (
              <button
                type="button"
                onClick={onBuyFerryTicket}
                className={`font-display flex items-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-bold shadow-lg whitespace-nowrap cursor-pointer ${
                  hud.ferry.wrongLane
                    ? 'border-[#f59e0b]/80 bg-[#261605]/94 text-[#fde68a]'
                    : 'border-[#38bdf8]/80 bg-[#061826]/94 text-[#7dd3fc]'
                }`}
              >
                <Ship className="h-4 w-4" />
                <span>{hud.ferry.prompt}</span>
              </button>
            )}
            {hud.ferry && hud.ferry.phase === 'boarding' && (
              <div className="flex flex-col items-center gap-1.5">
                <div className="flex items-center gap-2 rounded-lg border border-[#38bdf8]/60 bg-[#061826]/92 px-3.5 py-1.5 text-xs font-semibold text-[#e0f2fe] shadow-md">
                  <Ship className="h-3.5 w-3.5 text-[#38bdf8]" />
                  <span>
                    Xe trên phà:{' '}
                    <span className="font-mono-num font-bold text-[#4ade80]">
                      {hud.ferry.vehiclesAboard}/{hud.ferry.capacity}
                    </span>
                  </span>
                  <span className="text-white/35">·</span>
                  <span>
                    Đếm ngược:{' '}
                    <span className="font-mono-num font-bold text-[#fde047]">
                      {hud.ferry.onFerry ? hud.ferry.countdown : hud.ferry.ferryWaitNextSec}s
                    </span>
                  </span>
                </div>
                {hud.ferry.onFerry && (
                  <button
                    type="button"
                    onClick={onFerryEarlyDepart}
                    className="font-display flex items-center gap-1.5 rounded-lg border border-[#facc15]/80 bg-[#1e1a05]/94 px-4 py-2 text-xs font-bold text-[#fde047] shadow-lg whitespace-nowrap cursor-pointer"
                  >
                    <Ship className="h-4 w-4" />
                    <span>{hud.ferry.prompt}</span>
                  </button>
                )}
              </div>
            )}
            {hud.ferry && hud.ferry.onFerry && hud.ferry.phase === 'crossing' && (
              <div className="flex flex-col items-center gap-1.5 rounded-lg border border-[#38bdf8]/60 bg-[#061826]/94 px-4 py-2.5 text-center shadow-lg">
                <div className="flex items-center gap-2 text-xs font-bold text-[#e0f2fe]">
                  <Ship className="h-3.5 w-3.5 text-[#38bdf8]" />
                  <span>
                    Đang vượt sông Soài Rạp → {hud.ferry.targetDock === 'binhkhanh' ? 'Bình Khánh (Cần Giờ)' : 'Nhà Bè (Q7)'}
                  </span>
                  <span className="font-mono-num text-[#fde047]">{hud.ferry.crossingTimeLeft}s</span>
                </div>
                <div className="h-1.5 w-64 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full bg-[#38bdf8] transition-[width] duration-150"
                    style={{ width: `${Math.round(hud.ferry.crossingProgress * 100)}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={onSkipFerry}
                  className="text-[11px] font-semibold text-[#7dd3fc] hover:text-white cursor-pointer"
                >
                  [Space] Bỏ qua chuyến đi
                </button>
              </div>
            )}
            {hud.ferry && !hud.ferry.onFerry && hud.ferry.nearBooth === 'none' && hud.ferry.phase === 'crossing' && (
              <div className="rounded-lg border border-white/15 bg-[#061826]/88 px-3 py-1.5 text-[11px] font-medium text-[#bae6fd]">
                Phà Bình Khánh đang qua sông · Cập bến sau {hud.ferry.crossingTimeLeft}s
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bottom-Right: Live Combo + Speedometer (Driving) OR Keybind Hint */}
      <div className="pointer-events-auto absolute bottom-4 right-4 flex flex-col items-end gap-1.5">
        {hud.comboPoints > 0 && (
          <div className="rounded-lg border border-[#ffd26d]/40 bg-[#1a1308]/88 px-3 py-1.5 text-right shadow">
            <div className="font-display text-xs font-bold text-[#ffd26d]">
              COMBO x{hud.comboMultiplier}
            </div>
            <div className="font-mono-num text-sm font-bold text-white">
              +{hud.comboPoints.toLocaleString('en-US')}
            </div>
          </div>
        )}

        {hud.inVehicle ? (
          <div className="w-48 rounded-lg border border-white/15 bg-[#100d1a]/88 p-3 shadow-lg">
            <div className="flex items-baseline justify-between">
              <span className="truncate text-xs font-medium text-white/75">{hud.vehicleName}</span>
              {hud.waterFlooded ? (
                <span className="text-[11px] font-bold text-[#ff4f7a]">NGẬP NƯỚC</span>
              ) : hud.airborneTime > 0.2 ? (
                <span className="text-[11px] font-bold text-[#ffd26d]">
                  Bay {hud.airborneTime.toFixed(1)}s
                </span>
              ) : hud.isDrifting ? (
                <span className="text-[11px] font-bold text-[#38e8ff]">DRIFT</span>
              ) : hud.slipstreaming ? (
                <span className="text-[11px] font-bold text-[#ffd23f]">NÚP GIÓ</span>
              ) : hud.inWatercraft ? (
                <span className="text-[11px] font-bold text-[#26e8ff]">SÔNG</span>
              ) : null}
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-mono-num font-display text-4xl font-bold leading-none text-white">
                {hud.speedKmh}
              </span>
              <span className="text-xs font-medium text-white/60">KM/H</span>
            </div>

            {/* Nitro Bar */}
            <div className="mt-2.5 flex items-center gap-1.5">
              <Flame className="h-3.5 w-3.5 shrink-0 text-[#38e8ff]" />
              <div className="h-1.5 flex-1 overflow-hidden rounded bg-white/15">
                <div
                  className="h-full bg-gradient-to-r from-[#38e8ff] to-[#ff4f9e]"
                  style={{ width: `${hud.nitro}%` }}
                />
              </div>
            </div>

            {/* Vehicle Hull Health */}
            <div className="mt-1.5 flex items-center justify-between text-[10px] text-white/55">
              <span>{hud.inWatercraft ? 'Độ bền thân tàu' : 'Độ bền xe'}</span>
              <span className="font-mono-num">{hud.vehicleHealth}%</span>
            </div>
            <div className="mt-0.5 h-1 w-full overflow-hidden rounded bg-white/15">
              <div
                className="h-full"
                style={{
                  width: `${hud.vehicleHealth}%`,
                  background: hud.vehicleHealth < 35 ? '#ff3b5c' : '#4ade80',
                }}
              />
            </div>

            {/* Radio Switcher & Headlights */}
            <button
              type="button"
              onClick={onCycleRadio}
              className="mt-2.5 flex w-full items-center justify-between border-t border-white/10 pt-2 text-[11px] text-white/75 hover:text-white cursor-pointer"
            >
              <span className="flex items-center gap-1 truncate">
                <Radio className="h-3 w-3 shrink-0 text-[#ff8f59]" />
                <span className="truncate">{radioInfo.name}</span>
              </span>
              <span className="font-mono-num shrink-0 pl-1 text-white/50">
                [{formatKeyCode(kb.radio)}]
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleHeadlights}
              className="mt-1 flex w-full items-center justify-between text-[11px] text-white/75 hover:text-white cursor-pointer"
            >
              <span className="flex items-center gap-1">
                <Lightbulb
                  className={`h-3 w-3 shrink-0 ${hud.headlightsOn ? 'text-[#ffd26d]' : 'text-white/35'}`}
                />
                <span>Đèn pha: {hud.headlightsOn ? 'Bật' : 'Tắt'}</span>
              </span>
              <span className="font-mono-num shrink-0 pl-1 text-white/50">
                [{formatKeyCode(kb.headlights)}]
              </span>
            </button>

            <button
              type="button"
              onClick={onVehicleToggle}
              className="mt-1.5 w-full rounded bg-white/10 py-1 text-[11px] font-medium text-white/85 hover:bg-white/20 cursor-pointer"
            >
              {hud.inWatercraft ? 'Xuống thuyền / Bơi' : 'Xuống xe'} [{formatKeyCode(kb.enterVehicle)}]
            </button>

            {settings.showHints && (
              <div className="mt-1.5 text-center text-[10px] text-white/45">
                {hud.inWatercraft
                  ? `${formatKeyCode(kb.sprint)} Sóng Nitro · ${formatKeyCode(kb.enterVehicle)} Bơi`
                  : `${formatKeyCode(kb.horn)} Còi · ${formatKeyCode(kb.jump)} Drift · ${formatKeyCode(kb.sprint)} Nitro`}
              </div>
            )}
          </div>
        ) : hud.isSwimming ? (
          <div className="rounded-lg border border-[#26e8ff]/40 bg-[#0b1f2e]/88 px-3.5 py-2.5 text-right shadow-lg">
            <div className="text-xs font-bold text-[#26e8ff]">Đang bơi trên sông Sài Gòn</div>
            <div className="mt-0.5 text-[11px] text-white/75">
              {formatKeyCode(kb.sprint)} Bơi nhanh · {formatKeyCode(kb.enterVehicle)} Lên thuyền
            </div>
          </div>
        ) : (
          settings.showHints && (
            <div className="hidden rounded-lg border border-white/10 bg-[#100d1a]/78 px-3 py-2 text-[11px] text-white/75 sm:block">
              <span>Chuột Xoay</span>
              <span aria-hidden="true"> · </span>
              <span>Phải Ngắm</span>
              <span aria-hidden="true"> · </span>
              <span>Trái Bắn/Đấm</span>
              <span aria-hidden="true"> · </span>
              <span>Lăn Đổi súng</span>
              <span aria-hidden="true"> · </span>
              <span>{formatKeyCode(kb.enterVehicle)} Lên xe/thuyền</span>
            </div>
          )
        )}
      </div>

      {/* Mobile touch buttons */}
      <div className="pointer-events-auto absolute bottom-36 right-4 flex gap-2 md:hidden">
        <button
          type="button"
          onPointerDown={() => onTouchChange({ fire: true })}
          onPointerUp={() => onTouchChange({ fire: false })}
          onPointerLeave={() => onTouchChange({ fire: false })}
          className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-[#ff3f72]/85 text-xs font-bold text-white"
        >
          {hud.weapon === 'unarmed' ? 'Đấm' : 'Bắn'}
        </button>
        <button
          type="button"
          onPointerDown={() => onTouchChange({ nitro: true, sprint: true })}
          onPointerUp={() => onTouchChange({ nitro: false, sprint: false })}
          onPointerLeave={() => onTouchChange({ nitro: false, sprint: false })}
          className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-[#100d1a]/85 text-xs font-bold text-[#38e8ff]"
        >
          {hud.inVehicle ? 'NOS' : 'Chạy'}
        </button>
      </div>

      {/* GTA 6 Radial Weapon Wheel Overlay (Hold B or click Bánh xe) */}
      {hud.phase === 'playing' && hud.weaponWheelOpen && (
        <div
          className="pointer-events-auto fixed inset-0 z-20 flex items-center justify-center bg-[#090612]/55"
          onClick={() => onSetWeaponWheel(false)}
        >
          <div
            className="relative h-72 w-72 rounded-full border border-white/20 bg-[#120d1e]/92 p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
              <div className="font-display text-sm font-bold text-white">{weaponInfo.name}</div>
              <div className="text-[10px] text-white/55">Thả B hoặc nhấn chọn</div>
            </div>
            {(
              [
                { id: 'unarmed', label: 'Tay Không', sub: 'Đấm cận chiến', pos: 'left-1/2 top-3 -translate-x-1/2' },
                { id: 'pistol', label: 'Lục 9mm', sub: 'Chính xác cao', pos: 'right-3 top-1/2 -translate-y-1/2' },
                { id: 'smg', label: 'Tiểu Liên SMG', sub: 'Bắn siêu nhanh', pos: 'bottom-3 left-1/2 -translate-x-1/2' },
                { id: 'rifle', label: 'Súng Trường AR', sub: 'Sát thương mạnh', pos: 'left-3 top-1/2 -translate-y-1/2' },
              ] as const
            ).map((slot) => {
              const active = hud.weapon === slot.id;
              const Icon = slot.id === 'unarmed' ? Hand : Crosshair;
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => {
                    onWeaponChange(slot.id);
                    onSetWeaponWheel(false);
                  }}
                  className={`absolute flex w-24 flex-col items-center gap-0.5 rounded-lg border px-2 py-2 text-center transition-colors cursor-pointer ${slot.pos} ${
                    active
                      ? 'border-[#ff4f7a] bg-[#ff4f7a]/25 text-white'
                      : 'border-white/15 bg-white/5 text-white/80 hover:border-white/40 hover:bg-white/10'
                  }`}
                >
                  <Icon className="h-4 w-4 text-[#ffd26d]" />
                  <span className="text-[11px] font-bold whitespace-nowrap">{slot.label}</span>
                  <span className="text-[9px] text-white/55 whitespace-nowrap">{slot.sub}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Pause Overlay */}
      {hud.phase === 'paused' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#0c0816]/82 p-4">
          <div className="w-full max-w-sm rounded-xl border border-white/20 bg-[#151024] p-6 text-center shadow-2xl">
            <h2 className="font-display text-3xl font-bold text-white">Tạm Dừng</h2>
            <div className="mt-4 grid grid-cols-2 gap-3 border-y border-white/10 py-4 text-xs text-white/80">
              <div>
                <div className="text-white/50">Kỷ lục tiền</div>
                <div className="font-mono-num mt-0.5 text-base font-bold text-[#4ade80]">
                  ${hud.savedStats.bestCash.toLocaleString('en-US')}
                </div>
              </div>
              <div>
                <div className="text-white/50">Follower Sài Gòn Tok</div>
                <div className="font-mono-num mt-0.5 text-base font-bold text-[#ff6b81]">
                  {hud.savedStats.followers.toLocaleString('en-US')}
                </div>
              </div>
              <div>
                <div className="text-white/50">Nhiệm vụ xong</div>
                <div className="font-mono-num mt-0.5 text-base font-bold text-[#ffd26d]">
                  {hud.savedStats.missionsCompleted}
                </div>
              </div>
              <div>
                <div className="text-white/50">Phi vụ cửa hàng</div>
                <div className="font-mono-num mt-0.5 text-base font-bold text-[#ffc83d]">
                  {hud.savedStats.robberiesCompleted}
                </div>
              </div>
              <div>
                <div className="text-white/50">Cú nhảy mạo hiểm</div>
                <div className="font-mono-num mt-0.5 text-base font-bold text-[#38e8ff]">
                  {hud.savedStats.totalStunts}
                </div>
              </div>
              <div>
                <div className="text-white/50">Mục tiêu hạ gục</div>
                <div className="font-mono-num mt-0.5 text-base font-bold text-[#ff5c7a]">
                  {hud.savedStats.totalTakedowns}
                </div>
              </div>
            </div>
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={onPauseToggle}
                className="font-display flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#ff3f72] to-[#ff914d] py-3 text-sm font-bold text-white cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Tiếp Tục Chơi</span>
              </button>
              <button
                type="button"
                onClick={onSaveGame}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#4ade80]/50 bg-[#0e2017] py-2.5 text-sm font-semibold text-[#4ade80] hover:bg-[#143022] cursor-pointer"
              >
                <Save className="h-4 w-4" />
                <span>Lưu Game</span>
              </button>
              <button
                type="button"
                onClick={onOpenSettings}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/10 py-2.5 text-sm font-medium text-white hover:bg-white/15 cursor-pointer"
              >
                <Settings className="h-4 w-4" />
                <span>Cài Đặt (Đồ họa / Phím / Âm thanh)</span>
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 py-2.5 text-sm font-medium text-white/85 hover:bg-white/10 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Về Quận 1</span>
              </button>
              <button
                type="button"
                onClick={onReturnLobby}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#ff5a7a]/35 bg-[#24101a] py-2.5 text-sm font-medium text-[#ff9bb0] hover:bg-[#311624] cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Quay Về Sảnh Chờ</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Wasted / Busted Overlay */}
      {(hud.phase === 'wasted' || hud.phase === 'busted') && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#0d0714]/80 p-6 text-center">
          <h2
            className={`font-display text-6xl font-bold italic tracking-wider sm:text-7xl ${
              hud.phase === 'wasted' ? 'text-[#ff3f64]' : 'text-[#38bdf8]'
            }`}
          >
            {hud.phase === 'wasted' ? 'BỊ HẠ GỤC' : 'BỊ BẮT GIỮ'}
          </h2>
          <p className="mt-3 text-sm text-white/80">
            Tiền mặt hiện có:{' '}
            <span className="font-mono-num font-bold text-[#4ade80]">
              ${hud.cash.toLocaleString('en-US')}
            </span>
          </p>
          <button
            type="button"
            onClick={onRestart}
            className="font-display mt-7 flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#ff3f72] to-[#ff914d] px-8 py-3.5 text-base font-bold text-white shadow-xl cursor-pointer"
          >
            <RotateCcw className="h-5 w-5" />
            <span>Hồi Sinh tại Quận 1</span>
          </button>
        </div>
      )}
    </div>
  );
}
