import * as THREE from 'three';
import {
  CharacterRig,
  createCharacterModel,
  createStreetLamp,
  createTrafficLight,
  createVietnamFlag,
  FlagHandle,
  TrafficLightRig,
} from './models';

export const Q7_START_Z = 195;
export const Q7_SIGN_Z = 208;
export const Q7_END_Z = 290;
export const HTP_WIDTH = 18;
export const Q7_CROSS_ZS = [245] as const;

export const FERRY_NORTH_START_Z = 290;
export const FERRY_NHABE_BOOTH_Z = 306; // 98m from Q7 entry sign (easy test!)
export const RIVER_SR_NORTH_Z = 356; // Sông Soài Rạp north edge (Nhà Bè)
export const RIVER_SR_SOUTH_Z = 476; // Sông Soài Rạp south edge (Bình Khánh)
export const FERRY_BK_BOOTH_Z = 526;
export const FERRY_SOUTH_END_Z = 542;

export const FERRY_DECK_WIDTH = 23;
export const FERRY_DECK_LENGTH = 38;
export const FERRY_DECK_Y = 0.68;
export const FERRY_MID_GALLERY_Y = FERRY_DECK_Y + 2.35; // 3.03
export const FERRY_UPPER_DECK_Y = FERRY_DECK_Y + 5.23; // 5.91
export const FERRY_Z_NHABE = RIVER_SR_NORTH_Z + FERRY_DECK_LENGTH / 2; // 375
export const FERRY_Z_BINHKHANH = RIVER_SR_SOUTH_Z - FERRY_DECK_LENGTH / 2; // 457
export const FERRY_CAPACITY = 6;

export const FERRY_NHABE_WAIT_MIN_Z = FERRY_NHABE_BOOTH_Z + 6; // 312
export const FERRY_NHABE_WAIT_MAX_Z = RIVER_SR_NORTH_Z - 8; // 348
export const FERRY_BK_WAIT_MIN_Z = RIVER_SR_SOUTH_Z + 6; // 482
export const FERRY_BK_WAIT_MAX_Z = FERRY_BK_BOOTH_Z - 8; // 518
export const FERRY_EXIT_NHABE_Z = 266;
export const FERRY_EXIT_BK_Z = 568;

export const LANE_BIKE_X = -9.5;
export const LANE_CAR_X = 9.5;

export const CAN_GIO_START_Z = 542;
export const CAN_GIO_END_Z = 945;
export const RUNG_SAC_WIDTH = 16;

export const MONKEY_ISLAND_POS = { x: -94, z: 655, radius: 34 };
export const MEMORIAL_POS = { x: 92, z: 745, radius: 34 };
export const BEACH_304_PLAZA_Z = 866;
export const BEACH_304_SEAWALL_Z = 882;
export const BEACH_304_POS = { x: 0, z: 894, radius: 60 };
export const BEACH_304_WATER_Z = 928;
export const BEACH_304_SEA_Z = 940;

export interface FerryTerminalRefs {
  id: 'nhabe' | 'binhkhanh';
  bankZ: number; // waterfront edge
  boothZ: number;
  waitingMinZ: number;
  waitingMaxZ: number;
  triggerMinZ: number;
  triggerMaxZ: number;
  bikeBarrierPivot: THREE.Group;
  carBarrierPivot: THREE.Group;
  shoreGateLeft: THREE.Group;
  shoreGateRight: THREE.Group;
  bikeGateAngle: number;
  carGateAngle: number;
  shoreGateOpen: number; // 0 = closed, 1 = open
  bikeTicketPaid: boolean;
  carTicketPaid: boolean;
  bikeBarrierTimer: number;
  carBarrierTimer: number;
  warnCooldown: number;
}

export interface FerryPassengerRef {
  rig: CharacterRig;
  mode: 'walk' | 'stand' | 'sit';
  baseX: number;
  baseY: number;
  baseZ: number;
  minZ: number;
  maxZ: number;
  dir: 1 | -1;
  speed: number;
  phase: number;
  baseHeading: number;
}

export interface FerryVesselRefs {
  group: THREE.Group;
  northFlapPivot: THREE.Group;
  southFlapPivot: THREE.Group;
  northBowGate: THREE.Group;
  southBowGate: THREE.Group;
  wakeMesh: THREE.Mesh;
  wakeMat: THREE.MeshBasicMaterial;
  exhaustPosLocal: THREE.Vector3;
  z: number;
  northFlapAngle: number; // 0 = flat down, 1 = lifted up
  southFlapAngle: number;
  bowGateOpen: number; // 0 = closed (down across mouth), 1 = open (raised)
  passengers: FerryPassengerRef[];
}

export interface MooredFerryRef {
  group: THREE.Group;
  baseY: number;
  phase: number;
}

export interface RiverVesselRef {
  group: THREE.Group;
  wakeMesh?: THREE.Mesh;
  wakeMat?: THREE.MeshBasicMaterial;
  kind: 'ferry' | 'boat' | 'canoe';
  z: number;
  minX: number;
  maxX: number;
  dir: 1 | -1;
  speed: number;
  phase: number;
  bobAmp: number;
  rollAmp: number;
}

export interface MonkeyNpc {
  group: THREE.Group;
  body: THREE.Group;
  limbs: THREE.Mesh[];
  tail: THREE.Mesh;
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
  heading: number;
  state: 'idle' | 'hop' | 'wander' | 'flee';
  stateTimer: number;
  phase: number;
  speed: number;
}

export interface ExpansionTrafficLight {
  x: number;
  z: number;
  phaseOffset: number;
  nsLights: TrafficLightRig[];
  ewLights: TrafficLightRig[];
}

export interface BuiltExpansion {
  group: THREE.Group;
  colliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number; height: number; isProp?: boolean }>;
  propColliders: Array<{ x: number; z: number; radius: number; height: number }>;
  trafficLights: ExpansionTrafficLight[];
  flags: FlagHandle[];
  lampBulbMats: THREE.MeshStandardMaterial[];
  terminals: {
    nhabe: FerryTerminalRefs;
    binhkhanh: FerryTerminalRefs;
  };
  ferry: FerryVesselRefs;
  mooredFerries: MooredFerryRef[];
  riverVessels: RiverVesselRef[];
  monkeys: MonkeyNpc[];
  grillSmokeSpots: Array<{ x: number; y: number; z: number }>;
  containerYardSpots: Array<{ x: number; z: number }>;
  seaFoam304: THREE.Mesh;
}

function makeSignTexture(
  bg: string,
  border: string,
  title: string,
  subtitle?: string,
  textColor = '#ffffff'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = subtitle ? 160 : 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 42px system-ui, -apple-system, sans-serif';
  ctx.fillText(title, canvas.width / 2, subtitle ? 58 : canvas.height / 2);
  if (subtitle) {
    ctx.font = '600 28px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#fef08a';
    ctx.fillText(subtitle, canvas.width / 2, 112);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeRoadMarkTexture(widthPx: number, heightPx: number, label: string, sub: string, color = '#facc15'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = widthPx;
  c.height = heightPx;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, widthPx, heightPx);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.fillText(label, widthPx / 2, heightPx * 0.4);
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(sub, widthPx / 2, heightPx * 0.72);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeLedQrTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0c1220';
  ctx.fillRect(0, 0, 512, 256);
  // Subtle LED matrix grid
  ctx.fillStyle = '#192338';
  for (let y = 4; y < 256; y += 8) {
    for (let x = 4; x < 512; x += 8) {
      ctx.fillRect(x, y, 4, 4);
    }
  }
  ctx.strokeStyle = '#059669';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 246);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillStyle = '#ff3b3b';
  ctx.shadowColor = '#ff2222';
  ctx.shadowBlur = 10;
  ctx.fillText('BẾN PHÀ CÓ ÁP DỤNG', 256, 54);
  ctx.fillText('CHUYỂN KHOẢN TIỀN', 256, 102);
  ctx.fillText('MUA VÉ BẰNG', 256, 150);
  ctx.fillText('QUÉT MÃ QR', 256, 198);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makePriceBoardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 200;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#047857';
  ctx.fillRect(0, 0, 640, 200);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 628, 188);
  // QR mini icons on left side
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(24, 34, 62, 134);
  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(32, 44, 46, 30);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(32, 84, 46, 30);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(32, 124, 46, 34);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('GIÁ VÉ ÁP DỤNG · BẾN PHÀ BÌNH KHÁNH', 360, 38);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 27px system-ui, sans-serif';
  ctx.fillText('- Người đi bộ, Xe đạp', 108, 86);
  ctx.fillText('- Xe máy', 108, 124);
  ctx.fillText('- Xe máy + người ngồi sau', 108, 162);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fef9c3';
  ctx.fillText(':  3.000đ', 610, 86);
  ctx.fillText(':  8.000đ', 610, 124);
  ctx.fillText(': 11.000đ', 610, 162);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeCarLaneSignTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 300;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0369a1';
  ctx.fillRect(0, 0, 256, 300);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 240, 284);
  // Up arrow
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(128, 36);
  ctx.lineTo(164, 88);
  ctx.lineTo(142, 88);
  ctx.lineTo(142, 134);
  ctx.lineTo(114, 134);
  ctx.lineTo(114, 88);
  ctx.lineTo(92, 88);
  ctx.closePath();
  ctx.fill();
  // Car silhouette
  ctx.fillRect(48, 198, 160, 44);
  ctx.beginPath();
  ctx.moveTo(74, 198);
  ctx.lineTo(98, 158);
  ctx.lineTo(158, 158);
  ctx.lineTo(182, 198);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0369a1';
  ctx.beginPath();
  ctx.arc(86, 242, 18, 0, Math.PI * 2);
  ctx.arc(170, 242, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Ô TÔ · 25.000đ', 128, 276);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeSlowSignTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);
  ctx.beginPath();
  ctx.moveTo(128, 18);
  ctx.lineTo(240, 224);
  ctx.lineTo(16, 224);
  ctx.closePath();
  ctx.fillStyle = '#dc2626';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(128, 56);
  ctx.lineTo(206, 204);
  ctx.lineTo(50, 204);
  ctx.closePath();
  ctx.fillStyle = '#facc15';
  ctx.fill();
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ĐI', 128, 146);
  ctx.fillText('CHẬM', 128, 184);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeFerrySideTexture(
  variant: 'binhkhanhB' | 'classicGreen' | 'emeraldRed'
): THREE.CanvasTexture {
  // Clean solid painted center banner strip (no fake painted windows — real window bays sit above & below!)
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const isClassic = variant === 'classicGreen';
  const isEmerald = variant === 'emeraldRed';

  // Background stripe
  ctx.fillStyle = isClassic ? '#047857' : '#b91c1c';
  ctx.fillRect(0, 0, 1024, 128);

  // Thin white border trims top & bottom
  ctx.fillStyle = isEmerald ? '#f8fafc' : '#e2e8f0';
  ctx.fillRect(0, 0, 1024, 8);
  ctx.fillRect(0, 120, 1024, 8);

  // Emerald diagonal end accents on Bình Khánh B
  if (variant === 'binhkhanhB') {
    ctx.fillStyle = '#0f8a54';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(74, 0);
    ctx.lineTo(48, 128);
    ctx.lineTo(0, 128);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(950, 0);
    ctx.lineTo(1024, 0);
    ctx.lineTo(1024, 128);
    ctx.lineTo(976, 128);
    ctx.closePath();
    ctx.fill();
  }

  // Company banner text
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isClassic ? '#ffffff' : '#fde047';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('CÔNG TY TNHH MỘT THÀNH VIÊN DỊCH VỤ CÔNG ÍCH THANH NIÊN XUNG PHONG', 512, 42);
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(
    variant === 'binhkhanhB'
      ? 'PHÀ BÌNH KHÁNH B  ·  SG.5853'
      : isClassic
      ? 'XÍ NGHIỆP PHÀ BÌNH KHÁNH  ·  TP.HCM'
      : 'PHÀ BÌNH KHÁNH C',
    512,
    88
  );

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makePortalBoardTexture(lines: string[]): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#047857';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 244, 180);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('HƯỚNG DẪN LÊN PHÀ', 18, 34);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 17px system-ui, sans-serif';
  lines.forEach((ln, i) => ctx.fillText(ln, 18, 70 + i * 26));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeWheelhouseIdTexture(id: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(id, 128, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeCanGioArchTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 220;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#065f46';
  ctx.fillRect(0, 0, 1024, 220);
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 1008, 204);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 88px system-ui, sans-serif';
  ctx.fillStyle = '#fde047';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 8;
  ctx.fillText('HUYỆN CẦN GIỜ', 512, 96);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillStyle = '#fef08a';
  ctx.fillText('KÍNH CHÀO QUÝ KHÁCH', 512, 168);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeInteriorGalleryTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, 0, 512, 192);
  // Bright glowing sky-lit square porthole windows on lower & upper gallery
  for (let i = 0; i < 6; i++) {
    const wx = 26 + i * 82;
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(wx, 24, 48, 42);
    ctx.fillRect(wx, 104, 48, 44);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 4;
    ctx.strokeRect(wx, 24, 48, 42);
    ctx.strokeRect(wx, 104, 48, 44);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSeatedClerk(shirtColor: number): THREE.Group {
  const g = new THREE.Group();
  const shirt = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.75 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xe6b995, roughness: 0.7 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.85 });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.26), shirt);
  torso.position.y = 0.92;
  g.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), skin);
  head.position.y = 1.32;
  g.add(head);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.3), hair);
  cap.position.set(0, 1.42, 0.02);
  g.add(cap);
  return g;
}

function createCompositeMonkey(seedOffset: number): {
  group: THREE.Group;
  body: THREE.Group;
  limbs: THREE.Mesh[];
  tail: THREE.Mesh;
} {
  const group = new THREE.Group();
  const body = new THREE.Group();
  const furHex = seedOffset % 3 === 0 ? 0x6b4f35 : seedOffset % 3 === 1 ? 0x7c5c3e : 0x5b432d;
  const furMat = new THREE.MeshStandardMaterial({ color: furHex, roughness: 0.92 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xb69370, roughness: 0.9 });
  const faceMat = new THREE.MeshStandardMaterial({ color: 0xd4a984, roughness: 0.82 });

  // Torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.24, 6, 8), furMat);
  torso.rotation.x = Math.PI * 0.35;
  torso.position.set(0, 0.34, 0);
  body.add(torso);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), bellyMat);
  belly.scale.set(0.95, 0.9, 1.2);
  belly.position.set(0, 0.31, 0.05);
  body.add(belly);

  // Head + ears + snout
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 9, 7), furMat);
  head.position.set(0, 0.56, 0.14);
  body.add(head);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), faceMat);
  snout.scale.set(0.95, 0.78, 1.0);
  snout.position.set(0, 0.53, 0.24);
  body.add(snout);
  const earL = new THREE.Mesh(new THREE.SphereGeometry(0.048, 6, 5), faceMat);
  earL.position.set(-0.14, 0.58, 0.11);
  body.add(earL);
  const earR = earL.clone();
  earR.position.x = 0.14;
  body.add(earR);

  // Limbs
  const limbGeo = new THREE.CapsuleGeometry(0.042, 0.2, 4, 6);
  const limbs: THREE.Mesh[] = [];
  const limbOffsets: Array<[number, number, number]> = [
    [-0.12, 0.16, 0.14],
    [0.12, 0.16, 0.14],
    [-0.12, 0.16, -0.14],
    [0.12, 0.16, -0.14],
  ];
  for (const [lx, ly, lz] of limbOffsets) {
    const limb = new THREE.Mesh(limbGeo, furMat);
    limb.position.set(lx, ly, lz);
    body.add(limb);
    limbs.push(limb);
  }

  // Curled tail
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.34, -0.22),
    new THREE.Vector3(0, 0.44, -0.42),
    new THREE.Vector3(0, 0.62, -0.46),
    new THREE.Vector3(0, 0.68, -0.34),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 8, 0.025, 5, false), furMat);
  body.add(tail);

  group.add(body);
  return { group, body, limbs, tail };
}

export function buildWorldExpansion(
  roadTex: THREE.CanvasTexture,
  vietnamFlagTex: THREE.Texture,
  contactShadowTex: THREE.Texture
): BuiltExpansion {
  const group = new THREE.Group();
  const colliders: BuiltExpansion['colliders'] = [];
  const propColliders: BuiltExpansion['propColliders'] = [];
  const trafficLights: ExpansionTrafficLight[] = [];
  const flags: FlagHandle[] = [];
  const lampBulbMats: THREE.MeshStandardMaterial[] = [];
  const grillSmokeSpots: Array<{ x: number; y: number; z: number }> = [];
  const containerYardSpots: Array<{ x: number; z: number }> = [];

  const addBox = (cx: number, cz: number, w: number, d: number, height: number, isProp = false) => {
    colliders.push({
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      height,
      isProp,
    });
  };
  const addPole = (x: number, z: number, radius: number, height = 6) => {
    propColliders.push({ x, z, radius, height });
  };

  const stdMatCache = new Map<string, THREE.MeshStandardMaterial>();
  const stdMat = (color: number, roughness = 0.85, metalness = 0): THREE.MeshStandardMaterial => {
    const key = `${color}_${roughness}_${metalness}`;
    let m = stdMatCache.get(key);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
      stdMatCache.set(key, m);
    }
    return m;
  };
  const basicMatCache = new Map<number, THREE.MeshBasicMaterial>();
  const basicMat = (color: number): THREE.MeshBasicMaterial => {
    let m = basicMatCache.get(color);
    if (!m) {
      m = new THREE.MeshBasicMaterial({ color });
      basicMatCache.set(color, m);
    }
    return m;
  };

  let seed = 7072026;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const asphaltMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    color: 0x2f343c,
    roughness: 0.9,
    metalness: 0.05,
  });
  const solidRoadMat = new THREE.MeshStandardMaterial({
    color: 0x2b3038,
    roughness: 0.92,
    metalness: 0.04,
  });
  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: 0xb7b3ab,
    roughness: 0.88,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x8f949c,
    roughness: 0.86,
  });
  const yellowLineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const whiteLineMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });

  const addLamp = (x: number, z: number, yaw = 0) => {
    const l = createStreetLamp(0xffe09c);
    l.group.position.set(x, 0.14, z);
    l.group.rotation.y = yaw;
    group.add(l.group);
    lampBulbMats.push(l.bulbMat);
    addPole(x, z, 0.28, 7.2);
  };

  // =========================================================================
  // ZONE 1: QUẬN 7 – NHÀ BÈ (Đường Huỳnh Tấn Phát)
  // =========================================================================
  const q7Depth = Q7_END_Z - Q7_START_Z;
  const q7CenterZ = (Q7_START_Z + Q7_END_Z) / 2;
  const q7Ground = new THREE.Mesh(
    new THREE.BoxGeometry(260, 1.4, q7Depth),
    stdMat(0x4f5a47, 0.95)
  );
  q7Ground.position.set(0, -0.66, q7CenterZ);
  q7Ground.receiveShadow = false;
  group.add(q7Ground);

  // Huỳnh Tấn Phát 2-way avenue (connects seamlessly to District 1 x = 0 at z = 195)
  const htpRoad = new THREE.Mesh(new THREE.BoxGeometry(HTP_WIDTH, 0.12, q7Depth + 4), asphaltMat);
  htpRoad.position.set(0, 0.0, q7CenterZ);
  htpRoad.receiveShadow = true;
  group.add(htpRoad);

  // Double yellow median line on Huỳnh Tấn Phát
  for (const dx of [-0.26, 0.26]) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.18, q7Depth - 2), yellowLineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(dx, 0.075, q7CenterZ);
    group.add(line);
  }
  // Lane dashes (2 lanes each way)
  for (let z = Q7_START_Z + 6; z < Q7_END_Z - 6; z += 11) {
    if (Q7_CROSS_ZS.some((cz) => Math.abs(z - cz) < 12)) continue;
    for (const dx of [-4.6, 4.6]) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 4.5), whiteLineMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(dx, 0.074, z);
      group.add(dash);
    }
  }

  // Sidewalks flanking Huỳnh Tấn Phát
  for (const side of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.18, q7Depth), sidewalkMat);
    sw.position.set(side * (HTP_WIDTH / 2 + 2.75), 0.05, q7CenterZ);
    sw.receiveShadow = true;
    group.add(sw);
    for (let z = Q7_START_Z + 18; z < Q7_END_Z - 12; z += 36) {
      if (Q7_CROSS_ZS.some((cz) => Math.abs(z - cz) < 11)) continue;
      addLamp(side * (HTP_WIDTH / 2 + 1.2), z, side < 0 ? 0 : Math.PI);
    }
  }

  // Cross roads + working Traffic Lights at Nguyễn Thị Thập (260) & Nguyễn Bình (350)
  for (let ci = 0; ci < Q7_CROSS_ZS.length; ci++) {
    const cz = Q7_CROSS_ZS[ci];
    const crossRoad = new THREE.Mesh(new THREE.BoxGeometry(244, 0.12, 14), solidRoadMat);
    crossRoad.position.set(0, 0.0, cz);
    crossRoad.receiveShadow = true;
    group.add(crossRoad);

    // Crosswalks on all 4 sides
    for (const dir of [-1, 1]) {
      for (let s = -7; s <= 7; s += 2) {
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.8), whiteLineMat);
        stripe.rotation.x = -Math.PI / 2;
        stripe.position.set(s, 0.08, cz + dir * 9.5);
        group.add(stripe);
      }
    }

    const nsLights: TrafficLightRig[] = [];
    const ewLights: TrafficLightRig[] = [];
    const corners: Array<[number, number, number, 'ns' | 'ew']> = [
      [-11.2, cz - 9.2, 0, 'ns'],
      [11.2, cz + 9.2, Math.PI, 'ns'],
      [11.2, cz - 9.2, -Math.PI / 2, 'ew'],
      [-11.2, cz + 9.2, Math.PI / 2, 'ew'],
    ];
    for (const [lx, lz, rot, kind] of corners) {
      const rig = createTrafficLight();
      rig.group.position.set(lx, 0.14, lz);
      rig.group.rotation.y = rot;
      group.add(rig.group);
      addPole(lx, lz, 0.3, 6.2);
      if (kind === 'ns') nsLights.push(rig);
      else ewLights.push(rig);
    }
    trafficLights.push({
      x: 0,
      z: cz,
      phaseOffset: ci * 5.2,
      nsLights,
      ewLights,
    });
  }

  // Huỳnh Tấn Phát District Banner / Sign at entry
  const htpSignTex = makeSignTexture('#0f766e', '#fef08a', 'HUỲNH TẤN PHÁT · Q7', 'HƯỚNG ĐI PHÀ BÌNH KHÁNH ↓');
  const htpGantry = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.38 });
  const gpL = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 8.2, 8), poleMat);
  gpL.position.set(-10.5, 4.1, Q7_SIGN_Z);
  const gpR = gpL.clone();
  gpR.position.x = 10.5;
  const gBeam = new THREE.Mesh(new THREE.BoxGeometry(22, 0.55, 0.55), poleMat);
  gBeam.position.set(0, 7.6, Q7_SIGN_Z);
  const gBoard = new THREE.Mesh(
    new THREE.BoxGeometry(11.5, 2.5, 0.35),
    new THREE.MeshStandardMaterial({ map: htpSignTex, roughness: 0.45 })
  );
  gBoard.position.set(0, 7.4, Q7_SIGN_Z);
  htpGantry.add(gpL, gpR, gBeam, gBoard);
  group.add(htpGantry);
  addPole(-10.5, Q7_SIGN_Z, 0.4, 8.2);
  addPole(10.5, Q7_SIGN_Z, 0.4, 8.2);

  // Vietnamese Townhouses / Shophouses along both sides of Huỳnh Tấn Phát
  const housePalette = [0xf2e8d5, 0xe3efe8, 0xf6dfc8, 0xdbe8f4, 0xf4e3b2, 0xe9e1da, 0xd7ece2];
  const awningPalette = [0xdc2626, 0x0284c7, 0x16a34a, 0xea580c, 0x1d4ed8, 0x0f766e];
  const houseWinMat = new THREE.MeshStandardMaterial({
    color: 0x1f2937,
    roughness: 0.25,
    metalness: 0.6,
    emissive: 0x2b3a4a,
    emissiveIntensity: 0.35,
  });
  const roofMetalMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55, metalness: 0.5 });

  const placeTownhouseRow = (side: -1 | 1, zStart: number, zEnd: number) => {
    let z = zStart;
    while (z < zEnd - 8) {
      const w = 6.2 + rand() * 2.2;
      const depth = 12 + rand() * 5;
      const floors = 2 + Math.floor(rand() * 3);
      const h = floors * 3.4 + 0.6;
      const cx = side * (HTP_WIDTH / 2 + 6 + depth / 2);
      const cz = z + w / 2;

      const house = new THREE.Group();
      house.position.set(cx, 0.14, cz);
      const bodyMat = stdMat(housePalette[Math.floor(rand() * housePalette.length)], 0.85);
      const body = new THREE.Mesh(new THREE.BoxGeometry(depth, h, w - 0.18), bodyMat);
      body.position.y = h / 2;
      body.castShadow = false;
      body.receiveShadow = false;
      house.add(body);

      // Corrugated metal sloped roof cap
      const roof = new THREE.Mesh(new THREE.BoxGeometry(depth + 0.6, 0.45, w), roofMetalMat);
      roof.position.y = h + 0.2;
      house.add(roof);

      // Street-facing awning + shutter door + balcony ledge
      const faceDir = -side;
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 0.14, w - 0.5),
        stdMat(awningPalette[Math.floor(rand() * awningPalette.length)], 0.65)
      );
      awning.position.set(faceDir * (depth / 2 + 1.0), 3.1, 0);
      awning.rotation.z = faceDir * -0.22;
      house.add(awning);

      // Ground shopfront door
      const shopDoor = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 2.7, w * 0.62),
        stdMat(0x334155, 0.45, 0.4)
      );
      shopDoor.position.set(faceDir * (depth / 2 + 0.06), 1.35, 0);
      house.add(shopDoor);

      // Upper floor windows
      for (let f = 1; f < floors; f++) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.4, w * 0.45), houseWinMat);
        win.position.set(faceDir * (depth / 2 + 0.05), f * 3.4 + 1.5, 0);
        house.add(win);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.14, w * 0.72), concreteMat);
        rail.position.set(faceDir * (depth / 2 + 0.4), f * 3.4 + 0.2, 0);
        house.add(rail);
      }

      group.add(house);
      addBox(cx, cz, depth, w, h);
      z += w + 0.2;
    }
  };

  placeTownhouseRow(-1, 204, 234);
  placeTownhouseRow(1, 204, 234);
  placeTownhouseRow(-1, 256, 282);
  placeTownhouseRow(1, 256, 282);

  // Port Logistics / Container Yard on West Q7 (matches Huỳnh Tấn Phát / Cát Lái vibes)
  const yardSlab = new THREE.Mesh(
    new THREE.BoxGeometry(58, 0.16, 32),
    new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.94 })
  );
  yardSlab.position.set(-80, 0.02, 218);
  group.add(yardSlab);
  const contColors = [0xb91c1c, 0x1d4ed8, 0x0f766e, 0xd97706, 0x334155];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const stack = 1 + ((row + col) % 2);
      const cx = -96 + col * 14;
      const cz = 211 + row * 12;
      for (let s = 0; s < stack; s++) {
        const cont = new THREE.Mesh(
          new THREE.BoxGeometry(12.2, 2.6, 2.8),
          stdMat(contColors[(row * 3 + col + s) % contColors.length], 0.62, 0.35)
        );
        cont.position.set(cx, 1.3 + s * 2.65, cz);
        group.add(cont);
      }
      addBox(cx, cz, 12.2, 2.8, stack * 2.65);
      containerYardSpots.push({ x: cx, z: cz + 4 });
    }
  }
  // Background warehouse blocks behind townhouses
  for (const side of [-1, 1]) {
    for (const wz of [218, 270]) {
      const wx = side * (side < 0 && wz === 218 ? 116 : 64);
      const wh = 9 + (wz % 4);
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(26, wh, 24),
        stdMat(0x64748b, 0.78, 0.15)
      );
      mesh.position.set(wx, wh / 2, wz);
      group.add(mesh);
      addBox(wx, wz, 26, 24, wh);
    }
  }

  // =========================================================================
  // ZONE 2: BẾN PHÀ BÌNH KHÁNH (Nhà Bè <-> Bình Khánh, Sông Soài Rạp)
  // =========================================================================
  // Shared textures & materials for the ferry complex (zero extra shader churn!)
  const ledQrTex = makeLedQrTexture();
  const priceBoardTex = makePriceBoardTexture();
  const carLaneSignTex = makeCarLaneSignTexture();
  const slowSignTex = makeSlowSignTexture();
  const ferryMainSideTex = makeFerrySideTexture('binhkhanhB');
  const ferryClassicSideTex = makeFerrySideTexture('classicGreen');
  const ferryEmeraldSideTex = makeFerrySideTexture('emeraldRed');
  const interiorGalleryTex = makeInteriorGalleryTexture();
  const portalGuideLeftTex = makePortalBoardTexture([
    '1. Dừng xe tắt máy khi lên phà',
    '2. Xếp hàng đúng làn Xe máy / Ô tô',
    '3. Giữ trật tự, tuân thủ nhân viên',
    '4. Không hút thuốc trên boong xe',
  ]);
  const portalGuideRightTex = makePortalBoardTexture([
    'HÀNH TRÌNH: NHÀ BÈ ↔ BÌNH KHÁNH',
    'Mặc áo phao khi có sự cố',
    'Đi chậm qua cầu dẫn giàn thép',
    'Hotline: 1900 1080 · Cảng vụ ĐT',
  ]);
  const wheelhouseIdTex = makeWheelhouseIdTexture('SG.5853');
  const canGioArchTex = makeCanGioArchTexture();

  const emeraldMat = stdMat(0x059669, 0.48, 0.25);
  const emeraldDarkMat = stdMat(0x047857, 0.56, 0.22);
  const whitePaintMat = stdMat(0xf1f5f9, 0.46, 0.12);
  const crimsonMat = stdMat(0xb91c1c, 0.48, 0.18);
  const steelDarkMat = stdMat(0x334155, 0.62, 0.55);
  const steelDeckMat = stdMat(0x3d444d, 0.86, 0.32);
  const steelLightMat = stdMat(0x64748b, 0.45, 0.68);
  const tireMat = stdMat(0x18181b, 0.92, 0.06);
  const liferaftMat = stdMat(0xea580c, 0.52, 0.08);
  const glassTintMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.14,
    metalness: 0.78,
  });
  const sharedTireGeo = new THREE.TorusGeometry(0.46, 0.15, 6, 12);
  const sharedBuoyGeo = new THREE.TorusGeometry(0.42, 0.11, 6, 12);
  const sharedBuoyMat = stdMat(0xef4444, 0.45);
  const yellowAccentMat = stdMat(0xeab308, 0.42, 0.25);
  const chainWhiteMat = basicMat(0xe5e7eb);

  // Reusable green-and-white steel truss bridge side frame builder (matches aerial & dock photos)
  const buildTrussSide = (length: number, height: number): THREE.Group => {
    const truss = new THREE.Group();
    const bays = Math.max(3, Math.round(length / 3.4));
    const bayLen = length / bays;
    const chordTop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, length), whitePaintMat);
    chordTop.position.set(0, height, 0);
    const chordBot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, length), emeraldDarkMat);
    chordBot.position.set(0, 0.14, 0);
    truss.add(chordTop, chordBot);

    const postGeo = new THREE.BoxGeometry(0.22, height, 0.22);
    const diagLen = Math.hypot(bayLen, height);
    const diagAngle = Math.atan2(bayLen, height);
    const diagGeo = new THREE.BoxGeometry(0.14, diagLen, 0.14);

    for (let i = 0; i <= bays; i++) {
      const z = -length / 2 + i * bayLen;
      const post = new THREE.Mesh(postGeo, i % 2 === 0 ? emeraldDarkMat : whitePaintMat);
      post.position.set(0, height / 2, z);
      truss.add(post);
      if (i < bays) {
        const bz = z + bayLen / 2;
        const d1 = new THREE.Mesh(diagGeo, emeraldMat);
        d1.position.set(0, height / 2, bz);
        d1.rotation.x = diagAngle;
        const d2 = new THREE.Mesh(diagGeo, whitePaintMat);
        d2.position.set(0, height / 2, bz);
        d2.rotation.x = -diagAngle;
        truss.add(d1, d2);
      }
    }
    return truss;
  };

  // Reusable octagonal pontoon apron with tire fenders & steel mooring towers
  const buildOctagonalPontoon = (
    cx: number,
    cz: number,
    width: number,
    depth: number,
    withTowers: boolean,
    dirToWater: 1 | -1
  ): THREE.Group => {
    const p = new THREE.Group();
    p.position.set(cx, 0, cz);
    const hw = width / 2;
    const hd = depth / 2;
    const cut = Math.min(hw, hd) * 0.42;
    const shape = new THREE.Shape();
    shape.moveTo(-hw + cut, -hd);
    shape.lineTo(hw - cut, -hd);
    shape.lineTo(hw, -hd + cut);
    shape.lineTo(hw, hd - cut);
    shape.lineTo(hw - cut, hd);
    shape.lineTo(-hw + cut, hd);
    shape.lineTo(-hw, hd - cut);
    shape.lineTo(-hw, -hd + cut);
    shape.closePath();

    const deckGeo = new THREE.ExtrudeGeometry(shape, { depth: 1.5, bevelEnabled: false });
    deckGeo.rotateX(Math.PI / 2);
    const body = new THREE.Mesh(deckGeo, steelDeckMat);
    body.position.y = FERRY_DECK_Y + 0.02;
    p.add(body);

    // Emerald hull skirt rim
    const skirtGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.42, bevelEnabled: false });
    skirtGeo.rotateX(Math.PI / 2);
    const skirt = new THREE.Mesh(skirtGeo, emeraldDarkMat);
    skirt.position.y = FERRY_DECK_Y - 0.16;
    skirt.scale.set(1.02, 1, 1.02);
    p.add(skirt);

    // Tire fenders along water-facing flanks
    for (const side of [-1, 1]) {
      for (const fz of [-hd * 0.55, 0, hd * 0.55]) {
        const tire = new THREE.Mesh(sharedTireGeo, tireMat);
        tire.position.set(side * (hw + 0.12), FERRY_DECK_Y - 0.42, fz);
        tire.rotation.y = Math.PI / 2;
        p.add(tire);
      }
      if (withTowers) {
        // Steel mooring dolphin & small green-roofed winch hut (kept outside driving lane!)
        const tx = side * (hw - 3.6);
        const tz = dirToWater * (hd - 3.0);
        const hut = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 3.2), steelLightMat);
        hut.position.set(tx, FERRY_DECK_Y + 1.4, tz);
        const hutRoof = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.3, 4.0), emeraldMat);
        hutRoof.position.set(tx, FERRY_DECK_Y + 2.95, tz);
        const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 6.2, 8), emeraldDarkMat);
        pile.position.set(tx + side * 1.4, FERRY_DECK_Y + 1.6, tz);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 0.5), basicMat(0xfef08a));
        lamp.position.set(tx, FERRY_DECK_Y + 4.9, tz);
        const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.0, 6), steelLightMat);
        lampPost.position.set(tx, FERRY_DECK_Y + 3.9, tz);
        p.add(hut, hutRoof, pile, lampPost, lamp);
      }
    }
    return p;
  };

  // Reusable white-and-green bollard with connecting chains (real Cần Giờ / Bình Khánh style)
  const addChainBollards = (xPos: number, zStart: number, zEnd: number, step = 4.0) => {
    const count = Math.floor(Math.abs(zEnd - zStart) / step);
    const dir = zEnd >= zStart ? 1 : -1;
    for (let i = 0; i <= count; i++) {
      const bz = zStart + i * step * dir;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.52, 6), emeraldDarkMat);
      base.position.set(xPos, 0.28, bz);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.45, 6), whitePaintMat);
      top.position.set(xPos, 0.76, bz);
      group.add(base, top);
      if (i < count) {
        const nz = bz + step * dir;
        const chain = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, step), chainWhiteMat);
        chain.position.set(xPos, 0.82, (bz + nz) / 2);
        group.add(chain);
      }
    }
  };

  const buildTerminal = (id: 'nhabe' | 'binhkhanh'): FerryTerminalRefs => {
    const isNorth = id === 'nhabe';
    const bankZ = isNorth ? RIVER_SR_NORTH_Z : RIVER_SR_SOUTH_Z;
    const minZ = isNorth ? FERRY_NORTH_START_Z : RIVER_SR_SOUTH_Z;
    const maxZ = isNorth ? RIVER_SR_NORTH_Z : FERRY_SOUTH_END_Z;
    const centerZ = (minZ + maxZ) / 2;
    const depth = maxZ - minZ; // 66m
    const dirToWater: 1 | -1 = isNorth ? 1 : -1;

    // Terminal concrete apron & asphalt waiting lot
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(92, 1.5, depth),
      stdMat(0x6b7280, 0.9)
    );
    slab.position.set(0, -0.71, centerZ);
    slab.receiveShadow = true;
    group.add(slab);

    const lotAsphalt = new THREE.Mesh(
      new THREE.BoxGeometry(38, 0.1, depth - 6),
      solidRoadMat
    );
    lotAsphalt.position.set(0, 0.01, centerZ - dirToWater * 3);
    lotAsphalt.receiveShadow = true;
    group.add(lotAsphalt);

    // Seawall embankment at water edge
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(92, 3.8, 2.6),
      stdMat(0x9ca3af, 0.88)
    );
    wall.position.set(0, -1.2, bankZ - dirToWater * 0.6);
    group.add(wall);

    // Green-and-white safety waterfront fences outside the ferry ramp
    for (const sx of [-31, 31]) {
      const fence = new THREE.Mesh(
        new THREE.BoxGeometry(26, 1.25, 0.45),
        emeraldDarkMat
      );
      fence.position.set(sx, 0.68, bankZ - dirToWater * 1.1);
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(26, 0.18, 0.5), whitePaintMat);
      railTop.position.set(sx, 1.32, bankZ - dirToWater * 1.1);
      group.add(fence, railTop);
      addBox(sx, bankZ - dirToWater * 1.1, 26, 0.7, 1.4, true);
    }

    // Main sloped approach deck (0.04 -> FERRY_DECK_Y over 8.4m) flanked by green-white steel trusses!
    const rampZ = bankZ - dirToWater * 4;
    const rampMesh = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.64, 8.8),
      steelDeckMat
    );
    rampMesh.position.set(0, 0.08, rampZ);
    rampMesh.rotation.x = dirToWater * -0.075;
    group.add(rampMesh);

    for (const side of [-1, 1]) {
      const truss = buildTrussSide(16.5, 2.75);
      truss.position.set(side * 12.1, 0.12, bankZ - dirToWater * 7.8);
      group.add(truss);
      // Yellow hazard steel bumper along ramp mouth
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.48, 16.5), yellowAccentMat);
      bumper.position.set(side * 11.4, 0.38, bankZ - dirToWater * 7.8);
      group.add(bumper);
    }

    // Flanking octagonal pontoon wing platforms at the river mouth (keeps center ramp lane clear!)
    for (const side of [-1, 1]) {
      const wing = buildOctagonalPontoon(side * 20.8, bankZ - dirToWater * 0.4, 15.5, 13.0, true, dirToWater);
      group.add(wing);
    }

    // Scenic secondary angled green truss bridge & auxiliary pontoon on the West flank (aerial photo look)
    const auxBridge = new THREE.Group();
    auxBridge.position.set(-28.5, 0.35, bankZ + dirToWater * 8.5);
    auxBridge.rotation.y = dirToWater * 0.38;
    const auxDeck = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.45, 20), steelDeckMat);
    const auxT1 = buildTrussSide(20, 2.35);
    auxT1.position.set(-2.95, 0.05, 0);
    const auxT2 = buildTrussSide(20, 2.35);
    auxT2.position.set(2.95, 0.05, 0);
    auxBridge.add(auxDeck, auxT1, auxT2);
    group.add(auxBridge);

    const auxPontoon = buildOctagonalPontoon(
      -34.0,
      bankZ + dirToWater * 19.5,
      18,
      14,
      true,
      dirToWater
    );
    group.add(auxPontoon);

    // Hard concrete divider separating LEFT (Xe Máy) and RIGHT (Ô Tô) + white-green bollards with chains
    const boothZ = isNorth ? FERRY_NHABE_BOOTH_Z : FERRY_BK_BOOTH_Z;
    const dividerLen = 30;
    const dividerZ = boothZ + dirToWater * 6;
    const divider = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 0.9, dividerLen),
      whitePaintMat
    );
    divider.position.set(0, 0.45, dividerZ);
    group.add(divider);
    addBox(0, dividerZ, 2.0, dividerLen, 0.9, true);

    for (let i = -3; i <= 3; i++) {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(2.06, 0.5, 1.4),
        basicMat(i % 2 === 0 ? 0xfacc15 : 0x1e293b)
      );
      stripe.position.set(0, 0.52, dividerZ + i * 3.8);
      group.add(stripe);
    }
    // White-green bollard chains lining both outer waiting lane edges
    addChainBollards(-17.8, boothZ + dirToWater * 4, bankZ - dirToWater * 16, 4.2);
    addChainBollards(17.8, boothZ + dirToWater * 4, bankZ - dirToWater * 16, 4.2);

    // Painted road lane labels ("XE MÁY 8.000đ" & "Ô TÔ 25.000đ")
    const bikeMark = new THREE.Mesh(
      new THREE.PlaneGeometry(7.5, 7.5),
      new THREE.MeshBasicMaterial({
        map: makeRoadMarkTexture(256, 256, 'XE MÁY', '8.000đ', '#38bdf8'),
        transparent: true,
        depthWrite: false,
      })
    );
    bikeMark.rotation.x = -Math.PI / 2;
    if (!isNorth) bikeMark.rotation.z = Math.PI;
    bikeMark.position.set(LANE_BIKE_X, 0.08, boothZ - dirToWater * 6.5);
    group.add(bikeMark);

    const carMark = new THREE.Mesh(
      new THREE.PlaneGeometry(8.5, 7.5),
      new THREE.MeshBasicMaterial({
        map: makeRoadMarkTexture(256, 256, 'Ô TÔ', '25.000đ', '#facc15'),
        transparent: true,
        depthWrite: false,
      })
    );
    carMark.rotation.x = -Math.PI / 2;
    if (!isNorth) carMark.rotation.z = Math.PI;
    carMark.position.set(LANE_CAR_X, 0.08, boothZ - dirToWater * 6.5);
    group.add(carMark);

    // Authentic Emerald-Green Ticket Plaza Canopy (matches photo 8!)
    const gZ = boothZ - dirToWater * 1.2;
    const canopyGroup = new THREE.Group();
    for (const gx of [-17.2, 17.2]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, 6.2, 0.65), whitePaintMat);
      col.position.set(gx, 3.1, gZ);
      canopyGroup.add(col);
      addPole(gx, gZ, 0.48, 6.2);
    }
    // Deep emerald canopy roof spanning full plaza width
    const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(36.8, 0.48, 7.6), emeraldDarkMat);
    canopyRoof.position.set(0, 6.2, gZ + dirToWater * 1.2);
    canopyGroup.add(canopyRoof);
    const canopyFascia = new THREE.Mesh(new THREE.BoxGeometry(37.2, 1.35, 0.45), emeraldMat);
    canopyFascia.position.set(0, 5.85, gZ - dirToWater * 2.5);
    canopyGroup.add(canopyFascia);
    // Double-sided rear fascia too
    const canopyRear = new THREE.Mesh(new THREE.BoxGeometry(37.2, 1.05, 0.35), emeraldMat);
    canopyRear.position.set(0, 5.9, gZ + dirToWater * 4.9);
    canopyGroup.add(canopyRear);

    // LED QR Matrix Red-Text Electronic Signboard (left flank)
    const ledFaceMat = new THREE.MeshBasicMaterial({ map: ledQrTex });
    const ledBox = new THREE.Mesh(new THREE.BoxGeometry(9.6, 4.0, 0.38), steelDarkMat);
    ledBox.position.set(-12.2, 4.15, gZ - dirToWater * 2.2);
    canopyGroup.add(ledBox);
    const ledFace = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 3.7), ledFaceMat);
    ledFace.position.set(-12.2, 4.15, gZ - dirToWater * (2.2 + 0.21));
    ledFace.rotation.y = isNorth ? Math.PI : 0;
    canopyGroup.add(ledFace);

    // Official Green-White Price List Signboard above bike/center approach
    const priceFace = new THREE.Mesh(
      new THREE.PlaneGeometry(14.5, 3.6),
      new THREE.MeshBasicMaterial({ map: priceBoardTex })
    );
    priceFace.position.set(1.6, 4.45, gZ - dirToWater * 2.74);
    priceFace.rotation.y = isNorth ? Math.PI : 0;
    canopyGroup.add(priceFace);

    // Overhead terminal name arch sign
    const termTitle = new THREE.Mesh(
      new THREE.BoxGeometry(16.5, 1.85, 0.32),
      stdMat(0x065f46, 0.45)
    );
    termTitle.position.set(0, 7.65, gZ - dirToWater * 2.3);
    const termTitleFace = new THREE.Mesh(
      new THREE.PlaneGeometry(16.1, 1.65),
      new THREE.MeshBasicMaterial({
        map: makeSignTexture(
          '#065f46',
          '#fde047',
          isNorth ? 'BẾN PHÀ NHÀ BÈ' : 'BẾN PHÀ BÌNH KHÁNH',
          isNorth ? 'QUA SÔNG SOÀI RẠP -> CẦN GIỜ' : 'QUA SÔNG SOÀI RẠP -> QUẬN 7'
        ),
      })
    );
    termTitleFace.position.set(0, 7.65, gZ - dirToWater * 2.48);
    termTitleFace.rotation.y = isNorth ? Math.PI : 0;
    const termTitleBack = termTitleFace.clone();
    termTitleBack.position.z = gZ - dirToWater * 2.12;
    termTitleBack.rotation.y = isNorth ? 0 : Math.PI;
    canopyGroup.add(termTitle, termTitleFace, termTitleBack);

    // Blue square car lane arrow sign mounted above right lane
    const carIconSign = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 3.7, 0.24),
      new THREE.MeshBasicMaterial({ map: carLaneSignTex })
    );
    carIconSign.position.set(LANE_CAR_X + 3.2, 7.75, gZ - dirToWater * 2.3);
    canopyGroup.add(carIconSign);

    // Overhead CCTV security cameras suspended from green canopy eaves
    for (const cx of [-4.8, 9.2]) {
      const camArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.12), steelDarkMat);
      camArm.position.set(cx, 5.15, gZ - dirToWater * 2.3);
      const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.55), whitePaintMat);
      camBody.position.set(cx, 4.9, gZ - dirToWater * 2.45);
      camBody.rotation.x = dirToWater * 0.25;
      canopyGroup.add(camArm, camBody);
    }

    // Triangular red-yellow "ĐI CHẬM" warning sign right beside booth entry
    const slowZ = boothZ - dirToWater * 7.2;
    const slowPost = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.9, 6), whitePaintMat);
    slowPost.position.set(16.8, 1.45, slowZ);
    const slowBand = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.45, 6), crimsonMat);
    slowBand.position.set(16.8, 1.35, slowZ);
    const slowSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 2.1),
      new THREE.MeshBasicMaterial({ map: slowSignTex, transparent: true, side: THREE.DoubleSide })
    );
    slowSign.position.set(16.8, 3.35, slowZ);
    slowSign.rotation.y = isNorth ? Math.PI : 0;
    canopyGroup.add(slowPost, slowBand, slowSign);
    addPole(16.8, slowZ, 0.28, 3.2);

    group.add(canopyGroup);

    // Two emerald-trimmed ticket booths with seated staff NPCs & window blinds
    const buildBooth = (bx: number, staffColor: number) => {
      const b = new THREE.Group();
      b.position.set(bx, 0.04, boothZ);
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.18, 3.2), whitePaintMat);
      base.position.y = 0.59;
      b.add(base);
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(2.38, 1.35, 2.95),
        new THREE.MeshStandardMaterial({
          color: 0xbae6fd,
          transparent: true,
          opacity: 0.44,
          roughness: 0.16,
          metalness: 0.35,
        })
      );
      glass.position.y = 1.85;
      b.add(glass);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.32, 4.0), emeraldMat);
      roof.position.y = 2.66;
      b.add(roof);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.14, 4.1), emeraldDarkMat);
      trim.position.y = 2.86;
      b.add(trim);
      const clerk = createSeatedClerk(staffColor);
      clerk.position.set(0, 0.25, 0);
      clerk.rotation.y = isNorth ? Math.PI : 0;
      b.add(clerk);
      group.add(b);
      addBox(bx, boothZ, 2.8, 3.4, 2.8);
    };
    buildBooth(-15.5, 0x059669);
    buildBooth(0.0, 0x0284c7);

    // Red-white striped animated barrier arms for each lane
    const buildBarrier = (pivotX: number, armDir: 1 | -1, length: number): THREE.Group => {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.15, 0.55), yellowAccentMat);
      stand.position.set(pivotX, 0.58, boothZ + dirToWater * 2.0);
      group.add(stand);

      const pivot = new THREE.Group();
      pivot.position.set(pivotX, 1.05, boothZ + dirToWater * 2.0);
      const segs = 6;
      const segLen = length / segs;
      for (let i = 0; i < segs; i++) {
        const seg = new THREE.Mesh(
          new THREE.BoxGeometry(segLen, 0.14, 0.14),
          basicMat(i % 2 === 0 ? 0xef4444 : 0xf8fafc)
        );
        seg.position.x = armDir * (segLen * (i + 0.5));
        pivot.add(seg);
      }
      group.add(pivot);
      return pivot;
    };
    const bikeBarrierPivot = buildBarrier(-14.0, 1, 9.5);
    const carBarrierPivot = buildBarrier(1.5, 1, 13.0);

    // Shore iron safety gates at ramp mouth (red-and-white vertical slats matching real photo!)
    const buildShoreGateLeaf = (x: number, dir: 1 | -1): THREE.Group => {
      const g = new THREE.Group();
      const gateZ = bankZ - dirToWater * 1.4;
      g.position.set(x, 0.65, gateZ);
      const barTop = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.16, 0.16), crimsonMat);
      barTop.position.set(dir * 5.7, 1.15, 0);
      const barMid = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.14, 0.14), whitePaintMat);
      barMid.position.set(dir * 5.7, 0.55, 0);
      g.add(barTop, barMid);
      for (let p = 0; p < 8; p++) {
        const picket = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 1.35, 0.14),
          p % 2 === 0 ? crimsonMat : whitePaintMat
        );
        picket.position.set(dir * (0.8 + p * 1.45), 0.65, 0);
        g.add(picket);
      }
      group.add(g);
      return g;
    };
    const shoreGateLeft = buildShoreGateLeaf(-11.6, 1);
    const shoreGateRight = buildShoreGateLeaf(11.6, -1);

    // Terminal waiting lot lamps & green-roofed passenger shelter
    for (const lx of [-21, 21]) {
      for (const lz of [boothZ - dirToWater * 6, bankZ - dirToWater * 18]) {
        addLamp(lx, lz, lx < 0 ? 0 : Math.PI);
      }
    }
    const shelter = new THREE.Group();
    const shZ = (boothZ + bankZ) / 2;
    shelter.position.set(-22.5, 0.04, shZ);
    const sRoof = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.28, 12.5), emeraldDarkMat);
    sRoof.position.y = 3.1;
    const sTrim = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.18, 12.7), whitePaintMat);
    sTrim.position.y = 3.25;
    shelter.add(sRoof, sTrim);
    for (const pz of [-5.2, 0, 5.2]) {
      for (const px of [-1.7, 1.7]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 3.1, 6), whitePaintMat);
        p.position.set(px, 1.55, pz);
        shelter.add(p);
      }
    }
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.45, 9.2), emeraldMat);
    bench.position.set(-0.6, 0.35, 0);
    shelter.add(bench);
    group.add(shelter);

    // Vietnam Flag flying proudly at each ferry terminal
    const flag = createVietnamFlag(1.25, vietnamFlagTex);
    flag.group.position.set(22, 0.04, bankZ - dirToWater * 8);
    group.add(flag.group);
    flags.push(flag.handle);
    addPole(22, bankZ - dirToWater * 8, 0.7, 9.0);

    return {
      id,
      bankZ,
      boothZ,
      waitingMinZ: isNorth ? FERRY_NHABE_WAIT_MIN_Z : FERRY_BK_WAIT_MIN_Z,
      waitingMaxZ: isNorth ? FERRY_NHABE_WAIT_MAX_Z : FERRY_BK_WAIT_MAX_Z,
      triggerMinZ: isNorth ? FERRY_NHABE_BOOTH_Z - 12 : FERRY_BK_BOOTH_Z - 4,
      triggerMaxZ: isNorth ? FERRY_NHABE_BOOTH_Z + 4 : FERRY_BK_BOOTH_Z + 12,
      bikeBarrierPivot,
      carBarrierPivot,
      shoreGateLeft,
      shoreGateRight,
      bikeGateAngle: 0,
      carGateAngle: 0,
      shoreGateOpen: 1,
      bikeTicketPaid: false,
      carTicketPaid: false,
      bikeBarrierTimer: 0,
      carBarrierTimer: 0,
      warnCooldown: 0,
    };
  };

  const nhabe = buildTerminal('nhabe');
  const binhkhanh = buildTerminal('binhkhanh');

  // Real see-through tinted glass material for ferry side windows & wheelhouses
  const ferryGlassMat = new THREE.MeshStandardMaterial({
    color: 0xd4f1ff,
    transparent: true,
    opacity: 0.16,
    roughness: 0.1,
    metalness: 0.45,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Reusable steel bench builder for upper observation deck
  const buildBench = (bx: number, by: number, bz: number, rotY: number): THREE.Group => {
    const bg = new THREE.Group();
    bg.position.set(bx, by, bz);
    bg.rotation.y = rotY;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.1, 0.56), stdMat(0x9a5b2c, 0.72));
    seat.position.y = 0.46;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.46, 0.08), stdMat(0x8b4f24, 0.74));
    back.position.set(0, 0.78, -0.24);
    back.rotation.x = -0.14;
    const legGeo = new THREE.BoxGeometry(0.1, 0.46, 0.52);
    const legL = new THREE.Mesh(legGeo, emeraldDarkMat);
    legL.position.set(-0.92, 0.23, 0);
    const legR = legL.clone();
    legR.position.x = 0.92;
    bg.add(seat, back, legL, legR);
    return bg;
  };

  // --- Helper: Open-glass octagonal wheelhouse with helm & captain visible inside ---
  const buildWheelhouse = (zPos: number, idTex: THREE.CanvasTexture, withFlag: boolean): THREE.Group => {
    const wh = new THREE.Group();
    wh.position.set(0, FERRY_DECK_Y + 5.2, zPos);
    const outDir = zPos < 0 ? -1 : 1;
    // Support bridge deck spanning across car portal
    const deckSlab = new THREE.Mesh(new THREE.BoxGeometry(FERRY_DECK_WIDTH + 0.8, 0.48, 5.4), whitePaintMat);
    wh.add(deckSlab);
    // Solid lower cabin waist wall (open above so windows are truly see-through!)
    const lowerWall = new THREE.Mesh(new THREE.CylinderGeometry(3.12, 2.98, 1.05, 8), whitePaintMat);
    lowerWall.position.y = 0.74;
    lowerWall.rotation.y = Math.PI / 8;
    wh.add(lowerWall);
    // Solid slim upper cabin fascia ring
    const upperRing = new THREE.Mesh(new THREE.CylinderGeometry(3.26, 3.22, 0.36, 8), whitePaintMat);
    upperRing.position.y = 2.66;
    upperRing.rotation.y = Math.PI / 8;
    wh.add(upperRing);
    // 8 slender corner window mullions framing open glass panes
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.32, 0.16), whitePaintMat);
      mullion.position.set(Math.cos(a) * 3.06, 1.9, Math.sin(a) * 3.06);
      mullion.rotation.y = -a;
      wh.add(mullion);
    }
    // Transparent see-through octagonal wraparound glazing
    const winBand = new THREE.Mesh(new THREE.CylinderGeometry(3.16, 3.08, 1.24, 8, 1, true), ferryGlassMat);
    winBand.position.y = 1.9;
    winBand.rotation.y = Math.PI / 8;
    wh.add(winBand);
    // Interior helm console + steering wheel + captain silhouette visible through glass!
    const helm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.82, 0.56), steelDarkMat);
    helm.position.set(0, 1.15, outDir * 1.45);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 6, 12), stdMat(0x78350f, 0.5));
    wheel.position.set(0, 1.56, outDir * 1.08);
    wheel.rotation.x = outDir * 0.4;
    const captain = createSeatedClerk(0xf8fafc);
    captain.position.set(0, 0.48, outDir * 0.45);
    captain.rotation.y = outDir < 0 ? Math.PI : 0;
    wh.add(helm, wheel, captain);
    // Emerald peaked wheelhouse roof overhang
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(3.75, 4.05, 0.54, 8), emeraldMat);
    roof.position.y = 3.06;
    roof.rotation.y = Math.PI / 8;
    wh.add(roof);
    // Hull ID badge ("SG.5853") facing bow outward
    const idPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.78),
      new THREE.MeshBasicMaterial({ map: idTex })
    );
    idPlate.position.set(0, 0.72, outDir * 3.04);
    if (outDir < 0) idPlate.rotation.y = Math.PI;
    wh.add(idPlate);
    // Radar mast & navigation light
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.2, 6), whitePaintMat);
    mast.position.y = 4.66;
    const navBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), basicMat(0xef4444));
    navBulb.position.y = 6.32;
    wh.add(mast, navBulb);
    // Emerald & yellow railings flanking upper bridge deck
    for (const sx of [-7.2, 7.2]) {
      const rTop = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.1, 0.1), yellowAccentMat);
      rTop.position.set(sx, 1.08, outDir * 2.55);
      const rMid = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.08, 0.08), emeraldMat);
      rMid.position.set(sx, 0.62, outDir * 2.55);
      wh.add(rTop, rMid);
    }
    if (withFlag) {
      const fMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.1, 1.35),
        new THREE.MeshBasicMaterial({ map: vietnamFlagTex, side: THREE.DoubleSide })
      );
      fMesh.position.set(0, 5.3, outDir * 1.05);
      fMesh.rotation.y = Math.PI / 2;
      wh.add(fMesh);
    }
    return wh;
  };

  // --- Composite Double-Ended Hero Ferry ("PHÀ BÌNH KHÁNH B · SG.5853") ---
  const ferryGroup = new THREE.Group();

  // Lower submerged dark steel pontoon hull + emerald boot-top
  const hull = new THREE.Mesh(new THREE.BoxGeometry(FERRY_DECK_WIDTH, 2.2, FERRY_DECK_LENGTH), steelDarkMat);
  hull.position.y = -0.45;
  ferryGroup.add(hull);
  const bootTop = new THREE.Mesh(new THREE.BoxGeometry(FERRY_DECK_WIDTH + 0.18, 0.55, FERRY_DECK_LENGTH + 0.18), emeraldDarkMat);
  bootTop.position.y = 0.25;
  ferryGroup.add(bootTop);

  // Main vehicle steel deck top flush at y = FERRY_DECK_Y (0.68)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(FERRY_DECK_WIDTH, 0.16, FERRY_DECK_LENGTH), steelDeckMat);
  deck.position.y = FERRY_DECK_Y - 0.08;
  deck.receiveShadow = true;
  ferryGroup.add(deck);

  // Painted parking zone stripes on deck (Center = Ô tô, Sides = Xe máy)
  for (const sx of [-5.8, 5.8]) {
    const laneLine = new THREE.Mesh(new THREE.PlaneGeometry(0.28, FERRY_DECK_LENGTH - 3), yellowLineMat);
    laneLine.rotation.x = -Math.PI / 2;
    laneLine.position.set(sx, FERRY_DECK_Y + 0.02, 0);
    ferryGroup.add(laneLine);
  }
  for (let lz = -14; lz <= 14; lz += 7) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 3.2), whiteLineMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, FERRY_DECK_Y + 0.02, lz);
    ferryGroup.add(dash);
  }
  const deckCarLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(6.5, 4.5),
    new THREE.MeshBasicMaterial({
      map: makeRoadMarkTexture(256, 160, 'Ô TÔ', 'GIỮA BOONG', '#facc15'),
      transparent: true,
      depthWrite: false,
    })
  );
  deckCarLabel.rotation.x = -Math.PI / 2;
  deckCarLabel.position.set(0, FERRY_DECK_Y + 0.025, 0);
  ferryGroup.add(deckCarLabel);

  // Double-deck passenger gallery side walls with REAL SEE-THROUGH OPEN WINDOWS!
  const sideLen = FERRY_DECK_LENGTH - 2.4; // 35.6m
  const sideBannerMat = new THREE.MeshStandardMaterial({ map: ferryMainSideTex, roughness: 0.46, metalness: 0.16 });
  const winCount = 12;
  const winBayLen = sideLen / winCount;
  const railPostGeo = new THREE.BoxGeometry(0.08, 0.92, 0.08);
  const stairTreadGeo = new THREE.BoxGeometry(1.42, 0.08, 0.34);

  const buildStaircase = (
    xCenter: number,
    zStart: number,
    yStart: number,
    zEnd: number,
    yEnd: number,
    sideSign: -1 | 1,
    stepsCount: number
  ): THREE.Group => {
    const sg = new THREE.Group();
    const dz = zEnd - zStart;
    const dy = yEnd - yStart;
    const slopeLen = Math.hypot(dz, dy);
    const pitch = Math.atan2(dy, Math.abs(dz));
    const midZ = (zStart + zEnd) / 2;
    const midY = (yStart + yEnd) / 2;
    // Individual dark steel anti-slip treads
    for (let i = 0; i < stepsCount; i++) {
      const t = (i + 0.5) / stepsCount;
      const tread = new THREE.Mesh(stairTreadGeo, steelDarkMat);
      tread.position.set(xCenter, THREE.MathUtils.lerp(yStart, yEnd, t), THREE.MathUtils.lerp(zStart, zEnd, t));
      sg.add(tread);
    }
    // Side angled emerald steel stringers & yellow safety handrail on inner edge
    const stringerGeo = new THREE.BoxGeometry(0.1, 0.24, slopeLen);
    const railGeo = new THREE.BoxGeometry(0.08, 0.08, slopeLen);
    const signZ = dz >= 0 ? -1 : 1;
    for (const dx of [-0.72, 0.72]) {
      const st = new THREE.Mesh(stringerGeo, emeraldDarkMat);
      st.position.set(xCenter + dx, midY - 0.05, midZ);
      st.rotation.x = signZ * pitch;
      sg.add(st);
    }
    const innerEdgeX = xCenter - sideSign * 0.72;
    const handRail = new THREE.Mesh(railGeo, yellowAccentMat);
    handRail.position.set(innerEdgeX, midY + 0.88, midZ);
    handRail.rotation.x = signZ * pitch;
    sg.add(handRail);
    for (let p = 0; p <= 3; p++) {
      const t = p / 3;
      const post = new THREE.Mesh(railPostGeo, emeraldMat);
      post.position.set(innerEdgeX, THREE.MathUtils.lerp(yStart, yEnd, t) + 0.44, THREE.MathUtils.lerp(zStart, zEnd, t));
      sg.add(post);
    }
    return sg;
  };

  for (const side of [-1, 1] as const) {
    const wallX = side * (FERRY_DECK_WIDTH / 2 - 0.3); // ±11.2
    const wallThick = 0.42;

    // 1. Solid lower hull waist band (y: 0.68 -> 1.80)
    const lowerHullBand = new THREE.Mesh(new THREE.BoxGeometry(wallThick, 1.12, sideLen), whitePaintMat);
    lowerHullBand.position.set(wallX, FERRY_DECK_Y + 0.56, 0);
    ferryGroup.add(lowerHullBand);
    // Diagonal emerald bow & stern accent cheeks matching Bình Khánh B real photo
    for (const endSign of [-1, 1]) {
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(wallThick + 0.04, 4.9, 3.1), emeraldMat);
      cheek.position.set(wallX, FERRY_DECK_Y + 2.45, endSign * (sideLen / 2 - 1.55));
      ferryGroup.add(cheek);
    }

    // 2. Solid center crimson banner band (y: 2.86 -> 3.98) — clean gold company lettering outside!
    const centerBand = new THREE.Mesh(new THREE.BoxGeometry(wallThick, 1.12, sideLen - 6.0), crimsonMat);
    centerBand.position.set(wallX, FERRY_DECK_Y + 2.74, 0);
    ferryGroup.add(centerBand);
    const outerBanner = new THREE.Mesh(new THREE.PlaneGeometry(sideLen, 1.16), sideBannerMat);
    outerBanner.position.set(side * (FERRY_DECK_WIDTH / 2 - 0.06), FERRY_DECK_Y + 2.74, 0);
    outerBanner.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    ferryGroup.add(outerBanner);

    // 3. Slim solid top cornice band (y: 4.90 -> 5.14)
    const topBand = new THREE.Mesh(new THREE.BoxGeometry(wallThick, 0.24, sideLen), whitePaintMat);
    topBand.position.set(wallX, FERRY_DECK_Y + 4.92, 0);
    ferryGroup.add(topBand);

    // 4. Vertical white mullions creating 2 FULL ROWS of TRUE SEE-THROUGH OPEN WINDOWS!
    const mullionStartZ = -sideLen / 2 + 3.1;
    const mullionSpan = sideLen - 6.2;
    const mullionCount = winCount - 2;
    const mullionStep = mullionSpan / mullionCount;
    for (let i = 0; i <= mullionCount; i++) {
      const mz = mullionStartZ + i * mullionStep;
      const mulL = new THREE.Mesh(new THREE.BoxGeometry(wallThick * 0.9, 1.06, 0.26), whitePaintMat);
      mulL.position.set(wallX, FERRY_DECK_Y + 1.65, mz);
      const mulU = new THREE.Mesh(new THREE.BoxGeometry(wallThick * 0.9, 1.5, 0.26), whitePaintMat);
      mulU.position.set(wallX, FERRY_DECK_Y + 4.05, mz);
      ferryGroup.add(mulL, mulU);
    }
    // Thin transparent tinted glass ribbons spanning both open window strips
    const lowerGlass = new THREE.Mesh(new THREE.PlaneGeometry(mullionSpan, 1.04), ferryGlassMat);
    lowerGlass.position.set(wallX, FERRY_DECK_Y + 1.65, 0);
    lowerGlass.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    const upperGlass = new THREE.Mesh(new THREE.PlaneGeometry(mullionSpan, 1.48), ferryGlassMat);
    upperGlass.position.set(wallX, FERRY_DECK_Y + 4.05, 0);
    upperGlass.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    ferryGroup.add(lowerGlass, upperGlass);

    // Interior elevated mid gallery walkway (z ∈ [-14.0, +14.0], y = FERRY_MID_GALLERY_Y = 3.03)
    const walk = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.18, 28.0), emeraldDarkMat);
    walk.position.set(side * 9.9, FERRY_MID_GALLERY_Y - 0.09, 0);
    ferryGroup.add(walk);
    // Gallery inner handrails (leaving opening at upper stair entry z ∈ [10.8, 11.8])
    const railBack = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 24.8), yellowAccentMat);
    railBack.position.set(side * 9.1, FERRY_MID_GALLERY_Y + 0.92, -1.6);
    const railBackMid = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 24.8), emeraldMat);
    railBackMid.position.set(side * 9.1, FERRY_MID_GALLERY_Y + 0.48, -1.6);
    const railFront = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 2.2), yellowAccentMat);
    railFront.position.set(side * 9.1, FERRY_MID_GALLERY_Y + 0.92, 12.9);
    ferryGroup.add(railBack, railBackMid, railFront);
    for (const pz of [-13.8, -10, -5, 0, 5, 10.6, 12.0, 13.8]) {
      const post = new THREE.Mesh(railPostGeo, emeraldMat);
      post.position.set(side * 9.1, FERRY_MID_GALLERY_Y + 0.46, pz);
      ferryGroup.add(post);
    }

    // 4 Lower Access Staircases (both ends, port & starboard: vehicle deck -> mid gallery!)
    ferryGroup.add(buildStaircase(side * 9.92, -17.6, FERRY_DECK_Y, -14.0, FERRY_MID_GALLERY_Y, side, 10));
    ferryGroup.add(buildStaircase(side * 9.92, 17.6, FERRY_DECK_Y, 14.0, FERRY_MID_GALLERY_Y, side, 10));

    // 2 Upper Staircases (port & starboard: mid gallery -> upper sky observation deck!)
    ferryGroup.add(buildStaircase(side * 9.92, 11.6, FERRY_MID_GALLERY_Y, 6.2, FERRY_UPPER_DECK_Y, side, 12));

    // Interior green structural H-columns supporting upper deck
    for (const cz of [-14, -8.5, -3, 3, 8.5, 14]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.9, 0.32), emeraldDarkMat);
      col.position.set(side * 10.72, FERRY_DECK_Y + 2.45, cz);
      ferryGroup.add(col);
    }

    // Black rubber tire fenders along waterline hull flank
    for (let tz = -15; tz <= 15; tz += 5) {
      const tire = new THREE.Mesh(sharedTireGeo, tireMat);
      tire.position.set(side * (FERRY_DECK_WIDTH / 2 + 0.12), FERRY_DECK_Y - 0.18, tz);
      tire.rotation.y = Math.PI / 2;
      ferryGroup.add(tire);
    }

    // Bright orange lifebuoys hanging at stair mouths & outer flanks (matches photo!)
    for (const lz of [-11, 0, 11]) {
      const buoy = new THREE.Mesh(sharedBuoyGeo, sharedBuoyMat);
      buoy.position.set(side * (FERRY_DECK_WIDTH / 2 + 0.08), FERRY_DECK_Y + 1.85, lz);
      buoy.rotation.y = Math.PI / 2;
      ferryGroup.add(buoy);
    }
    for (const bz of [-14.0, 14.0]) {
      const bowBuoy = new THREE.Mesh(sharedBuoyGeo, liferaftMat);
      bowBuoy.position.set(side * 9.15, FERRY_MID_GALLERY_Y + 0.56, bz);
      ferryGroup.add(bowBuoy);
    }
  }

  // Overhead central passenger roof deck split cleanly around both upper stairwell openings!
  const roofCenterSlab = new THREE.Mesh(
    new THREE.BoxGeometry(FERRY_DECK_WIDTH - 4.9, 0.36, FERRY_DECK_LENGTH - 7.8),
    whitePaintMat
  );
  roofCenterSlab.position.set(0, FERRY_UPPER_DECK_Y - 0.18, 0);
  ferryGroup.add(roofCenterSlab);
  for (const side of [-1, 1]) {
    // Main long observation promenade flanking deck (z ∈ [-15.1, +6.2])
    const sideDeckMain = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.36, 21.3), whitePaintMat);
    sideDeckMain.position.set(side * 10.22, FERRY_UPPER_DECK_Y - 0.18, -4.45);
    // Small front landing strip past stair opening (z ∈ [11.8, +15.1])
    const sideDeckFront = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.36, 3.3), whitePaintMat);
    sideDeckFront.position.set(side * 10.22, FERRY_UPPER_DECK_Y - 0.18, 13.45);
    ferryGroup.add(sideDeckMain, sideDeckFront);

    // Outer observation deck safety railings (emerald + yellow top rail!)
    const rTop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, FERRY_DECK_LENGTH - 8.2), yellowAccentMat);
    rTop.position.set(side * (FERRY_DECK_WIDTH / 2 - 0.25), FERRY_UPPER_DECK_Y + 1.0, 0);
    const rMid = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, FERRY_DECK_LENGTH - 8.2), emeraldMat);
    rMid.position.set(side * (FERRY_DECK_WIDTH / 2 - 0.25), FERRY_UPPER_DECK_Y + 0.54, 0);
    ferryGroup.add(rTop, rMid);
    for (let rz = -14.8; rz <= 14.8; rz += 3.7) {
      const rp = new THREE.Mesh(railPostGeo, emeraldDarkMat);
      rp.position.set(side * (FERRY_DECK_WIDTH / 2 - 0.25), FERRY_UPPER_DECK_Y + 0.5, rz);
      ferryGroup.add(rp);
    }
    // Inner guardrail along upper stairwell cutout so no one steps sideways into the stairwell
    const holeRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 5.6), yellowAccentMat);
    holeRail.position.set(side * 9.0, FERRY_UPPER_DECK_Y + 0.92, 9.0);
    ferryGroup.add(holeRail);
    for (const hz of [6.3, 9.0, 11.7]) {
      const hp = new THREE.Mesh(railPostGeo, emeraldDarkMat);
      hp.position.set(side * 9.0, FERRY_UPPER_DECK_Y + 0.46, hz);
      ferryGroup.add(hp);
    }
    // Orange lifebuoys hung along upper promenade railing
    for (const bz of [-11.2, -3.8, 3.6]) {
      const rBuoy = new THREE.Mesh(sharedBuoyGeo, liferaftMat);
      rBuoy.position.set(side * (FERRY_DECK_WIDTH / 2 - 0.12), FERRY_UPPER_DECK_Y + 0.56, bz);
      rBuoy.rotation.y = Math.PI / 2;
      ferryGroup.add(rBuoy);
    }
    // 3 Wooden/Emerald Passenger Viewing Benches per side facing outward to the river!
    for (const bz of [-10.0, -3.5, 2.5]) {
      ferryGroup.add(buildBench(side * 8.95, FERRY_UPPER_DECK_Y, bz, side > 0 ? Math.PI / 2 : -Math.PI / 2));
    }
  }

  // Signature rows of bright orange inflatable liferafts moved cleanly inward (clear walkways & benches!)
  const raftGeo = new THREE.BoxGeometry(2.35, 0.75, 1.35);
  for (const side of [-1, 1]) {
    for (const rz of [-10, -6.5, -3, 3, 6.5, 10]) {
      const raft = new THREE.Mesh(raftGeo, liferaftMat);
      raft.position.set(side * 5.2, FERRY_UPPER_DECK_Y + 0.37, rz);
      ferryGroup.add(raft);
    }
  }

  // Red diesel exhaust smokestack (matches Bình Khánh B photo & smoke anchor!)
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 3.6, 8), crimsonMat);
  stack.position.set(FERRY_DECK_WIDTH / 2 - 1.6, FERRY_DECK_Y + 6.9, -2.0);
  const stackCap = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.45, 8), steelDarkMat);
  stackCap.position.set(FERRY_DECK_WIDTH / 2 - 1.6, FERRY_DECK_Y + 8.65, -2.0);
  ferryGroup.add(stack, stackCap);

  // Twin elevated open-glass octagonal pilot houses (North & South!)
  ferryGroup.add(buildWheelhouse(-FERRY_DECK_LENGTH / 2 + 2.8, wheelhouseIdTex, true));
  ferryGroup.add(buildWheelhouse(FERRY_DECK_LENGTH / 2 - 2.8, wheelhouseIdTex, false));

  // Hydraulic gantry winch towers + green instruction signboards on both bow & stern portals
  const guideLMat = new THREE.MeshBasicMaterial({ map: portalGuideLeftTex });
  const guideRMat = new THREE.MeshBasicMaterial({ map: portalGuideRightTex });
  for (const endDir of [-1, 1] as const) {
    const endZ = endDir * (FERRY_DECK_LENGTH / 2 - 0.6);
    for (const side of [-1, 1]) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(1.15, 5.8, 1.15), emeraldMat);
      tower.position.set(side * 10.65, FERRY_DECK_Y + 2.9, endZ);
      const towerCap = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.72, 1.65), emeraldDarkMat);
      towerCap.position.set(side * 10.65, FERRY_DECK_Y + 5.75, endZ + endDir * 0.2);
      const cable = new THREE.Mesh(new THREE.BoxGeometry(0.08, 4.8, 0.08), steelDarkMat);
      cable.position.set(side * 10.1, FERRY_DECK_Y + 3.1, endZ + endDir * 1.4);
      cable.rotation.x = endDir * 0.45;
      ferryGroup.add(tower, towerCap, cable);
    }
    const boardL = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.0), guideLMat);
    boardL.position.set(-8.6, FERRY_DECK_Y + 3.45, endZ + endDir * 0.68);
    if (endDir < 0) boardL.rotation.y = Math.PI;
    const boardR = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.0), guideRMat);
    boardR.position.set(8.6, FERRY_DECK_Y + 3.45, endZ + endDir * 0.68);
    if (endDir < 0) boardR.rotation.y = Math.PI;
    ferryGroup.add(boardL, boardR);
  }

  // Twin hinged steel bow & stern flaps (miệng phà)
  const buildFlap = (lz: number, dir: 1 | -1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(0, FERRY_DECK_Y, lz);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.24, 4.6), steelLightMat);
    flap.position.set(0, -0.05, dir * 2.2);
    pivot.add(flap);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.26, 0.55), basicMat(0xfacc15));
    lip.position.set(0, -0.03, dir * 4.3);
    pivot.add(lip);
    ferryGroup.add(pivot);
    return pivot;
  };
  const northFlapPivot = buildFlap(-FERRY_DECK_LENGTH / 2, -1);
  const southFlapPivot = buildFlap(FERRY_DECK_LENGTH / 2, 1);

  // Iconic red-and-white vertical slatted bow safety gates (slide UP/OPEN during boarding!)
  const buildBowGate = (lz: number): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(0, FERRY_DECK_Y, lz);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(18.8, 0.18, 0.18), crimsonMat);
    topBar.position.y = 1.45;
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(18.8, 0.18, 0.18), whitePaintMat);
    botBar.position.y = 0.25;
    g.add(topBar, botBar);
    for (let i = -8; i <= 8; i++) {
      const slat = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 1.35, 0.16),
        i % 2 === 0 ? crimsonMat : whitePaintMat
      );
      slat.position.set(i * 1.1, 0.85, 0);
      g.add(slat);
    }
    ferryGroup.add(g);
    return g;
  };
  const northBowGate = buildBowGate(-FERRY_DECK_LENGTH / 2 + 0.35);
  const southBowGate = buildBowGate(FERRY_DECK_LENGTH / 2 - 0.35);

  // White stern wake foam plane (animated opacity/scale while crossing)
  const wakeMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const wakeMesh = new THREE.Mesh(new THREE.PlaneGeometry(20, 26), wakeMat);
  wakeMesh.rotation.x = -Math.PI / 2;
  wakeMesh.position.set(0, -0.25, -FERRY_DECK_LENGTH / 2 - 12);
  ferryGroup.add(wakeMesh);

  // --- 20 Animated Vietnamese Ferry Passengers (walking, standing, & seated on upper benches!) ---
  const ferryPassengers: FerryPassengerRef[] = [];
  const pShirts = [0xff6b81, 0x38bdf8, 0xfbbf24, 0x34d399, 0xf8fafc, 0xc084fc, 0xf97316, 0x22c55e, 0xe11d48, 0x60a5fa];
  const pPants = [0x1e293b, 0x3b4d66, 0x262936, 0x47392e, 0x334155];
  const pSkins = [0xe8c39e, 0xcf9b72, 0xa8704a, 0xf2d1b3];
  const pHairs = [0x1a1414, 0x241914, 0x3f2a1d];
  const pStyles: Array<'npc' | 'tourist' | 'business' | 'jogger'> = ['npc', 'tourist', 'business', 'jogger'];
  const addFerryPassenger = (
    idx: number,
    mode: 'walk' | 'stand' | 'sit',
    x: number,
    y: number,
    z: number,
    baseHeading: number,
    minZ = z,
    maxZ = z,
    dir: 1 | -1 = 1
  ) => {
    const rig = createCharacterModel(
      pShirts[idx % pShirts.length],
      pPants[(idx * 3) % pPants.length],
      pSkins[idx % pSkins.length],
      contactShadowTex,
      { hairColor: pHairs[idx % pHairs.length], style: pStyles[idx % pStyles.length] }
    );
    rig.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) obj.castShadow = false;
    });
    if (rig.shadowMesh) rig.shadowMesh.visible = false;
    if (rig.weaponMesh) rig.weaponMesh.visible = false;
    rig.group.position.set(x, y, z);
    rig.group.rotation.y = mode === 'walk' ? (dir === 1 ? Math.PI : 0) : baseHeading;
    if (mode === 'sit') {
      // Relaxed seated posture overlooking the river
      rig.leftLeg.rotation.x = -1.45;
      rig.rightLeg.rotation.x = -1.45;
      rig.leftArm.rotation.x = -0.35;
      rig.rightArm.rotation.x = -0.35;
    }
    ferryGroup.add(rig.group);
    ferryPassengers.push({
      rig,
      mode,
      baseX: x,
      baseY: y,
      baseZ: z,
      minZ,
      maxZ,
      dir,
      speed: 1.05 + (idx % 4) * 0.18,
      phase: idx * 1.17,
      baseHeading,
    });
  };
  // 6 strolling passengers along upper promenade edges (clear of benches & stair opening!)
  addFerryPassenger(0, 'walk', -10.32, FERRY_UPPER_DECK_Y, -12.0, Math.PI, -13.2, 5.2, 1);
  addFerryPassenger(1, 'walk', -10.32, FERRY_UPPER_DECK_Y, -4.5, 0, -13.2, 5.2, -1);
  addFerryPassenger(2, 'walk', -10.32, FERRY_UPPER_DECK_Y, 3.0, 0, -13.2, 5.2, -1);
  addFerryPassenger(3, 'walk', 10.32, FERRY_UPPER_DECK_Y, -11.5, Math.PI, -13.2, 5.2, 1);
  addFerryPassenger(4, 'walk', 10.32, FERRY_UPPER_DECK_Y, -2.5, Math.PI, -13.2, 5.2, 1);
  addFerryPassenger(5, 'walk', 10.32, FERRY_UPPER_DECK_Y, 4.0, 0, -13.2, 5.2, -1);
  // 4 standing sightseers leaning near upper railings looking at passing boats & river
  addFerryPassenger(6, 'stand', -10.55, FERRY_UPPER_DECK_Y, -13.5, -Math.PI * 0.52);
  addFerryPassenger(7, 'stand', 10.55, FERRY_UPPER_DECK_Y, -13.5, Math.PI * 0.52);
  addFerryPassenger(8, 'stand', -10.55, FERRY_UPPER_DECK_Y, 13.5, -Math.PI * 0.48);
  addFerryPassenger(9, 'stand', 10.55, FERRY_UPPER_DECK_Y, 13.5, Math.PI * 0.48);
  // 4 standing passengers along elevated lower side galleries overlooking cars & motorbikes
  addFerryPassenger(10, 'stand', -9.85, FERRY_MID_GALLERY_Y, -6.5, Math.PI / 2);
  addFerryPassenger(11, 'stand', -9.85, FERRY_MID_GALLERY_Y, 4.5, Math.PI / 2);
  addFerryPassenger(12, 'stand', 9.85, FERRY_MID_GALLERY_Y, -5.5, -Math.PI / 2);
  addFerryPassenger(13, 'stand', 9.85, FERRY_MID_GALLERY_Y, 3.8, -Math.PI / 2);
  // 6 relaxed seated passengers sitting on upper deck viewing benches facing outward!
  const benchSeatY = FERRY_UPPER_DECK_Y - 0.34;
  addFerryPassenger(14, 'sit', -9.05, benchSeatY, -10.4, -Math.PI / 2);
  addFerryPassenger(15, 'sit', -9.05, benchSeatY, -3.1, -Math.PI / 2);
  addFerryPassenger(16, 'sit', -9.05, benchSeatY, 2.2, -Math.PI / 2);
  addFerryPassenger(17, 'sit', 9.05, benchSeatY, -9.6, Math.PI / 2);
  addFerryPassenger(18, 'sit', 9.05, benchSeatY, -3.9, Math.PI / 2);
  addFerryPassenger(19, 'sit', 9.05, benchSeatY, 2.9, Math.PI / 2);

  ferryGroup.position.set(0, 0, FERRY_Z_NHABE);
  group.add(ferryGroup);

  // --- Sister Ferries with REAL See-Through Window Strips ---
  const buildSisterFerry = (
    variant: 'classicGreen' | 'emeraldRed',
    x: number,
    z: number,
    rotY: number,
    withWake = false
  ): { group: THREE.Group; wakeMesh?: THREE.Mesh; wakeMat?: THREE.MeshBasicMaterial } => {
    const fg = new THREE.Group();
    const isEmerald = variant === 'emeraldRed';
    const sideMat = new THREE.MeshStandardMaterial({
      map: isEmerald ? ferryEmeraldSideTex : ferryClassicSideTex,
      roughness: 0.5,
      metalness: 0.16,
    });
    const fLen = 30;
    const fW = 16.5;
    // Submerged pontoon hull + open car deck floor
    const hullM = new THREE.Mesh(new THREE.BoxGeometry(fW, 2.0, fLen), isEmerald ? emeraldDarkMat : steelDarkMat);
    hullM.position.y = -0.35;
    const innerDeck = new THREE.Mesh(new THREE.BoxGeometry(fW - 0.6, 0.2, fLen - 0.4), steelDeckMat);
    innerDeck.position.y = 0.68;
    fg.add(hullM, innerDeck);
    // Open side walls with real transparent window strips above & below banner!
    for (const side of [-1, 1]) {
      const wx = side * (fW / 2 - 0.25);
      const lowWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.0, fLen - 1.5), isEmerald ? emeraldMat : whitePaintMat);
      lowWall.position.set(wx, 1.15, 0);
      const midBand = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.08, fLen - 1.5), isEmerald ? crimsonMat : emeraldDarkMat);
      midBand.position.set(wx, 3.0, 0);
      const fFace = new THREE.Mesh(new THREE.PlaneGeometry(fLen - 1.6, 1.06), sideMat);
      fFace.position.set(side * (fW / 2 - 0.02), 3.0, 0);
      fFace.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      const topStrip = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.28, fLen - 1.5), whitePaintMat);
      topStrip.position.set(wx, 4.78, 0);
      const gLow = new THREE.Mesh(new THREE.PlaneGeometry(fLen - 2.6, 0.85), ferryGlassMat);
      gLow.position.set(wx, 2.05, 0);
      gLow.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      const gHigh = new THREE.Mesh(new THREE.PlaneGeometry(fLen - 2.6, 1.1), ferryGlassMat);
      gHigh.position.set(wx, 4.1, 0);
      gHigh.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      fg.add(lowWall, midBand, fFace, topStrip, gLow, gHigh);
      for (let mz = -12; mz <= 12; mz += 4) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.9, 0.24), whitePaintMat);
        pillar.position.set(wx, 2.75, mz);
        fg.add(pillar);
      }
      for (const tz of [-11, -4, 4, 11]) {
        const tire = new THREE.Mesh(sharedTireGeo, tireMat);
        tire.position.set(side * (fW / 2 + 0.12), 0.25, tz);
        tire.rotation.y = Math.PI / 2;
        fg.add(tire);
      }
    }
    const roofM = new THREE.Mesh(new THREE.BoxGeometry(fW + 0.2, 0.3, fLen - 0.6), whitePaintMat);
    roofM.position.y = 4.98;
    fg.add(roofM);
    for (const rz of [-8, -4, 4, 8]) {
      for (const rx of [-4.6, 4.6]) {
        const raft = new THREE.Mesh(raftGeo, liferaftMat);
        raft.position.set(rx, 5.48, rz);
        fg.add(raft);
      }
    }
    // Twin see-through octagonal wheelhouses
    for (const wz of [-10.5, 10.5]) {
      const cab = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.15, 0.9, 8), whitePaintMat);
      cab.position.set(0, 5.55, wz);
      const wBand = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.28, 1.05, 8, 1, true), ferryGlassMat);
      wBand.position.set(0, 6.45, wz);
      const rCap = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 2.95, 0.4, 8), emeraldMat);
      rCap.position.set(0, 7.1, wz);
      fg.add(cab, wBand, rCap);
    }
    const fl = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 1.25),
      new THREE.MeshBasicMaterial({ map: vietnamFlagTex, side: THREE.DoubleSide })
    );
    fl.position.set(0, 8.5, 10.5);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 6), whitePaintMat);
    pole.position.set(0, 8.1, 10.5);
    fg.add(pole, fl);

    let wakeMesh: THREE.Mesh | undefined;
    let wakeMat: THREE.MeshBasicMaterial | undefined;
    if (withWake) {
      wakeMat = new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      });
      wakeMesh = new THREE.Mesh(new THREE.PlaneGeometry(13, 19), wakeMat);
      wakeMesh.rotation.x = -Math.PI / 2;
      wakeMesh.position.set(0, -0.18, -fLen / 2 - 9.5);
      fg.add(wakeMesh);
    }
    fg.position.set(x, 0, z);
    fg.rotation.y = rotY;
    group.add(fg);
    return { group: fg, wakeMesh, wakeMat };
  };

  // --- Traditional Vietnamese Wooden River Boat / Ghe / Fishing Boat ---
  const buildWoodenBoat = (hullHex: number, canopyHex: number, scale = 1.0, withWake = true): {
    group: THREE.Group;
    wakeMesh?: THREE.Mesh;
    wakeMat?: THREE.MeshBasicMaterial;
  } => {
    const bg = new THREE.Group();
    const hullMat = stdMat(hullHex, 0.84, 0.06);
    const deckMat = stdMat(0x8b5a2b, 0.88);
    const trimMat = stdMat(canopyHex, 0.56, 0.14);

    // Tapered river boat hull
    const shape = new THREE.Shape();
    shape.moveTo(0, -6.2);
    shape.quadraticCurveTo(2.1, -3.2, 2.1, 0);
    shape.quadraticCurveTo(2.0, 3.6, 0, 6.4);
    shape.quadraticCurveTo(-2.0, 3.6, -2.1, 0);
    shape.quadraticCurveTo(-2.1, -3.2, 0, -6.2);
    const hullGeo = new THREE.ExtrudeGeometry(shape, { depth: 1.15, bevelEnabled: false });
    hullGeo.rotateX(Math.PI / 2);
    const hullM = new THREE.Mesh(hullGeo, hullMat);
    hullM.position.y = 0.62;
    bg.add(hullM);

    const floorM = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 8.8), deckMat);
    floorM.position.y = 0.66;
    bg.add(floorM);

    // Arched cabin canopy with open sides + rear pilot seat
    const canopyRoof = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.75, 5.4, 8, 1, true, 0, Math.PI),
      trimMat
    );
    canopyRoof.rotation.z = Math.PI / 2;
    canopyRoof.rotation.y = Math.PI / 2;
    canopyRoof.position.set(0, 1.5, -0.6);
    bg.add(canopyRoof);
    for (const sx of [-1.55, 1.55]) {
      for (const sz of [-2.8, 0, 2.0]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.4, 0.12), deckMat);
        p.position.set(sx, 1.32, sz);
        bg.add(p);
      }
    }
    // Bow cargo crates + flag pole
    const crate1 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.72, 1.2), stdMat(0xd97706, 0.78));
    crate1.position.set(-0.4, 1.05, 3.1);
    const crate2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.6, 1.0), stdMat(0x0284c7, 0.72));
    crate2.position.set(0.6, 0.98, 2.8);
    const bowMast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 5), whitePaintMat);
    bowMast.position.set(0, 2.1, 4.6);
    const fMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 0.78),
      new THREE.MeshBasicMaterial({ map: vietnamFlagTex, side: THREE.DoubleSide })
    );
    fMesh.position.set(0, 3.3, 4.0);
    fMesh.rotation.y = Math.PI / 2;
    bg.add(crate1, crate2, bowMast, fMesh);

    let wakeMesh: THREE.Mesh | undefined;
    let wakeMat: THREE.MeshBasicMaterial | undefined;
    if (withWake) {
      wakeMat = new THREE.MeshBasicMaterial({
        color: 0xf0f9ff,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
      });
      wakeMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 12), wakeMat);
      wakeMesh.rotation.x = -Math.PI / 2;
      wakeMesh.position.set(0, -0.14, -10.5);
      bg.add(wakeMesh);
    }
    bg.scale.setScalar(scale);
    group.add(bg);
    return { group: bg, wakeMesh, wakeMat };
  };

  // --- Sleek White High-Speed Canoe ("Ca nô") with V-wake ---
  const buildSpeedCanoe = (stripeHex: number): {
    group: THREE.Group;
    wakeMesh: THREE.Mesh;
    wakeMat: THREE.MeshBasicMaterial;
  } => {
    const cg = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(0, 4.2);
    shape.quadraticCurveTo(1.5, 1.8, 1.38, -2.6);
    shape.lineTo(-1.38, -2.6);
    shape.quadraticCurveTo(-1.5, 1.8, 0, 4.2);
    const hGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.85, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelSegments: 2 });
    hGeo.rotateX(Math.PI / 2);
    const hMesh = new THREE.Mesh(hGeo, whitePaintMat);
    hMesh.position.y = 0.56;
    cg.add(hMesh);
    // Racing accent stripe
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.24, 4.4), stdMat(stripeHex, 0.35, 0.2));
    stripe.position.set(0, 0.42, -0.3);
    cg.add(stripe);
    // Curved tinted transparent windshield
    const ws = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.72, 0.12), ferryGlassMat);
    ws.position.set(0, 1.0, 1.15);
    ws.rotation.x = -0.58;
    const cabinArch = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 2.2), stdMat(stripeHex, 0.4));
    cabinArch.position.set(0, 1.4, -0.1);
    cg.add(ws, cabinArch);
    // Twin outboard motors at stern
    for (const mx of [-0.45, 0.45]) {
      const motor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.75, 0.45), steelDarkMat);
      motor.position.set(mx, 0.52, -2.85);
      cg.add(motor);
    }
    // Crisp white V-wake foam behind fast canoe
    const wakeMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const wakeMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 14), wakeMat);
    wakeMesh.rotation.x = -Math.PI / 2;
    wakeMesh.position.set(0, -0.12, -9.2);
    cg.add(wakeMesh);
    group.add(cg);
    return { group: cg, wakeMesh, wakeMat };
  };

  // Moored sister ferries flanking Sông Soài Rạp + 2 static moored wooden fishing boats
  const mooredFerries: MooredFerryRef[] = [
    { group: buildSisterFerry('classicGreen', -56, 396, Math.PI * 0.48, false).group, baseY: 0, phase: 0.4 },
    { group: buildSisterFerry('emeraldRed', 58, 426, -Math.PI * 0.42, false).group, baseY: 0, phase: 2.1 },
  ];
  const staticBoatW = buildWoodenBoat(0x5c3a21, 0x047857, 0.85, false);
  staticBoatW.group.position.set(-44, 0, 366);
  staticBoatW.group.rotation.y = Math.PI * 0.46;
  const staticBoatE = buildWoodenBoat(0x475569, 0x0284c7, 0.9, false);
  staticBoatE.group.position.set(46, 0, 466);
  staticBoatE.group.rotation.y = -Math.PI * 0.54;
  mooredFerries.push(
    { group: staticBoatW.group, baseY: 0, phase: 1.2 },
    { group: staticBoatE.group, baseY: 0, phase: 3.1 }
  );

  // Moving river traffic visible outside EVERY ferry window & from upper railing!
  const riverVessels: RiverVesselRef[] = [];
  const addMovingFerry = (variant: 'classicGreen' | 'emeraldRed', z: number, minX: number, maxX: number, startX: number, dir: 1 | -1, speed: number, phase: number) => {
    const f = buildSisterFerry(variant, startX, z, dir > 0 ? Math.PI / 2 : -Math.PI / 2, true);
    riverVessels.push({ group: f.group, wakeMesh: f.wakeMesh, wakeMat: f.wakeMat, kind: 'ferry', z, minX, maxX, dir, speed, phase, bobAmp: 0.12, rollAmp: 0.014 });
  };
  const addMovingBoat = (hullHex: number, canopyHex: number, z: number, minX: number, maxX: number, startX: number, dir: 1 | -1, speed: number, scale: number, phase: number) => {
    const b = buildWoodenBoat(hullHex, canopyHex, scale, true);
    b.group.position.set(startX, 0, z);
    b.group.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    riverVessels.push({ group: b.group, wakeMesh: b.wakeMesh, wakeMat: b.wakeMat, kind: 'boat', z, minX, maxX, dir, speed, phase, bobAmp: 0.16, rollAmp: 0.032 });
  };
  const addMovingCanoe = (stripeHex: number, z: number, minX: number, maxX: number, startX: number, dir: 1 | -1, speed: number, phase: number) => {
    const c = buildSpeedCanoe(stripeHex);
    c.group.position.set(startX, 0, z);
    c.group.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    riverVessels.push({ group: c.group, wakeMesh: c.wakeMesh, wakeMat: c.wakeMat, kind: 'canoe', z, minX, maxX, dir, speed, phase, bobAmp: 0.14, rollAmp: 0.045 });
  };

  // 2 Passing Sister Ferries
  addMovingFerry('classicGreen', 446, -185, -36, -110, 1, 5.8, 0.7);
  addMovingFerry('emeraldRed', 382, 38, 185, 118, -1, 5.2, 2.3);
  // 4 Traditional Wooden Boats / Ghe
  addMovingBoat(0x5c3a21, 0x15803d, 418, -175, -28, -58, -1, 4.1, 1.0, 0.3);
  addMovingBoat(0x3f2e21, 0x0369a1, 460, -165, -26, -126, 1, 3.6, 0.92, 1.8);
  addMovingBoat(0x7c2d12, 0xb91c1c, 404, 26, 175, 48, 1, 4.4, 1.06, 2.6);
  addMovingBoat(0x334155, 0x0284c7, 452, 28, 170, 134, -1, 3.8, 0.95, 4.0);
  // 4 Fast White Speed Canoes (Ca nô) zipping right past the ferry!
  addMovingCanoe(0xf97316, 408, -190, -24, -44, -1, 13.5, 0.5);
  addMovingCanoe(0xdc2626, 412, 24, 190, 42, 1, 14.5, 1.7);
  addMovingCanoe(0x0284c7, 434, -180, -24, -135, 1, 12.0, 2.9);
  addMovingCanoe(0x059669, 440, 24, 180, 128, -1, 15.0, 3.8);

  // =========================================================================
  // CỔNG CHÀO "HUYỆN CẦN GIỜ" (iconic green peaked arch gate at Bình Khánh exit!)
  // =========================================================================
  {
    const archZ = CAN_GIO_START_Z + 12;
    const archGroup = new THREE.Group();
    archGroup.position.set(0, 0, archZ);
    const forestGreenMat = stdMat(0x065f46, 0.52, 0.18);
    // Wide pillars flanking 20m clear carriageway so trucks & buses drive smoothly underneath
    for (const side of [-1, 1]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.6, 7.4, 2.2), forestGreenMat);
      col.position.set(side * 10.6, 3.7, 0);
      archGroup.add(col);
      addBox(side * 10.6, archZ, 1.8, 2.4, 7.4);
      // Terracotta brick flower planter + shrub flanking gate pillars (matches photo 2!)
      const planter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 2.6), stdMat(0x9a3412, 0.88));
      planter.position.set(side * 13.0, 0.45, 0);
      const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), stdMat(0x15803d, 0.88));
      shrub.position.set(side * 13.0, 1.45, 0);
      archGroup.add(planter, shrub);
    }
    // Cross lintel & bold peaked roof
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(25.2, 2.8, 2.6), forestGreenMat);
    lintel.position.set(0, 7.8, 0);
    archGroup.add(lintel);
    const peakShape = new THREE.Shape();
    peakShape.moveTo(-13.8, 0);
    peakShape.lineTo(0, 2.85);
    peakShape.lineTo(13.8, 0);
    peakShape.closePath();
    const peakGeo = new THREE.ExtrudeGeometry(peakShape, { depth: 3.1, bevelEnabled: false });
    const peak = new THREE.Mesh(peakGeo, emeraldDarkMat);
    peak.position.set(0, 9.0, -1.55);
    archGroup.add(peak);
    // Double-sided "HUYỆN CẦN GIỜ / KÍNH CHÀO QUÝ KHÁCH" gold banners
    const bannerMat = new THREE.MeshBasicMaterial({ map: canGioArchTex });
    const bannerN = new THREE.Mesh(new THREE.PlaneGeometry(21.6, 2.6), bannerMat);
    bannerN.position.set(0, 7.85, -1.34);
    bannerN.rotation.y = Math.PI;
    const bannerS = new THREE.Mesh(new THREE.PlaneGeometry(21.6, 2.6), bannerMat);
    bannerS.position.set(0, 7.85, 1.34);
    archGroup.add(bannerN, bannerS);
    // Festive colorful triangular pennants lining the peaked roofline
    const flagCols = [0xef4444, 0xfacc15, 0x3b82f6, 0xec4899, 0x22c55e];
    for (let i = -5; i <= 5; i++) {
      if (i === 0) continue;
      const fx = i * 2.2;
      const fy = 9.0 + (1 - Math.abs(fx) / 13.8) * 2.85;
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 4), whitePaintMat);
      stick.position.set(fx, fy + 0.8, 0);
      const pen = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 0.85, 3),
        basicMat(flagCols[Math.abs(i) % flagCols.length])
      );
      pen.position.set(fx + 0.18, fy + 1.3, 0);
      pen.rotation.z = -Math.PI / 2;
      archGroup.add(stick, pen);
    }
    // Center Vietnam Flag atop the arch peak
    const cgFlag = createVietnamFlag(1.05, vietnamFlagTex);
    cgFlag.group.position.set(0, 11.4, 0);
    archGroup.add(cgFlag.group);
    flags.push(cgFlag.handle);

    group.add(archGroup);
    addChainBollards(-9.5, archZ - 6, archZ + 6, 4.0);
    addChainBollards(9.5, archZ - 6, archZ + 6, 4.0);
  }

  // =========================================================================
  // ZONE 3: CẦN GIỜ (Đường Rừng Sác, Đảo Khỉ, Khu Di Tích, Biển 30/4)
  // =========================================================================
  const cgDepth = CAN_GIO_END_Z - CAN_GIO_START_Z;
  const cgGround = new THREE.Mesh(
    new THREE.BoxGeometry(380, 1.4, cgDepth - 58),
    stdMat(0x374c35, 0.96)
  );
  cgGround.position.set(0, -0.66, (CAN_GIO_START_Z + BEACH_304_SEAWALL_Z) / 2);
  cgGround.receiveShadow = false;
  group.add(cgGround);

  // Wide scenic Đường Rừng Sác (16m wide)
  const rsLen = BEACH_304_PLAZA_Z + 6 - CAN_GIO_START_Z;
  const rsRoad = new THREE.Mesh(new THREE.BoxGeometry(RUNG_SAC_WIDTH, 0.12, rsLen), asphaltMat);
  rsRoad.position.set(0, 0.0, CAN_GIO_START_Z + rsLen / 2);
  rsRoad.receiveShadow = true;
  group.add(rsRoad);
  // Dashed yellow centerline
  for (let z = CAN_GIO_START_Z + 8; z < BEACH_304_PLAZA_Z; z += 12) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 5.2), yellowLineMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, 0.078, z);
    group.add(dash);
  }
  // Entry sign "ĐƯỜNG RỪNG SÁC · CẦN GIỜ"
  const rsSignZ = CAN_GIO_START_Z + 12;
  const rsSignBoard = new THREE.Mesh(
    new THREE.BoxGeometry(11.5, 2.2, 0.3),
    new THREE.MeshStandardMaterial({
      map: makeSignTexture('#14532d', '#fef08a', 'ĐƯỜNG RỪNG SÁC', 'CẦN GIỜ · ĐẢO KHỈ · BIỂN 30/4'),
      roughness: 0.45,
    })
  );
  rsSignBoard.position.set(0, 6.9, rsSignZ);
  group.add(rsSignBoard);
  for (const sx of [-9.5, 9.5]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 7.6, 8), poleMat);
    p.position.set(sx, 3.8, rsSignZ);
    group.add(p);
    addPole(sx, rsSignZ, 0.34, 7.6);
  }
  const rsBeam = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.45, 0.45), poleMat);
  rsBeam.position.set(0, 7.1, rsSignZ);
  group.add(rsBeam);

  // Subtle street lamps along Đường Rừng Sác
  for (let z = CAN_GIO_START_Z + 38; z < BEACH_304_PLAZA_Z - 11; z += 55) {
    addLamp(-RUNG_SAC_WIDTH / 2 - 1.4, z, 0);
    addLamp(RUNG_SAC_WIDTH / 2 + 1.4, z, Math.PI);
  }

  // --- Landmark 1: Đảo Khỉ Cần Giờ (West Spur) ---
  const miSpur = new THREE.Mesh(new THREE.BoxGeometry(56, 0.12, 9), solidRoadMat);
  miSpur.position.set(-34, 0.0, MONKEY_ISLAND_POS.z);
  group.add(miSpur);

  // Wooden creek boardwalk & rustic sign
  const creek = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 96),
    new THREE.MeshStandardMaterial({ color: 0x1e5c57, roughness: 0.28, metalness: 0.25 })
  );
  creek.rotation.x = -Math.PI / 2;
  creek.position.set(-56, 0.06, MONKEY_ISLAND_POS.z);
  group.add(creek);

  const boardwalk = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.3, 8.5),
    new THREE.MeshStandardMaterial({ color: 0x85522c, roughness: 0.9 })
  );
  boardwalk.position.set(-56, 0.18, MONKEY_ISLAND_POS.z);
  group.add(boardwalk);
  for (const rz of [MONKEY_ISLAND_POS.z - 4, MONKEY_ISLAND_POS.z + 4]) {
    const bRail = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.95, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x6b3e1d, roughness: 0.88 })
    );
    bRail.position.set(-56, 0.78, rz);
    group.add(bRail);
  }

  // Entrance arch "ĐẢO KHỈ CẦN GIỜ"
  const miArch = new THREE.Group();
  const miArchZ = MONKEY_ISLAND_POS.z;
  const miArchX = -65;
  for (const az of [-4.6, 4.6]) {
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.38, 6.2, 8),
      new THREE.MeshStandardMaterial({ color: 0x5c381a, roughness: 0.92 })
    );
    col.position.set(miArchX, 3.1, miArchZ + az);
    miArch.add(col);
    addPole(miArchX, miArchZ + az, 0.45, 6.2);
  }
  const miSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 2.0, 10.6),
    new THREE.MeshStandardMaterial({
      map: makeSignTexture('#78350f', '#fde047', 'ĐẢO KHỈ CẦN GIỜ', 'CHÚ Ý: KHỈ HAY GIẬT ĐỒ'),
      roughness: 0.55,
    })
  );
  miSign.position.set(miArchX, 5.4, miArchZ);
  miArch.add(miSign);
  group.add(miArch);

  // Sandy clearing inside Đảo Khỉ
  const miPlaza = new THREE.Mesh(
    new THREE.CircleGeometry(30, 24),
    new THREE.MeshStandardMaterial({ color: 0x8f7a56, roughness: 0.96 })
  );
  miPlaza.rotation.x = -Math.PI / 2;
  miPlaza.position.set(MONKEY_ISLAND_POS.x, 0.08, MONKEY_ISLAND_POS.z);
  group.add(miPlaza);

  // Wooden gazebo inside Monkey Island
  const gazebo = new THREE.Group();
  gazebo.position.set(MONKEY_ISLAND_POS.x - 10, 0.1, MONKEY_ISLAND_POS.z - 6);
  const gRoof = new THREE.Mesh(
    new THREE.ConeGeometry(4.8, 2.5, 6),
    new THREE.MeshStandardMaterial({ color: 0x8b6f42, roughness: 0.92 })
  );
  gRoof.position.y = 4.2;
  gazebo.add(gRoof);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const p = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.16, 3.2, 6),
      new THREE.MeshStandardMaterial({ color: 0x5c381a, roughness: 0.9 })
    );
    p.position.set(Math.cos(a) * 3.8, 1.6, Math.sin(a) * 3.8);
    gazebo.add(p);
  }
  group.add(gazebo);

  // 16 Animated Composite Monkey NPCs
  const monkeys: MonkeyNpc[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + rand() * 0.4;
    const dist = 5 + rand() * 20;
    const mx = MONKEY_ISLAND_POS.x + Math.cos(a) * dist;
    const mz = MONKEY_ISLAND_POS.z + Math.sin(a) * dist;
    const mk = createCompositeMonkey(i);
    mk.group.position.set(mx, 0.08, mz);
    const sc = 0.9 + rand() * 0.3;
    mk.group.scale.setScalar(sc);
    group.add(mk.group);
    monkeys.push({
      ...mk,
      x: mx,
      z: mz,
      homeX: MONKEY_ISLAND_POS.x + Math.cos(a) * (dist * 0.8),
      homeZ: MONKEY_ISLAND_POS.z + Math.sin(a) * (dist * 0.8),
      heading: rand() * Math.PI * 2,
      state: i % 3 === 0 ? 'idle' : 'wander',
      stateTimer: 1 + rand() * 3.5,
      phase: rand() * Math.PI * 2,
      speed: 2.2 + rand() * 1.4,
    });
  }

  // --- Landmark 2: Khu Di Tích Rừng Sác (East Spur) ---
  const memSpur = new THREE.Mesh(new THREE.BoxGeometry(52, 0.12, 9), solidRoadMat);
  memSpur.position.set(32, 0.0, MEMORIAL_POS.z);
  group.add(memSpur);

  const memPlaza = new THREE.Mesh(
    new THREE.BoxGeometry(64, 0.16, 62),
    new THREE.MeshStandardMaterial({ color: 0xb7b1a6, roughness: 0.88 })
  );
  memPlaza.position.set(MEMORIAL_POS.x, 0.04, MEMORIAL_POS.z);
  group.add(memPlaza);

  // Monument: Tượng Đài Đặc Công Rừng Sác
  const monGroup = new THREE.Group();
  monGroup.position.set(MEMORIAL_POS.x + 8, 0.12, MEMORIAL_POS.z);
  const plinth1 = new THREE.Mesh(
    new THREE.BoxGeometry(11, 0.7, 11),
    new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.78 })
  );
  plinth1.position.y = 0.35;
  const plinth2 = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 1.4, 7.2),
    new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.72 })
  );
  plinth2.position.y = 1.4;
  const obelisk = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 10.5, 1.9),
    new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.58 })
  );
  obelisk.position.y = 7.2;
  const star = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.95, 0),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.65, roughness: 0.25, emissive: 0x854d0e, emissiveIntensity: 0.25 })
  );
  star.position.y = 13.0;
  monGroup.add(plinth1, plinth2, obelisk, star);
  group.add(monGroup);
  addBox(MEMORIAL_POS.x + 8, MEMORIAL_POS.z, 7.5, 7.5, 13);

  const memFlag = createVietnamFlag(1.3, vietnamFlagTex);
  memFlag.group.position.set(MEMORIAL_POS.x - 4, 0.12, MEMORIAL_POS.z - 12);
  group.add(memFlag.group);
  flags.push(memFlag.handle);
  addPole(MEMORIAL_POS.x - 4, MEMORIAL_POS.z - 12, 0.68, 9.2);

  // Memorial signboard
  const memSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 2.2, 8.8),
    new THREE.MeshStandardMaterial({
      map: makeSignTexture('#7f1d1d', '#fef08a', 'KHU DI TÍCH RỪNG SÁC', 'DI TÍCH LỊCH SỬ CẦN GIỜ'),
      roughness: 0.5,
    })
  );
  memSign.position.set(58, 3.6, MEMORIAL_POS.z);
  group.add(memSign);
  for (const sz of [MEMORIAL_POS.z - 3.5, MEMORIAL_POS.z + 3.5]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 4.6, 6), poleMat);
    p.position.set(58, 2.3, sz);
    group.add(p);
    addPole(58, sz, 0.25, 4.6);
  }

  // 3 Traditional Thatched Leaf Huts (Nhà Lá)
  const buildThatchedHut = (hx: number, hz: number, rotY: number) => {
    const hut = new THREE.Group();
    hut.position.set(hx, 0.12, hz);
    hut.rotation.y = rotY;
    const bambooMat = stdMat(0xa16207, 0.88);
    const thatchMat = stdMat(0x9c7b42, 0.96);
    const wallMat = stdMat(0xb08d57, 0.92);
    const floor = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.4, 5.2), bambooMat);
    floor.position.y = 0.2;
    hut.add(floor);
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.6, 0.25), wallMat);
    backWall.position.set(0, 1.5, -2.35);
    hut.add(backWall);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.6, 4.8), wallMat);
    sideL.position.set(-3.3, 1.5, 0);
    const sideR = sideL.clone();
    sideR.position.x = 3.3;
    hut.add(sideL, sideR);
    // Sloped palm-leaf roof (pyramid/cone stretched)
    const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 3.1, 4), thatchMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.18, 1.0, 0.92);
    roof.position.y = 4.2;
    hut.add(roof);
    group.add(hut);
    addBox(hx, hz, 6.8, 5.0, 3.8);
  };
  buildThatchedHut(MEMORIAL_POS.x - 14, MEMORIAL_POS.z + 16, 0.2);
  buildThatchedHut(MEMORIAL_POS.x + 12, MEMORIAL_POS.z + 18, -0.25);
  buildThatchedHut(MEMORIAL_POS.x + 16, MEMORIAL_POS.z - 16, Math.PI + 0.18);

  // --- Landmark 3: Biển 30/4 Cần Giờ (South Coastline) ---
  // Turnaround asphalt plaza
  const bPlaza = new THREE.Mesh(new THREE.BoxGeometry(180, 0.12, 22), solidRoadMat);
  bPlaza.position.set(0, 0.0, BEACH_304_PLAZA_Z);
  group.add(bPlaza);

  // Granite Seawall (Bờ kè đá)
  const seawall = new THREE.Mesh(
    new THREE.BoxGeometry(330, 1.8, 2.6),
    new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.88 })
  );
  seawall.position.set(0, 0.2, BEACH_304_SEAWALL_Z);
  group.add(seawall);

  // Stone stairs down to the dark sand beach at 3 spots
  const stepMat = stdMat(0xa8a29e, 0.9);
  for (const stx of [-42, 0, 42]) {
    for (let s = 0; s < 4; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.3, 1.2), stepMat);
      step.position.set(stx, 0.22 - s * 0.22, BEACH_304_SEAWALL_Z + 1.8 + s * 1.1);
      group.add(step);
    }
  }

  // Dark Brown-Black Silt Sand Beach (Cát màu nâu đen đặc trưng Cần Giờ)
  const sandGeo = new THREE.PlaneGeometry(340, 70, 24, 10);
  sandGeo.rotateX(-Math.PI / 2);
  const sPos = sandGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sPos.count; i++) {
    const lz = sPos.getZ(i); // -35..+35
    const t = (lz + 35) / 70; // 0 = seawall, 1 = deep water
    sPos.setY(i, 0.15 - t * 1.1);
  }
  sandGeo.computeVertexNormals();
  const darkSand = new THREE.Mesh(sandGeo, stdMat(0x3b322b, 0.97, 0.02));
  darkSand.position.set(0, 0, BEACH_304_SEAWALL_Z + 35);
  darkSand.receiveShadow = false;
  group.add(darkSand);

  // Beach 30/4 foam strip
  const seaFoam304 = new THREE.Mesh(
    new THREE.PlaneGeometry(330, 5.2),
    new THREE.MeshBasicMaterial({ color: 0xc8e4ec, transparent: true, opacity: 0.34, depthWrite: false })
  );
  seaFoam304.rotation.x = -Math.PI / 2;
  seaFoam304.position.set(0, -0.34, BEACH_304_WATER_Z);
  group.add(seaFoam304);

  // Colorful Hàng Quán Hải Sản (Seafood stalls along seawall promenade)
  const tarpColors = [0x0284c7, 0xdc2626, 0x0d9488, 0xea580c, 0x2563eb, 0xb91c1c];
  const stallNames = ['HẢI SẢN 30/4', 'GHẸ HẤP CẦN GIỜ', 'TÔM TÍT TƯƠI', 'HÀU NƯỚNG MỠ HÀNH', 'ỐC BIỂN SÀI GÒN', 'CUA BIỂN CẦN GIỜ'];
  const stallXs = [-58, -35, -16, 16, 35, 58];
  const bulbMatWarm = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.9,
  });
  lampBulbMats.push(bulbMatWarm);

  for (let i = 0; i < stallXs.length; i++) {
    const sx = stallXs[i];
    const sz = BEACH_304_SEAWALL_Z - 7;
    const stall = new THREE.Group();
    stall.position.set(sx, 0.06, sz);
    const tarp = new THREE.Mesh(
      new THREE.BoxGeometry(11.5, 0.18, 7.6),
      new THREE.MeshStandardMaterial({ color: tarpColors[i], roughness: 0.65 })
    );
    tarp.position.y = 3.1;
    tarp.rotation.x = 0.06;
    stall.add(tarp);

    for (const px of [-5.2, 5.2]) {
      for (const pz of [-3.4, 3.4]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.1, 6), poleMat);
        pole.position.set(px, 1.55, pz);
        stall.add(pole);
      }
    }
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 1.15, 0.2),
      new THREE.MeshStandardMaterial({
        map: makeSignTexture('#0f172a', '#facc15', stallNames[i]),
      })
    );
    sign.position.set(0, 3.4, -3.5);
    stall.add(sign);

    // Plastic tables & warm string light bulb
    const tableMat = stdMat(i % 2 === 0 ? 0x38bdf8 : 0xef4444, 0.55);
    const tableGeo = new THREE.BoxGeometry(1.5, 0.72, 1.1);
    for (const tx of [-2.8, 0, 2.8]) {
      const table = new THREE.Mesh(tableGeo, tableMat);
      table.position.set(tx, 0.36, 0.8);
      stall.add(table);
    }
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 6), bulbMatWarm);
    bulb.position.set(0, 2.85, 0);
    stall.add(bulb);

    group.add(stall);
    addBox(sx, sz - 2.6, 10.6, 2.4, 2.5, true);
    grillSmokeSpots.push({ x: sx + 3.2, y: 1.2, z: sz + 1.5 });
  }

  // Beach 30/4 welcome sign
  const bSign = new THREE.Mesh(
    new THREE.BoxGeometry(12.5, 2.1, 0.3),
    new THREE.MeshStandardMaterial({
      map: makeSignTexture('#0f766e', '#fef08a', 'BIỂN 30/4 · CẦN GIỜ', 'HẢI SẢN TƯƠI SỐNG & BỜ KÈ ĐÁ'),
      roughness: 0.45,
    })
  );
  bSign.position.set(0, 5.4, BEACH_304_SEAWALL_Z - 4);
  group.add(bSign);
  for (const bx of [-5.5, 5.5]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 5.6, 6), poleMat);
    p.position.set(bx, 2.8, BEACH_304_SEAWALL_Z - 4);
    group.add(p);
    addPole(bx, BEACH_304_SEAWALL_Z - 4, 0.3, 5.6);
  }

  // --- Dense InstancedMesh Mangrove Forest (Rừng Ngập Mặn Cần Giờ) ---
  // Generate tree positions avoiding roads, spurs, Monkey Island, Memorial & Beach 30/4
  const mangrovePositions: Array<{ x: number; z: number; scale: number; rot: number; tint: number }> = [];
  for (let z = CAN_GIO_START_Z + 12; z < BEACH_304_PLAZA_Z - 14; z += 10.5) {
    for (let x = -172; x <= 172; x += 11) {
      const jx = x + (rand() - 0.5) * 6.5;
      const jz = z + (rand() - 0.5) * 6.5;
      // Keep main Đường Rừng Sác road clear
      if (Math.abs(jx) < 13.5) continue;
      // Keep Đảo Khỉ spur & plaza clear
      if (jx < 0 && jx > -66 && Math.abs(jz - MONKEY_ISLAND_POS.z) < 9.5) continue;
      if (Math.hypot(jx - MONKEY_ISLAND_POS.x, jz - MONKEY_ISLAND_POS.z) < 30) continue;
      // Keep Memorial spur & plaza clear
      if (jx > 0 && jx < 60 && Math.abs(jz - MEMORIAL_POS.z) < 9.5) continue;
      if (Math.abs(jx - MEMORIAL_POS.x) < 36 && Math.abs(jz - MEMORIAL_POS.z) < 34) continue;
      // Denser near road & landmarks, slightly sparser far out
      if (Math.abs(jx) > 135 && rand() < 0.35) continue;
      mangrovePositions.push({
        x: jx,
        z: jz,
        scale: 0.78 + rand() * 0.56,
        rot: rand() * Math.PI * 2,
        tint: rand(),
      });
    }
  }

  const count = mangrovePositions.length;
  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.5, 4.4, 5);
  trunkGeo.translate(0, 2.2, 0);
  const rootsGeo = new THREE.ConeGeometry(1.85, 2.4, 6);
  rootsGeo.translate(0, 1.1, 0);
  const canopyGeo = new THREE.DodecahedronGeometry(3.4, 1);
  canopyGeo.scale(1.15, 0.72, 1.1);
  canopyGeo.translate(0, 5.2, 0);

  const trunkInst = new THREE.InstancedMesh(
    trunkGeo,
    new THREE.MeshStandardMaterial({ color: 0x4b3828, roughness: 0.94 }),
    count
  );
  const rootsInst = new THREE.InstancedMesh(
    rootsGeo,
    new THREE.MeshStandardMaterial({ color: 0x3b2c1f, roughness: 0.96 }),
    count
  );
  const canopyInst = new THREE.InstancedMesh(
    canopyGeo,
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 }),
    count
  );

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const mp = mangrovePositions[i];
    dummy.position.set(mp.x, 0.04, mp.z);
    dummy.rotation.set(0, mp.rot, 0);
    dummy.scale.setScalar(mp.scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    rootsInst.setMatrixAt(i, dummy.matrix);
    canopyInst.setMatrixAt(i, dummy.matrix);

    // Rich mangrove greens (deep emerald, dark moss, olive sun-tipped)
    color.setHSL(0.29 + mp.tint * 0.06, 0.44 + mp.tint * 0.14, 0.18 + mp.tint * 0.12);
    canopyInst.setColorAt(i, color);
  }
  trunkInst.instanceMatrix.needsUpdate = true;
  rootsInst.instanceMatrix.needsUpdate = true;
  canopyInst.instanceMatrix.needsUpdate = true;
  if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  rootsInst.computeBoundingSphere();
  canopyInst.computeBoundingSphere();
  group.add(rootsInst, trunkInst, canopyInst);

  // Add subtle colliders only for roadside mangroves so driving off-road feels solid without thousands of boxes
  for (const mp of mangrovePositions) {
    if (Math.abs(mp.x) < 28) {
      addPole(mp.x, mp.z, 0.95 * mp.scale, 6.0);
    }
  }

  return {
    group,
    colliders,
    propColliders,
    trafficLights,
    flags,
    lampBulbMats,
    terminals: { nhabe, binhkhanh },
    ferry: {
      group: ferryGroup,
      northFlapPivot,
      southFlapPivot,
      northBowGate,
      southBowGate,
      wakeMesh,
      wakeMat,
      exhaustPosLocal: new THREE.Vector3(FERRY_DECK_WIDTH / 2 - 1.6, FERRY_DECK_Y + 8.85, -2.0),
      z: FERRY_Z_NHABE,
      northFlapAngle: 0,
      southFlapAngle: 1,
      bowGateOpen: 1,
      passengers: ferryPassengers,
    },
    mooredFerries,
    riverVessels,
    monkeys,
    grillSmokeSpots,
    containerYardSpots,
    seaFoam304,
  };
}

/**
 * Returns the ground height (y) inside the Southern Expansion, or null if outside its footprint.
 * Optional `currentY` lets on-foot players smoothly climb both lower & upper ferry side staircases.
 */
export function getExpansionGroundHeight(
  x: number,
  z: number,
  ferryZ: number,
  northFlapDown: boolean,
  southFlapDown: boolean,
  currentY?: number
): number | null {
  // Ferry steel deck, side staircases, mid galleries & upper observation railing deck!
  const localFZ = z - ferryZ;
  const absX = Math.abs(x);
  if (typeof currentY === 'number' && absX <= FERRY_DECK_WIDTH / 2 - 0.15 && Math.abs(localFZ) <= FERRY_DECK_LENGTH / 2 + 0.2) {
    // Upper sky observation deck (avoiding the two outer stairwell openings at z ∈ [6.2, 11.8])
    const inUpperHole = absX > 9.0 && localFZ > 6.2 && localFZ < 11.8;
    if (currentY >= 4.4 && !inUpperHole && Math.abs(localFZ) <= 15.1) {
      return FERRY_UPPER_DECK_Y;
    }
    // Upper staircases (mid gallery 3.03 -> upper deck 5.91)
    if (absX >= 8.95 && absX <= 11.0 && localFZ >= 6.0 && localFZ <= 11.9 && currentY >= 2.15) {
      const t = THREE.MathUtils.clamp((11.6 - localFZ) / 5.4, 0, 1);
      return THREE.MathUtils.lerp(FERRY_MID_GALLERY_Y, FERRY_UPPER_DECK_Y, t);
    }
    // Elevated mid side galleries
    if (absX >= 8.95 && absX <= 11.0 && Math.abs(localFZ) <= 14.2 && currentY >= 2.05) {
      return FERRY_MID_GALLERY_Y;
    }
    // Lower staircases at both bow corners (vehicle deck 0.68 -> mid gallery 3.03)
    if (absX >= 8.95 && absX <= 11.0) {
      if (localFZ >= 13.8 && localFZ <= 17.8) {
        const t = THREE.MathUtils.clamp((17.6 - localFZ) / 3.6, 0, 1);
        return THREE.MathUtils.lerp(FERRY_DECK_Y, FERRY_MID_GALLERY_Y, t);
      }
      if (localFZ <= -13.8 && localFZ >= -17.8) {
        const t = THREE.MathUtils.clamp((17.6 + localFZ) / 3.6, 0, 1);
        return THREE.MathUtils.lerp(FERRY_DECK_Y, FERRY_MID_GALLERY_Y, t);
      }
    }
  }
  if (absX <= FERRY_DECK_WIDTH / 2 - 0.3 && Math.abs(localFZ) <= FERRY_DECK_LENGTH / 2 + 0.5) {
    return FERRY_DECK_Y;
  }
  // North steel flap when lowered
  if (northFlapDown && Math.abs(x) <= 9.8 && localFZ < -FERRY_DECK_LENGTH / 2 && localFZ >= -FERRY_DECK_LENGTH / 2 - 4.8) {
    return FERRY_DECK_Y;
  }
  // South steel flap when lowered
  if (southFlapDown && Math.abs(x) <= 9.8 && localFZ > FERRY_DECK_LENGTH / 2 && localFZ <= FERRY_DECK_LENGTH / 2 + 4.8) {
    return FERRY_DECK_Y;
  }

  // Zone 1: Quận 7 - Nhà Bè (Huỳnh Tấn Phát)
  if (z >= Q7_START_Z && z <= Q7_END_Z && Math.abs(x) <= 130) {
    if (Math.abs(x) > HTP_WIDTH / 2 && Math.abs(x) < HTP_WIDTH / 2 + 5.5) return 0.14;
    return 0.04;
  }
  // Zone 2 North: Bến Phà Nhà Bè
  if (z >= FERRY_NORTH_START_Z && z <= RIVER_SR_NORTH_Z && Math.abs(x) <= 44) {
    if (Math.abs(x) <= 12 && z >= RIVER_SR_NORTH_Z - 8.5) {
      const t = THREE.MathUtils.clamp((z - (RIVER_SR_NORTH_Z - 8.5)) / 8.5, 0, 1);
      return THREE.MathUtils.lerp(0.04, FERRY_DECK_Y, t);
    }
    return 0.04;
  }
  // Zone 2 River: Sông Soài Rạp
  if (z > RIVER_SR_NORTH_Z && z < RIVER_SR_SOUTH_Z) {
    return -3.6;
  }
  // Zone 2 South: Bến Phà Bình Khánh
  if (z >= RIVER_SR_SOUTH_Z && z <= FERRY_SOUTH_END_Z && Math.abs(x) <= 44) {
    if (Math.abs(x) <= 12 && z <= RIVER_SR_SOUTH_Z + 8.5) {
      const t = THREE.MathUtils.clamp((RIVER_SR_SOUTH_Z + 8.5 - z) / 8.5, 0, 1);
      return THREE.MathUtils.lerp(0.04, FERRY_DECK_Y, t);
    }
    return 0.04;
  }
  // Zone 3: Cần Giờ
  if (z >= CAN_GIO_START_Z && z <= BEACH_304_SEAWALL_Z && Math.abs(x) <= 190) {
    // Đảo Khỉ boardwalk deck
    if (x >= -64 && x <= -48 && Math.abs(z - MONKEY_ISLAND_POS.z) <= 4.6) return 0.34;
    // Đảo Khỉ creek bed
    if (x >= -63 && x <= -49 && Math.abs(z - MONKEY_ISLAND_POS.z) <= 48) return -1.8;
    // Memorial courtyard
    if (Math.abs(x - MEMORIAL_POS.x) <= 32 && Math.abs(z - MEMORIAL_POS.z) <= 31) return 0.12;
    return 0.04;
  }
  // Biển 30/4 dark sand sloped beach
  if (z > BEACH_304_SEAWALL_Z && z <= CAN_GIO_END_Z && Math.abs(x) <= 170) {
    const t = THREE.MathUtils.clamp((z - BEACH_304_SEAWALL_Z) / 70, 0, 1);
    return 0.15 - t * 1.1;
  }
  return null;
}

export function isExpansionWater(
  x: number,
  z: number,
  ferryZ: number,
  northFlapDown: boolean,
  southFlapDown: boolean
): boolean | null {
  // Ferry deck & lowered flaps keep vehicles/player dry over Sông Soài Rạp!
  const localFZ = z - ferryZ;
  if (Math.abs(x) <= FERRY_DECK_WIDTH / 2 - 0.25 && Math.abs(localFZ) <= FERRY_DECK_LENGTH / 2 + 0.6) {
    return false;
  }
  if (northFlapDown && Math.abs(x) <= 9.8 && localFZ < -FERRY_DECK_LENGTH / 2 && localFZ >= -FERRY_DECK_LENGTH / 2 - 5.0) {
    return false;
  }
  if (southFlapDown && Math.abs(x) <= 9.8 && localFZ > FERRY_DECK_LENGTH / 2 && localFZ <= FERRY_DECK_LENGTH / 2 + 5.0) {
    return false;
  }

  if (z > Q7_START_Z && z <= Q7_END_Z && Math.abs(x) <= 130) return false;
  if (z >= FERRY_NORTH_START_Z && z <= RIVER_SR_NORTH_Z && Math.abs(x) <= 44) return false;
  if (z > RIVER_SR_NORTH_Z && z < RIVER_SR_SOUTH_Z) return true; // Sông Soài Rạp (wide swimmable river!)
  if (z >= RIVER_SR_SOUTH_Z && z <= FERRY_SOUTH_END_Z && Math.abs(x) <= 44) return false;
  if (z >= CAN_GIO_START_Z && z <= BEACH_304_WATER_Z && Math.abs(x) <= 190) {
    // Đảo Khỉ creek (except wooden boardwalk)
    if (x >= -63 && x <= -49 && Math.abs(z - MONKEY_ISLAND_POS.z) <= 48 && Math.abs(z - MONKEY_ISLAND_POS.z) > 4.6) {
      return true;
    }
    return false;
  }
  if (z > BEACH_304_WATER_Z) return true; // Biển 30/4 open water
  return null;
}

export function getExpansionDistrictName(x: number, z: number): string | null {
  if (z < Q7_START_Z) return null;
  if (z <= Q7_END_Z && Math.abs(x) <= 130) return 'Quận 7 · Huỳnh Tấn Phát';
  if (z <= RIVER_SR_NORTH_Z && Math.abs(x) <= 50) return 'Bến Phà Nhà Bè';
  if (z < RIVER_SR_SOUTH_Z) return 'Sông Soài Rạp · Phà Bình Khánh';
  if (z <= FERRY_SOUTH_END_Z && Math.abs(x) <= 50) return 'Bến Phà Bình Khánh';
  if (Math.hypot(x - MONKEY_ISLAND_POS.x, z - MONKEY_ISLAND_POS.z) < 42) return 'Đảo Khỉ · Cần Giờ';
  if (Math.hypot(x - MEMORIAL_POS.x, z - MEMORIAL_POS.z) < 40) return 'Khu Di Tích Rừng Sác';
  if (z >= BEACH_304_PLAZA_Z - 14 && z <= CAN_GIO_END_Z + 5 && Math.abs(x) <= 175) return 'Biển 30/4 · Cần Giờ';
  if (z >= CAN_GIO_START_Z && z <= CAN_GIO_END_Z + 5 && Math.abs(x) <= 195) return 'Đường Rừng Sác · Cần Giờ';
  return 'Biển Cần Giờ';
}
