import * as THREE from 'three';
import {
  createStreetLamp,
  createTrafficLight,
  createVietnamFlag,
  FlagHandle,
  TrafficLightRig,
} from './models';

export const Q7_START_Z = 195;
export const Q7_END_Z = 430;
export const HTP_WIDTH = 18;
export const Q7_CROSS_ZS = [260, 350] as const;

export const FERRY_NORTH_START_Z = 430;
export const RIVER_SR_NORTH_Z = 496; // Sông Soài Rạp north edge (Nhà Bè)
export const RIVER_SR_SOUTH_Z = 616; // Sông Soài Rạp south edge (Bình Khánh)
export const FERRY_SOUTH_END_Z = 682;

export const FERRY_DECK_WIDTH = 23;
export const FERRY_DECK_LENGTH = 38;
export const FERRY_DECK_Y = 0.68;
export const FERRY_Z_NHABE = RIVER_SR_NORTH_Z + FERRY_DECK_LENGTH / 2; // 515
export const FERRY_Z_BINHKHANH = RIVER_SR_SOUTH_Z - FERRY_DECK_LENGTH / 2; // 597

export const LANE_BIKE_X = -9.5;
export const LANE_CAR_X = 9.5;

export const CAN_GIO_START_Z = 682;
export const CAN_GIO_END_Z = 1085;
export const RUNG_SAC_WIDTH = 16;

export const MONKEY_ISLAND_POS = { x: -94, z: 795, radius: 34 };
export const MEMORIAL_POS = { x: 92, z: 885, radius: 34 };
export const BEACH_304_POS = { x: 0, z: 1034, radius: 60 };
export const BEACH_304_SEA_Z = 1080;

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

export interface FerryVesselRefs {
  group: THREE.Group;
  northFlapPivot: THREE.Group;
  southFlapPivot: THREE.Group;
  wakeMesh: THREE.Mesh;
  wakeMat: THREE.MeshBasicMaterial;
  exhaustPosLocal: THREE.Vector3;
  z: number;
  northFlapAngle: number; // 0 = flat down, 1 = lifted up
  southFlapAngle: number;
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

export function buildWorldExpansion(roadTex: THREE.CanvasTexture, vietnamFlagTex: THREE.Texture): BuiltExpansion {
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
    new THREE.MeshStandardMaterial({ color: 0x4f5a47, roughness: 0.95 })
  );
  q7Ground.position.set(0, -0.66, q7CenterZ);
  q7Ground.receiveShadow = true;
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
  gpL.position.set(-10.5, 4.1, 212);
  const gpR = gpL.clone();
  gpR.position.x = 10.5;
  const gBeam = new THREE.Mesh(new THREE.BoxGeometry(22, 0.55, 0.55), poleMat);
  gBeam.position.set(0, 7.6, 212);
  const gBoard = new THREE.Mesh(
    new THREE.BoxGeometry(11.5, 2.5, 0.35),
    new THREE.MeshStandardMaterial({ map: htpSignTex, roughness: 0.45 })
  );
  gBoard.position.set(0, 7.4, 212);
  htpGantry.add(gpL, gpR, gBeam, gBoard);
  group.add(htpGantry);
  addPole(-10.5, 212, 0.4, 8.2);
  addPole(10.5, 212, 0.4, 8.2);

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
      const bodyMat = new THREE.MeshStandardMaterial({
        color: housePalette[Math.floor(rand() * housePalette.length)],
        roughness: 0.85,
      });
      const body = new THREE.Mesh(new THREE.BoxGeometry(depth, h, w - 0.18), bodyMat);
      body.position.y = h / 2;
      body.castShadow = false;
      body.receiveShadow = true;
      house.add(body);

      // Corrugated metal sloped roof cap
      const roof = new THREE.Mesh(new THREE.BoxGeometry(depth + 0.6, 0.45, w), roofMetalMat);
      roof.position.y = h + 0.2;
      house.add(roof);

      // Street-facing awning + shutter door + balcony ledge
      const faceDir = -side;
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 0.14, w - 0.5),
        new THREE.MeshStandardMaterial({
          color: awningPalette[Math.floor(rand() * awningPalette.length)],
          roughness: 0.65,
        })
      );
      awning.position.set(faceDir * (depth / 2 + 1.0), 3.1, 0);
      awning.rotation.z = faceDir * -0.22;
      house.add(awning);

      // Ground shopfront door
      const shopDoor = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 2.7, w * 0.62),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.4 })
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

  placeTownhouseRow(-1, 206, 248);
  placeTownhouseRow(1, 206, 248);
  placeTownhouseRow(-1, 272, 338);
  placeTownhouseRow(1, 272, 338);
  placeTownhouseRow(-1, 362, 418);
  placeTownhouseRow(1, 362, 418);

  // Port Logistics / Container Yard on West Q7 (matches Huỳnh Tấn Phát / Cát Lái vibes)
  const yardSlab = new THREE.Mesh(
    new THREE.BoxGeometry(58, 0.16, 62),
    new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.94 })
  );
  yardSlab.position.set(-80, 0.02, 305);
  group.add(yardSlab);
  const contColors = [0xb91c1c, 0x1d4ed8, 0x0f766e, 0xd97706, 0x334155];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 3; col++) {
      const stack = 1 + ((row + col) % 2);
      const cx = -96 + col * 14;
      const cz = 282 + row * 12;
      for (let s = 0; s < stack; s++) {
        const cont = new THREE.Mesh(
          new THREE.BoxGeometry(12.2, 2.6, 2.8),
          new THREE.MeshStandardMaterial({
            color: contColors[(row * 3 + col + s) % contColors.length],
            roughness: 0.62,
            metalness: 0.35,
          })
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
    for (const wz of [224, 308, 392]) {
      const wx = side * (side < 0 && wz === 308 ? 116 : 64);
      const wh = 9 + (wz % 4);
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(26, wh, 30),
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.78, metalness: 0.15 })
      );
      mesh.position.set(wx, wh / 2, wz);
      group.add(mesh);
      addBox(wx, wz, 26, 30, wh);
    }
  }

  // =========================================================================
  // ZONE 2: BẾN PHÀ BÌNH KHÁNH (Nhà Bè <-> Bình Khánh, Sông Soài Rạp)
  // =========================================================================
  const buildTerminal = (id: 'nhabe' | 'binhkhanh'): FerryTerminalRefs => {
    const isNorth = id === 'nhabe';
    const bankZ = isNorth ? RIVER_SR_NORTH_Z : RIVER_SR_SOUTH_Z;
    const minZ = isNorth ? FERRY_NORTH_START_Z : RIVER_SR_SOUTH_Z;
    const maxZ = isNorth ? RIVER_SR_NORTH_Z : FERRY_SOUTH_END_Z;
    const centerZ = (minZ + maxZ) / 2;
    const depth = maxZ - minZ; // 66m
    const dirToWater = isNorth ? 1 : -1;

    // Terminal concrete apron
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(88, 1.5, depth),
      new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.9 })
    );
    slab.position.set(0, -0.71, centerZ);
    slab.receiveShadow = true;
    group.add(slab);

    // Asphalt paving across waiting lot + lanes
    const lotAsphalt = new THREE.Mesh(
      new THREE.BoxGeometry(38, 0.1, depth - 8),
      solidRoadMat
    );
    lotAsphalt.position.set(0, 0.01, centerZ - dirToWater * 4);
    lotAsphalt.receiveShadow = true;
    group.add(lotAsphalt);

    // Seawall embankment at water edge
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(88, 3.6, 2.4),
      new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.85 })
    );
    wall.position.set(0, -1.2, bankZ - dirToWater * 0.6);
    group.add(wall);

    // Side safety fences along waterfront outside the ferry ramp
    for (const sx of [-30, 30]) {
      const fence = new THREE.Mesh(
        new THREE.BoxGeometry(28, 1.25, 0.45),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55, metalness: 0.4 })
      );
      fence.position.set(sx, 0.68, bankZ - dirToWater * 1.1);
      group.add(fence);
      addBox(sx, bankZ - dirToWater * 1.1, 28, 0.7, 1.4, true);
    }

    // Sloped concrete approach ramp to ferry deck height (0.04 -> FERRY_DECK_Y over 8m)
    const rampZ = bankZ - dirToWater * 4;
    const rampGeo = new THREE.BoxGeometry(24, 0.64, 8.4);
    const rampMesh = new THREE.Mesh(
      rampGeo,
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.75, metalness: 0.45 })
    );
    rampMesh.position.set(0, 0.08, rampZ);
    rampMesh.rotation.x = dirToWater * -0.075;
    group.add(rampMesh);

    // Hard concrete divider separating LEFT (Xe Máy) and RIGHT (Ô Tô)
    const boothZ = isNorth ? 446 : 666;
    const dividerLen = 30;
    const dividerZ = boothZ + dirToWater * 6;
    const divider = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 0.9, dividerLen),
      new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.82 })
    );
    divider.position.set(0, 0.45, dividerZ);
    group.add(divider);
    addBox(0, dividerZ, 2.0, dividerLen, 0.9, true);

    // Painted stripes on concrete divider
    for (let i = -3; i <= 3; i++) {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(2.06, 0.5, 1.4),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfacc15 : 0x1e293b })
      );
      stripe.position.set(0, 0.52, dividerZ + i * 3.8);
      group.add(stripe);
    }

    // Painted road lane labels ("XE MÁY 2.000đ" & "Ô TÔ 25.000đ")
    const bikeMark = new THREE.Mesh(
      new THREE.PlaneGeometry(7.5, 7.5),
      new THREE.MeshBasicMaterial({
        map: makeRoadMarkTexture(256, 256, 'XE MÁY', '2.000đ', '#38bdf8'),
        transparent: true,
        depthWrite: false,
      })
    );
    bikeMark.rotation.x = -Math.PI / 2;
    if (!isNorth) bikeMark.rotation.z = Math.PI;
    bikeMark.position.set(LANE_BIKE_X, 0.08, boothZ - dirToWater * 6);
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
    carMark.position.set(LANE_CAR_X, 0.08, boothZ - dirToWater * 6);
    group.add(carMark);

    // Overhead gantry with big readable Vietnamese lane signs
    const gantry = new THREE.Group();
    const gZ = boothZ - dirToWater * 1.5;
    for (const gx of [-16, 16]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 7.2, 8), poleMat);
      col.position.set(gx, 3.6, gZ);
      gantry.add(col);
      addPole(gx, gZ, 0.42, 7.2);
    }
    const gBar = new THREE.Mesh(new THREE.BoxGeometry(33, 0.55, 0.55), poleMat);
    gBar.position.set(0, 6.7, gZ);
    gantry.add(gBar);

    const bikeSign = new THREE.Mesh(
      new THREE.BoxGeometry(11.5, 2.5, 0.3),
      new THREE.MeshStandardMaterial({
        map: makeSignTexture('#0369a1', '#e0f2fe', 'LÀN XE MÁY', 'VÉ: 2.000đ ($2)'),
        roughness: 0.4,
      })
    );
    bikeSign.position.set(LANE_BIKE_X, 6.6, gZ);
    gantry.add(bikeSign);

    const carSign = new THREE.Mesh(
      new THREE.BoxGeometry(12.2, 2.5, 0.3),
      new THREE.MeshStandardMaterial({
        map: makeSignTexture('#b45309', '#fef08a', 'LÀN Ô TÔ · XE TẢI', 'VÉ: 25.000đ ($25)'),
        roughness: 0.4,
      })
    );
    carSign.position.set(LANE_CAR_X, 6.6, gZ);
    gantry.add(carSign);
    group.add(gantry);

    // Terminal title arch
    const termTitle = new THREE.Mesh(
      new THREE.BoxGeometry(14, 1.9, 0.32),
      new THREE.MeshStandardMaterial({
        map: makeSignTexture(
          '#0c4a6e',
          '#facc15',
          isNorth ? 'BẾN PHÀ NHÀ BÈ' : 'BẾN PHÀ BÌNH KHÁNH',
          isNorth ? 'QUA SÔNG SOÀI RẠP -> CẦN GIỜ' : 'QUA SÔNG SOÀI RẠP -> QUẬN 7'
        ),
        roughness: 0.4,
      })
    );
    termTitle.position.set(0, 8.7, gZ);
    group.add(termTitle);

    // Two ticket booths (blue roofs + seated staff NPCs)
    const buildBooth = (bx: number, staffColor: number) => {
      const b = new THREE.Group();
      b.position.set(bx, 0.04, boothZ);
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 1.2, 3.2),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 })
      );
      base.position.y = 0.6;
      b.add(base);
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(2.35, 1.35, 2.95),
        new THREE.MeshStandardMaterial({
          color: 0x7dd3fc,
          transparent: true,
          opacity: 0.42,
          roughness: 0.15,
          metalness: 0.3,
        })
      );
      glass.position.y = 1.85;
      b.add(glass);
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 0.35, 4.2),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.48 })
      );
      roof.position.y = 2.65;
      b.add(roof);
      const clerk = createSeatedClerk(staffColor);
      clerk.position.set(0, 0.25, 0);
      clerk.rotation.y = isNorth ? Math.PI : 0;
      b.add(clerk);
      group.add(b);
      addBox(bx, boothZ, 2.8, 3.4, 2.8);
    };
    buildBooth(-15.5, 0x0ea5e9);
    buildBooth(0.0, 0x10b981);

    // Red-white striped animated barrier arms for each lane
    const buildBarrier = (pivotX: number, armDir: 1 | -1, length: number): THREE.Group => {
      const stand = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 1.15, 0.55),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45, metalness: 0.3 })
      );
      stand.position.set(pivotX, 0.58, boothZ + dirToWater * 2.0);
      group.add(stand);

      const pivot = new THREE.Group();
      pivot.position.set(pivotX, 1.05, boothZ + dirToWater * 2.0);
      const segs = 6;
      const segLen = length / segs;
      for (let i = 0; i < segs; i++) {
        const seg = new THREE.Mesh(
          new THREE.BoxGeometry(segLen, 0.14, 0.14),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xef4444 : 0xf8fafc })
        );
        seg.position.x = armDir * (segLen * (i + 0.5));
        pivot.add(seg);
      }
      group.add(pivot);
      return pivot;
    };
    const bikeBarrierPivot = buildBarrier(-14.0, 1, 9.5);
    const carBarrierPivot = buildBarrier(1.5, 1, 13.0);

    // Shore iron safety gates at ramp mouth
    const buildShoreGateLeaf = (x: number, dir: 1 | -1): THREE.Group => {
      const g = new THREE.Group();
      const gateZ = bankZ - dirToWater * 1.4;
      g.position.set(x, 0.65, gateZ);
      const frameMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45, metalness: 0.65 });
      const barTop = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.18, 0.18), frameMat);
      barTop.position.set(dir * 5.7, 1.15, 0);
      const barMid = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.16, 0.16), frameMat);
      barMid.position.set(dir * 5.7, 0.55, 0);
      g.add(barTop, barMid);
      for (let p = 0; p < 8; p++) {
        const picket = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.35, 0.12), frameMat);
        picket.position.set(dir * (0.8 + p * 1.45), 0.65, 0);
        g.add(picket);
      }
      group.add(g);
      return g;
    };
    const shoreGateLeft = buildShoreGateLeaf(-11.6, 1);
    const shoreGateRight = buildShoreGateLeaf(11.6, -1);

    // Terminal waiting lot lamps & small waiting shelter
    for (const lx of [-21, 21]) {
      for (const lz of [boothZ - dirToWater * 6, bankZ - dirToWater * 18]) {
        addLamp(lx, lz, lx < 0 ? 0 : Math.PI);
      }
    }
    // Small passenger shelter on West edge
    const shelter = new THREE.Group();
    const shZ = (boothZ + bankZ) / 2;
    shelter.position.set(-22, 0.04, shZ);
    const sRoof = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.25, 11),
      new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.55 })
    );
    sRoof.position.y = 3.0;
    shelter.add(sRoof);
    for (const pz of [-4.5, 4.5]) {
      for (const px of [-1.6, 1.6]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.0, 6), poleMat);
        p.position.set(px, 1.5, pz);
        shelter.add(p);
      }
    }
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
      waitingMinZ: isNorth ? 452 : 622,
      waitingMaxZ: isNorth ? 488 : 658,
      triggerMinZ: isNorth ? 434 : 662,
      triggerMaxZ: isNorth ? 450 : 678,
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

  // --- Composite Steel Ferry ("PHÀ BÌNH KHÁNH") ---
  const ferryGroup = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.55 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x3f4752, roughness: 0.85, metalness: 0.35 });
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.45, metalness: 0.25 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.48, metalness: 0.7 });

  // Lower submerged hull pontoon
  const hull = new THREE.Mesh(new THREE.BoxGeometry(FERRY_DECK_WIDTH, 2.2, FERRY_DECK_LENGTH), hullMat);
  hull.position.y = -0.45;
  ferryGroup.add(hull);

  // Main vehicle steel deck top flush at y = FERRY_DECK_Y (0.68)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(FERRY_DECK_WIDTH, 0.16, FERRY_DECK_LENGTH), deckMat);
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
  // Center dashed line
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

  // Side bulwark walls, yellow guardrails, and red-white lifebuoys
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.45, FERRY_DECK_LENGTH), hullMat);
    wall.position.set(side * (FERRY_DECK_WIDTH / 2 - 0.3), FERRY_DECK_Y + 0.72, 0);
    ferryGroup.add(wall);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.2, FERRY_DECK_LENGTH), accentMat);
    rail.position.set(side * (FERRY_DECK_WIDTH / 2 - 0.3), FERRY_DECK_Y + 1.5, 0);
    ferryGroup.add(rail);

    // Lifebuoys
    for (const lz of [-11, 0, 11]) {
      const buoy = new THREE.Mesh(
        new THREE.TorusGeometry(0.45, 0.12, 6, 12),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 })
      );
      buoy.position.set(side * (FERRY_DECK_WIDTH / 2 + 0.06), FERRY_DECK_Y + 0.9, lz);
      buoy.rotation.y = Math.PI / 2;
      ferryGroup.add(buoy);
    }
  }

  // Elevated side bridge / wheelhouse cabin on East flank so deck stays wide open!
  const cabinBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.4, 9.5), cabinMat);
  cabinBase.position.set(FERRY_DECK_WIDTH / 2 + 0.9, FERRY_DECK_Y + 2.8, 0);
  ferryGroup.add(cabinBase);
  const cabinStripe = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.7, 9.6), accentMat);
  cabinStripe.position.set(FERRY_DECK_WIDTH / 2 + 0.9, FERRY_DECK_Y + 2.0, 0);
  ferryGroup.add(cabinStripe);
  const wheelhouse = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.2, 5.4), cabinMat);
  wheelhouse.position.set(FERRY_DECK_WIDTH / 2 + 0.8, FERRY_DECK_Y + 5.8, 0);
  ferryGroup.add(wheelhouse);
  const whGlass = new THREE.Mesh(
    new THREE.BoxGeometry(3.7, 1.0, 4.6),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.15, metalness: 0.7 })
  );
  whGlass.position.set(FERRY_DECK_WIDTH / 2 + 0.8, FERRY_DECK_Y + 6.0, 0);
  ferryGroup.add(whGlass);

  // "PHÀ BÌNH KHÁNH" sign on cabin side
  const ferrySign = new THREE.Mesh(
    new THREE.PlaneGeometry(8.6, 1.7),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture('#0c4a6e', '#facc15', 'PHÀ BÌNH KHÁNH', 'NHÀ BÈ ↔ CẦN GIỜ'),
    })
  );
  ferrySign.position.set(FERRY_DECK_WIDTH / 2 - 0.72, FERRY_DECK_Y + 4.1, 0);
  ferrySign.rotation.y = -Math.PI / 2;
  ferryGroup.add(ferrySign);

  // Diesel exhaust stack (smoke emitter anchor)
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 3.2, 8), steelMat);
  stack.position.set(FERRY_DECK_WIDTH / 2 + 1.0, FERRY_DECK_Y + 6.5, -3.5);
  ferryGroup.add(stack);

  // Twin hinged steel bow & stern flaps (miệng phà)
  const buildFlap = (lz: number, dir: 1 | -1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(0, FERRY_DECK_Y, lz);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.24, 4.6), steelMat);
    flap.position.set(0, -0.05, dir * 2.2);
    pivot.add(flap);
    // Yellow hazard lip
    const lip = new THREE.Mesh(
      new THREE.BoxGeometry(19.5, 0.26, 0.55),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    lip.position.set(0, -0.03, dir * 4.3);
    pivot.add(lip);
    ferryGroup.add(pivot);
    return pivot;
  };
  const northFlapPivot = buildFlap(-FERRY_DECK_LENGTH / 2, -1);
  const southFlapPivot = buildFlap(FERRY_DECK_LENGTH / 2, 1);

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

  ferryGroup.position.set(0, 0, FERRY_Z_NHABE);
  group.add(ferryGroup);

  // =========================================================================
  // ZONE 3: CẦN GIỜ (Đường Rừng Sác, Đảo Khỉ, Khu Di Tích, Biển 30/4)
  // =========================================================================
  const cgDepth = CAN_GIO_END_Z - CAN_GIO_START_Z;
  const cgCenterZ = (CAN_GIO_START_Z + CAN_GIO_END_Z) / 2;
  const cgGround = new THREE.Mesh(
    new THREE.BoxGeometry(380, 1.4, cgDepth - 58),
    new THREE.MeshStandardMaterial({ color: 0x374c35, roughness: 0.96 })
  );
  cgGround.position.set(0, -0.66, (CAN_GIO_START_Z + 1022) / 2);
  cgGround.receiveShadow = true;
  group.add(cgGround);

  // Wide scenic Đường Rừng Sác (16m wide)
  const rsLen = 1012 - CAN_GIO_START_Z;
  const rsRoad = new THREE.Mesh(new THREE.BoxGeometry(RUNG_SAC_WIDTH, 0.12, rsLen), asphaltMat);
  rsRoad.position.set(0, 0.0, CAN_GIO_START_Z + rsLen / 2);
  rsRoad.receiveShadow = true;
  group.add(rsRoad);
  // Dashed yellow centerline
  for (let z = CAN_GIO_START_Z + 8; z < 1006; z += 12) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 5.2), yellowLineMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, 0.078, z);
    group.add(dash);
  }
  // Entry sign "ĐƯỜNG RỪNG SÁC · CẦN GIỜ"
  const rsSignBoard = new THREE.Mesh(
    new THREE.BoxGeometry(11.5, 2.2, 0.3),
    new THREE.MeshStandardMaterial({
      map: makeSignTexture('#14532d', '#fef08a', 'ĐƯỜNG RỪNG SÁC', 'CẦN GIỜ · ĐẢO KHỈ · BIỂN 30/4'),
      roughness: 0.45,
    })
  );
  rsSignBoard.position.set(0, 6.9, 694);
  group.add(rsSignBoard);
  for (const sx of [-9.5, 9.5]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 7.6, 8), poleMat);
    p.position.set(sx, 3.8, 694);
    group.add(p);
    addPole(sx, 694, 0.34, 7.6);
  }
  const rsBeam = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.45, 0.45), poleMat);
  rsBeam.position.set(0, 7.1, 694);
  group.add(rsBeam);

  // Subtle street lamps along Đường Rừng Sác
  for (let z = 720; z < 995; z += 55) {
    addLamp(-RUNG_SAC_WIDTH / 2 - 1.4, z, 0);
    addLamp(RUNG_SAC_WIDTH / 2 + 1.4, z, Math.PI);
  }

  // --- Landmark 1: Đảo Khỉ Cần Giờ (West Spur at z = 795) ---
  const miSpur = new THREE.Mesh(new THREE.BoxGeometry(56, 0.12, 9), solidRoadMat);
  miSpur.position.set(-34, 0.0, 795);
  group.add(miSpur);

  // Wooden creek boardwalk & rustic sign
  const creek = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 96),
    new THREE.MeshStandardMaterial({ color: 0x1e5c57, roughness: 0.28, metalness: 0.25 })
  );
  creek.rotation.x = -Math.PI / 2;
  creek.position.set(-56, 0.06, 795);
  group.add(creek);

  const boardwalk = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.3, 8.5),
    new THREE.MeshStandardMaterial({ color: 0x85522c, roughness: 0.9 })
  );
  boardwalk.position.set(-56, 0.18, 795);
  group.add(boardwalk);
  for (const rz of [791, 799]) {
    const bRail = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.95, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x6b3e1d, roughness: 0.88 })
    );
    bRail.position.set(-56, 0.78, rz);
    group.add(bRail);
  }

  // Entrance arch "ĐẢO KHỈ CẦN GIỜ"
  const miArch = new THREE.Group();
  const miArchZ = 795;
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

  // --- Landmark 2: Khu Di Tích Rừng Sác (East Spur at z = 885) ---
  const memSpur = new THREE.Mesh(new THREE.BoxGeometry(52, 0.12, 9), solidRoadMat);
  memSpur.position.set(32, 0.0, 885);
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
  memSign.position.set(58, 3.6, 885);
  group.add(memSign);
  for (const sz of [881.5, 888.5]) {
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
    const bambooMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.88 });
    const thatchMat = new THREE.MeshStandardMaterial({ color: 0x9c7b42, roughness: 0.96 });
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xb08d57, roughness: 0.92 });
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

  // --- Landmark 3: Biển 30/4 Cần Giờ (South Coastline z = 1005..1085) ---
  // Turnaround asphalt plaza
  const bPlaza = new THREE.Mesh(new THREE.BoxGeometry(180, 0.12, 22), solidRoadMat);
  bPlaza.position.set(0, 0.0, 1006);
  group.add(bPlaza);

  // Granite Seawall (Bờ kè đá)
  const seawall = new THREE.Mesh(
    new THREE.BoxGeometry(330, 1.8, 2.6),
    new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.88 })
  );
  seawall.position.set(0, 0.2, 1022);
  group.add(seawall);

  // Stone stairs down to the dark sand beach at 3 spots
  for (const stx of [-42, 0, 42]) {
    for (let s = 0; s < 4; s++) {
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(7.5, 0.3, 1.2),
        new THREE.MeshStandardMaterial({ color: 0xa8a29e, roughness: 0.9 })
      );
      step.position.set(stx, 0.22 - s * 0.22, 1023.8 + s * 1.1);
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
  const darkSand = new THREE.Mesh(
    sandGeo,
    new THREE.MeshStandardMaterial({ color: 0x3b322b, roughness: 0.97, metalness: 0.02 })
  );
  darkSand.position.set(0, 0, 1057);
  darkSand.receiveShadow = true;
  group.add(darkSand);

  // Beach 30/4 foam strip
  const seaFoam304 = new THREE.Mesh(
    new THREE.PlaneGeometry(330, 5.2),
    new THREE.MeshBasicMaterial({ color: 0xc8e4ec, transparent: true, opacity: 0.34, depthWrite: false })
  );
  seaFoam304.rotation.x = -Math.PI / 2;
  seaFoam304.position.set(0, -0.34, 1068);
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
    const sz = 1015;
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
    for (const tx of [-2.8, 0, 2.8]) {
      const table = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.72, 1.1),
        new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x38bdf8 : 0xef4444, roughness: 0.55 })
      );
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
  bSign.position.set(0, 5.4, 1018);
  group.add(bSign);
  for (const bx of [-5.5, 5.5]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 5.6, 6), poleMat);
    p.position.set(bx, 2.8, 1018);
    group.add(p);
    addPole(bx, 1018, 0.3, 5.6);
  }

  // --- Dense InstancedMesh Mangrove Forest (Rừng Ngập Mặn Cần Giờ) ---
  // Generate tree positions avoiding roads, spurs, Monkey Island, Memorial & Beach 30/4
  const mangrovePositions: Array<{ x: number; z: number; scale: number; rot: number; tint: number }> = [];
  for (let z = CAN_GIO_START_Z + 12; z < 992; z += 10.5) {
    for (let x = -172; x <= 172; x += 11) {
      const jx = x + (rand() - 0.5) * 6.5;
      const jz = z + (rand() - 0.5) * 6.5;
      // Keep main Đường Rừng Sác road clear
      if (Math.abs(jx) < 13.5) continue;
      // Keep Đảo Khỉ spur & plaza clear
      if (jx < 0 && jx > -66 && Math.abs(jz - 795) < 9.5) continue;
      if (Math.hypot(jx - MONKEY_ISLAND_POS.x, jz - MONKEY_ISLAND_POS.z) < 30) continue;
      // Keep Memorial spur & plaza clear
      if (jx > 0 && jx < 60 && Math.abs(jz - 885) < 9.5) continue;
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
      wakeMesh,
      wakeMat,
      exhaustPosLocal: new THREE.Vector3(FERRY_DECK_WIDTH / 2 + 1.0, FERRY_DECK_Y + 8.1, -3.5),
      z: FERRY_Z_NHABE,
      northFlapAngle: 0,
      southFlapAngle: 1,
    },
    monkeys,
    grillSmokeSpots,
    containerYardSpots,
    seaFoam304,
  };
}

/**
 * Returns the ground height (y) inside the Southern Expansion, or null if outside its footprint.
 */
export function getExpansionGroundHeight(
  x: number,
  z: number,
  ferryZ: number,
  northFlapDown: boolean,
  southFlapDown: boolean
): number | null {
  // Ferry steel deck (accessible dynamically anywhere along Sông Soài Rạp!)
  const localFZ = z - ferryZ;
  if (Math.abs(x) <= FERRY_DECK_WIDTH / 2 - 0.3 && Math.abs(localFZ) <= FERRY_DECK_LENGTH / 2 + 0.5) {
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
  if (z >= CAN_GIO_START_Z && z <= 1022 && Math.abs(x) <= 190) {
    // Đảo Khỉ boardwalk deck
    if (x >= -64 && x <= -48 && Math.abs(z - 795) <= 4.6) return 0.34;
    // Đảo Khỉ creek bed
    if (x >= -63 && x <= -49 && Math.abs(z - 795) <= 48) return -1.8;
    // Memorial courtyard
    if (Math.abs(x - MEMORIAL_POS.x) <= 32 && Math.abs(z - MEMORIAL_POS.z) <= 31) return 0.12;
    return 0.04;
  }
  // Biển 30/4 dark sand sloped beach
  if (z > 1022 && z <= CAN_GIO_END_Z && Math.abs(x) <= 170) {
    const t = THREE.MathUtils.clamp((z - 1022) / 70, 0, 1);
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
  if (z > RIVER_SR_NORTH_Z && z < RIVER_SR_SOUTH_Z) return true; // Sông Soài Rạp
  if (z >= RIVER_SR_SOUTH_Z && z <= FERRY_SOUTH_END_Z && Math.abs(x) <= 44) return false;
  if (z >= CAN_GIO_START_Z && z <= 1068 && Math.abs(x) <= 190) {
    // Đảo Khỉ creek (except wooden boardwalk)
    if (x >= -63 && x <= -49 && Math.abs(z - 795) <= 48 && Math.abs(z - 795) > 4.6) {
      return true;
    }
    return false;
  }
  if (z > 1068) return true; // Biển 30/4 open water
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
  if (z >= 992 && z <= 1090 && Math.abs(x) <= 175) return 'Biển 30/4 · Cần Giờ';
  if (z >= CAN_GIO_START_Z && z <= 1090 && Math.abs(x) <= 195) return 'Đường Rừng Sác · Cần Giờ';
  return 'Biển Cần Giờ';
}
