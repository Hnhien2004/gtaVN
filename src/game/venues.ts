import * as THREE from 'three';
import { InteriorZone, WalkInWallCollider } from './interiors';

function createVenueSignTexture(title: string, subtitle: string, bg: string, accent: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, c.width - 16, c.height - 16);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, c.width / 2, 48);
    ctx.fillStyle = accent;
    ctx.font = 'bold 24px "Be Vietnam Pro", sans-serif';
    ctx.fillText(subtitle, c.width / 2, 92);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBoxCollider(
  cx: number,
  cz: number,
  rotY: number,
  lx: number,
  lz: number,
  lw: number,
  ld: number,
  height: number,
  isProp = false
): WalkInWallCollider {
  const cos = Math.round(Math.cos(rotY));
  const sin = Math.round(Math.sin(rotY));
  const wx = cx + lx * cos + lz * sin;
  const wz = cz - lx * sin + lz * cos;
  const ww = Math.abs(cos) === 1 ? lw : ld;
  const wd = Math.abs(cos) === 1 ? ld : lw;
  return {
    minX: wx - ww / 2,
    maxX: wx + ww / 2,
    minZ: wz - wd / 2,
    maxZ: wz + wd / 2,
    height,
    isProp,
  };
}

export interface BuiltGarageVenue {
  group: THREE.Group;
  walls: WalkInWallCollider[];
  bayPos: { x: number; z: number };
  washPos: { x: number; z: number };
  ring: THREE.Mesh;
  washRing: THREE.Mesh;
  washNozzleMat: THREE.MeshBasicMaterial;
  washStaffSpots: Array<{ x: number; z: number; yaw: number }>;
  mechStaffSpots: Array<{ x: number; z: number; yaw: number }>;
  bayHeading: number;
  washHeading: number;
}

/**
 * Dedicated off-road GARAGE SÀI GÒN & RỬA XE BỌT NƯỚC (rotY = PI faces North toward road z=70)
 */
export function createGarageAndWashVenue(cx: number, cz: number, rotY = Math.PI): BuiltGarageVenue {
  const group = new THREE.Group();
  group.position.set(cx, 0.14, cz);
  group.rotation.y = rotY;

  const lotMat = new THREE.MeshStandardMaterial({ color: 0x262b36, roughness: 0.88 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72, metalness: 0.25 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.45, metalness: 0.2 });
  const washMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.4, metalness: 0.35 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.75 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.65 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.62, metalness: 0.35 });

  // Paved concrete workshop lot (46m x 40m)
  const lot = new THREE.Mesh(new THREE.BoxGeometry(46, 0.12, 40), lotMat);
  lot.position.y = 0.06;
  lot.receiveShadow = true;
  group.add(lot);

  // Main Garage Workshop Building (west side in local space: x = -7, open drive-in +Z facing street)
  const gw = 20;
  const gd = 16;
  const gh = 6.2;
  const gCenterX = -7;
  const gCenterZ = -5;

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(gw, gh, 0.7), wallMat);
  backWall.position.set(gCenterX, gh / 2, gCenterZ - gd / 2);
  backWall.castShadow = true;
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.7, gh, gd), wallMat);
  leftWall.position.set(gCenterX - gw / 2, gh / 2, gCenterZ);
  leftWall.castShadow = true;
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.7, gh, gd), wallMat);
  rightWall.position.set(gCenterX + gw / 2, gh / 2, gCenterZ);
  rightWall.castShadow = true;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(gw + 1.2, 0.65, gd + 2.4), roofMat);
  roof.position.set(gCenterX, gh + 0.32, gCenterZ + 0.8);
  roof.castShadow = true;
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(gw + 1.4, 0.45, 0.35), trimMat);
  fascia.position.set(gCenterX, gh + 0.15, gCenterZ + gd / 2 + 1.9);
  const gSign = new THREE.Mesh(
    new THREE.PlaneGeometry(14.5, 3.0),
    new THREE.MeshBasicMaterial({
      map: createVenueSignTexture('GARAGE SÀI GÒN', 'SỬA CHỮA · ĐỘ XE · NÂNG CẤP', '#0d1f16', '#4ade80'),
      side: THREE.DoubleSide,
    })
  );
  gSign.position.set(gCenterX, gh + 2.15, gCenterZ + gd / 2 + 1.85);

  // Workshop props: red tool cabinet, spare tires, hydraulic lift rails & LED ceiling strips
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.0, 1.0), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 }));
  cabinet.position.set(gCenterX - 6.8, 1.05, gCenterZ - 6.4);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.9 });
  for (let i = 0; i < 3; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.18, 8, 14).rotateX(Math.PI / 2), tireMat);
    t.position.set(gCenterX + 7.2, 0.3 + i * 0.36, gCenterZ - 5.8);
    group.add(t);
  }
  for (const sx of [-2.4, 2.4]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 6.2), trimMat);
    rail.position.set(gCenterX + sx, 0.16, gCenterZ + 1.0);
    group.add(rail);
  }
  for (const lx of [-5.2, 0, 5.2]) {
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 11.0), new THREE.MeshBasicMaterial({ color: 0xe6fff0 }));
    led.position.set(gCenterX + lx, gh - 0.1, gCenterZ);
    group.add(led);
  }

  group.add(backWall, leftWall, rightWall, roof, fascia, gSign, cabinet);

  // Separate Foam Car Wash Bay (east side in local space: x = +12)
  const wCenterX = 12;
  const wCenterZ = -3;
  const washFloor = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 0.14, 13.5),
    new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.25, metalness: 0.15 })
  );
  washFloor.position.set(wCenterX, 0.08, wCenterZ);
  group.add(washFloor);

  const washNozzleMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  for (const az of [-3.5, 0, 3.5]) {
    const archL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 4.8, 0.55), washMat);
    archL.position.set(wCenterX - 4.4, 2.4, wCenterZ + az);
    const archR = archL.clone();
    archR.position.x = wCenterX + 4.4;
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.55, 0.65), washMat);
    archTop.position.set(wCenterX, 4.85, wCenterZ + az);
    const nozzleBar = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.16, 0.22), washNozzleMat);
    nozzleBar.position.set(wCenterX, 4.48, wCenterZ + az);
    group.add(archL, archR, archTop, nozzleBar);
  }
  const wSign = new THREE.Mesh(
    new THREE.PlaneGeometry(9.2, 2.2),
    new THREE.MeshBasicMaterial({
      map: createVenueSignTexture('RỬA XE BỌT NƯỚC', 'XỊT BỌT TUYẾT · SÁNG BÓNG', '#082338', '#38bdf8'),
      side: THREE.DoubleSide,
    })
  );
  wSign.position.set(wCenterX, 6.2, wCenterZ + 3.85);
  group.add(wSign);

  // Subtle floor ring at drive-in service apron (in front of workshop)
  const bayLocalX = gCenterX;
  const bayLocalZ = gCenterZ + 4.5;
  const ringGeo = new THREE.RingGeometry(3.2, 3.9, 28);
  ringGeo.rotateX(-Math.PI / 2);
  const ring = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  );
  ring.position.set(bayLocalX, 0.17, bayLocalZ);
  group.add(ring);

  // Separate cyan floor ring for Foam Car Wash Bay
  const washRingGeo = new THREE.RingGeometry(2.8, 3.4, 28);
  washRingGeo.rotateX(-Math.PI / 2);
  const washRing = new THREE.Mesh(
    washRingGeo,
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  );
  washRing.position.set(wCenterX, 0.17, wCenterZ + 0.5);
  group.add(washRing);

  // Curb bollards framing the driveway
  for (const bx of [-19, 19]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.1, 8), darkMat);
    post.position.set(bx, 0.55, 16.5);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.18, 8), steelMat);
    cap.position.set(bx, 1.1, 16.5);
    group.add(post, cap);
  }

  const cos = Math.round(Math.cos(rotY));
  const sin = Math.round(Math.sin(rotY));
  const toWorld = (lx: number, lz: number) => ({
    x: cx + lx * cos + lz * sin,
    z: cz - lx * sin + lz * cos,
  });

  const walls: WalkInWallCollider[] = [
    makeBoxCollider(cx, cz, rotY, gCenterX, gCenterZ - gd / 2, gw, 0.8, gh),
    makeBoxCollider(cx, cz, rotY, gCenterX - gw / 2, gCenterZ, 0.8, gd, gh),
    makeBoxCollider(cx, cz, rotY, gCenterX + gw / 2, gCenterZ, 0.8, gd, gh),
    makeBoxCollider(cx, cz, rotY, gCenterX - 6.8, gCenterZ - 6.4, 3.3, 1.1, 2.1, true),
  ];

  // Car wash arch legs
  for (const az of [-3.5, 0, 3.5]) {
    walls.push(makeBoxCollider(cx, cz, rotY, wCenterX - 4.4, wCenterZ + az, 0.65, 0.65, 4.8, true));
    walls.push(makeBoxCollider(cx, cz, rotY, wCenterX + 4.4, wCenterZ + az, 0.65, 0.65, 4.8, true));
  }

  return {
    group,
    walls,
    bayPos: toWorld(bayLocalX, bayLocalZ),
    washPos: toWorld(wCenterX, wCenterZ + 0.5),
    ring,
    washRing,
    washNozzleMat,
    washStaffSpots: [
      { ...toWorld(wCenterX - 3.1, wCenterZ + 0.4), yaw: Math.PI / 2 },
      { ...toWorld(wCenterX + 3.1, wCenterZ + 0.4), yaw: -Math.PI / 2 },
    ],
    mechStaffSpots: [
      { ...toWorld(bayLocalX - 3.4, bayLocalZ - 1.2), yaw: Math.PI / 2 },
      { ...toWorld(bayLocalX + 3.4, bayLocalZ - 1.2), yaw: -Math.PI / 2 },
    ],
    bayHeading: rotY === Math.PI ? Math.PI : 0,
    washHeading: rotY === Math.PI ? Math.PI : 0,
  };
}

export interface BuiltShowroomVenue {
  group: THREE.Group;
  walls: WalkInWallCollider[];
  entryPos: { x: number; z: number };
  spawnPos: { x: number; z: number; heading: number };
  ring: THREE.Mesh;
  turntables: THREE.Group[];
  staffSpots: Array<{ x: number; z: number; yaw: number; role: 'advisor' | 'attendant' }>;
  zone: InteriorZone;
}

/**
 * Completely separate Luxury Glass SHOWROOM SAIGON AUTO (rotY = PI faces North toward road z=70)
 */
export function createShowroomVenue(cx: number, cz: number, rotY = Math.PI): BuiltShowroomVenue {
  const group = new THREE.Group();
  group.position.set(cx, 0.14, cz);
  group.rotation.y = rotY;

  const w = 28;
  const d = 18;
  const h = 7.4;

  const marbleFloorMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.18 });
  const lotMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.72 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3, metalness: 0.7 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.26,
    roughness: 0.08,
    metalness: 0.35,
  });

  // Forecourt plaza
  const lot = new THREE.Mesh(new THREE.BoxGeometry(46, 0.12, 42), lotMat);
  lot.position.y = 0.06;
  lot.receiveShadow = true;
  group.add(lot);

  // Polished showroom interior marble slab
  const bz = -4;
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, d), marbleFloorMat);
  floor.position.set(0, 0.1, bz);
  floor.receiveShadow = true;
  group.add(floor);

  // Solid back wall + glass sides & open wide front entrance
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.65), frameMat);
  backWall.position.set(0, h / 2, bz - d / 2);
  backWall.castShadow = true;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, 0.7, d + 2.2), frameMat);
  roof.position.set(0, h + 0.35, bz + 0.6);
  roof.castShadow = true;
  const goldBand = new THREE.Mesh(new THREE.BoxGeometry(w + 1.6, 0.32, d + 2.4), goldMat);
  goldBand.position.set(0, h + 0.72, bz + 0.6);

  const leftGlass = new THREE.Mesh(new THREE.BoxGeometry(0.18, h, d), glassMat);
  leftGlass.position.set(-w / 2, h / 2, bz);
  const rightGlass = leftGlass.clone();
  rightGlass.position.x = w / 2;
  const frontGlassL = new THREE.Mesh(new THREE.BoxGeometry(9.5, h, 0.18), glassMat);
  frontGlassL.position.set(-w / 2 + 4.75, h / 2, bz + d / 2);
  const frontGlassR = frontGlassL.clone();
  frontGlassR.position.x = w / 2 - 4.75;

  // Steel corner columns
  for (const px of [-w / 2, -4.5, 4.5, w / 2]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, h, 0.45), frameMat);
    col.position.set(px, h / 2, bz + d / 2);
    group.add(col);
  }

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(18.0, 3.2),
    new THREE.MeshBasicMaterial({
      map: createVenueSignTexture('SHOWROOM SAIGON AUTO', 'XEM · MUA · ĐỔI SIÊU XE & MÔ-TÔ', '#0d1526', '#fbbf24'),
      side: THREE.DoubleSide,
    })
  );
  sign.position.set(0, h + 2.45, bz + d / 2 + 1.6);

  group.add(backWall, roof, goldBand, leftGlass, rightGlass, frontGlassL, frontGlassR, sign);

  // Distance-culled interior showcase furniture & glowing turntables
  const fg = new THREE.Group();
  const turntables: THREE.Group[] = [];
  for (const tx of [-7.8, 0, 7.8]) {
    const plinth = new THREE.Group();
    plinth.position.set(tx, 0.24, bz - 0.8);
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.4, 0.28, 24),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.22, metalness: 0.45 })
    );
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(3.32, 0.06, 8, 28).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: tx === 0 ? 0xfbbf24 : 0x38bdf8 })
    );
    rim.position.y = 0.14;
    plinth.add(disc, rim);
    fg.add(plinth);
    turntables.push(plinth);

    // Overhead recessed showroom light halo (zero PointLight cost)
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(1.8, 2.2, 20).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
    );
    halo.position.set(tx, h - 0.08, bz - 0.8);
    fg.add(halo);
  }
  const desk = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.05, 1.3), goldMat);
  desk.position.set(0, 0.65, bz - 6.8);
  fg.add(desk);
  group.add(fg);

  // Interactive entry ring in front of the glass showroom doors
  const entryLocalZ = bz + d / 2 + 4.2;
  const ringGeo = new THREE.RingGeometry(2.6, 3.2, 28);
  ringGeo.rotateX(-Math.PI / 2);
  const ring = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
  );
  ring.position.set(0, 0.18, entryLocalZ);
  group.add(ring);

  const cos = Math.round(Math.cos(rotY));
  const sin = Math.round(Math.sin(rotY));
  const toWorld = (lx: number, lz: number) => ({
    x: cx + lx * cos + lz * sin,
    z: cz - lx * sin + lz * cos,
  });

  const walls: WalkInWallCollider[] = [
    makeBoxCollider(cx, cz, rotY, 0, bz - d / 2, w, 0.75, h),
    makeBoxCollider(cx, cz, rotY, -w / 2, bz, 0.5, d, h),
    makeBoxCollider(cx, cz, rotY, w / 2, bz, 0.5, d, h),
    makeBoxCollider(cx, cz, rotY, -w / 2 + 4.75, bz + d / 2, 9.5, 0.45, h),
    makeBoxCollider(cx, cz, rotY, w / 2 - 4.75, bz + d / 2, 9.5, 0.45, h),
    makeBoxCollider(cx, cz, rotY, 0, bz - 6.8, 5.4, 1.5, 1.2, true),
  ];

  const halfW = w / 2 - 0.6;
  const halfD = d / 2 - 0.6;
  const worldCenter = toWorld(0, bz);

  return {
    group,
    walls,
    entryPos: toWorld(0, entryLocalZ),
    spawnPos: { ...toWorld(0, entryLocalZ + 6.5), heading: rotY === Math.PI ? Math.PI : 0 },
    ring,
    turntables,
    staffSpots: [
      { ...toWorld(0, bz - 8.1), yaw: rotY === Math.PI ? Math.PI : 0, role: 'advisor' },
      { ...toWorld(-4.6, bz + 1.8), yaw: rotY === Math.PI ? Math.PI - 0.45 : -0.45, role: 'attendant' },
      { ...toWorld(4.8, bz + 1.6), yaw: rotY === Math.PI ? Math.PI + 0.45 : 0.45, role: 'attendant' },
    ],
    zone: {
      id: 'showroom',
      name: 'Showroom Saigon Auto',
      minX: worldCenter.x - halfW,
      maxX: worldCenter.x + halfW,
      minZ: worldCenter.z - halfD,
      maxZ: worldCenter.z + halfD,
      centerX: worldCenter.x,
      centerZ: worldCenter.z,
      ceilingY: h,
      furnitureGroup: fg,
    },
  };
}

export interface BuiltNightclubVenue {
  group: THREE.Group;
  walls: WalkInWallCollider[];
  entryPos: { x: number; z: number };
  counterPos: { x: number; z: number };
  danceCenter: { x: number; z: number };
  dancerSpots: Array<{ x: number; z: number; yaw: number }>;
  bartenderSpot: { x: number; z: number; yaw: number };
  djSpot: { x: number; z: number; yaw: number };
  parkedSpots: Array<{ x: number; z: number; heading: number }>;
  danceTiles: THREE.MeshBasicMaterial[];
  lasers: THREE.Mesh[];
  zone: InteriorZone;
}

/**
 * Walk-in Nightclub BAR (SÀI GÒN NIGHTCLUB) facing South (+Z) toward road z=-70 & Nhà Thờ Đức Bà
 */
export function createNightclubVenue(cx: number, cz: number, rotY = 0): BuiltNightclubVenue {
  const group = new THREE.Group();
  group.position.set(cx, 0.14, cz);
  group.rotation.y = rotY;

  const w = 26;
  const d = 20;
  const h = 6.8;
  const bz = -5;

  const darkWallMat = new THREE.MeshStandardMaterial({ color: 0x160f24, roughness: 0.72, metalness: 0.25 });
  const lotMat = new THREE.MeshStandardMaterial({ color: 0x1a1626, roughness: 0.85 });
  const neonPinkMat = new THREE.MeshBasicMaterial({ color: 0xff2d85 });
  const neonCyanMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
  const velvetMat = new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.9 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x3b1d2e, roughness: 0.55 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.28, metalness: 0.78 });

  // Exterior plaza & front parking apron
  const lot = new THREE.Mesh(new THREE.BoxGeometry(46, 0.12, 46), lotMat);
  lot.position.y = 0.06;
  lot.receiveShadow = true;
  group.add(lot);

  // Red VIP carpet running out of the doorway
  const carpet = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.08, 10.5), velvetMat);
  carpet.position.set(0, 0.15, bz + d / 2 + 4.2);
  group.add(carpet);

  // Dark nightclub shell with wide 6m doorway on +Z
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(w - 0.1, 0.18, d - 0.1),
    new THREE.MeshStandardMaterial({ color: 0x0f0b18, roughness: 0.35, metalness: 0.3 })
  );
  floor.position.set(0, 0.09, bz);
  floor.receiveShadow = true;

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.65), darkWallMat);
  backWall.position.set(0, h / 2, bz - d / 2);
  backWall.castShadow = true;
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.65, h, d), darkWallMat);
  leftWall.position.set(-w / 2, h / 2, bz);
  const rightWall = leftWall.clone();
  rightWall.position.x = w / 2;

  const doorW = 6.2;
  const sideW = (w - doorW) / 2;
  const frontL = new THREE.Mesh(new THREE.BoxGeometry(sideW, h, 0.65), darkWallMat);
  frontL.position.set(-doorW / 2 - sideW / 2, h / 2, bz + d / 2);
  const frontR = frontL.clone();
  frontR.position.x = doorW / 2 + sideW / 2;
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.4, 2.0, 0.72), darkWallMat);
  lintel.position.set(0, h - 1.0, bz + d / 2);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.55, d + 1.2), darkWallMat);
  roof.position.set(0, h + 0.25, bz + 0.3);
  roof.castShadow = true;

  // Exterior neon trims & bold Saigon Nightclub marquee sign
  const trimTop = new THREE.Mesh(new THREE.BoxGeometry(w + 1.0, 0.22, 0.28), neonPinkMat);
  trimTop.position.set(0, h + 0.55, bz + d / 2 + 0.85);
  const trimDoor = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.8, 0.22, 0.28), neonCyanMat);
  trimDoor.position.set(0, h - 2.0, bz + d / 2 + 0.42);
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(16.0, 3.2),
    new THREE.MeshBasicMaterial({
      map: createVenueSignTexture('SÀI GÒN NIGHTCLUB', 'BAR · DJ · SÀN NHẢY ĐÊM', '#180826', '#ff4f9a'),
      side: THREE.DoubleSide,
    })
  );
  sign.position.set(0, h + 2.35, bz + d / 2 + 0.8);

  group.add(floor, backWall, leftWall, rightWall, frontL, frontR, lintel, roof, trimTop, trimDoor, sign);

  // Interior distance-culled group: dance floor, DJ booth, laser beams, bartender counter & bottles
  const fg = new THREE.Group();
  const danceTiles: THREE.MeshBasicMaterial[] = [];
  const tileColors = [0xff2d85, 0x38bdf8, 0xa855f7, 0xfbbf24];
  for (let gx = 0; gx < 4; gx++) {
    for (let gz = 0; gz < 4; gz++) {
      const mat = new THREE.MeshBasicMaterial({ color: tileColors[(gx + gz) % tileColors.length] });
      danceTiles.push(mat);
      const tile = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 1.9), mat);
      tile.position.set(-3.0 + gx * 2.0, 0.2, bz - 0.5 + (-3.0 + gz * 2.0));
      fg.add(tile);
    }
  }

  // DJ Booth + massive speakers at north end of dance floor
  const djDesk = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.45, 1.6), woodMat);
  djDesk.position.set(0, 0.88, bz - 7.4);
  const djGlow = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.24, 0.14), neonCyanMat);
  djGlow.position.set(0, 1.25, bz - 6.55);
  fg.add(djDesk, djGlow);
  for (const sx of [-4.2, 4.2]) {
    const spk = new THREE.Mesh(new THREE.BoxGeometry(1.8, 3.2, 1.4), darkWallMat);
    spk.position.set(sx, 1.75, bz - 7.6);
    const woofer = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.15, 12).rotateX(Math.PI / 2), neonPinkMat);
    woofer.position.set(sx, 2.2, bz - 6.85);
    fg.add(spk, woofer);
  }

  // Bartender Drink Counter (`Quầy rót rượu`) along East interior wall
  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.22, 10.2), woodMat);
  counter.position.set(8.6, 0.72, bz + 0.5);
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 10.5), goldMat);
  counterTop.position.set(8.6, 1.38, bz + 0.5);
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.6, 8.8), woodMat);
  shelf.position.set(11.6, 1.8, bz + 0.5);
  fg.add(counter, counterTop, shelf);
  // Glowing liquor bottles on shelf
  const bottleColors = [0xf59e0b, 0xff2d85, 0x38bdf8, 0x4ade80, 0xfef08a];
  for (let b = 0; b < 10; b++) {
    const bottle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.14, 0.55, 8),
      new THREE.MeshBasicMaterial({ color: bottleColors[b % bottleColors.length] })
    );
    bottle.position.set(11.4, 2.3 + (b % 2) * 0.75, bz - 3.0 + b * 0.76);
    fg.add(bottle);
  }
  // Bar stools in front of counter
  for (const sz of [-3.2, -1.0, 1.2, 3.4]) {
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.78, 10), goldMat);
    stool.position.set(6.9, 0.5, bz + sz);
    fg.add(stool);
  }

  // VIP lounge booths along West wall
  for (const sz of [-2.8, 2.4]) {
    const sofa = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.85, 4.2), velvetMat);
    sofa.position.set(-10.2, 0.52, bz + sz);
    const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.58, 2.4), woodMat);
    tbl.position.set(-8.1, 0.42, bz + sz);
    fg.add(sofa, tbl);
  }

  // Rotating lightweight additive laser cones hanging from club ceiling
  const lasers: THREE.Mesh[] = [];
  const laserGeo = new THREE.ConeGeometry(1.8, 6.2, 10, 1, true);
  laserGeo.translate(0, -3.1, 0);
  const laserColors = [0xff2d85, 0x22d3ee, 0xa855f7, 0xfacc15];
  for (let i = 0; i < 4; i++) {
    const lMat = new THREE.MeshBasicMaterial({
      color: laserColors[i],
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const cone = new THREE.Mesh(laserGeo, lMat);
    cone.position.set(-4.5 + i * 3.0, h - 0.35, bz - 1.5 + (i % 2) * 2.2);
    fg.add(cone);
    lasers.push(cone);
  }

  group.add(fg);

  const cos = Math.round(Math.cos(rotY));
  const sin = Math.round(Math.sin(rotY));
  const toWorld = (lx: number, lz: number) => ({
    x: cx + lx * cos + lz * sin,
    z: cz - lx * sin + lz * cos,
  });

  const walls: WalkInWallCollider[] = [
    makeBoxCollider(cx, cz, rotY, 0, bz - d / 2, w, 0.75, h),
    makeBoxCollider(cx, cz, rotY, -w / 2, bz, 0.75, d, h),
    makeBoxCollider(cx, cz, rotY, w / 2, bz, 0.75, d, h),
    makeBoxCollider(cx, cz, rotY, -doorW / 2 - sideW / 2, bz + d / 2, sideW, 0.75, h),
    makeBoxCollider(cx, cz, rotY, doorW / 2 + sideW / 2, bz + d / 2, sideW, 0.75, h),
    makeBoxCollider(cx, cz, rotY, 0, bz - 7.4, 5.4, 1.8, 1.5, true), // DJ desk
    makeBoxCollider(cx, cz, rotY, 8.6, bz + 0.5, 1.9, 10.5, 1.4, true), // Bar counter
    makeBoxCollider(cx, cz, rotY, -10.2, bz - 2.8, 2.3, 4.3, 1.1, true),
    makeBoxCollider(cx, cz, rotY, -10.2, bz + 2.4, 2.3, 4.3, 1.1, true),
  ];

  const halfW = w / 2 - 0.6;
  const halfD = d / 2 - 0.6;
  const worldCenter = toWorld(0, bz);

  return {
    group,
    walls,
    entryPos: toWorld(0, bz + d / 2 + 3.2),
    counterPos: toWorld(6.0, bz + 0.5),
    danceCenter: toWorld(0, bz - 0.5),
    dancerSpots: [
      { ...toWorld(-2.4, bz - 2.2), yaw: 0.3 },
      { ...toWorld(2.2, bz - 2.0), yaw: -0.4 },
      { ...toWorld(-1.8, bz + 1.4), yaw: 0.8 },
      { ...toWorld(1.9, bz + 1.1), yaw: -0.9 },
      { ...toWorld(0.0, bz - 3.6), yaw: 0 },
    ],
    bartenderSpot: { ...toWorld(10.3, bz + 0.5), yaw: -Math.PI / 2 },
    djSpot: { ...toWorld(0, bz - 8.6), yaw: 0 },
    parkedSpots: [
      { ...toWorld(-11.5, bz + d / 2 + 9.2), heading: 0.2 },
      { ...toWorld(-6.8, bz + d / 2 + 9.8), heading: -0.1 },
      { ...toWorld(8.0, bz + d / 2 + 9.4), heading: -0.25 },
      { ...toWorld(13.2, bz + d / 2 + 8.8), heading: 0.15 },
    ],
    danceTiles,
    lasers,
    zone: {
      id: 'nightclub',
      name: 'Sài Gòn Nightclub (Quán BAR)',
      minX: worldCenter.x - halfW,
      maxX: worldCenter.x + halfW,
      minZ: worldCenter.z - halfD,
      maxZ: worldCenter.z + halfD,
      centerX: worldCenter.x,
      centerZ: worldCenter.z,
      ceilingY: h,
      furnitureGroup: fg,
    },
  };
}

export interface BuiltNguyenHueEvents {
  root: THREE.Group;
  center: { x: number; z: number };
  datingGroup: THREE.Group;
  concertGroup: THREE.Group;
  holidayGroup: THREE.Group;
  datingSpots: Array<{ x: number; z: number; yaw: number }>;
  concertSingerSpot: { x: number; z: number; yaw: number };
  concertCrowdSpots: Array<{ x: number; z: number; yaw: number }>;
  holidaySpots: Array<{ x: number; z: number; yaw: number }>;
}

/**
 * Real-life toggleable events on Phố đi bộ Nguyễn Huệ (centered at x=35, z=-35)
 */
export function createNguyenHueEventProps(cx = 35, cz = -35): BuiltNguyenHueEvents {
  const root = new THREE.Group();
  root.position.set(cx, 0.16, cz);

  // 1. Ghép đôi hẹn hò (Heart Arch + Bistro Table + Flowers)
  const datingGroup = new THREE.Group();
  const pinkMat = new THREE.MeshBasicMaterial({ color: 0xff4f9a });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.28, metalness: 0.72 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  const arch = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.18, 10, 24, Math.PI), pinkMat);
  arch.position.set(0, 0.3, -2.5);
  const archL = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.4, 8), goldMat);
  archL.position.set(-2.6, 0.7, -2.5);
  const archR = archL.clone();
  archR.position.x = 2.6;
  const datingSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 1.4),
    new THREE.MeshBasicMaterial({
      map: createVenueSignTexture('GHÉP ĐÔI HẸN HÒ', 'NGUYỄN HUỆ · GẶP GỠ CUỐI TUẦN', '#2a0a1e', '#ff6aa8'),
      side: THREE.DoubleSide,
    })
  );
  datingSign.position.set(0, 4.05, -2.5);
  datingGroup.add(arch, archL, archR, datingSign);
  for (const tx of [-2.4, 2.4]) {
    const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.08, 14), whiteMat);
    tbl.position.set(tx, 0.82, 0.8);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.26, 0.82, 10), goldMat);
    leg.position.set(tx, 0.41, 0.8);
    const bouquet = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), pinkMat);
    bouquet.position.set(tx, 1.0, 0.8);
    datingGroup.add(tbl, leg, bouquet);
  }
  const dRing = new THREE.Mesh(
    new THREE.RingGeometry(3.2, 3.65, 28).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xff4f9a, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
  );
  dRing.position.set(0, 0.06, 0.4);
  datingGroup.add(dRing);
  datingGroup.visible = false;
  root.add(datingGroup);

  // 2. Ca sĩ hát đường phố (Mini Stage + Speakers + Warm Lighting + Mic Stand)
  const concertGroup = new THREE.Group();
  const stageMat = new THREE.MeshStandardMaterial({ color: 0x1e1b2e, roughness: 0.55, metalness: 0.35 });
  const stage = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.55, 4.4), stageMat);
  stage.position.set(0, 0.28, -2.2);
  stage.castShadow = true;
  const stageTrim = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.14, 0.18), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
  stageTrim.position.set(0, 0.55, 0.02);
  const cSign = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 1.5),
    new THREE.MeshBasicMaterial({
      map: createVenueSignTexture('ĐÊM NHẠC ĐƯỜNG PHỐ', 'ACOUSTIC LIVE · NGUYỄN HUỆ', '#171029', '#fbbf24'),
      side: THREE.DoubleSide,
    })
  );
  cSign.position.set(0, 4.2, -3.9);
  for (const sx of [-3.3, 3.3]) {
    const truss = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.0, 0.28), goldMat);
    truss.position.set(sx, 2.2, -3.9);
    const spk = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 0.9), stageMat);
    spk.position.set(sx, 1.45, -1.6);
    const woofer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.1, 12).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    woofer.position.set(sx, 1.75, -1.12);
    concertGroup.add(truss, spk, woofer);
  }
  const micPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.55, 8), goldMat);
  micPole.position.set(0, 1.32, -1.2);
  const cRing = new THREE.Mesh(
    new THREE.RingGeometry(3.8, 4.3, 28).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
  );
  cRing.position.set(0, 0.06, 2.0);
  concertGroup.add(stage, stageTrim, cSign, micPole, cRing);
  concertGroup.visible = false;
  root.add(concertGroup);

  // 3. Bán đồ ngày lễ (Festive Red/Gold Market Stalls + Glowing Lanterns)
  const holidayGroup = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 });
  const lanternMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const stallXs = [-4.6, 0, 4.6];
  for (const sx of stallXs) {
    const desk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.95, 1.25), redMat);
    desk.position.set(sx, 0.48, -2.4);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.24, 1.9), goldMat);
    awning.position.set(sx, 2.65, -2.35);
    const pL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.6, 0.14), goldMat);
    pL.position.set(sx - 1.2, 1.3, -1.8);
    const pR = pL.clone();
    pR.position.x = sx + 1.2;
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), lanternMat);
    lantern.position.set(sx, 2.28, -1.5);
    holidayGroup.add(desk, awning, pL, pR, lantern);
  }
  const hSign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 1.5),
    new THREE.MeshBasicMaterial({
      map: createVenueSignTexture('PHỐ LỄ HỘI SÀI GÒN', 'QUÀ TẶNG · ẨM THỰC · ĐÈN LỒNG', '#3b0a0a', '#fde047'),
      side: THREE.DoubleSide,
    })
  );
  hSign.position.set(0, 3.85, -2.5);
  const hRing = new THREE.Mesh(
    new THREE.RingGeometry(3.6, 4.1, 28).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
  );
  hRing.position.set(0, 0.06, 0.5);
  holidayGroup.add(hSign, hRing);
  holidayGroup.visible = false;
  root.add(holidayGroup);

  return {
    root,
    center: { x: cx, z: cz },
    datingGroup,
    concertGroup,
    holidayGroup,
    datingSpots: [
      { x: cx - 1.6, z: cz + 0.6, yaw: 0.4 },
      { x: cx + 1.6, z: cz + 0.6, yaw: -0.4 },
      { x: cx - 2.9, z: cz + 1.6, yaw: 0.8 },
      { x: cx + 2.9, z: cz + 1.6, yaw: -0.8 },
    ],
    concertSingerSpot: { x: cx, z: cz - 1.9, yaw: 0 },
    concertCrowdSpots: [
      { x: cx - 2.2, z: cz + 2.0, yaw: Math.PI - 0.3 },
      { x: cx - 0.7, z: cz + 2.6, yaw: Math.PI - 0.1 },
      { x: cx + 0.8, z: cz + 2.5, yaw: Math.PI + 0.1 },
      { x: cx + 2.3, z: cz + 1.9, yaw: Math.PI + 0.3 },
    ],
    holidaySpots: [
      { x: cx - 4.6, z: cz - 0.7, yaw: 0 },
      { x: cx, z: cz - 0.7, yaw: 0 },
      { x: cx + 4.6, z: cz - 0.7, yaw: 0 },
      { x: cx - 2.2, z: cz + 1.2, yaw: Math.PI },
    ],
  };
}
