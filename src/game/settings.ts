import { RadioStationId } from './types';

export type GraphicsPreset = 'low' | 'medium' | 'high' | 'ultra';
export type FogDensityMode = 'light' | 'normal' | 'heavy';
export type AimAssistMode = 'off' | 'partial' | 'full';
export type MouseMode = 'right_drag' | 'pointer_lock';
export type SprintMode = 'hold' | 'toggle';

export type KeybindAction =
  | 'forward'
  | 'backward'
  | 'left'
  | 'right'
  | 'sprint'
  | 'jump'
  | 'crouch'
  | 'roll'
  | 'enterVehicle'
  | 'interact'
  | 'reload'
  | 'radio'
  | 'horn'
  | 'headlights'
  | 'focus'
  | 'camera'
  | 'switchChar'
  | 'callCar'
  | 'weaponUnarmed'
  | 'weapon1'
  | 'weapon2'
  | 'weapon3';

export type KeybindMap = Record<KeybindAction, string>;

export interface KeybindMeta {
  action: KeybindAction;
  label: string;
  group: 'foot' | 'vehicle' | 'general';
}

export const KEYBIND_META: KeybindMeta[] = [
  { action: 'forward', label: 'Tiến / Tăng ga', group: 'foot' },
  { action: 'backward', label: 'Lùi / Phanh', group: 'foot' },
  { action: 'left', label: 'Trái / Rẽ trái', group: 'foot' },
  { action: 'right', label: 'Phải / Rẽ phải', group: 'foot' },
  { action: 'sprint', label: 'Chạy nhanh / Nitro', group: 'foot' },
  { action: 'jump', label: 'Nhảy / Phanh tay Drift', group: 'foot' },
  { action: 'crouch', label: 'Cúi người / Ẩn nấp', group: 'foot' },
  { action: 'roll', label: 'Cuộn né nhanh', group: 'foot' },
  { action: 'reload', label: 'Nạp đạn', group: 'foot' },
  { action: 'enterVehicle', label: 'Lên / Xuống xe', group: 'vehicle' },
  { action: 'horn', label: 'Còi xe', group: 'vehicle' },
  { action: 'headlights', label: 'Bật / Tắt đèn pha', group: 'vehicle' },
  { action: 'radio', label: 'Đổi kênh Radio', group: 'vehicle' },
  { action: 'callCar', label: 'Gọi xe Cheetah GT', group: 'vehicle' },
  { action: 'interact', label: 'Tương tác / Nhiệm vụ / Xưởng', group: 'general' },
  { action: 'focus', label: 'Kỹ năng Focus quay chậm', group: 'general' },
  { action: 'switchChar', label: 'Đổi nhân vật Lucia / Jason', group: 'general' },
  { action: 'camera', label: 'Đổi góc nhìn Camera', group: 'general' },
  { action: 'weaponUnarmed', label: 'Tay không (Đấm)', group: 'general' },
  { action: 'weapon1', label: 'Vũ khí 1: Lục 9mm', group: 'general' },
  { action: 'weapon2', label: 'Vũ khí 2: Tiểu Liên SMG', group: 'general' },
  { action: 'weapon3', label: 'Vũ khí 3: Súng Trường AR', group: 'general' },
];

export const DEFAULT_KEYBINDS: KeybindMap = {
  forward: 'KeyW',
  backward: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  sprint: 'ShiftLeft',
  jump: 'Space',
  crouch: 'ControlLeft',
  roll: 'KeyQ',
  enterVehicle: 'KeyF',
  interact: 'KeyE',
  reload: 'KeyR',
  radio: 'KeyQ',
  horn: 'KeyE',
  headlights: 'KeyH',
  focus: 'KeyC',
  camera: 'KeyV',
  switchChar: 'Tab',
  callCar: 'KeyG',
  weaponUnarmed: 'Digit0',
  weapon1: 'Digit1',
  weapon2: 'Digit2',
  weapon3: 'Digit3',
};

export interface GameSettings {
  // Graphics
  graphicsPreset: GraphicsPreset;
  renderScale: number; // 0.5 .. 1.0
  bloomEnabled: boolean;
  shadowsEnabled: boolean;
  fov: number; // 50 .. 85
  fogDensity: FogDensityMode;
  // Controls
  mouseMode: MouseMode;
  mouseSensitivity: number; // 0.2 .. 2.5
  invertY: boolean;
  aimAssist: AimAssistMode;
  sprintMode: SprintMode;
  cameraShake: boolean;
  keybinds: KeybindMap;
  // Audio
  masterVolume: number; // 0 .. 1
  sfxVolume: number; // 0 .. 1
  radioVolume: number; // 0 .. 1
  muted: boolean;
  // Gameplay
  showMinimap: boolean;
  showReticle: boolean;
  showHints: boolean;
  defaultRadio: RadioStationId;
}

export const DEFAULT_SETTINGS: GameSettings = {
  graphicsPreset: 'medium',
  renderScale: 0.9,
  bloomEnabled: false,
  shadowsEnabled: true,
  fov: 62,
  fogDensity: 'normal',
  mouseMode: 'pointer_lock',
  mouseSensitivity: 1.0,
  invertY: false,
  aimAssist: 'partial',
  sprintMode: 'hold',
  cameraShake: true,
  keybinds: { ...DEFAULT_KEYBINDS },
  masterVolume: 0.55,
  sfxVolume: 0.85,
  radioVolume: 0.65,
  muted: false,
  showMinimap: true,
  showReticle: true,
  showHints: true,
  defaultRadio: 'synthwave',
};

export const SETTINGS_STORAGE_KEY = 'vice_coast_vi_settings_v2';

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS, keybinds: { ...DEFAULT_KEYBINDS } };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      keybinds: { ...DEFAULT_KEYBINDS, ...(parsed.keybinds ?? {}) },
    };
  } catch {
    return { ...DEFAULT_SETTINGS, keybinds: { ...DEFAULT_KEYBINDS } };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function applyGraphicsPreset(
  current: GameSettings,
  preset: GraphicsPreset
): GameSettings {
  if (preset === 'low') {
    return {
      ...current,
      graphicsPreset: preset,
      renderScale: 0.65,
      bloomEnabled: false,
      shadowsEnabled: false,
      fogDensity: 'heavy',
    };
  }
  if (preset === 'medium') {
    return {
      ...current,
      graphicsPreset: preset,
      renderScale: 0.82,
      bloomEnabled: false,
      shadowsEnabled: true,
      fogDensity: 'normal',
    };
  }
  if (preset === 'high') {
    return {
      ...current,
      graphicsPreset: preset,
      renderScale: 1.0,
      bloomEnabled: true,
      shadowsEnabled: true,
      fogDensity: 'normal',
    };
  }
  return {
    ...current,
    graphicsPreset: preset,
    renderScale: 1.0,
    bloomEnabled: true,
    shadowsEnabled: true,
    fogDensity: 'light',
  };
}

export function formatKeyCode(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  const map: Record<string, string> = {
    Space: 'Space',
    ShiftLeft: 'L-Shift',
    ShiftRight: 'R-Shift',
    ControlLeft: 'L-Ctrl',
    ControlRight: 'R-Ctrl',
    AltLeft: 'L-Alt',
    AltRight: 'R-Alt',
    Tab: 'Tab',
    CapsLock: 'Caps',
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowLeft: '←',
    ArrowRight: '→',
    Escape: 'Esc',
    Enter: 'Enter',
  };
  return map[code] ?? code;
}
