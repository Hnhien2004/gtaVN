import * as THREE from 'three';
import {
  createBeachUmbrella,
  createExplosiveBarrel,
  createLifeguardTower,
  createLoungeChair,
  createMuscleBeachGym,
  createPalmTree,
  createStreetLamp,
  createTrafficLight,
  createViceBlimp,
  createYacht,
  PalmTreeHandle,
  TrafficLightRig,
} from './models';
import { ProceduralTexturePack } from './textures';
import { MissionBeaconInfo } from './types';

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
}

export interface StuntRamp {
  x: number;
  z: number;
  width: number;
  length: number;
  height: number;
  yaw: number;
}

export interface BarrelEntity {
  x: number;
  z: number;
  mesh: THREE.Group;
  alive: boolean;
  respawnTimer: number;
}

export interface StoreSpot {
  id: string;
  name: string;
  x: number;
  z: number;
  reward: number;
  cooldown: number;
  ring: THREE.Mesh;
}

export interface TrafficLightNode {
  x: number;
  z: number;
  phaseOffset: number;
  nsLights: TrafficLightRig[];
  ewLights: TrafficLightRig[];
  state: 'ns_green' | 'ns_yellow' | 'ew_green' | 'ew_yellow';
}

export interface BuiltCity {
  group: THREE.Group;
  colliders: BoxCollider[];
  ramps: StuntRamp[];
  barrels: BarrelEntity[];
  stores: StoreSpot[];
  trafficLights: TrafficLightNode[];
  gymPos: { x: number; z: number };
  beaconMeshes: { info: MissionBeaconInfo; group: THREE.Group; ring: THREE.Mesh }[];
  palmCrowns: PalmTreeHandle[];
  yachts: { mesh: THREE.Group; baseY: number; phase: number }[];
  blimp: THREE.Group;
  shoreFoam: THREE.Mesh;
  clouds: { mesh: THREE.Group; baseX: number; speed: number }[];
  garagePos: { x: number; z: number };
  garageRing: THREE.Mesh;
  accentLights: THREE.PointLight[];
  oceanMat: THREE.MeshStandardMaterial;
  oceanUniforms: { uTime: { value: number } };
  buildingEmissiveMats: THREE.MeshStandardMaterial[];
  neonTrimMats: THREE.MeshStandardMaterial[];
  lampBulbMats: THREE.MeshStandardMaterial[];
  roadCoords: number[];
  worldHalfSize: number;
  beachX: number;
  islandPos: { x: number; z: number; radius: number };
  buoys: { mesh: THREE.Group; baseX: number; baseZ: number; phase: number }[];
  lighthouseBeam?: THREE.Object3D;
  isWater: (x: number, z: number) => boolean;
  getWaterSurfaceY: (x: number, z: number, time: number) => number;
  getDistrictName: (x: number, z: number) => string;
  getGroundHeight: (x: number, z: number) => { y: number; slopeBoost: number; onRamp: boolean };
}

export const ROAD_COORDS = [-140, -70, 0, 70, 140];
export const ROAD_WIDTH = 14;
export const WORLD_HALF = 205;
export const BEACH_START_X = 156;
export const WATERLINE_X = 216;
export const OCEAN_BASE_Y = -0.58;
export const VICE_KEYS_ISLAND = { x: 342, z: 48, radius: 26 };

export function buildViceCity(textures: ProceduralTexturePack): BuiltCity {
  const group = new THREE.Group();
  const colliders: BoxCollider[] = [];
  const ramps: StuntRamp[] = [];
  const barrels: BarrelEntity[] = [];
  const palmCrowns: PalmTreeHandle[] = [];
  const yachts: { mesh: THREE.Group; baseY: number; phase: number }[] = [];
  const accentLights: THREE.PointLight[] = [];
  const buildingEmissiveMats: THREE.MeshStandardMaterial[] = [];
  const neonTrimMats: THREE.MeshStandardMaterial[] = [];
  const lampBulbMats: THREE.MeshStandardMaterial[] = [];

  let seed = 3052026;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // 1. Crystal Turquoise Translucent Ocean + Sandy Seabed (GTA 6 Vice Beach feel!)
  const seabed = new THREE.Mesh(
    new THREE.PlaneGeometry(1600, 1600),
    new THREE.MeshStandardMaterial({
      color: 0x165b6e,
      roughness: 0.96,
      metalness: 0.02,
    })
  );
  seabed.rotation.x = -Math.PI / 2;
  seabed.position.y = -3.8;
  group.add(seabed);

  // Shallow turquoise sandbar shelf hugging Vice Beach for luminous coastal gradient
  const shallowShelf = new THREE.Mesh(
    new THREE.PlaneGeometry(58, 520),
    new THREE.MeshBasicMaterial({
      color: 0x22b8c4,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
  );
  shallowShelf.rotation.x = -Math.PI / 2;
  shallowShelf.position.set(240, -1.65, 0);
  group.add(shallowShelf);

  const oceanUniforms = { uTime: { value: 0 } };
  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x0e8da8,
    roughness: 0.14,
    metalness: 0.28,
    transparent: true,
    opacity: 0.8,
  });
  oceanMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = oceanUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uTime;`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float wave = sin(position.x * 0.068 + uTime * 1.45) * 0.28 +
                      cos(position.y * 0.055 + uTime * 1.15) * 0.24;
         transformed.z += wave;`
      );
  };
  const oceanGeo = new THREE.PlaneGeometry(1600, 1600, 64, 64);
  oceanGeo.rotateX(-Math.PI / 2);
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.position.y = OCEAN_BASE_Y;
  ocean.receiveShadow = true;
  group.add(ocean);

  // Crisp animated whitewater shoreline surf foam strip
  const foamGeo = new THREE.PlaneGeometry(7.2, 420);
  foamGeo.rotateX(-Math.PI / 2);
  const shoreFoam = new THREE.Mesh(
    foamGeo,
    new THREE.MeshBasicMaterial({
      color: 0xe6fbff,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    })
  );
  shoreFoam.position.set(217.2, -0.34, 0);
  group.add(shoreFoam);

  // Soft drifting stylized 3D horizon clouds
  const clouds: { mesh: THREE.Group; baseX: number; speed: number }[] = [];
  const cloudMat = new THREE.MeshBasicMaterial({
    color: 0xeef5fc,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  for (let i = 0; i < 10; i++) {
    const cg = new THREE.Group();
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(8 + (p % 2) * 4, 8, 6), cloudMat);
      puff.scale.set(1.9, 0.46, 1.3);
      puff.position.set((p - 1) * 11, (p % 2) * 2.4, (p % 3) * 3.5);
      cg.add(puff);
    }
    const bx = -260 + i * 72;
    const cy = 96 + (i % 4) * 12;
    const cz = -220 + ((i * 89) % 440);
    cg.position.set(bx, cy, cz);
    group.add(cg);
    clouds.push({ mesh: cg, baseX: bx, speed: 2.2 + (i % 3) * 0.8 });
  }

  // Luxury yachts bobbing off Vice Beach
  const yachtDefs: Array<[number, number, number, number]> = [
    [252, -78, 0.25, 0xff4f7a],
    [282, 12, -0.45, 0x26e8ff],
    [258, 92, 0.15, 0xf5b942],
    [325, -24, 0.9, 0xc084fc],
  ];
  for (let i = 0; i < yachtDefs.length; i++) {
    const [yx, yz, ry, col] = yachtDefs[i];
    const ym = createYacht(col);
    ym.position.set(yx, -0.6, yz);
    ym.rotation.y = ry;
    group.add(ym);
    yachts.push({ mesh: ym, baseY: -0.6, phase: i * 1.7 });
  }

  // Circling Neon Blimp high over Vice City
  const blimp = createViceBlimp();
  blimp.position.set(0, 92, 0);
  group.add(blimp);

  // 2. Mainland & Rich Golden Vice Beach (with bump depth)
  const land = new THREE.Mesh(
    new THREE.BoxGeometry(364, 1.4, 390),
    new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.95, metalness: 0.01 })
  );
  land.position.set(-24, -0.7, 0);
  land.receiveShadow = true;
  group.add(land);

  const beach = new THREE.Mesh(
    new THREE.BoxGeometry(62, 1.25, 390),
    new THREE.MeshStandardMaterial({
      map: textures.sand,
      bumpMap: textures.sandBump,
      bumpScale: 0.09,
      roughness: 0.95,
      metalness: 0.01,
    })
  );
  beach.position.set(184, -0.66, 0);
  beach.receiveShadow = true;
  group.add(beach);

  const shore = new THREE.Mesh(
    new THREE.BoxGeometry(28, 1.4, 390),
    new THREE.MeshStandardMaterial({
      map: textures.sand,
      color: 0xc29e65,
      roughness: 0.38,
      metalness: 0.05,
    })
  );
  shore.position.set(222, -1.25, 0);
  shore.rotation.z = -0.095;
  shore.receiveShadow = true;
  group.add(shore);

  // 2b. Vice Beach Marina Pier (with entry ramp, pilings, bollards, warm lamps & floating slips)
  const pierWoodMat = new THREE.MeshStandardMaterial({
    map: textures.boardwalkWood,
    bumpMap: textures.boardwalkBump,
    bumpScale: 0.05,
    roughness: 0.82,
    metalness: 0.04,
  });
  const pilingMat = new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.9 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xccb894, roughness: 0.92 });
  const pierLampBulb = new THREE.MeshBasicMaterial({ color: 0xffdf9a });

  // Ramp from beach (x=196, y=0) up to main pier deck (x=208, y=0.65)
  const pierRamp = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.3, 12), pierWoodMat);
  pierRamp.position.set(202, 0.25, 24);
  pierRamp.rotation.z = 0.055;
  pierRamp.receiveShadow = true;
  group.add(pierRamp);

  // Main pier deck (x=208..268, z=18..30, top y=0.65)
  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(60, 0.42, 12), pierWoodMat);
  pierDeck.position.set(238, 0.44, 24);
  pierDeck.castShadow = true;
  pierDeck.receiveShadow = true;
  group.add(pierDeck);

  // Low floating boat slips extending north & south near the pier end
  for (const sz of [14.5, 33.5]) {
    const slip = new THREE.Mesh(new THREE.BoxGeometry(16, 0.28, 7), pierWoodMat);
    slip.position.set(252, -0.06, sz);
    slip.receiveShadow = true;
    group.add(slip);
    for (const px of [246, 258]) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 4.4, 8), pilingMat);
      sp.position.set(px, -1.5, sz + (sz < 24 ? -3.1 : 3.1));
      group.add(sp);
    }
  }

  // Wooden pier pilings, side bollards & warm coastal lantern posts
  const pilingGeo = new THREE.CylinderGeometry(0.32, 0.36, 5.4, 10);
  const railPostGeo = new THREE.CylinderGeometry(0.14, 0.16, 1.3, 8);
  for (let px = 212; px <= 266; px += 9) {
    for (const pz of [18.7, 29.3]) {
      const pil = new THREE.Mesh(pilingGeo, pilingMat);
      pil.position.set(px, -2.0, pz);
      pil.castShadow = true;
      group.add(pil);

      const post = new THREE.Mesh(railPostGeo, pilingMat);
      post.position.set(px, 1.28, pz);
      group.add(post);

      if ((px - 212) % 18 === 0) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), pierLampBulb);
        bulb.position.set(px, 2.02, pz);
        group.add(bulb);
      }
    }
    if (px < 266) {
      for (const pz of [18.7, 29.3]) {
        const rope = new THREE.Mesh(new THREE.BoxGeometry(9, 0.09, 0.09), ropeMat);
        rope.position.set(px + 4.5, 1.52, pz);
        group.add(rope);
      }
    }
  }

  // Glowing coral/cyan Marina Pier arch sign
  const archLeft = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.2, 0.45), pilingMat);
  archLeft.position.set(209, 3.2, 18.7);
  const archRight = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.2, 0.45), pilingMat);
  archRight.position.set(209, 3.2, 29.3);
  const archTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.9, 11.4),
    new THREE.MeshStandardMaterial({
      color: 0x162238,
      emissive: 0x26e8ff,
      emissiveIntensity: 0.95,
      roughness: 0.3,
    })
  );
  archTop.position.set(209, 5.8, 24);
  group.add(archLeft, archRight, archTop);

  // North Cove Boat Dock (x=202..242, z=-82..-74)
  const northDock = new THREE.Mesh(new THREE.BoxGeometry(40, 0.36, 7.6), pierWoodMat);
  northDock.position.set(222, 0.14, -78);
  northDock.receiveShadow = true;
  group.add(northDock);
  for (let px = 212; px <= 240; px += 9) {
    for (const pz of [-81.3, -74.7]) {
      const pil = new THREE.Mesh(pilingGeo, pilingMat);
      pil.position.set(px, -2.0, pz);
      group.add(pil);
    }
  }

  // 2c. Offshore Tropical Sandbar Island ("Đảo Vice Keys") with palms, umbrellas & lighthouse
  const islandGroup = new THREE.Group();
  islandGroup.position.set(VICE_KEYS_ISLAND.x, 0, VICE_KEYS_ISLAND.z);
  const islandLagoon = new THREE.Mesh(
    new THREE.CylinderGeometry(VICE_KEYS_ISLAND.radius + 14, VICE_KEYS_ISLAND.radius + 18, 0.6, 28),
    new THREE.MeshBasicMaterial({ color: 0x35d4dc, transparent: true, opacity: 0.34, depthWrite: false })
  );
  islandLagoon.position.y = -1.2;
  islandGroup.add(islandLagoon);

  const islandBase = new THREE.Mesh(
    new THREE.CylinderGeometry(VICE_KEYS_ISLAND.radius, VICE_KEYS_ISLAND.radius + 8, 3.8, 28),
    new THREE.MeshStandardMaterial({
      map: textures.sand,
      bumpMap: textures.sandBump,
      bumpScale: 0.08,
      roughness: 0.94,
    })
  );
  islandBase.position.y = -1.5;
  islandBase.receiveShadow = true;
  islandGroup.add(islandBase);

  const islandGrass = new THREE.Mesh(
    new THREE.CylinderGeometry(16, 19, 0.55, 20),
    new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.92 })
  );
  islandGrass.position.y = 0.25;
  islandGrass.receiveShadow = true;
  islandGroup.add(islandGrass);

  // Island palms & umbrellas
  const islandPalmCoords: Array<[number, number, number]> = [
    [-11, -7, 9.5], [10, -10, 10.5], [-9, 10, 8.8], [11, 8, 9.8], [-2, -13, 8.4],
  ];
  for (const [ipx, ipz, iph] of islandPalmCoords) {
    const ip = createPalmTree(iph, 0.24);
    ip.group.position.set(ipx, 0.45, ipz);
    ip.group.rotation.y = rand() * Math.PI * 2;
    islandGroup.add(ip.group);
    palmCrowns.push(ip);
  }
  const islandUmb1 = createBeachUmbrella(0xff4f7a);
  islandUmb1.position.set(-16, 0.3, 4);
  islandGroup.add(islandUmb1);
  const islandUmb2 = createBeachUmbrella(0x26e8ff);
  islandUmb2.position.set(-14, 0.3, -9);
  islandGroup.add(islandUmb2);

  // Coastal Lighthouse Tower on Vice Keys
  const lhBase = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 3.0, 16, 14),
    new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: 0.6 })
  );
  lhBase.position.set(4, 8.3, 1);
  lhBase.castShadow = true;
  islandGroup.add(lhBase);
  for (const sy of [4.2, 9.8, 14.5]) {
    const stripe = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1 + (16 - sy) * 0.055, 2.25 + (16 - sy) * 0.055, 2.1, 14),
      new THREE.MeshStandardMaterial({ color: 0xe63956, roughness: 0.55 })
    );
    stripe.position.set(4, sy, 1);
    islandGroup.add(stripe);
  }
  const lhCap = new THREE.Mesh(
    new THREE.ConeGeometry(2.5, 2.6, 12),
    new THREE.MeshStandardMaterial({ color: 0x1b2436, roughness: 0.4 })
  );
  lhCap.position.set(4, 18.2, 1);
  islandGroup.add(lhCap);

  const lighthouseBeam = new THREE.Group();
  lighthouseBeam.position.set(4, 16.6, 1);
  const lhCore = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xfff3b0 })
  );
  lighthouseBeam.add(lhCore);
  const lhConeGeo = new THREE.ConeGeometry(6.5, 42, 12, 1, true);
  lhConeGeo.rotateZ(Math.PI / 2);
  lhConeGeo.translate(21, 0, 0);
  const lhConeMat = new THREE.MeshBasicMaterial({
    color: 0xfff0aa,
    transparent: true,
    opacity: 0.09,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  lighthouseBeam.add(new THREE.Mesh(lhConeGeo, lhConeMat));
  islandGroup.add(lighthouseBeam);
  group.add(islandGroup);

  // Floating Red/White Channel Buoys leading from Marina Pier to Vice Keys
  const buoys: { mesh: THREE.Group; baseX: number; baseZ: number; phase: number }[] = [];
  const buoySpots: Array<[number, number, number]> = [
    [262, 5, 0xff3b5c], [278, 38, 0x26e8ff], [298, 22, 0xff3b5c],
    [306, 52, 0x26e8ff], [270, -45, 0xff3b5c], [250, -98, 0x26e8ff],
    [260, 88, 0xff3b5c], [312, -20, 0x26e8ff],
  ];
  for (let i = 0; i < buoySpots.length; i++) {
    const [bx, bz, col] = buoySpots[i];
    const bg = new THREE.Group();
    const bFloat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.8, 0.9, 10),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 })
    );
    const bTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 8, 8),
      new THREE.MeshBasicMaterial({ color: col === 0xff3b5c ? 0xffa3b1 : 0xa5f3fc })
    );
    bTop.position.y = 1.15;
    const bPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.9, 6),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.5 })
    );
    bPole.position.y = 0.7;
    bg.add(bFloat, bPole, bTop);
    bg.position.set(bx, OCEAN_BASE_Y, bz);
    group.add(bg);
    buoys.push({ mesh: bg, baseX: bx, baseZ: bz, phase: i * 0.9 });
  }

  // 3. Wet-Asphalt Reflective Road Network (with bump grain & puddle roughness)
  const roadStraightNS = new THREE.MeshStandardMaterial({
    map: textures.roadStraight,
    bumpMap: textures.roadBump,
    bumpScale: 0.05,
    roughnessMap: textures.roadRoughness,
    roughness: 0.88,
    metalness: 0.12,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const roadStraightEW = roadStraightNS;
  const interMat = new THREE.MeshStandardMaterial({
    map: textures.roadIntersection,
    bumpMap: textures.roadBump,
    bumpScale: 0.05,
    roughness: 0.72,
    metalness: 0.12,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const interGeo = new THREE.PlaneGeometry(ROAD_WIDTH, ROAD_WIDTH);
  interGeo.rotateX(-Math.PI / 2);
  const segLen = 70 - ROAD_WIDTH;
  const segGeoNS = new THREE.PlaneGeometry(ROAD_WIDTH, segLen);
  segGeoNS.rotateX(-Math.PI / 2);
  const segGeoEW = new THREE.PlaneGeometry(ROAD_WIDTH, segLen);
  segGeoEW.rotateX(-Math.PI / 2);
  segGeoEW.rotateY(Math.PI / 2);

  for (let i = 0; i < ROAD_COORDS.length; i++) {
    const rx = ROAD_COORDS[i];
    for (let j = 0; j < ROAD_COORDS.length; j++) {
      const rz = ROAD_COORDS[j];
      const inter = new THREE.Mesh(interGeo, interMat);
      inter.position.set(rx, 0.04, rz);
      inter.receiveShadow = true;
      group.add(inter);

      if (j < ROAD_COORDS.length - 1) {
        const sNS = new THREE.Mesh(segGeoNS, roadStraightNS);
        sNS.position.set(rx, 0.04, rz + 35);
        sNS.receiveShadow = true;
        group.add(sNS);
      }
      if (i < ROAD_COORDS.length - 1) {
        const sEW = new THREE.Mesh(segGeoEW, roadStraightEW);
        sEW.position.set(rx + 35, 0.04, rz);
        sEW.receiveShadow = true;
        group.add(sEW);
      }
    }
  }

  // Teak Wood Boardwalk Promenade along Ocean Drive with safety bollards
  const boardwalk = new THREE.Mesh(
    new THREE.BoxGeometry(7.5, 0.24, 300),
    new THREE.MeshStandardMaterial({
      map: textures.boardwalkWood,
      bumpMap: textures.boardwalkBump,
      bumpScale: 0.06,
      roughness: 0.88,
      metalness: 0.03,
    })
  );
  boardwalk.position.set(152.5, 0.08, 0);
  boardwalk.receiveShadow = true;
  group.add(boardwalk);

  const bollardMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1d, roughness: 0.8 });
  const bollardGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.82, 8);
  for (let bz = -140; bz <= 140; bz += 14) {
    const bol = new THREE.Mesh(bollardGeo, bollardMat);
    bol.position.set(155.8, 0.52, bz);
    bol.castShadow = true;
    group.add(bol);
  }

  // Subtle warm/cyan neon PointLight pools for Ocean Drive & Neon Plaza
  const poolLights: Array<[number, number, number, number]> = [
    [140, 14, -40, 0xff5a9d],
    [140, 14, 30, 0x26e8ff],
    [35, 16, -35, 0xff4fa8],
    [70, 12, 70, 0x4ade80],
  ];
  for (const [lx, ly, lz, col] of poolLights) {
    const pl = new THREE.PointLight(col, 36, 54, 1.6);
    pl.position.set(lx, ly, lz);
    group.add(pl);
    accentLights.push(pl);
  }

  // 4. Sidewalks + City Blocks + Art Deco Neon Signage
  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalk,
    bumpMap: textures.sidewalkBump,
    bumpScale: 0.04,
    roughness: 0.9,
    metalness: 0.02,
  });

  const neonPalette = [0xff4f9e, 0x26e8ff, 0xffaa44, 0xc77dff, 0x45f5b8];

  for (let bx = 0; bx < 4; bx++) {
    for (let bz = 0; bz < 4; bz++) {
      const cx = (ROAD_COORDS[bx] + ROAD_COORDS[bx + 1]) / 2;
      const cz = (ROAD_COORDS[bz] + ROAD_COORDS[bz + 1]) / 2;
      const blockSize = 54;

      const slab = new THREE.Mesh(new THREE.BoxGeometry(blockSize, 0.14, blockSize), sidewalkMat);
      slab.position.set(cx, 0.07, cz);
      slab.receiveShadow = true;
      group.add(slab);

      const lampColor = neonPalette[(bx + bz) % neonPalette.length];
      for (const [lx, lz, rot] of [
        [cx - 24, cz - 24, 0],
        [cx + 24, cz + 24, Math.PI],
      ]) {
        const lamp = createStreetLamp(lampColor);
        lamp.group.position.set(lx, 0.14, lz);
        lamp.group.rotation.y = rot;
        group.add(lamp.group);
        lampBulbMats.push(lamp.bulbMat);
      }

      // Central Neon Plaza Fountain
      if (bx === 2 && bz === 1) {
        const plazaPool = new THREE.Mesh(
          new THREE.CylinderGeometry(11.5, 12.2, 0.65, 24),
          new THREE.MeshStandardMaterial({ color: 0xe6e1d8, roughness: 0.7 })
        );
        plazaPool.position.set(cx, 0.45, cz);
        group.add(plazaPool);

        const waterDisk = new THREE.Mesh(
          new THREE.CylinderGeometry(10.6, 10.6, 0.72, 24),
          new THREE.MeshStandardMaterial({
            color: 0x1ee2e8,
            emissive: 0x0b7b8f,
            emissiveIntensity: 0.65,
            roughness: 0.12,
            metalness: 0.4,
          })
        );
        waterDisk.position.set(cx, 0.45, cz);
        group.add(waterDisk);

        const obeliskMat = new THREE.MeshStandardMaterial({
          color: 0xff5a9d,
          emissive: 0xff2d78,
          emissiveIntensity: 1.4,
          roughness: 0.2,
          metalness: 0.45,
        });
        neonTrimMats.push(obeliskMat);
        const spire = new THREE.Mesh(new THREE.OctahedronGeometry(2.6, 0), obeliskMat);
        spire.position.set(cx, 5.2, cz);
        spire.scale.set(0.85, 2.2, 0.85);
        group.add(spire);

        colliders.push({ minX: cx - 12, maxX: cx + 12, minZ: cz - 12, maxZ: cz + 12, height: 6 });

        for (let p = 0; p < 4; p++) {
          const a = (p / 4) * Math.PI * 2 + Math.PI / 4;
          const palm = createPalmTree(8.5, 0.2);
          palm.group.position.set(cx + Math.cos(a) * 18, 0.14, cz + Math.sin(a) * 18);
          group.add(palm.group);
          palmCrowns.push(palm);
        }
        continue;
      }

      // Port Vice container yard
      if (bx === 0 && bz >= 2) {
        const contTextures = [textures.containerRed, textures.containerTeal, textures.containerAmber];
        for (let c = 0; c < 4; c++) {
          const cw = 6.5;
          const cl = 14.5;
          const ch = 4.2 + (c % 2) * 4.2;
          const ox = cx + (c % 2 === 0 ? -12 : 11);
          const oz = cz + (c < 2 ? -10 : 10);
          const cont = new THREE.Mesh(
            new THREE.BoxGeometry(cw, ch, cl),
            new THREE.MeshStandardMaterial({
              map: contTextures[(c + bz) % contTextures.length],
              roughness: 0.65,
              metalness: 0.35,
            })
          );
          cont.position.set(ox, 0.14 + ch / 2, oz);
          cont.castShadow = true;
          cont.receiveShadow = true;
          group.add(cont);
          colliders.push({ minX: ox - cw / 2, maxX: ox + cw / 2, minZ: oz - cl / 2, maxZ: oz + cl / 2, height: ch });
        }
        continue;
      }

      const isOceanDrive = bx === 3;
      const isDowntown = (bx === 1 || bx === 2) && (bz === 1 || bz === 2);

      const subSlots: Array<[number, number, number, number]> = isDowntown
        ? [[0, 0, 32, 32]]
        : [
            [-11.5, -11.5, 19, 19],
            [11.5, -11.5, 19, 19],
            [-11.5, 11.5, 19, 19],
            [11.5, 11.5, 19, 19],
          ];

      for (let s = 0; s < subSlots.length; s++) {
        const [ox, oz, bw, bd] = subSlots[s];
        const px = cx + ox;
        const pz = cz + oz;

        let h: number;
        let facadePack: { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture };
        if (isDowntown) {
          h = 34 + rand() * 32;
          facadePack = textures.glassTower;
        } else if (isOceanDrive) {
          h = 12 + rand() * 14;
          facadePack = textures.facades[(s + bz) % textures.facades.length];
        } else {
          h = 10 + rand() * 20;
          facadePack =
            rand() > 0.35
              ? textures.facades[Math.floor(rand() * textures.facades.length)]
              : textures.glassTower;
        }

        const wallMat = new THREE.MeshStandardMaterial({
          map: facadePack.map,
          emissiveMap: facadePack.emissiveMap,
          emissive: 0xffffff,
          emissiveIntensity: 0.78,
          roughness: facadePack === textures.glassTower ? 0.18 : 0.7,
          metalness: facadePack === textures.glassTower ? 0.72 : 0.08,
        });
        buildingEmissiveMats.push(wallMat);

        const roofMat = new THREE.MeshStandardMaterial({
          color: isDowntown ? 0x1e2533 : 0x9b9286,
          roughness: 0.9,
        });

        const building = new THREE.Mesh(
          new THREE.BoxGeometry(bw, h, bd),
          [wallMat, wallMat, roofMat, roofMat, wallMat, wallMat]
        );
        building.position.set(px, 0.14 + h / 2, pz);
        building.castShadow = true;
        building.receiveShadow = true;
        group.add(building);

        const crownH = isDowntown ? 5.5 : 1.4;
        const crown = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.68, crownH, bd * 0.68), roofMat);
        crown.position.set(px, 0.14 + h + crownH / 2, pz);
        crown.castShadow = true;
        group.add(crown);

        // Rooftop AC unit detail
        const acUnit = new THREE.Mesh(
          new THREE.BoxGeometry(2.6, 1.4, 2.2),
          new THREE.MeshStandardMaterial({ color: 0x4c5460, roughness: 0.72, metalness: 0.3 })
        );
        acUnit.position.set(px + bw * 0.2, 0.14 + h + 0.7, pz - bd * 0.18);
        group.add(acUnit);

        if (isOceanDrive || isDowntown) {
          const neonCol = neonPalette[(bx + bz + s) % neonPalette.length];
          const neonMat = new THREE.MeshStandardMaterial({
            color: neonCol,
            emissive: neonCol,
            emissiveIntensity: 1.7,
            roughness: 0.2,
          });
          neonTrimMats.push(neonMat);
          const trim = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.45, 0.58, bd + 0.45), neonMat);
          trim.position.set(px, 0.14 + h - 0.5, pz);
          group.add(trim);
        }

        // Ground-floor awning & glowing Art Deco marquee signs on Ocean Drive hotels
        if (isOceanDrive && (s === 1 || s === 3)) {
          const awning = new THREE.Mesh(
            new THREE.BoxGeometry(2.2, 0.28, bw * 0.76),
            new THREE.MeshStandardMaterial({
              color: (bz + s) % 2 === 0 ? 0xc23e5c : 0x1d8a8e,
              roughness: 0.76,
            })
          );
          awning.position.set(px + bw / 2 + 1.0, 3.6, pz);
          awning.rotation.z = -0.18;
          awning.castShadow = true;
          group.add(awning);

          const signTex = textures.neonSigns[(bz + s) % 3];
          const signMat = new THREE.MeshBasicMaterial({ map: signTex });
          const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 2.9), signMat);
          signBoard.rotation.y = Math.PI / 2;
          signBoard.position.set(px + bw / 2 + 0.25, 0.14 + h - 2.4, pz);
          group.add(signBoard);
        }

        colliders.push({
          minX: px - bw / 2,
          maxX: px + bw / 2,
          minZ: pz - bd / 2,
          maxZ: pz + bd / 2,
          height: h,
        });
      }

      if (isDowntown) {
        for (const [px, pz] of [
          [cx - 21, cz + 21],
          [cx + 21, cz - 21],
        ]) {
          const palm = createPalmTree(9 + rand() * 3, 0.15);
          palm.group.position.set(px, 0.14, pz);
          group.add(palm.group);
          palmCrowns.push(palm);
        }
      }
    }
  }

  // 5. Vice Customs Garage Beacon (Repair, Refill Nitro, Respray, Clear 1 Star!)
  const garagePos = { x: 70, z: 70 };
  const garageGroup = new THREE.Group();
  garageGroup.position.set(garagePos.x, 0.08, garagePos.z);

  const gRingGeo = new THREE.RingGeometry(4.0, 4.9, 32);
  gRingGeo.rotateX(-Math.PI / 2);
  const garageRing = new THREE.Mesh(
    gRingGeo,
    new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide })
  );
  garageRing.position.y = 0.08;
  garageGroup.add(garageRing);

  const gSign = new THREE.Mesh(
    new THREE.PlaneGeometry(8.5, 2.1),
    new THREE.MeshBasicMaterial({ map: textures.neonSigns[3], side: THREE.DoubleSide })
  );
  gSign.position.set(0, 6.2, -5.2);
  garageGroup.add(gSign);

  const gBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(3.8, 4.2, 12, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  gBeam.position.y = 6;
  garageGroup.add(gBeam);
  group.add(garageGroup);

  // 6. Iconic Ocean Drive Beachfront Palms, Lifeguard Towers & Umbrellas
  for (let z = -155; z <= 155; z += 22) {
    const palm = createPalmTree(9.5 + rand() * 3.5, 0.22);
    palm.group.position.set(158 + (rand() - 0.5) * 4, 0, z);
    palm.group.rotation.y = rand() * Math.PI * 2;
    group.add(palm.group);
    palmCrowns.push(palm);
  }

  const umbrellaColors = [0xd9436c, 0x16a3aa, 0xd99b26, 0xd9613a, 0x6246cc];
  for (let z = -130; z <= 130; z += 65) {
    const tower = createLifeguardTower();
    tower.position.set(184, -0.04, z);
    group.add(tower);
    for (let u = -1; u <= 1; u++) {
      const col = umbrellaColors[Math.abs(Math.floor(z) + u) % umbrellaColors.length];
      const ux = 172 + (u % 2) * 5;
      const uz = z + u * 16 + 18;
      const umb = createBeachUmbrella(col);
      umb.position.set(ux, -0.04, uz);
      group.add(umb);

      const chair1 = createLoungeChair(col);
      chair1.position.set(ux + 1.15, -0.04, uz + 1.1);
      chair1.rotation.y = -Math.PI / 2 + 0.12;
      group.add(chair1);

      const chair2 = createLoungeChair(0xe2d8c5);
      chair2.position.set(ux + 1.15, -0.04, uz - 1.1);
      chair2.rotation.y = -Math.PI / 2 - 0.12;
      group.add(chair2);
    }
  }

  // 7. Traffic Lights & Zebra Crosswalks at Core Vice City Intersections
  const trafficLights: TrafficLightNode[] = [];
  const stripeMat = new THREE.MeshBasicMaterial({
    color: 0xe6eaf2,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const stripeGeoNS = new THREE.PlaneGeometry(0.85, 3.2);
  stripeGeoNS.rotateX(-Math.PI / 2);
  const stripeGeoEW = new THREE.PlaneGeometry(3.2, 0.85);
  stripeGeoEW.rotateX(-Math.PI / 2);

  const signalIntersections: Array<[number, number]> = [
    [140, -70], [140, 0], [140, 70],
    [70, -70], [70, 0], [70, 70],
    [0, -70], [0, 0], [0, 70],
    [-70, 0],
  ];

  for (let idx = 0; idx < signalIntersections.length; idx++) {
    const [ix, iz] = signalIntersections[idx];

    // White Zebra Crosswalk stripes on all 4 approaches
    for (let s = -5; s <= 5; s += 2) {
      const top = new THREE.Mesh(stripeGeoNS, stripeMat);
      top.position.set(ix + s, 0.055, iz - 8.5);
      const bot = new THREE.Mesh(stripeGeoNS, stripeMat);
      bot.position.set(ix + s, 0.055, iz + 8.5);
      const left = new THREE.Mesh(stripeGeoEW, stripeMat);
      left.position.set(ix - 8.5, 0.055, iz + s);
      const right = new THREE.Mesh(stripeGeoEW, stripeMat);
      right.position.set(ix + 8.5, 0.055, iz + s);
      group.add(top, bot, left, right);
    }

    // 4 Corner Traffic Light Poles with Overhead Arms
    const nsA = createTrafficLight();
    nsA.group.position.set(ix - 8.7, 0.06, iz - 8.7);
    nsA.group.rotation.y = 0;
    group.add(nsA.group);

    const nsB = createTrafficLight();
    nsB.group.position.set(ix + 8.7, 0.06, iz + 8.7);
    nsB.group.rotation.y = Math.PI;
    group.add(nsB.group);

    const ewA = createTrafficLight();
    ewA.group.position.set(ix + 8.7, 0.06, iz - 8.7);
    ewA.group.rotation.y = -Math.PI / 2;
    group.add(ewA.group);

    const ewB = createTrafficLight();
    ewB.group.position.set(ix - 8.7, 0.06, iz + 8.7);
    ewB.group.rotation.y = Math.PI / 2;
    group.add(ewB.group);

    trafficLights.push({
      x: ix,
      z: iz,
      phaseOffset: (idx % 3) * 5.2,
      nsLights: [nsA, nsB],
      ewLights: [ewA, ewB],
      state: 'ns_green',
    });
  }

  // 7b. Muscle Beach Vice Outdoor Gym Station (right beside Ocean Drive Promenade)
  const gymPos = { x: 166, z: -14 };
  const gymStation = createMuscleBeachGym();
  gymStation.position.set(gymPos.x, 0.0, gymPos.z);
  group.add(gymStation);

  // 8. Explosive Barrels
  const barrelSpots: Array<[number, number]> = [
    [-92, 95], [-92, 97.2], [-90, 96.1],
    [-118, 118], [-116, 118],
    [16, -24], [54, -46],
    [147, -60], [147, 60],
  ];
  for (const [bx, bz] of barrelSpots) {
    const mesh = createExplosiveBarrel();
    mesh.position.set(bx, 0, bz);
    group.add(mesh);
    barrels.push({ x: bx, z: bz, mesh, alive: true, respawnTimer: 0 });
  }

  // 9. Mission Beacons
  const beaconInfos: MissionBeaconInfo[] = [
    {
      type: 'delivery',
      title: 'Giao Hàng Bờ Biển',
      desc: 'Lấy kiện hàng mật ở Cảng Vice rồi giao về Ocean Drive trong 70 giây.',
      reward: 3500,
      x: 132,
      z: 35,
      color: 0x26e8ff,
    },
    {
      type: 'takedown',
      title: 'Truy Quét Băng Đảng',
      desc: 'Hạ gục 4 tên tay sai băng đảng đang chiếm giữ Quảng Trường Neon.',
      reward: 5000,
      x: 70,
      z: -35,
      color: 0xff3b5c,
    },
    {
      type: 'escape',
      title: 'Phá Vòng Vây VCPD',
      desc: 'Mức truy nã 3 sao ngay lập tức! Thoát khỏi cảnh sát trong 40 giây.',
      reward: 6500,
      x: -70,
      z: 62,
      color: 0xffb326,
    },
  ];
  const beaconMeshes = beaconInfos.map((info) => {
    const bg = new THREE.Group();
    bg.position.set(info.x, 0.08, info.z);
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 2.2, 16, 20, 1, true),
      new THREE.MeshBasicMaterial({
        color: info.color,
        transparent: true,
        opacity: 0.25,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beam.position.y = 8;
    bg.add(beam);
    const ringGeo = new THREE.RingGeometry(2.3, 3.0, 28);
    ringGeo.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        color: info.color,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
      })
    );
    ring.position.y = 0.08;
    bg.add(ring);
    group.add(bg);
    return { info, group: bg, ring };
  });

  const getWaterSurfaceY = (x: number, z: number, time: number): number => {
    const wave =
      Math.sin(x * 0.068 + time * 1.45) * 0.28 +
      Math.cos(-z * 0.055 + time * 1.15) * 0.24;
    return OCEAN_BASE_Y + wave;
  };

  const isOnPierOrDock = (x: number, z: number): boolean => {
    // Main Marina Pier (x=196..268, z=18..30)
    if (x >= 196 && x <= 268 && z >= 18 && z <= 30) return true;
    // Floating boat slips
    if (x >= 244 && x <= 260 && ((z >= 11 && z <= 18) || (z >= 30 && z <= 37))) return true;
    // North Cove Boat Dock
    if (x >= 200 && x <= 242 && z >= -82 && z <= -74) return true;
    return false;
  };

  const isOnViceKeys = (x: number, z: number): boolean => {
    return Math.hypot(x - VICE_KEYS_ISLAND.x, z - VICE_KEYS_ISLAND.z) <= VICE_KEYS_ISLAND.radius - 1;
  };

  const isWater = (x: number, z: number): boolean => {
    if (isOnPierOrDock(x, z)) return false;
    if (isOnViceKeys(x, z)) return false;
    // Mainland & dry beach rectangle
    if (x >= -206 && x <= WATERLINE_X && z >= -195 && z <= 195) return false;
    return true;
  };

  const getDistrictName = (x: number, z: number): string => {
    if (isOnViceKeys(x, z)) return 'Đảo Vice Keys';
    if (isOnPierOrDock(x, z) && x > 205) return 'Bến Du Thuyền Marina';
    if (isWater(x, z)) return 'Vùng Biển Vice Coast';
    if (x > 154) return 'Bãi Biển Vice';
    if (x > 110) return 'Đại Lộ Ocean Drive';
    if (Math.hypot(x - garagePos.x, z - garagePos.z) < 16) return 'Xưởng Vice Customs';
    if (x < -70 && z > 40) return 'Cảng Công Nghiệp Vice';
    if (x > 0 && x < 75 && z < 0 && z > -75) return 'Quảng Trường Neon';
    if (x > -75 && x < 75 && z > -75 && z < 75) return 'Trung Tâm Downtown';
    if (z < -70) return 'Khu Bắc Vice Heights';
    return 'Phố Nam Vice Bay';
  };

  const getGroundHeight = (
    x: number,
    z: number
  ): { y: number; slopeBoost: number; onRamp: boolean } => {
    // Pier entry ramp (x=196..208, z=18..30)
    if (x >= 196 && x <= 208 && z >= 18 && z <= 30) {
      const t = (x - 196) / 12;
      return { y: t * 0.65, slopeBoost: 0, onRamp: false };
    }
    // Main pier deck
    if (x > 208 && x <= 268 && z >= 18 && z <= 30) {
      return { y: 0.65, slopeBoost: 0, onRamp: false };
    }
    // Floating boat slips
    if (x >= 244 && x <= 260 && ((z >= 11 && z <= 18) || (z >= 30 && z <= 37))) {
      return { y: 0.08, slopeBoost: 0, onRamp: false };
    }
    // North Cove Boat Dock
    if (x >= 200 && x <= 242 && z >= -82 && z <= -74) {
      return { y: 0.32, slopeBoost: 0, onRamp: false };
    }
    // Offshore Vice Keys Island
    const dIsland = Math.hypot(x - VICE_KEYS_ISLAND.x, z - VICE_KEYS_ISLAND.z);
    if (dIsland <= VICE_KEYS_ISLAND.radius + 4) {
      const t = THREE.MathUtils.clamp(1 - (dIsland - 14) / 16, 0, 1);
      return { y: THREE.MathUtils.lerp(-1.2, 0.52, t), slopeBoost: 0, onRamp: false };
    }
    // Sloped sandy shore into the ocean
    if (x > 210 && z >= -195 && z <= 195) {
      const t = THREE.MathUtils.clamp((x - 210) / 22, 0, 1);
      return { y: THREE.MathUtils.lerp(0.0, -3.6, t), slopeBoost: 0, onRamp: false };
    }
    if (x < -206 || z < -195 || z > 195) {
      return { y: -3.6, slopeBoost: 0, onRamp: false };
    }
    for (const r of ramps) {
      const dx = x - r.x;
      const dz = z - r.z;
      const cos = Math.cos(-r.yaw);
      const sin = Math.sin(-r.yaw);
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      if (Math.abs(lx) <= r.width / 2 + 0.3 && Math.abs(lz) <= r.length / 2) {
        const t = THREE.MathUtils.clamp((r.length / 2 - lz) / r.length, 0, 1);
        return { y: t * r.height + 0.04, slopeBoost: r.height / r.length, onRamp: true };
      }
    }
    return { y: x > 155 ? -0.02 : 0.04, slopeBoost: 0, onRamp: false };
  };

  // 3 Interactive GTA 6 Hold-Up Stores (24/7 Mini-Mart, Jewel Shop, Harbor Vault)
  const storeDefs = [
    { id: 'ocean_mart', name: 'Ocean Drive 24/7', x: 147.5, z: -26, reward: 950, color: 0xffc83d },
    { id: 'neon_jewel', name: 'Tiệm Kim Cương Neon', x: 24, z: -56, reward: 1500, color: 0x38e8ff },
    { id: 'harbor_vault', name: 'Kho Tiền Cảng Vice', x: -76, z: 112, reward: 1850, color: 0xff4f88 },
  ];
  const stores: StoreSpot[] = storeDefs.map((def) => {
    const sg = new THREE.Group();
    sg.position.set(def.x, 0.08, def.z);

    // Compact neon storefront kiosk marker
    const ringGeo = new THREE.RingGeometry(2.1, 2.75, 28);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: def.color,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.06;
    sg.add(ring);

    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 3.2, 0.45),
      new THREE.MeshStandardMaterial({
        color: 0x1a1e2e,
        emissive: def.color,
        emissiveIntensity: 1.4,
        roughness: 0.35,
      })
    );
    beam.position.set(0, 1.6, 0);
    sg.add(beam);

    const cap = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55, 0),
      new THREE.MeshBasicMaterial({ color: def.color })
    );
    cap.position.set(0, 3.8, 0);
    sg.add(cap);

    group.add(sg);
    return {
      id: def.id,
      name: def.name,
      x: def.x,
      z: def.z,
      reward: def.reward,
      cooldown: 0,
      ring,
    };
  });

  return {
    group,
    colliders,
    ramps,
    barrels,
    stores,
    trafficLights,
    gymPos,
    beaconMeshes,
    palmCrowns,
    yachts,
    blimp,
    shoreFoam,
    clouds,
    garagePos,
    garageRing,
    accentLights,
    oceanMat,
    oceanUniforms,
    buildingEmissiveMats,
    neonTrimMats,
    lampBulbMats,
    roadCoords: ROAD_COORDS,
    worldHalfSize: WORLD_HALF,
    beachX: BEACH_START_X,
    islandPos: VICE_KEYS_ISLAND,
    buoys,
    lighthouseBeam,
    isWater,
    getWaterSurfaceY,
    getDistrictName,
    getGroundHeight,
  };
}
