import { useState } from 'react';
import {
  Ambulance,
  ArrowLeft,
  BatteryFull,
  Camera,
  Car,
  Flame,
  Flashlight,
  MapPin,
  MessageSquare,
  Music,
  Phone,
  Save,
  Ship,
  Signal,
  Smartphone,
  Users,
  Volume2,
  VolumeX,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import {
  CHARACTERS,
  HudSnapshot,
  RADIO_STATIONS,
  SHOWROOM_CATALOG,
  VEHICLE_SPECS,
  VehicleType,
} from '../game/types';

type PhoneApp = 'home' | 'services' | 'events' | 'auto' | 'tools';

interface PhoneOverlayProps {
  hud: HudSnapshot;
  onClose: () => void;
  onCallService: (service: 'fire' | 'ambulance' | 'taxi' | 'mechanic' | 'personal') => void;
  onBuyOrSummon: (type: VehicleType, price: number, owned: boolean) => void;
  onEnterCamera: () => void;
  onCapturePhoto: () => void;
  onExitCamera: () => void;
  onToggleFlashlight: () => void;
  onCycleRadio: () => void;
  onMuteToggle: () => void;
  onSwitchCharacter: () => void;
  onSaveGame: () => void;
  onTeleportFerry: () => void;
}

export function PhoneOverlay({
  hud,
  onClose,
  onCallService,
  onBuyOrSummon,
  onEnterCamera,
  onCapturePhoto,
  onExitCamera,
  onToggleFlashlight,
  onCycleRadio,
  onMuteToggle,
  onSwitchCharacter,
  onSaveGame,
  onTeleportFerry,
}: PhoneOverlayProps) {
  const [app, setApp] = useState<PhoneApp>('home');
  const [shutterFlash, setShutterFlash] = useState(false);

  const radioInfo = RADIO_STATIONS.find((r) => r.id === hud.radioStation) ?? RADIO_STATIONS[0];
  const charInfo = CHARACTERS[hud.character];

  const handleCapture = () => {
    setShutterFlash(true);
    onCapturePhoto();
    window.setTimeout(() => setShutterFlash(false), 180);
  };

  // Full-screen clean camera viewfinder mode
  if (hud.cameraModeActive) {
    return (
      <div className="pointer-events-none fixed inset-0 z-40">
        {shutterFlash && (
          <div className="pointer-events-none fixed inset-0 bg-white/85 transition-opacity" />
        )}
        {/* Minimal corner viewfinder brackets */}
        <div className="fixed inset-10 border border-white/25">
          <div className="absolute -left-0.5 -top-0.5 h-6 w-6 border-l-2 border-t-2 border-white" />
          <div className="absolute -right-0.5 -top-0.5 h-6 w-6 border-r-2 border-t-2 border-white" />
          <div className="absolute -bottom-0.5 -left-0.5 h-6 w-6 border-b-2 border-l-2 border-white" />
          <div className="absolute -bottom-0.5 -right-0.5 h-6 w-6 border-b-2 border-r-2 border-white" />
          <div className="absolute left-3 top-2 font-mono-num text-[11px] font-semibold text-white/85">
            {hud.gameTimeLabel} · {hud.districtName}
          </div>
        </div>
        <div className="pointer-events-auto fixed bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-white/20 bg-[#0d1018]/92 px-4 py-2.5">
          <button
            type="button"
            onClick={handleCapture}
            className="flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-bold text-[#0b0e16] hover:bg-white/90 cursor-pointer"
          >
            <Camera className="h-4 w-4" />
            Chụp & Lưu Ảnh
          </button>
          <button
            type="button"
            onClick={onExitCamera}
            className="rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
          >
            Thoát [Esc]
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-auto fixed bottom-4 right-4 z-40 w-[300px] overflow-hidden rounded-[26px] border-2 border-[#334155] bg-[#0b0e17] text-white shadow-[0_20px_50px_rgba(0,0,0,0.65)]">
      {/* Top Speaker Notch & Live Game Time Status Bar */}
      <div className="flex items-center justify-between bg-[#080a12] px-4 pb-2 pt-2.5 text-[10px] font-semibold text-white/80">
        <span className="font-mono-num">{hud.gameTimeLabel}</span>
        <div className="h-1.5 w-10 rounded-full bg-white/15" />
        <div className="flex items-center gap-1">
          <Signal className="h-3 w-3 text-[#4ade80]" />
          <BatteryFull className="h-3.5 w-3.5 text-white/80" />
        </div>
      </div>

      {/* App Header Bar */}
      <div className="flex items-center justify-between border-b border-white/10 bg-[#111626] px-3.5 py-2">
        {app === 'home' ? (
          <div className="flex items-center gap-1.5">
            <Smartphone className="h-3.5 w-3.5 text-[#38bdf8]" />
            <span className="font-display text-xs font-bold tracking-wide text-white">
              Sài Gòn OS
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setApp('home')}
            className="flex items-center gap-1 text-xs font-semibold text-[#38bdf8] hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Trang chính
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          title="Đóng điện thoại (M / Esc)"
          className="flex h-6 w-6 items-center justify-center rounded-md text-white/60 hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Screen Content */}
      <div className="h-[340px] overflow-y-auto bg-[#0d1220] p-3">
        {app === 'home' && (
          <div className="flex h-full flex-col justify-between">
            <div>
              {/* Account Snapshot */}
              <div className="rounded-xl border border-white/10 bg-[#141c30] p-3">
                <div className="flex items-center justify-between text-[10px] text-white/55">
                  <span>{charInfo.name} · {hud.gamePeriodLabel}</span>
                  <span>{hud.districtName}</span>
                </div>
                <div className="mt-1 font-mono-num text-xl font-bold text-[#4ade80]">
                  ${hud.cash.toLocaleString('en-US')}
                </div>
                <div className="mt-0.5 text-[10px] text-white/55">
                  {hud.followers.toLocaleString('en-US')} follower · {hud.ownedVehicles.length} xe sở hữu
                </div>
              </div>

              {/* Active Event Quick Notice */}
              {hud.nguyenHueEvent && (
                <button
                  type="button"
                  onClick={() => setApp('events')}
                  className="mt-2.5 flex w-full items-center justify-between rounded-lg border border-[#ff4f9a]/40 bg-[#231020] px-2.5 py-2 text-left hover:bg-[#2f152b] cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="truncate text-[11px] font-bold text-[#ff8ac0]">
                      {hud.nguyenHueEvent.title}
                    </div>
                    <div className="truncate text-[10px] text-white/60">
                      {hud.nguyenHueEvent.phase === 'announcing' ? 'Sắp diễn ra' : 'Đang diễn ra'} · {hud.nguyenHueEvent.dist}m
                    </div>
                  </div>
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#ff4f9a]" />
                </button>
              )}

              {/* App Grid */}
              <div className="mt-3 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setApp('services')}
                  className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-[#141c30] py-2.5 hover:border-[#4ade80]/50 cursor-pointer"
                >
                  <Phone className="h-5 w-5 text-[#4ade80]" />
                  <span className="text-[10px] font-semibold">Dịch vụ</span>
                </button>
                <button
                  type="button"
                  onClick={() => setApp('events')}
                  className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-[#141c30] py-2.5 hover:border-[#ff4f9a]/50 cursor-pointer"
                >
                  <MessageSquare className="h-5 w-5 text-[#ff4f9a]" />
                  <span className="text-[10px] font-semibold">Tin & Sự kiện</span>
                </button>
                <button
                  type="button"
                  onClick={() => setApp('auto')}
                  className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-[#141c30] py-2.5 hover:border-[#fbbf24]/50 cursor-pointer"
                >
                  <Car className="h-5 w-5 text-[#fbbf24]" />
                  <span className="text-[10px] font-semibold">Showroom</span>
                </button>
                <button
                  type="button"
                  onClick={onEnterCamera}
                  className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-[#141c30] py-2.5 hover:border-[#38bdf8]/50 cursor-pointer"
                >
                  <Camera className="h-5 w-5 text-[#38bdf8]" />
                  <span className="text-[10px] font-semibold">Máy ảnh</span>
                </button>
                <button
                  type="button"
                  onClick={() => setApp('tools')}
                  className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-[#141c30] py-2.5 hover:border-[#a855f7]/50 cursor-pointer"
                >
                  <Music className="h-5 w-5 text-[#c084fc]" />
                  <span className="text-[10px] font-semibold">Tiện ích</span>
                </button>
                <button
                  type="button"
                  onClick={onSaveGame}
                  className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-[#141c30] py-2.5 hover:border-[#4ade80]/50 cursor-pointer"
                >
                  <Save className="h-5 w-5 text-[#34d399]" />
                  <span className="text-[10px] font-semibold">Lưu game</span>
                </button>
              </div>
            </div>

            <div className="mt-2 flex items-center justify-center text-[10px] text-white/40">
              Phím M để đóng/mở điện thoại
            </div>
          </div>
        )}

        {app === 'services' && (
          <div className="space-y-2">
            <div className="text-[11px] font-semibold text-white/65">
              Danh bạ khẩn cấp & gọi xe nhanh
            </div>
            <button
              type="button"
              onClick={onTeleportFerry}
              className="flex w-full items-center gap-2.5 rounded-lg border border-[#fde047]/45 bg-[#231f0a] px-3 py-2.5 text-left hover:bg-[#332c0e] cursor-pointer"
            >
              <Ship className="h-4 w-4 text-[#fde047]" />
              <div>
                <div className="text-xs font-bold text-[#fef08a]">Tới Bến Phà Nhà Bè</div>
                <div className="text-[10px] text-white/60">Dịch chuyển nhanh đến trạm vé Phà Bình Khánh</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => onCallService('personal')}
              className="flex w-full items-center gap-2.5 rounded-lg border border-[#38bdf8]/35 bg-[#102133] px-3 py-2.5 text-left hover:bg-[#173049] cursor-pointer"
            >
              <Car className="h-4 w-4 text-[#38bdf8]" />
              <div>
                <div className="text-xs font-bold">Gọi Xe Cá Nhân</div>
                <div className="text-[10px] text-white/55">Giao xe đến ngay cạnh bạn</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => onCallService('taxi')}
              className="flex w-full items-center gap-2.5 rounded-lg border border-[#fbbf24]/35 bg-[#241e0d] px-3 py-2.5 text-left hover:bg-[#332a12] cursor-pointer"
            >
              <Car className="h-4 w-4 text-[#fbbf24]" />
              <div className="flex-1">
                <div className="text-xs font-bold">Vina Taxi Nhanh</div>
                <div className="text-[10px] text-white/55">Tài xế chạy đến đón · $80</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => onCallService('mechanic')}
              className="flex w-full items-center gap-2.5 rounded-lg border border-[#4ade80]/35 bg-[#102119] px-3 py-2.5 text-left hover:bg-[#173024] cursor-pointer"
            >
              <Wrench className="h-4 w-4 text-[#4ade80]" />
              <div>
                <div className="text-xs font-bold">Thợ Cứu Hộ Lưu Động</div>
                <div className="text-[10px] text-white/55">Sửa xe khẩn cấp tại chỗ · $200</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => onCallService('ambulance')}
              className="flex w-full items-center gap-2.5 rounded-lg border border-white/15 bg-[#181e30] px-3 py-2.5 text-left hover:bg-[#222a42] cursor-pointer"
            >
              <Ambulance className="h-4 w-4 text-[#f87171]" />
              <div>
                <div className="text-xs font-bold">Cấp Cứu 115</div>
                <div className="text-[10px] text-white/55">Hồi máu & điều xe 115 đến · $150</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => onCallService('fire')}
              className="flex w-full items-center gap-2.5 rounded-lg border border-white/15 bg-[#181e30] px-3 py-2.5 text-left hover:bg-[#222a42] cursor-pointer"
            >
              <Flame className="h-4 w-4 text-[#fb923c]" />
              <div>
                <div className="text-xs font-bold">Cứu Hỏa 114</div>
                <div className="text-[10px] text-white/55">Điều xe chữa cháy khẩn cấp đến</div>
              </div>
            </button>
          </div>
        )}

        {app === 'events' && (
          <div className="space-y-2.5">
            <div className="rounded-lg border border-[#ff4f9a]/35 bg-[#201020] p-2.5">
              <div className="text-[10px] font-semibold text-[#ff8ac0]">
                Phố Đi Bộ Nguyễn Huệ
              </div>
              {hud.nguyenHueEvent ? (
                <>
                  <div className="mt-0.5 text-xs font-bold text-white">
                    {hud.nguyenHueEvent.title}
                  </div>
                  <div className="mt-0.5 text-[10px] text-white/65">
                    {hud.nguyenHueEvent.subtitle} · Cách bạn {hud.nguyenHueEvent.dist}m
                  </div>
                </>
              ) : (
                <div className="mt-0.5 text-[11px] text-white/60">
                  Hiện chưa có sự kiện đặc biệt. Phố đi bộ đang dạo chơi bình thường.
                </div>
              )}
            </div>

            <div className="text-[10px] font-semibold text-white/55">Tin nhắn gần đây</div>
            {hud.phoneMessages.length === 0 ? (
              <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3 text-center text-[11px] text-white/45">
                Chưa có tin nhắn mới
              </div>
            ) : (
              <div className="space-y-1.5">
                {hud.phoneMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className="rounded-lg border border-white/10 bg-[#141c30] px-2.5 py-2"
                  >
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-white/90">{msg.sender}</span>
                      <span className="font-mono-num text-white/45">{msg.time}</span>
                    </div>
                    <p className="mt-0.5 text-[10px] text-white/65">{msg.text}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {app === 'auto' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#141c30] px-2.5 py-2">
              <div className="flex items-center gap-1.5 text-[11px] text-white/75">
                <Wallet className="h-3.5 w-3.5 text-[#4ade80]" />
                Số dư
              </div>
              <span className="font-mono-num text-xs font-bold text-[#4ade80]">
                ${hud.cash.toLocaleString('en-US')}
              </span>
            </div>
            <div className="space-y-1.5">
              {SHOWROOM_CATALOG.map((item) => {
                const owned = hud.ownedVehicles.includes(item.type);
                const spec = VEHICLE_SPECS[item.type];
                return (
                  <div
                    key={item.type}
                    className="flex items-center justify-between rounded-lg border border-white/10 bg-[#141c30] px-2.5 py-2"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="truncate text-[11px] font-bold text-white">{spec.name}</div>
                      <div className="font-mono-num text-[10px] text-white/50">
                        {owned ? 'Đã sở hữu' : `$${item.price.toLocaleString('en-US')}`}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!owned && hud.cash < item.price}
                      onClick={() => onBuyOrSummon(item.type, item.price, owned)}
                      className={`shrink-0 rounded px-2 py-1 text-[10px] font-bold cursor-pointer disabled:opacity-40 ${
                        owned
                          ? 'bg-[#4ade80] text-[#07150e]'
                          : 'bg-[#fbbf24] text-[#171104]'
                      }`}
                    >
                      {owned ? 'Gọi xe' : 'Mua'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {app === 'tools' && (
          <div className="space-y-2">
            <button
              type="button"
              onClick={onCycleRadio}
              className="flex w-full items-center justify-between rounded-lg border border-white/12 bg-[#141c30] px-3 py-2.5 text-left hover:bg-[#1c2640] cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Music className="h-4 w-4 text-[#c084fc]" />
                <div>
                  <div className="text-xs font-bold">Đài Nhạc / Radio</div>
                  <div className="text-[10px] text-white/55">{radioInfo.name}</div>
                </div>
              </div>
              <span className="text-[10px] text-[#c084fc]">Đổi kênh</span>
            </button>

            <button
              type="button"
              onClick={onMuteToggle}
              className="flex w-full items-center justify-between rounded-lg border border-white/12 bg-[#141c30] px-3 py-2.5 text-left hover:bg-[#1c2640] cursor-pointer"
            >
              <div className="flex items-center gap-2">
                {hud.muted ? (
                  <VolumeX className="h-4 w-4 text-[#f87171]" />
                ) : (
                  <Volume2 className="h-4 w-4 text-[#4ade80]" />
                )}
                <div className="text-xs font-bold">
                  {hud.muted ? 'Đang tắt âm thanh' : 'Âm thanh đang bật'}
                </div>
              </div>
              <span className="text-[10px] text-white/60">Bật/Tắt</span>
            </button>

            <button
              type="button"
              onClick={onToggleFlashlight}
              className={`flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left cursor-pointer ${
                hud.flashlightOn
                  ? 'border-[#fde047]/55 bg-[#29230b]'
                  : 'border-white/12 bg-[#141c30] hover:bg-[#1c2640]'
              }`}
            >
              <div className="flex items-center gap-2">
                <Flashlight
                  className={`h-4 w-4 ${hud.flashlightOn ? 'text-[#fde047]' : 'text-white/60'}`}
                />
                <div>
                  <div className="text-xs font-bold">Đèn Pin</div>
                  <div className="text-[10px] text-white/55">
                    {hud.flashlightOn ? 'Đang chiếu sáng phía trước' : 'Đang tắt'}
                  </div>
                </div>
              </div>
              <span className="text-[10px] text-[#fde047]">
                {hud.flashlightOn ? 'Tắt' : 'Bật'}
              </span>
            </button>

            <button
              type="button"
              onClick={onSwitchCharacter}
              className="flex w-full items-center justify-between rounded-lg border border-white/12 bg-[#141c30] px-3 py-2.5 text-left hover:bg-[#1c2640] cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#38bdf8]" />
                <div>
                  <div className="text-xs font-bold">Chuyển Nhân Vật</div>
                  <div className="text-[10px] text-white/55">Hiện tại: {charInfo.name}</div>
                </div>
              </div>
              <span className="text-[10px] text-[#38bdf8]">Đổi</span>
            </button>

            <button
              type="button"
              onClick={onSaveGame}
              className="flex w-full items-center justify-between rounded-lg border border-[#4ade80]/35 bg-[#102119] px-3 py-2.5 text-left hover:bg-[#173024] cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Save className="h-4 w-4 text-[#4ade80]" />
                <div className="text-xs font-bold">Lưu Tiến Trình Game</div>
              </div>
              <span className="text-[10px] text-[#4ade80]">Lưu ngay</span>
            </button>
          </div>
        )}
      </div>

      {/* Home bar */}
      <button
        type="button"
        onClick={() => (app === 'home' ? onClose() : setApp('home'))}
        className="flex w-full items-center justify-center bg-[#080a12] py-2 cursor-pointer"
      >
        <div className="h-1 w-24 rounded-full bg-white/30" />
      </button>
    </div>
  );
}
