import { useEffect, useState } from 'react';
import {
  Gamepad2,
  Monitor,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  X,
} from 'lucide-react';
import {
  AimAssistMode,
  applyGraphicsPreset,
  DEFAULT_KEYBINDS,
  DEFAULT_SETTINGS,
  FogDensityMode,
  formatKeyCode,
  GameSettings,
  GraphicsPreset,
  KEYBIND_META,
  KeybindAction,
  MouseMode,
  SprintMode,
} from '../game/settings';
import { RADIO_STATIONS, RadioStationId } from '../game/types';

type SettingsTab = 'graphics' | 'controls' | 'audio' | 'gameplay';

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}

const TABS: Array<{ id: SettingsTab; label: string; Icon: typeof Monitor }> = [
  { id: 'graphics', label: 'Đồ Họa', Icon: Monitor },
  { id: 'controls', label: 'Điều Khiển', Icon: Gamepad2 },
  { id: 'audio', label: 'Âm Thanh', Icon: Volume2 },
  { id: 'gameplay', label: 'Gameplay', Icon: SlidersHorizontal },
];

const PRESET_OPTIONS: Array<{ id: GraphicsPreset; label: string }> = [
  { id: 'low', label: 'Thấp' },
  { id: 'medium', label: 'Trung Bình' },
  { id: 'high', label: 'Cao' },
  { id: 'ultra', label: 'Siêu Cao' },
];

const FOG_OPTIONS: Array<{ id: FogDensityMode; label: string }> = [
  { id: 'light', label: 'Mỏng' },
  { id: 'normal', label: 'Vừa' },
  { id: 'heavy', label: 'Dày' },
];

const MOUSE_MODE_OPTIONS: Array<{ id: MouseMode; label: string }> = [
  { id: 'pointer_lock', label: 'Tự Xoay Chuột (GTA 5)' },
  { id: 'right_drag', label: 'Giữ Chuột Phải' },
];

const AIM_ASSIST_OPTIONS: Array<{ id: AimAssistMode; label: string }> = [
  { id: 'off', label: 'Tắt' },
  { id: 'partial', label: 'Hỗ Trợ Vừa' },
  { id: 'full', label: 'Tự Khóa Mạnh' },
];

const SPRINT_MODE_OPTIONS: Array<{ id: SprintMode; label: string }> = [
  { id: 'hold', label: 'Giữ Phím' },
  { id: 'toggle', label: 'Bật / Tắt' },
];

function SettingRow({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-2 border-b border-white/10 py-3 sm:flex-row sm:items-center sm:gap-4">
      <div className="min-w-0">
        <div className="text-sm font-medium text-white">{label}</div>
        {hint && <div className="mt-0.5 text-xs text-white/50">{hint}</div>}
      </div>
      <div className="flex shrink-0 items-center gap-2">{children}</div>
    </div>
  );
}

function ToggleSwitch({
  checked,
  onToggle,
}: {
  checked: boolean;
  onToggle: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onToggle(!checked)}
      className={`flex h-7 w-12 items-center rounded-md border px-1 transition-colors cursor-pointer ${
        checked
          ? 'justify-end border-[#ff6b81] bg-[#ff4f7a]'
          : 'justify-start border-white/20 bg-white/10'
      }`}
    >
      <span className="h-5 w-5 rounded bg-white shadow" />
    </button>
  );
}

function Segmented<T extends string>({
  value,
  options,
  onSelect,
}: {
  value: T;
  options: Array<{ id: T; label: string }>;
  onSelect: (id: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1 rounded-md border border-white/15 bg-black/35 p-0.5">
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onSelect(opt.id)}
            className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              active
                ? 'bg-gradient-to-r from-[#ff4f7a] to-[#ff914d] text-white'
                : 'text-white/65 hover:text-white'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function RangeSlider({
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (val: number) => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="h-1.5 w-32 accent-[#ff5a82] sm:w-40 cursor-pointer"
      />
      <span className="font-mono-num w-12 text-right text-xs font-semibold text-white/85">
        {display}
      </span>
    </div>
  );
}

export function SettingsModal({ settings, onChange, onClose }: SettingsModalProps) {
  const [tab, setTab] = useState<SettingsTab>('controls');
  const [rebindingAction, setRebindingAction] = useState<KeybindAction | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (rebindingAction) {
        e.preventDefault();
        e.stopPropagation();
        if (e.code === 'Escape') {
          setRebindingAction(null);
          return;
        }
        onChange({
          ...settings,
          keybinds: {
            ...settings.keybinds,
            [rebindingAction]: e.code,
          },
        });
        setRebindingAction(null);
        return;
      }
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [rebindingAction, settings, onChange, onClose]);

  const update = (partial: Partial<GameSettings>) => {
    onChange({ ...settings, ...partial });
  };

  const resetDefaults = () => {
    onChange({
      ...DEFAULT_SETTINGS,
      keybinds: { ...DEFAULT_KEYBINDS },
    });
  };

  const renderGroup = (group: 'foot' | 'vehicle' | 'general', title: string) => {
    const items = KEYBIND_META.filter((k) => k.group === group);
    return (
      <div key={group} className="mt-4">
        <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-[#ff9b6a]">
          {title}
        </div>
        <div className="divide-y divide-white/10 rounded-lg border border-white/10 bg-black/25 px-3">
          {items.map((item) => {
            const listening = rebindingAction === item.action;
            return (
              <div
                key={item.action}
                className="flex items-center justify-between gap-3 py-2 text-xs"
              >
                <span className="text-white/85">{item.label}</span>
                <button
                  type="button"
                  onClick={() => setRebindingAction(listening ? null : item.action)}
                  className={`font-mono-num min-w-[88px] rounded border px-2.5 py-1 text-center text-xs font-semibold transition-colors cursor-pointer ${
                    listening
                      ? 'border-[#38e8ff] bg-[#38e8ff]/20 text-[#38e8ff]'
                      : 'border-white/20 bg-white/10 text-white hover:border-[#ff6b81] hover:bg-white/15'
                  }`}
                >
                  {listening ? 'Nhấn phím...' : formatKeyCode(settings.keybinds[item.action])}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#090612]/88 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !rebindingAction) onClose();
      }}
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-white/20 bg-[#120e1c] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/12 px-5 py-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-white">
              Cài Đặt Game
            </h2>
            <p className="text-xs text-white/55">
              Cấu hình đồ họa, phím bấm chuẩn GTA 5, âm thanh và hiển thị
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cài đặt"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/80 hover:bg-white/15 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="flex items-center gap-1 border-b border-white/12 bg-black/25 px-4 py-2 overflow-x-auto">
          {TABS.map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setRebindingAction(null);
                  setTab(id);
                }}
                className={`flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#ff4f7a] to-[#ff914d] text-white'
                    : 'text-white/65 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto px-5 py-3">
          {tab === 'graphics' && (
            <div>
              <SettingRow
                label="Mức chất lượng đồ họa"
                hint="Tự động cân chỉnh độ phân giải, bóng đổ, Bloom và sương mù"
              >
                <Segmented
                  value={settings.graphicsPreset}
                  options={PRESET_OPTIONS}
                  onSelect={(preset) => onChange(applyGraphicsPreset(settings, preset))}
                />
              </SettingRow>
              <SettingRow
                label="Tỷ lệ độ phân giải"
                hint="Giảm xuống 65-80% để tăng FPS mượt hơn"
              >
                <RangeSlider
                  value={settings.renderScale}
                  min={0.5}
                  max={1.0}
                  step={0.05}
                  display={`${Math.round(settings.renderScale * 100)}%`}
                  onChange={(renderScale) => update({ renderScale })}
                />
              </SettingRow>
              <SettingRow
                label="Hiệu ứng Bloom ánh đèn neon"
                hint="Tạo quầng sáng điện ảnh cho bảng hiệu, đèn pha và vụ nổ"
              >
                <ToggleSwitch
                  checked={settings.bloomEnabled}
                  onToggle={(bloomEnabled) => update({ bloomEnabled })}
                />
              </SettingRow>
              <SettingRow
                label="Đổ bóng thời gian thực"
                hint="Bật/tắt bóng nắng của nhà, xe và nhân vật"
              >
                <ToggleSwitch
                  checked={settings.shadowsEnabled}
                  onToggle={(shadowsEnabled) => update({ shadowsEnabled })}
                />
              </SettingRow>
              <SettingRow
                label="Góc nhìn FOV"
                hint="Độ rộng trường nhìn camera khi đi bộ và lái xe"
              >
                <RangeSlider
                  value={settings.fov}
                  min={50}
                  max={85}
                  step={1}
                  display={`${settings.fov}°`}
                  onChange={(fov) => update({ fov })}
                />
              </SettingRow>
              <SettingRow
                label="Mật độ sương mù / khí quyển"
                hint="Điều chỉnh tầm nhìn xa trên Quận 1 & Sông Sài Gòn"
              >
                <Segmented
                  value={settings.fogDensity}
                  options={FOG_OPTIONS}
                  onSelect={(fogDensity) => update({ fogDensity })}
                />
              </SettingRow>
            </div>
          )}

          {tab === 'controls' && (
            <div>
              <SettingRow
                label="Chế độ xoay chuột"
                hint="Tự xoay camera theo chuột giống GTA 5 hoặc chỉ xoay khi giữ chuột phải"
              >
                <Segmented
                  value={settings.mouseMode}
                  options={MOUSE_MODE_OPTIONS}
                  onSelect={(mouseMode) => update({ mouseMode })}
                />
              </SettingRow>
              <SettingRow
                label="Độ nhạy chuột"
                hint="Tốc độ xoay camera khi ngắm bắn và nhìn quanh"
              >
                <RangeSlider
                  value={settings.mouseSensitivity}
                  min={0.2}
                  max={2.5}
                  step={0.1}
                  display={`${settings.mouseSensitivity.toFixed(1)}x`}
                  onChange={(mouseSensitivity) => update({ mouseSensitivity })}
                />
              </SettingRow>
              <SettingRow
                label="Đảo ngược trục Y"
                hint="Di chuột lên để nhìn xuống và ngược lại"
              >
                <ToggleSwitch
                  checked={settings.invertY}
                  onToggle={(invertY) => update({ invertY })}
                />
              </SettingRow>
              <SettingRow
                label="Hỗ trợ ngắm bắn (Aim Assist)"
                hint="Chọn tắt hoàn toàn để tự ngắm chuẩn chuột"
              >
                <Segmented
                  value={settings.aimAssist}
                  options={AIM_ASSIST_OPTIONS}
                  onSelect={(aimAssist) => update({ aimAssist })}
                />
              </SettingRow>
              <SettingRow
                label="Chế độ chạy nhanh (Shift)"
                hint="Giữ phím Shift để chạy hoặc nhấn 1 lần để bật/tắt"
              >
                <Segmented
                  value={settings.sprintMode}
                  options={SPRINT_MODE_OPTIONS}
                  onSelect={(sprintMode) => update({ sprintMode })}
                />
              </SettingRow>
              <SettingRow
                label="Rung camera khi bắn / va chạm"
                hint="Tắt nếu bạn muốn khung hình hoàn toàn ổn định"
              >
                <ToggleSwitch
                  checked={settings.cameraShake}
                  onToggle={(cameraShake) => update({ cameraShake })}
                />
              </SettingRow>

              <div className="pt-4 pb-2">
                <div className="text-sm font-semibold text-white">
                  Gán lại phím bấm (Keybinds)
                </div>
                <p className="mt-0.5 text-xs text-white/50">
                  Nhấn vào ô phím để đổi phím mới · Chuột phải Ngắm/Khóa mục tiêu · Chuột trái Đấm/Bắn · Lăn chuột đổi súng.
                </p>
                {renderGroup('foot', 'Đi Bộ & Chiến Đấu')}
                {renderGroup('vehicle', 'Điều Khiển Xe')}
                {renderGroup('general', 'Chung & Nhân Vật')}
              </div>
            </div>
          )}

          {tab === 'audio' && (
            <div>
              <SettingRow
                label="Tắt toàn bộ âm thanh"
                hint="Đồng bộ với nút loa nhanh trên màn hình (phím M)"
              >
                <ToggleSwitch
                  checked={settings.muted}
                  onToggle={(muted) => update({ muted })}
                />
              </SettingRow>
              <SettingRow
                label="Âm lượng tổng (Master)"
                hint="Điều chỉnh toàn bộ tiếng game và radio"
              >
                <RangeSlider
                  value={settings.masterVolume}
                  min={0}
                  max={1}
                  step={0.05}
                  display={`${Math.round(settings.masterVolume * 100)}%`}
                  onChange={(masterVolume) => update({ masterVolume })}
                />
              </SettingRow>
              <SettingRow
                label="Hiệu ứng âm thanh (SFX)"
                hint="Tiếng súng, nổ, động cơ, phanh drift, còi xe và còi cảnh sát"
              >
                <RangeSlider
                  value={settings.sfxVolume}
                  min={0}
                  max={1}
                  step={0.05}
                  display={`${Math.round(settings.sfxVolume * 100)}%`}
                  onChange={(sfxVolume) => update({ sfxVolume })}
                />
              </SettingRow>
              <SettingRow
                label="Âm lượng Radio"
                hint="Nhạc nền phát liên tục khi đi bộ và khi lái xe"
              >
                <RangeSlider
                  value={settings.radioVolume}
                  min={0}
                  max={1}
                  step={0.05}
                  display={`${Math.round(settings.radioVolume * 100)}%`}
                  onChange={(radioVolume) => update({ radioVolume })}
                />
              </SettingRow>
              <SettingRow
                label="Kênh Radio mặc định"
                hint="Kênh phát ngay khi vào game"
              >
                <select
                  value={settings.defaultRadio}
                  onChange={(e) => update({ defaultRadio: e.target.value as RadioStationId })}
                  className="rounded-md border border-white/20 bg-[#1d172c] px-3 py-1.5 text-xs font-medium text-white outline-none focus:border-[#ff6b81] cursor-pointer"
                >
                  {RADIO_STATIONS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.genre})
                    </option>
                  ))}
                </select>
              </SettingRow>
            </div>
          )}

          {tab === 'gameplay' && (
            <div>
              <SettingRow
                label="Hiện bản đồ Radar (Minimap)"
                hint="Hiển thị đường phố, xe cảnh sát, xưởng độ và nhiệm vụ góc trái"
              >
                <ToggleSwitch
                  checked={settings.showMinimap}
                  onToggle={(showMinimap) => update({ showMinimap })}
                />
              </SettingRow>
              <SettingRow
                label="Hiện tâm ngắm (Reticle)"
                hint="Tâm bắn thu nhỏ lại khi giữ chuột phải ngắm (ADS)"
              >
                <ToggleSwitch
                  checked={settings.showReticle}
                  onToggle={(showReticle) => update({ showReticle })}
                />
              </SettingRow>
              <SettingRow
                label="Hiện gợi ý phím tắt"
                hint="Hiện dòng hướng dẫn thao tác ở góc dưới phải màn hình"
              >
                <ToggleSwitch
                  checked={settings.showHints}
                  onToggle={(showHints) => update({ showHints })}
                />
              </SettingRow>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/12 bg-black/25 px-5 py-3">
          <button
            type="button"
            onClick={resetDefaults}
            className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-white/80 hover:bg-white/15 hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Khôi Phục Mặc Định</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="font-display rounded-lg bg-gradient-to-r from-[#ff3f72] to-[#ff914d] px-6 py-2 text-sm font-bold text-white shadow hover:brightness-110 cursor-pointer"
          >
            Áp Dụng & Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
