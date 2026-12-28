import * as THREE from 'three';
import { ProceduralTexturePack } from './textures';

export interface InteriorZone {
  id: string;
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  centerX: number;
  centerZ: number;
  ceilingY: number;
  furnitureGroup: THREE.Group;
}

export interface WalkInWallCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
  isProp?: boolean;
}

export type WalkInKind = 'cafe' | 'taphoa' | 'pho' | 'nhapho';

export interface BuiltWalkInBuilding {
  group: THREE.Group;
  walls: WalkInWallCollider[];
  zone: InteriorZone;
}

/**
 * Helper to transform local AABB (centered at 0,0) by world position & 90-degree Y rotation.
 * Only multiples of PI/2 are used so axis-aligned colliders remain exact and zero-cost.
 */
function transformLocalBox(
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

const _intGlassMat = new THREE.MeshStandardMaterial({
  color: 0xbfe7ff,
  transparent: true,
  opacity: 0.34,
  roughness: 0.08,
  metalness: 0.25,
});
const _intShutterMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.52, metalness: 0.65 });
const _intTankMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.32, metalness: 0.78 });
const _intUpperWinMat = new THREE.MeshStandardMaterial({
  color: 0x334155,
  emissive: 0xffd58a,
  emissiveIntensity: 0.25,
  roughness: 0.2,
});
const _intAcMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.62 });
const _intMatMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.95 });
const _intWoodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.65 });
const _intDarkWoodMat = new THREE.MeshStandardMaterial({ color: 0x452814, roughness: 0.72 });
const _intMetalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.78 });
const _intPlasticBlueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.55 });
const _intPlasticRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 });

/**
 * Builds one of 4 authentic walkable Vietnamese buildings with open doorway (+Z in local space),
 * split AABB wall colliders, exterior shophouse styling, and a toggleable interior furniture group
 * (automatically culled when player > 68m away for rock-solid 60 FPS on web).
 */
export function createWalkInBuilding(
  kind: WalkInKind,
  cx: number,
  cz: number,
  rotY: number,
  textures: ProceduralTexturePack
): BuiltWalkInBuilding {
  const group = new THREE.Group();
  group.position.set(cx, 0.14, cz);
  group.rotation.y = rotY;

  const w = 14.0;
  const d = 12.6;
  const wallH = 5.4;
  const upperH = kind === 'nhapho' ? 6.2 : 4.8;
  const wallT = 0.55;
  const doorW = 4.6; // Wide smooth walk-in entrance
  const sideFrontW = (w - doorW) / 2;

  const palette =
    kind === 'cafe'
      ? { ext: 0xd9c2a3, inner: 0x3f2d21, trim: 0x5c3d2e, awning: 0x92400e, signIdx: 0, label: 'Quán Cà Phê Sài Gòn' }
      : kind === 'taphoa'
      ? { ext: 0xd9f0dc, inner: 0xedf6f0, trim: 0x166534, awning: 0x15803d, signIdx: 1, label: 'Tiệm Tạp Hóa 24H' }
      : kind === 'pho'
      ? { ext: 0xf4dca8, inner: 0xf9efd8, trim: 0x991b1b, awning: 0xb91c1c, signIdx: 2, label: 'Quán Phở & Bánh Mì' }
      : { ext: 0xe5e7eb, inner: 0xf1ece3, trim: 0x334155, awning: 0x475569, signIdx: 4, label: 'Nhà Phố Hiện Đại' };

  const extMat = new THREE.MeshStandardMaterial({ color: palette.ext, roughness: 0.78 });
  const innerMat = new THREE.MeshStandardMaterial({ color: palette.inner, roughness: 0.85 });
  const trimMat = new THREE.MeshStandardMaterial({ color: palette.trim, roughness: 0.6 });
  const awningMat = new THREE.MeshStandardMaterial({ color: palette.awning, roughness: 0.75 });
  const floorMat = new THREE.MeshStandardMaterial({
    map: kind === 'cafe' || kind === 'nhapho' ? textures.interiorWoodFloor : textures.interiorTileFloor,
    roughness: 0.68,
  });
  const warmGlowMat = new THREE.MeshBasicMaterial({ color: kind === 'taphoa' ? 0xe0f2fe : 0xffdf9a });

  // Ground floor slab slightly raised above sidewalk (zero Z-fighting)
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.16, d - 0.1), floorMat);
  floor.position.y = 0.08;
  floor.receiveShadow = true;
  group.add(floor);

  // Split shell walls leaving a wide +Z open entrance doorway
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, wallT), extMat);
  backWall.position.set(0, wallH / 2, -d / 2 + wallT / 2);
  backWall.receiveShadow = true;

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, d), extMat);
  leftWall.position.set(-w / 2 + wallT / 2, wallH / 2, 0);
  leftWall.receiveShadow = true;

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, d), extMat);
  rightWall.position.set(w / 2 - wallT / 2, wallH / 2, 0);
  rightWall.receiveShadow = true;

  const frontLeft = new THREE.Mesh(new THREE.BoxGeometry(sideFrontW, wallH, wallT), extMat);
  frontLeft.position.set(-doorW / 2 - sideFrontW / 2, wallH / 2, d / 2 - wallT / 2);
  frontLeft.receiveShadow = true;

  const frontRight = new THREE.Mesh(new THREE.BoxGeometry(sideFrontW, wallH, wallT), extMat);
  frontRight.position.set(doorW / 2 + sideFrontW / 2, wallH / 2, d / 2 - wallT / 2);
  frontRight.receiveShadow = true;

  // Header lintel above open doorway
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.3, 1.35, wallT + 0.06), extMat);
  lintel.position.set(0, wallH - 0.68, d / 2 - wallT / 2);

  // Warm interior ceiling slab (hides upper story void when inside)
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.24, d - 0.2), innerMat);
  ceiling.position.set(0, wallH, 0);

  // Subtle exterior storefront windows on front flanks (look straight inside!)
  for (const sx of [-doorW / 2 - sideFrontW / 2, doorW / 2 + sideFrontW / 2]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(sideFrontW * 0.72, 2.2, 0.66), _intGlassMat);
    win.position.set(sx, 2.3, d / 2 - wallT / 2);
    group.add(win);
  }

  // Rolling steel shutter partially raised at top of entrance (iconic VN shophouse!)
  const shutter = new THREE.Mesh(
    new THREE.BoxGeometry(doorW - 0.1, 0.65, 0.14),
    _intShutterMat
  );
  shutter.position.set(0, wallH - 1.35, d / 2 - 0.18);

  // Upper residential floor + Vietnamese iron balcony & corrugated tin awning (mái tôn)
  const upperBox = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, upperH, d + 0.1), extMat);
  upperBox.position.set(0, wallH + upperH / 2 + 0.08, 0);
  upperBox.castShadow = true;
  upperBox.receiveShadow = true;

  // Roof parapet & water tank
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.55, d + 0.5), trimMat);
  roofCap.position.set(0, wallH + upperH + 0.35, 0);
  const waterTank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 0.9, 1.5, 10),
    _intTankMat
  );
  waterTank.position.set(-3.4, wallH + upperH + 1.3, -2.5);

  // Sloped corrugated awning (mái tôn) protruding over sidewalk
  const awning = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.18, 3.0), awningMat);
  awning.position.set(0, wallH - 0.4, d / 2 + 1.3);
  awning.rotation.x = 0.24;

  // Balcony deck + iron rail
  const balcFloor = new THREE.Mesh(new THREE.BoxGeometry(w - 1.6, 0.24, 1.5), trimMat);
  balcFloor.position.set(0, wallH + 0.25, d / 2 + 0.65);
  const balcRail = new THREE.Mesh(new THREE.BoxGeometry(w - 1.6, 0.95, 0.12), trimMat);
  balcRail.position.set(0, wallH + 0.85, d / 2 + 1.32);

  // Crisp Vietnamese shopfront signboard
  const signTex = textures.vnShopSigns[palette.signIdx % textures.vnShopSigns.length];
  const signBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(8.8, 2.0),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  signBoard.position.set(0, wallH + 1.4, d / 2 + 0.12);

  // Upper facade windows & AC condenser box
  for (const wx of [-4.2, 0, 4.2]) {
    const uWin = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 2.3, 0.25),
      _intUpperWinMat
    );
    uWin.position.set(wx, wallH + 2.6, d / 2 + 0.08);
    group.add(uWin);
  }
  const acUnit = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.72, 0.55),
    _intAcMat
  );
  acUnit.position.set(5.4, wallH + 1.6, d / 2 + 0.35);

  group.add(
    backWall,
    leftWall,
    rightWall,
    frontLeft,
    frontRight,
    lintel,
    ceiling,
    shutter,
    upperBox,
    roofCap,
    waterTank,
    awning,
    balcFloor,
    balcRail,
    signBoard,
    acUnit
  );

  // Welcome floor mat just inside the doorway
  const mat = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.05, 1.4),
    _intMatMat
  );
  mat.position.set(0, 0.18, d / 2 - 1.1);
  group.add(mat);

  // Build distance-culled interior furniture group (toggled visible when player < 68m!)
  const fg = new THREE.Group();
  const woodMat = _intWoodMat;
  const darkWoodMat = _intDarkWoodMat;
  const metalMat = _intMetalMat;

  // Ceiling recessed warm LED strips (zero PointLight cost!)
  for (const lz of [-2.8, 1.4]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.12, 0.42), warmGlowMat);
    strip.position.set(0, wallH - 0.18, lz);
    fg.add(strip);
  }

  if (kind === 'cafe') {
    // Espresso counter + menu board + coffee machine
    const counter = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.15, 1.35), darkWoodMat);
    counter.position.set(0, 0.68, -3.6);
    const machine = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.72, 0.8), metalMat);
    machine.position.set(-1.6, 1.62, -3.6);
    const menu = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.6, 0.16), new THREE.MeshBasicMaterial({ map: textures.vnShopSigns[0] }));
    menu.position.set(0, 3.6, -d / 2 + 0.75);
    fg.add(counter, machine, menu);

    // Cozy tables & stools inside
    for (const [tx, tz] of [[-4.2, 1.0], [4.2, 1.0], [-4.2, -1.2], [4.2, -1.2]]) {
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.08, 10), woodMat);
      top.position.set(tx, 0.82, tz);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.24, 0.78, 8), darkWoodMat);
      ped.position.set(tx, 0.44, tz);
      fg.add(top, ped);
      for (const sx of [-0.95, 0.95]) {
        const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.48, 8), woodMat);
        stool.position.set(tx + sx, 0.36, tz);
        fg.add(stool);
      }
    }
    // Corner potted monstera plant
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.75, 8), new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 }));
    pot.position.set(5.6, 0.48, -4.6);
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 0), new THREE.MeshStandardMaterial({ color: 0x2f7a44, roughness: 0.82 }));
    bush.position.set(5.6, 1.38, -4.6);
    fg.add(pot, bush);
  } else if (kind === 'taphoa') {
    // Stocked grocery shelves + checkout counter + glowing beverage fridge
    const shelfMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, metalness: 0.35 });
    const stockColors = [0xef4444, 0xf59e0b, 0x22c55e, 0x38bdf8, 0xf97316, 0xa855f7];
    for (const sx of [-4.6, 0, 4.6]) {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.5, 4.6), shelfMat);
      rack.position.set(sx, 1.35, -1.6);
      fg.add(rack);
      for (let tier = 0; tier < 3; tier++) {
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(1.22, 0.42, 4.0),
          new THREE.MeshStandardMaterial({ color: stockColors[(tier + Math.abs(sx)) % stockColors.length], roughness: 0.65 })
        );
        box.position.set(sx, 0.75 + tier * 0.72, -1.6);
        fg.add(box);
      }
    }
    const fridge = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.6, 0.9), new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.42 }));
    fridge.position.set(-2.5, 1.4, -5.2);
    const desk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.0, 1.1), woodMat);
    desk.position.set(4.1, 0.6, 2.6);
    fg.add(fridge, desk);
  } else if (kind === 'pho') {
    // Stainless noodle kitchen counter + steaming broth pot + blue/red plastic dining sets
    const kCounter = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.05, 1.5), metalMat);
    kCounter.position.set(0, 0.62, -4.1);
    const pot1 = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.72, 12), metalMat);
    pot1.position.set(-2.2, 1.48, -4.1);
    const pot2 = pot1.clone();
    pot2.position.x = 0.2;
    fg.add(kCounter, pot1, pot2);

    const plasticBlue = _intPlasticBlueMat;
    const plasticRed = _intPlasticRedMat;
    for (const [tx, tz] of [[-4.1, 0.8], [0, 0.8], [4.1, 0.8], [-4.1, -1.5], [4.1, -1.5]]) {
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 1.1), metalMat);
      top.position.set(tx, 0.78, tz);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.7, 0.18), metalMat);
      base.position.set(tx, 0.42, tz);
      fg.add(top, base);
      for (const sx of [-0.6, 0.6]) {
        const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), sx < 0 ? plasticBlue : plasticRed);
        s1.position.set(tx + sx, 0.3, tz + 0.76);
        const s2 = s1.clone();
        s2.position.z = tz - 0.76;
        fg.add(s1, s2);
      }
    }
  } else {
    // Modern Vietnamese townhouse living room: sofa, rug, coffee table, TV wall & staircase
    const rug = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.05, 3.8), new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.95 }));
    rug.position.set(-1.2, 0.18, 0.2);
    const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.65, 1.5), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 }));
    sofaBase.position.set(-1.2, 0.48, -1.1);
    const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.85, 0.4), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 }));
    sofaBack.position.set(-1.2, 0.95, -1.7);
    const cTable = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.48, 1.0), woodMat);
    cTable.position.set(-1.2, 0.4, 0.55);
    const tvWall = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.1, 0.25), darkWoodMat);
    tvWall.position.set(-1.2, 2.1, 3.6);
    const tvScreen = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.5, 0.08), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.65 }));
    tvScreen.position.set(-1.2, 2.2, 3.45);
    fg.add(rug, sofaBase, sofaBack, cTable, tvWall, tvScreen);

    // Rising staircase steps along right interior wall
    for (let i = 0; i < 6; i++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.42, 0.72), woodMat);
      step.position.set(5.2, 0.35 + i * 0.52, -3.5 + i * 0.8);
      fg.add(step);
    }
  }

  group.add(fg);

  // Exact world-space split colliders (leaving doorway wide open!)
  const totalH = wallH + upperH;
  const walls: WalkInWallCollider[] = [
    transformLocalBox(cx, cz, rotY, 0, -d / 2 + wallT / 2, w, wallT, totalH), // Back wall
    transformLocalBox(cx, cz, rotY, -w / 2 + wallT / 2, 0, wallT, d, totalH), // Left wall
    transformLocalBox(cx, cz, rotY, w / 2 - wallT / 2, 0, wallT, d, totalH), // Right wall
    transformLocalBox(cx, cz, rotY, -doorW / 2 - sideFrontW / 2, d / 2 - wallT / 2, sideFrontW, wallT, totalH), // Front left
    transformLocalBox(cx, cz, rotY, doorW / 2 + sideFrontW / 2, d / 2 - wallT / 2, sideFrontW, wallT, totalH), // Front right
  ];

  // Solid interior furniture colliders (isProp=true so camera never snaps abruptly indoors)
  if (kind === 'cafe') {
    walls.push(transformLocalBox(cx, cz, rotY, 0, -3.6, 8.4, 1.55, 1.35, true)); // Espresso counter
    for (const [tx, tz] of [[-4.2, 1.0], [4.2, 1.0], [-4.2, -1.2], [4.2, -1.2]]) {
      walls.push(transformLocalBox(cx, cz, rotY, tx, tz, 2.48, 1.48, 0.9, true)); // Table + both stools
    }
    walls.push(transformLocalBox(cx, cz, rotY, 5.6, -4.6, 1.75, 1.75, 2.1, true)); // Potted monstera
  } else if (kind === 'taphoa') {
    for (const sx of [-4.6, 0, 4.6]) {
      walls.push(transformLocalBox(cx, cz, rotY, sx, -1.6, 1.42, 4.78, 2.55, true)); // Shelves + stocked boxes
    }
    walls.push(transformLocalBox(cx, cz, rotY, -2.5, -5.2, 4.38, 1.12, 2.65, true)); // Glowing fridge
    walls.push(transformLocalBox(cx, cz, rotY, 4.1, 2.6, 3.38, 1.28, 1.15, true)); // Checkout desk
  } else if (kind === 'pho') {
    walls.push(transformLocalBox(cx, cz, rotY, 0, -4.1, 9.8, 1.68, 1.25, true)); // Kitchen counter
    for (const [tx, tz] of [[-4.1, 0.8], [0, 0.8], [4.1, 0.8], [-4.1, -1.5], [4.1, -1.5]]) {
      walls.push(transformLocalBox(cx, cz, rotY, tx, tz, 1.98, 2.02, 0.85, true)); // Table + 4 plastic stools
    }
  } else {
    walls.push(transformLocalBox(cx, cz, rotY, -1.2, -1.2, 4.58, 1.85, 1.28, true)); // Sofa + backrest
    walls.push(transformLocalBox(cx, cz, rotY, -1.2, 0.55, 2.25, 1.16, 0.58, true)); // Coffee table
    walls.push(transformLocalBox(cx, cz, rotY, -1.2, 3.6, 3.96, 0.52, 2.7, true)); // TV wall
    walls.push(transformLocalBox(cx, cz, rotY, 5.2, -1.5, 2.18, 4.95, 2.9, true)); // Staircase block
  }

  // Interior bounding rect in world space (for camera lowering / location label)
  const cos = Math.round(Math.cos(rotY));
  const halfW = Math.abs(cos) === 1 ? w / 2 - 0.6 : d / 2 - 0.6;
  const halfD = Math.abs(cos) === 1 ? d / 2 - 0.6 : w / 2 - 0.6;

  return {
    group,
    walls,
    zone: {
      id: kind,
      name: palette.label,
      minX: cx - halfW,
      maxX: cx + halfW,
      minZ: cz - halfD,
      maxZ: cz + halfD,
      centerX: cx,
      centerZ: cz,
      ceilingY: wallH,
      furnitureGroup: fg,
    },
  };
}
