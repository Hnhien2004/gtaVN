export type GamePhase = 'title' | 'playing' | 'paused' | 'wasted' | 'busted';

export type TimeOfDay = 'sunset' | 'day' | 'night';

export type WeatherMode = 'clear' | 'rain';

export type VehicleType =
  | 'supercar'
  | 'suv'
  | 'jdm'
  | 'taxi'
  | 'ambulance'
  | 'convertible'
  | 'muscle'
  | 'truck'
  | 'police'
  | 'bus'
  | 'bike'
  | 'scooter'
  | 'sportbike'
  | 'speedboat'
  | 'jetski'
  | 'patrol_boat'
  | 'airboat'
  | 'fishing_boat'
  | 'yacht'
  | 'firetruck'
  | 'military'
  | 'rescue'
  | 'hearse';

export function isWatercraftType(t: VehicleType): boolean {
  return (
    t === 'speedboat' ||
    t === 'jetski' ||
    t === 'patrol_boat' ||
    t === 'airboat' ||
    t === 'fishing_boat' ||
    t === 'yacht'
  );
}

export function isTwoWheelerType(t: VehicleType): boolean {
  return t === 'bike' || t === 'scooter' || t === 'sportbike';
}

export function hasCarDoors(t: VehicleType): boolean {
  return !isWatercraftType(t) && !isTwoWheelerType(t);
}

export interface VehicleCategory {
  id: 'cars' | 'bikes' | 'boats';
  label: string;
  types: VehicleType[];
}

export const VEHICLE_CATEGORIES: VehicleCategory[] = [
  {
    id: 'cars',
    label: 'Xe Hơi & Đặc Chủng',
    types: [
      'supercar',
      'suv',
      'jdm',
      'taxi',
      'ambulance',
      'convertible',
      'muscle',
      'truck',
      'police',
      'firetruck',
      'military',
      'rescue',
      'hearse',
      'bus',
    ],
  },
  {
    id: 'bikes',
    label: 'Xe Máy & Mô Tô',
    types: ['scooter', 'bike', 'sportbike'],
  },
  {
    id: 'boats',
    label: 'Tàu Thuyền Sông Sài Gòn',
    types: ['yacht', 'airboat', 'fishing_boat', 'speedboat', 'jetski', 'patrol_boat'],
  },
];

export type RadioStationId = 'off' | 'synthwave' | 'lofi' | 'latin';

export type WeaponId = 'unarmed' | 'pistol' | 'smg' | 'rifle';

export type MissionType = 'delivery' | 'takedown' | 'escape';

export type CharacterId = 'lucia' | 'jason';

export type CameraMode = 'chase' | 'far' | 'hood';

export type PedPersonality =
  | 'walker'
  | 'phone'
  | 'crosser'
  | 'gym'
  | 'jogger'
  | 'thief'
  | 'dancer'
  | 'selfie'
  | 'business'
  | 'chatter'
  | 'beach_chill'
  | 'street_vendor'
  | 'cafe_sitter'
  | 'swimmer';

export type PedTrait = 'friendly' | 'shy' | 'bold' | 'grumpy' | 'chill';

export const PED_TRAIT_LABELS: Record<PedTrait, string> = {
  friendly: 'Thân thiện',
  shy: 'Rụt rè',
  bold: 'Mạnh dạn',
  grumpy: 'Khó tính',
  chill: 'Thoải mái',
};

export const PED_PERSONALITY_LABELS: Record<PedPersonality, string> = {
  walker: 'Người đi bộ',
  phone: 'Nghe điện thoại',
  crosser: 'Người qua đường',
  gym: 'Người tập gym',
  jogger: 'Người chạy bộ',
  thief: 'Tên ăn trộm!',
  dancer: 'Nhảy đường phố',
  selfie: 'Chụp ảnh check-in',
  business: 'Doanh nhân',
  chatter: 'Đang tán gẫu',
  beach_chill: 'Khách dạo bờ sông',
  street_vendor: 'Người bán hàng rong',
  cafe_sitter: 'Khách uống cà phê',
  swimmer: 'Người đang bơi',
};

export interface VehicleSpec {
  type: VehicleType;
  name: string;
  maxSpeed: number;
  accel: number;
  brake: number;
  turnRate: number;
  driftGrip: number;
  width: number;
  length: number;
  height: number;
  defaultColor: number;
  secondaryColor?: number;
}

export const VEHICLE_SPECS: Record<VehicleType, VehicleSpec> = {
  supercar: {
    type: 'supercar',
    name: 'Cheetah GT',
    maxSpeed: 56,
    accel: 32,
    brake: 40,
    turnRate: 2.4,
    driftGrip: 0.9,
    width: 2.2,
    length: 4.9,
    height: 1.25,
    defaultColor: 0xff3b5c,
    secondaryColor: 0x161622,
  },
  bike: {
    type: 'bike',
    name: 'PCJ-600 Vice',
    maxSpeed: 60,
    accel: 38,
    brake: 44,
    turnRate: 3.1,
    driftGrip: 0.92,
    width: 1.0,
    length: 2.6,
    height: 1.18,
    defaultColor: 0xff6b2b,
    secondaryColor: 0x14161f,
  },
  convertible: {
    type: 'convertible',
    name: 'Ocean Cabrio',
    maxSpeed: 46,
    accel: 25,
    brake: 35,
    turnRate: 2.55,
    driftGrip: 0.88,
    width: 2.1,
    length: 4.7,
    height: 1.32,
    defaultColor: 0x19c2b8,
    secondaryColor: 0xf7e7ce,
  },
  muscle: {
    type: 'muscle',
    name: 'Sabre Turbo',
    maxSpeed: 50,
    accel: 29,
    brake: 33,
    turnRate: 2.2,
    driftGrip: 0.84,
    width: 2.2,
    length: 5.1,
    height: 1.38,
    defaultColor: 0x263869,
    secondaryColor: 0xf5f5f5,
  },
  truck: {
    type: 'truck',
    name: 'Sandking 4x4',
    maxSpeed: 41,
    accel: 22,
    brake: 31,
    turnRate: 1.98,
    driftGrip: 0.86,
    width: 2.4,
    length: 5.5,
    height: 1.95,
    defaultColor: 0xf5b324,
    secondaryColor: 0x22222c,
  },
  police: {
    type: 'police',
    name: 'CSGT Tuần Tra',
    maxSpeed: 51,
    accel: 29,
    brake: 37,
    turnRate: 2.42,
    driftGrip: 0.89,
    width: 2.2,
    length: 5.0,
    height: 1.48,
    defaultColor: 0xf4f6f9,
    secondaryColor: 0xd9a82b,
  },
  bus: {
    type: 'bus',
    name: 'Xe Buýt TP.HCM',
    maxSpeed: 34,
    accel: 16,
    brake: 26,
    turnRate: 1.58,
    driftGrip: 0.92,
    width: 2.65,
    length: 9.8,
    height: 3.1,
    defaultColor: 0x168a4b,
    secondaryColor: 0xf4f7fb,
  },
  speedboat: {
    type: 'speedboat',
    name: 'Cano Cao Tốc SG',
    maxSpeed: 54,
    accel: 30,
    brake: 22,
    turnRate: 1.95,
    driftGrip: 0.82,
    width: 2.8,
    length: 8.2,
    height: 1.85,
    defaultColor: 0xf4f7fb,
    secondaryColor: 0xff3f72,
  },
  jetski: {
    type: 'jetski',
    name: 'Seashark Vice',
    maxSpeed: 58,
    accel: 40,
    brake: 28,
    turnRate: 2.85,
    driftGrip: 0.86,
    width: 1.35,
    length: 3.3,
    height: 1.15,
    defaultColor: 0x18d8e8,
    secondaryColor: 0xff4f7a,
  },
  patrol_boat: {
    type: 'patrol_boat',
    name: 'Cảnh Sát Đường Thủy',
    maxSpeed: 50,
    accel: 26,
    brake: 24,
    turnRate: 1.85,
    driftGrip: 0.84,
    width: 2.9,
    length: 8.6,
    height: 2.4,
    defaultColor: 0x162038,
    secondaryColor: 0xeef3fa,
  },
  suv: {
    type: 'suv',
    name: 'Baller SG SUV',
    maxSpeed: 47,
    accel: 26,
    brake: 35,
    turnRate: 2.15,
    driftGrip: 0.88,
    width: 2.38,
    length: 5.35,
    height: 1.98,
    defaultColor: 0x181c26,
    secondaryColor: 0x3b4254,
  },
  jdm: {
    type: 'jdm',
    name: 'Elegy Drift R',
    maxSpeed: 55,
    accel: 34,
    brake: 42,
    turnRate: 2.65,
    driftGrip: 0.8,
    width: 2.12,
    length: 4.82,
    height: 1.32,
    defaultColor: 0x1e60e8,
    secondaryColor: 0x141720,
  },
  taxi: {
    type: 'taxi',
    name: 'Vina Taxi',
    maxSpeed: 44,
    accel: 24,
    brake: 34,
    turnRate: 2.35,
    driftGrip: 0.89,
    width: 2.08,
    length: 4.78,
    height: 1.48,
    defaultColor: 0xf4b91a,
    secondaryColor: 0x181c24,
  },
  ambulance: {
    type: 'ambulance',
    name: 'Cấp Cứu 115',
    maxSpeed: 43,
    accel: 22,
    brake: 32,
    turnRate: 1.92,
    driftGrip: 0.9,
    width: 2.42,
    length: 6.2,
    height: 2.62,
    defaultColor: 0xf6f8fb,
    secondaryColor: 0xd92638,
  },
  scooter: {
    type: 'scooter',
    name: 'SH-150 Sài Gòn',
    maxSpeed: 44,
    accel: 32,
    brake: 38,
    turnRate: 3.35,
    driftGrip: 0.94,
    width: 0.86,
    length: 2.18,
    height: 1.18,
    defaultColor: 0xf2f4f8,
    secondaryColor: 0x4b2f21,
  },
  sportbike: {
    type: 'sportbike',
    name: 'Bati RR 1000',
    maxSpeed: 66,
    accel: 42,
    brake: 48,
    turnRate: 3.25,
    driftGrip: 0.9,
    width: 0.98,
    length: 2.46,
    height: 1.16,
    defaultColor: 0xdc1e3a,
    secondaryColor: 0x151822,
  },
  airboat: {
    type: 'airboat',
    name: 'Airboat Nam Bộ',
    maxSpeed: 52,
    accel: 31,
    brake: 21,
    turnRate: 2.15,
    driftGrip: 0.78,
    width: 2.85,
    length: 6.6,
    height: 2.55,
    defaultColor: 0x4b6344,
    secondaryColor: 0x1f252e,
  },
  fishing_boat: {
    type: 'fishing_boat',
    name: 'Ghe Cào Sài Gòn',
    maxSpeed: 30,
    accel: 14,
    brake: 16,
    turnRate: 1.38,
    driftGrip: 0.88,
    width: 3.1,
    length: 9.2,
    height: 3.4,
    defaultColor: 0x265fa8,
    secondaryColor: 0x8f5932,
  },
  yacht: {
    type: 'yacht',
    name: 'Oasis Yacht 88',
    maxSpeed: 36,
    accel: 16,
    brake: 15,
    turnRate: 1.18,
    driftGrip: 0.86,
    width: 4.35,
    length: 14.2,
    height: 4.8,
    defaultColor: 0xf7f9fc,
    secondaryColor: 0x18253a,
  },
  firetruck: {
    type: 'firetruck',
    name: 'Xe Chữa Cháy 114',
    maxSpeed: 42,
    accel: 21,
    brake: 30,
    turnRate: 1.75,
    driftGrip: 0.9,
    width: 2.55,
    length: 7.4,
    height: 3.1,
    defaultColor: 0xdc1e26,
    secondaryColor: 0xf1f5f9,
  },
  military: {
    type: 'military',
    name: 'Xe Quân Sự',
    maxSpeed: 40,
    accel: 20,
    brake: 32,
    turnRate: 1.82,
    driftGrip: 0.92,
    width: 2.52,
    length: 6.4,
    height: 2.75,
    defaultColor: 0x4b5d3b,
    secondaryColor: 0x262e1f,
  },
  rescue: {
    type: 'rescue',
    name: 'Xe Cứu Nạn · Hộ Đê',
    maxSpeed: 41,
    accel: 22,
    brake: 32,
    turnRate: 1.88,
    driftGrip: 0.9,
    width: 2.48,
    length: 6.2,
    height: 2.55,
    defaultColor: 0xf97316,
    secondaryColor: 0xfef3c7,
  },
  hearse: {
    type: 'hearse',
    name: 'Xe Tang Nghi Lễ',
    maxSpeed: 30,
    accel: 14,
    brake: 28,
    turnRate: 1.92,
    driftGrip: 0.92,
    width: 2.22,
    length: 6.3,
    height: 2.02,
    defaultColor: 0x12141a,
    secondaryColor: 0xd4af37,
  },
};

export interface ShowroomEntry {
  type: VehicleType;
  price: number;
  tag: string;
  desc: string;
}

export const SHOWROOM_CATALOG: ShowroomEntry[] = [
  { type: 'scooter', price: 900, tag: 'Phố', desc: 'Tay ga linh hoạt lượn phố Sài Gòn' },
  { type: 'taxi', price: 1400, tag: 'Đô thị', desc: 'Sedan bền bỉ, dễ điều khiển' },
  { type: 'convertible', price: 2800, tag: 'Mui trần', desc: 'Dạo mát Phố đi bộ Nguyễn Huệ' },
  { type: 'muscle', price: 3600, tag: 'Cơ bắp', desc: 'V8 gầm rú, drift bén' },
  { type: 'suv', price: 4200, tag: 'SUV', desc: 'Rộng rãi, đầm chắc chống va chạm' },
  { type: 'truck', price: 4600, tag: 'Bán tải', desc: 'Gầm cao vượt địa hình' },
  { type: 'bike', price: 3200, tag: 'Mô-tô', desc: 'Dòng naked đi phượt cực đã' },
  { type: 'jdm', price: 5800, tag: 'Đua đêm', desc: 'Xe độ cánh gió chuyên đua phố' },
  { type: 'sportbike', price: 6500, tag: 'Phân khối lớn', desc: 'Tốc độ tối đa vượt trội' },
  { type: 'supercar', price: 9500, tag: 'Siêu xe', desc: 'Biểu tượng tốc độ Sài Gòn VI' },
  { type: 'speedboat', price: 7200, tag: 'Đường thủy', desc: 'Cano cao tốc rẽ sóng sông Sài Gòn' },
  { type: 'yacht', price: 14500, tag: 'Du thuyền', desc: 'Siêu du thuyền 2 tầng sang trọng' },
];

export interface BarDrinkItem {
  id: 'cocktail' | 'whiskey' | 'champagne';
  name: string;
  price: number;
  heal: number;
  focusGain: number;
  buzz: number;
  color: string;
  desc: string;
}

export const BAR_DRINKS: BarDrinkItem[] = [
  {
    id: 'cocktail',
    name: 'Cocktail Sài Gòn Đêm',
    price: 80,
    heal: 18,
    focusGain: 25,
    buzz: 0.25,
    color: '#ff4f9a',
    desc: 'Hương trái cây nhiệt đới, tỉnh táo nhẹ',
  },
  {
    id: 'whiskey',
    name: 'Whiskey Đá Lạnh',
    price: 160,
    heal: 30,
    focusGain: 45,
    buzz: 0.45,
    color: '#f59e0b',
    desc: 'Đậm vị nồng ấm, hồi nhanh tinh thần',
  },
  {
    id: 'champagne',
    name: 'Champagne VIP',
    price: 380,
    heal: 55,
    focusGain: 100,
    buzz: 0.65,
    color: '#fde047',
    desc: 'Chai VIP bàn trung tâm, hồi phục mạnh',
  },
];

export interface GameSaveData {
  version: number;
  savedAt: string;
  cash: number;
  character: CharacterId;
  playerX: number;
  playerY: number;
  playerZ: number;
  playerHeading: number;
  timeOfDay: TimeOfDay;
  gameDay?: number;
  gameMinute?: number;
  weather: WeatherMode;
  health: number;
  armor: number;
  stamina: number;
  focus: number;
  nitro: number;
  weapon: WeaponId;
  magAmmo: number;
  wantedStars: number;
  wantedScore: number;
  upgrades: VehicleUpgrades;
  ownedVehicles: VehicleType[];
  activeMission: ActiveMissionState | null;
  discoveredLandmarks: string[];
  savedStats: SavedStats;
}

export interface SaveSummary {
  savedAt: string;
  cash: number;
  character: CharacterId;
  timeOfDay: TimeOfDay;
  missionsCompleted: number;
  ownedCount: number;
}

export type NguyenHueEventKind = 'none' | 'dating' | 'concert' | 'holiday';

export interface NguyenHueEventHud {
  kind: NguyenHueEventKind;
  title: string;
  subtitle: string;
  phase: 'announcing' | 'active';
  interactLabel?: string;
  dist: number;
  canInteract: boolean;
}

export interface PhoneMessage {
  id: number;
  sender: string;
  text: string;
  time: string;
  tag?: 'event' | 'service' | 'city';
}

export interface VenueCinematicState {
  kind: 'wash' | 'tune';
  tunePart?: 'engine' | 'nitro' | 'armor' | 'paint';
  title: string;
  stepIndex: number;
  totalSteps: number;
  stepLabel: string;
  elapsed: number;
  duration: number;
}

export interface TestDriveHud {
  vehicleName: string;
  timeLeft: number;
  total: number;
}

export interface RadioStationInfo {
  id: RadioStationId;
  name: string;
  genre: string;
}

export const RADIO_STATIONS: RadioStationInfo[] = [
  { id: 'synthwave', name: 'Vice FM 98.4', genre: 'Synthwave Hoàng Hôn' },
  { id: 'lofi', name: 'Ocean Waves 102.1', genre: 'Tropical Lo-Fi' },
  { id: 'latin', name: 'Sol Caliente 94.7', genre: 'Latin Groove' },
  { id: 'off', name: 'Tắt Radio', genre: 'Im lặng' },
];

export interface WeaponInfo {
  id: WeaponId;
  name: string;
  damage: number;
  fireRate: number;
  range: number;
  spread: number;
  magSize: number;
  reloadTime: number;
  isMelee?: boolean;
}

export const WEAPONS: Record<WeaponId, WeaponInfo> = {
  unarmed: {
    id: 'unarmed',
    name: 'Tay Không (Đấm)',
    damage: 38,
    fireRate: 0.34,
    range: 3.1,
    spread: 0,
    magSize: 0,
    reloadTime: 0,
    isMelee: true,
  },
  pistol: {
    id: 'pistol',
    name: 'Lục Bạc 9mm',
    damage: 34,
    fireRate: 0.22,
    range: 56,
    spread: 0.015,
    magSize: 16,
    reloadTime: 1.0,
  },
  smg: {
    id: 'smg',
    name: 'Tiểu Liên SMG',
    damage: 22,
    fireRate: 0.09,
    range: 48,
    spread: 0.042,
    magSize: 32,
    reloadTime: 1.35,
  },
  rifle: {
    id: 'rifle',
    name: 'Súng Trường AR',
    damage: 44,
    fireRate: 0.14,
    range: 72,
    spread: 0.018,
    magSize: 30,
    reloadTime: 1.55,
  },
};

export interface CharacterInfo {
  id: CharacterId;
  name: string;
  perk: string;
  shirtColor: number;
  pantsColor: number;
  skinColor: number;
  hairColor: number;
}

export const CHARACTERS: Record<CharacterId, CharacterInfo> = {
  lucia: {
    id: 'lucia',
    name: 'Lucia',
    perk: 'Nhanh nhẹn · Hỏa lực SMG',
    shirtColor: 0xff4f7a,
    pantsColor: 0x1b2130,
    skinColor: 0xcf9670,
    hairColor: 0x261810,
  },
  jason: {
    id: 'jason',
    name: 'Jason',
    perk: 'Giáp dày · Lái xe chắc',
    shirtColor: 0x199fb5,
    pantsColor: 0x2b3446,
    skinColor: 0xe3b896,
    hairColor: 0x4d3420,
  },
};

export interface ActiveMissionState {
  type: MissionType;
  title: string;
  objective: string;
  timeLeft: number;
  progress: number;
  total: number;
  targetDist: number;
  reward: number;
}

export interface MissionBeaconInfo {
  type: MissionType;
  title: string;
  desc: string;
  reward: number;
  x: number;
  z: number;
  color: number;
}

export interface HudToast {
  id: number;
  title: string;
  subtitle?: string;
  tone: 'info' | 'cash' | 'warn' | 'mission';
}

export interface WantedTierInfo {
  stars: number;
  label: string;
  threshold: number;
  escapeSeconds: number;
  sightRange: number;
  maxVehicles: number;
  maxFootCops: number;
  useSwat: boolean;
  useChopper: boolean;
}

export const WANTED_TIERS: WantedTierInfo[] = [
  { stars: 0, label: '', threshold: 0, escapeSeconds: 0, sightRange: 0, maxVehicles: 0, maxFootCops: 0, useSwat: false, useChopper: false },
  { stars: 1, label: 'Cảnh Báo CSGT', threshold: 35, escapeSeconds: 10, sightRange: 52, maxVehicles: 1, maxFootCops: 2, useSwat: false, useChopper: false },
  { stars: 2, label: 'Truy Nã CSGT', threshold: 135, escapeSeconds: 16, sightRange: 64, maxVehicles: 2, maxFootCops: 3, useSwat: false, useChopper: false },
  { stars: 3, label: 'Chốt Chặn CSGT', threshold: 280, escapeSeconds: 24, sightRange: 78, maxVehicles: 3, maxFootCops: 4, useSwat: true, useChopper: false },
  { stars: 4, label: 'Cảnh Sát Cơ Động', threshold: 470, escapeSeconds: 34, sightRange: 92, maxVehicles: 4, maxFootCops: 5, useSwat: true, useChopper: true },
  { stars: 5, label: 'Phong Tỏa TP.HCM', threshold: 720, escapeSeconds: 46, sightRange: 108, maxVehicles: 5, maxFootCops: 7, useSwat: true, useChopper: true },
];

export interface VehicleUpgrades {
  engineLevel: number; // 0..3
  nitroLevel: number;  // 0..3
  armorLevel: number;  // 0..3
}

export interface SaigonLandmark {
  id: string;
  name: string;
  x: number;
  z: number;
  radius: number;
  reward: number;
  followers: number;
}

export const SAIGON_LANDMARKS: SaigonLandmark[] = [
  { id: 'nguyen_hue', name: 'Phố Đi Bộ Nguyễn Huệ', x: 35, z: -35, radius: 34, reward: 1500, followers: 320 },
  { id: 'ben_thanh', name: 'Chợ Bến Thành', x: 35, z: 35, radius: 32, reward: 1500, followers: 350 },
  { id: 'duc_ba', name: 'Nhà Thờ Đức Bà', x: -35, z: -35, radius: 32, reward: 1500, followers: 300 },
  { id: 'buu_dien', name: 'Bưu Điện Trung Tâm', x: -35, z: 35, radius: 30, reward: 1200, followers: 260 },
  { id: 'bitexco', name: 'Tháp Bitexco', x: 105, z: -35, radius: 30, reward: 1800, followers: 400 },
  { id: 'bach_dang', name: 'Bến Bạch Đằng', x: 157, z: 32, radius: 24, reward: 1200, followers: 280 },
  { id: 'landmark_81', name: 'Landmark 81 · Vinhomes', x: 342, z: 0, radius: 44, reward: 3000, followers: 650 },
];

export interface GaragePaintPreset {
  id: string;
  label: string;
  hex: number;
  swatch: string;
}

export const SAIGON_GARAGE_PAINTS: GaragePaintPreset[] = [
  { id: 'red', label: 'Đỏ Cờ', hex: 0xda251d, swatch: '#da251d' },
  { id: 'gold', label: 'Vàng Nắng', hex: 0xf4b91a, swatch: '#f4b91a' },
  { id: 'taxi', label: 'Xanh Taxi', hex: 0x159c52, swatch: '#159c52' },
  { id: 'matte', label: 'Đen Mờ', hex: 0x1f2430, swatch: '#1f2430' },
  { id: 'pearl', label: 'Trắng Ngọc', hex: 0xf4f6f9, swatch: '#f4f6f9' },
  { id: 'cyan', label: 'Xanh Ngọc', hex: 0x19c2b8, swatch: '#19c2b8' },
];

export interface SavedStats {
  bestCash: number;
  missionsCompleted: number;
  totalStunts: number;
  totalTakedowns: number;
  followers: number;
  robberiesCompleted: number;
  upgrades?: VehicleUpgrades;
  discoveredLandmarks?: string[];
}

export interface ViceTokEvent {
  id: number;
  handle: string;
  caption: string;
  likes: string;
}

export interface NearbyStoreHud {
  name: string;
  reward: number;
  ready: boolean;
  cooldown: number;
}

export interface StoreRobberyHud {
  name: string;
  progress: number;
  reward: number;
}

export interface LockedTargetHud {
  x: number;
  y: number;
  isEnemy: boolean;
  hpRatio: number;
  dist: number;
  label: string;
}

export interface FerryHudState {
  phase: 'unloading' | 'boarding' | 'closing' | 'crossing';
  currentDock: 'nhabe' | 'binhkhanh';
  targetDock: 'nhabe' | 'binhkhanh';
  onFerry: boolean;
  nearBooth: 'none' | 'nhabe' | 'binhkhanh';
  lane: 'none' | 'bike' | 'car';
  wrongLane: boolean;
  vehicleKind: 'foot' | 'bike' | 'car';
  ticketPaid: boolean;
  ticketPriceVnd: string;
  ticketPriceUsd: number;
  countdown: number;
  vehiclesAboard: number;
  capacity: number;
  crossingProgress: number; // 0..1
  crossingTimeLeft: number;
  ferryWaitNextSec: number;
  prompt: string | null;
}

export interface HudSnapshot {
  phase: GamePhase;
  timeOfDay: TimeOfDay;
  weather?: WeatherMode;
  character: CharacterId;
  cameraMode: CameraMode;
  health: number;
  armor: number;
  stamina: number;
  focus: number;
  focusActive: boolean;
  cash: number;
  followers: number;
  wantedStars: number;
  wantedTierLabel: string;
  wantedCooling: boolean;
  wantedCooldownProgress: number;
  inVehicle: boolean;
  inWatercraft: boolean;
  isSwimming: boolean;
  waterFlooded: boolean;
  vehicleName: string;
  vehicleHealth: number;
  speedKmh: number;
  nitro: number;
  isDrifting: boolean;
  slipstreaming?: boolean;
  airborneTime: number;
  comboPoints: number;
  comboMultiplier: number;
  comboTimer: number;
  canEnterVehicle: boolean;
  nearbyVehicleName: string;
  nearbyVehicleHasDriver: boolean;
  nearGarage: boolean;
  nearWashBay: boolean;
  nearShowroom: boolean;
  nearBar: boolean;
  barZone: 'none' | 'counter' | 'dance';
  washActive: boolean;
  vehicleDirt: number;
  activeEventLabel: string | null;
  nguyenHueEvent: NguyenHueEventHud | null;
  nearbyStore: NearbyStoreHud | null;
  activeRobbery: StoreRobberyHud | null;
  nearbyMission: MissionBeaconInfo | null;
  activeMission: ActiveMissionState | null;
  weapon: WeaponId;
  weaponWheelOpen: boolean;
  ammo: number;
  magAmmo: number;
  magSize: number;
  isReloading: boolean;
  isAiming: boolean;
  isPunching: boolean;
  isCrouching: boolean;
  headlightsOn: boolean;
  pointerLocked: boolean;
  hitmarkerActive: boolean;
  headshotActive?: boolean;
  killConfirmActive?: boolean;
  damageFlash?: number;
  crosshairTarget?: 'none' | 'enemy' | 'vehicle' | 'chopper' | 'object';
  chopperHud?: {
    hp: number;
    maxHp: number;
    leftGunnerAlive: boolean;
    rightGunnerAlive: boolean;
    sniperLocking: boolean;
  } | null;
  reticleBloom?: number;
  lockedTarget: LockedTargetHud | null;
  cashTruckDist: number | null;
  viceTok: ViceTokEvent | null;
  radioStation: RadioStationId;
  muted: boolean;
  toast: HudToast | null;
  savedStats: SavedStats;
  districtName: string;
  bustedProgress: number;
  garageOpen: boolean;
  washOpen: boolean;
  showroomOpen: boolean;
  barOpen: boolean;
  barDancing: boolean;
  barDrunkLevel: number;
  phoneOpen: boolean;
  phoneMessages: PhoneMessage[];
  cameraModeActive: boolean;
  flashlightOn: boolean;
  gameDay: number;
  gameMinute: number;
  gameTimeLabel: string;
  gamePeriodLabel: string;
  cinematic: VenueCinematicState | null;
  testDrive: TestDriveHud | null;
  ferry: FerryHudState | null;
  ownedVehicles: VehicleType[];
  hasSave: boolean;
  saveSummary: SaveSummary | null;
  upgrades: VehicleUpgrades;
  discoveredCount: number;
  totalLandmarks: number;
  nearbyNpcPrompt: {
    name: string;
    isThief: boolean;
    greetLabel: string;
    intimidateLabel: string;
  } | null;
}

export interface MinimapEntity {
  x: number;
  z: number;
  type:
    | 'civilian'
    | 'police'
    | 'ped'
    | 'target'
    | 'pickup_cash'
    | 'pickup_health'
    | 'pickup_armor'
    | 'beacon'
    | 'mission_target'
    | 'garage'
    | 'wash'
    | 'showroom'
    | 'bar'
    | 'store'
    | 'cash_truck'
    | 'partner'
    | 'thief'
    | 'boat'
    | 'roadblock'
    | 'priority'
    | 'racer'
    | 'biker'
    | 'nh_event'
    | 'ferry'
    | 'ferry_terminal'
    | 'monkey_island'
    | 'memorial'
    | 'beach_304';
  color?: string;
  heading?: number;
}

export interface MinimapFrame {
  playerX: number;
  playerZ: number;
  playerHeading: number;
  cameraYaw: number;
  wantedStars: number;
  entities: MinimapEntity[];
  worldHalfSize: number;
  beachX: number;
  roadCoords: number[];
  islandPos?: { x: number; z: number; radius: number };
  riverBounds?: { westX: number; eastX: number };
  bridgeZs?: number[];
  landmark81?: { x: number; z: number };
}

export interface TouchInputState {
  moveX: number;
  moveY: number;
  sprint: boolean;
  brake: boolean;
  action: boolean;
  fire: boolean;
  nitro: boolean;
}
