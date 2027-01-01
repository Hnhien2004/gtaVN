import * as THREE from 'three';
import { createWalkInBuilding, InteriorZone } from './interiors';
import {
  BuiltNguyenHueEvents,
  createGarageAndWashVenue,
  createNguyenHueEventProps,
  createNightclubVenue,
  createShowroomVenue,
} from './venues';
import {
  BuiltExpansion,
  buildWorldExpansion,
  getExpansionDistrictName,
  getExpansionGroundHeight,
  isExpansionWater,
} from './expansion';
import {
  createBaSonBridge,
  createBanhMiCart,
  createBeachUmbrella,
  createBenThanhMarket,
  createBitexcoTower,
  createBroadleafTree,
  createCafeTableSet,
  createCentralPostOffice,
  createExplosiveBarrel,
  createLandmark81,
  createMuscleBeachGym,
  createNotreDameCathedral,
  createPalmTree,
  createStreetLamp,
  createTrafficLight,
  createViceBlimp,
  createVietnamFlag,
  createYacht,
  FlagHandle,
  getBridgeDeckY,
  PalmTreeHandle,
  TrafficLightRig,
} from './models';
import { createNeonPoolTexture, ProceduralTexturePack } from './textures';
import { MissionBeaconInfo } from './types';

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
  isProp?: boolean;
  layer?: 'all' | 'bridge' | 'river';
}

export interface CylinderCollider {
  x: number;
  z: number;
  radius: number;
  height: number;
  layer?: 'all' | 'bridge' | 'river';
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
  propColliders: CylinderCollider[];
  interiors: InteriorZone[];
  ramps: StuntRamp[];
  barrels: BarrelEntity[];
  stores: StoreSpot[];
  trafficLights: TrafficLightNode[];
  gymPos: { x: number; z: number };
  beaconMeshes: { info: MissionBeaconInfo; group: THREE.Group; ring: THREE.Mesh }[];
  palmCrowns: PalmTreeHandle[];
  flags: FlagHandle[];
  yachts: { mesh: THREE.Group; baseY: number; phase: number }[];
  blimp: THREE.Group;
  shoreFoam: THREE.Mesh;
  clouds: { mesh: THREE.Group; baseX: number; speed: number }[];
  garagePos: { x: number; z: number };
  garageWashPos: { x: number; z: number };
  garageRing: THREE.Mesh;
  garageWashRing: THREE.Mesh;
  garageWashNozzleMat: THREE.MeshBasicMaterial;
  garageWashStaffSpots: Array<{ x: number; z: number; yaw: number }>;
  garageMechStaffSpots: Array<{ x: number; z: number; yaw: number }>;
  garageBayHeading: number;
  garageWashHeading: number;
  showroomPos: { x: number; z: number };
  showroomSpawnPos: { x: number; z: number; heading: number };
  showroomRing: THREE.Mesh;
  showroomTurntables: THREE.Group[];
  showroomStaffSpots: Array<{ x: number; z: number; yaw: number; role: 'advisor' | 'attendant' }>;
  nhEvents: BuiltNguyenHueEvents;
  expansion: BuiltExpansion;
  barPos: { x: number; z: number };
  barCounterPos: { x: number; z: number };
  barDanceCenter: { x: number; z: number };
  barDancerSpots: Array<{ x: number; z: number; yaw: number }>;
  barBartenderSpot: { x: number; z: number; yaw: number };
  barDjSpot: { x: number; z: number; yaw: number };
  barParkedSpots: Array<{ x: number; z: number; heading: number }>;
  barDanceTiles: THREE.MeshBasicMaterial[];
  barLasers: THREE.Mesh[];
  accentLights: THREE.PointLight[];
  oceanMat: THREE.MeshStandardMaterial;
  oceanUniforms: {
    uTime: { value: number };
    uSunDir: { value: THREE.Vector3 };
    uSunColor: { value: THREE.Color };
    uShallowColor: { value: THREE.Color };
    uDeepColor: { value: THREE.Color };
    uSkyTint: { value: THREE.Color };
  };
  buildingEmissiveMats: THREE.MeshStandardMaterial[];
  neonTrimMats: THREE.MeshStandardMaterial[];
  lampBulbMats: THREE.MeshStandardMaterial[];
  roadMats: THREE.MeshStandardMaterial[];
  neonPoolMats: THREE.MeshBasicMaterial[];
  roadCoords: number[];
  worldHalfSize: number;
  beachX: number;
  riverBounds: { westX: number; eastX: number };
  bridgeZs: number[];
  landmark81: { x: number; z: number };
  islandPos: { x: number; z: number; radius: number };
  buoys: { mesh: THREE.Group; baseX: number; baseZ: number; phase: number }[];
  lighthouseBeam?: THREE.Object3D;
  isWater: (x: number, z: number) => boolean;
  isOnBridge: (x: number, z: number) => boolean;
  getWaterSurfaceY: (x: number, z: number, time: number) => number;
  getDistrictName: (x: number, z: number) => string;
  getGroundHeight: (x: number, z: number, currentY?: number) => { y: number; slopeBoost: number; onRamp: boolean };
  queryColliders: (x: number, z: number, radius: number) => BoxCollider[];
  queryPropColliders: (x: number, z: number, radius: number) => CylinderCollider[];
}

export const ROAD_COORDS = [-140, -70, 0, 70, 140];
export const ROAD_WIDTH = 14;
export const WORLD_HALF = 205;
export const BEACH_START_X = 149; // Bến Bạch Đằng embankment start
export const RIVER_WEST_X = 166;
export const RIVER_EAST_X = 264;
export const WATERLINE_X = RIVER_WEST_X;
export const OCEAN_BASE_Y = -0.58;
export const EAST_BANK_MAX_X = 412;
export const BRIDGE_START_X = 146;
export const BRIDGE_END_X = 284;
export const BRIDGE_MAIN_Z = 0; // Cầu Ba Son
export const BRIDGE_SOUTH_Z = 140; // Cầu Thủ Thiêm
export const LANDMARK_81_POS = { x: 342, z: 0 };

export function buildViceCity(textures: ProceduralTexturePack): BuiltCity {
  const group = new THREE.Group();
  const colliders: BoxCollider[] = [];
  const propColliders: CylinderCollider[] = [];
  const interiors: InteriorZone[] = [];
  const ramps: StuntRamp[] = [];
  const barrels: BarrelEntity[] = [];
  const palmCrowns: PalmTreeHandle[] = [];
  const flags: FlagHandle[] = [];
  const yachts: { mesh: THREE.Group; baseY: number; phase: number }[] = [];
  const accentLights: THREE.PointLight[] = [];
  const buildingEmissiveMats: THREE.MeshStandardMaterial[] = [];
  const neonTrimMats: THREE.MeshStandardMaterial[] = [];
  const lampBulbMats: THREE.MeshStandardMaterial[] = [];
  const roadMats: THREE.MeshStandardMaterial[] = [];
  const neonPoolMats: THREE.MeshBasicMaterial[] = [];

  const addPole = (
    x: number,
    z: number,
    radius: number,
    height = 6.0,
    layer: 'all' | 'bridge' | 'river' = 'all'
  ) => {
    propColliders.push({ x, z, radius, height, layer });
  };
  const addBoxProp = (
    cx: number,
    cz: number,
    w: number,
    d: number,
    height = 1.2,
    layer: 'all' | 'bridge' | 'river' = 'all'
  ) => {
    colliders.push({
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      height,
      isProp: true,
      layer,
    });
  };

  let seed = 19752026;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Helper to plant a waving Vietnamese national flag easily
  const addVietnamFlag = (x: number, y: number, z: number, scale = 1.0, rotY = 0, withStand = true) => {
    const fl = createVietnamFlag(scale, textures.vietnamFlag, withStand);
    fl.group.position.set(x, y, z);
    fl.group.rotation.y = rotY;
    group.add(fl.group);
    flags.push(fl.handle);
    if (withStand && y < 1.0) {
      addPole(x, z, Math.max(0.66, 0.74 * scale), 8.4 * scale);
    }
    return fl;
  };

  // 1. Sông Sài Gòn (Saigon River) + Soft Riverbed
  const seabed = new THREE.Mesh(
    new THREE.PlaneGeometry(2600, 3000),
    new THREE.MeshStandardMaterial({
      color: 0x164a58,
      roughness: 0.96,
      metalness: 0.02,
    })
  );
  seabed.rotation.x = -Math.PI / 2;
  seabed.position.set(80, -3.8, 480);
  group.add(seabed);

  const oceanUniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.55, 0.72, -0.35).normalize() },
    uSunColor: { value: new THREE.Color(0xfff1cc) },
    uShallowColor: { value: new THREE.Color(0x16a6b8) },
    uDeepColor: { value: new THREE.Color(0x09465c) },
    uSkyTint: { value: new THREE.Color(0x88ccff) },
  };
  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x0f6e86,
    roughness: 0.11,
    metalness: 0.36,
    transparent: true,
    opacity: 0.88,
    envMapIntensity: 1.35,
  });
  oceanMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = oceanUniforms.uTime;
    shader.uniforms.uSunDir = oceanUniforms.uSunDir;
    shader.uniforms.uSunColor = oceanUniforms.uSunColor;
    shader.uniforms.uShallowColor = oceanUniforms.uShallowColor;
    shader.uniforms.uDeepColor = oceanUniforms.uDeepColor;
    shader.uniforms.uSkyTint = oceanUniforms.uSkyTint;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;
         varying vec3 vWorldPos;
         varying float vWaveH;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         // Fix wave displacement axis: oceanGeo is already rotated into XZ, so vertical waves move along Y!
         float w1 = sin(position.x * 0.068 + uTime * 1.45) * 0.24;
         float w2 = cos(-position.z * 0.055 + uTime * 1.15) * 0.20;
         float w3 = sin((position.x + position.z) * 0.18 + uTime * 2.1) * 0.06;
         float wave = w1 + w2 + w3;
         transformed.y += wave;
         vWaveH = wave;
         vec4 wp = modelMatrix * vec4(transformed, 1.0);
         vWorldPos = wp.xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;
         uniform vec3 uSunDir;
         uniform vec3 uSunColor;
         uniform vec3 uShallowColor;
         uniform vec3 uDeepColor;
         uniform vec3 uSkyTint;
         varying vec3 vWorldPos;
         varying float vWaveH;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         // Shallow-to-deep river gradient near Bến Bạch Đằng & Thủ Thiêm embankments
         float distWest = abs(vWorldPos.x - ${RIVER_WEST_X.toFixed(1)});
         float distEast = abs(vWorldPos.x - ${RIVER_EAST_X.toFixed(1)});
         float shoreBand = clamp(min(distWest, distEast) / 28.0, 0.0, 1.0);
         vec3 baseWater = mix(uShallowColor, uDeepColor, shoreBand);

         // Micro ripple normal shimmer (zero extra texture fetch!)
         float r1 = sin(vWorldPos.x * 0.42 + uTime * 2.2) * cos(vWorldPos.z * 0.36 - uTime * 1.7);
         float r2 = cos(vWorldPos.x * 0.85 - uTime * 2.8) * sin(vWorldPos.z * 0.72 + uTime * 2.1);
         vec3 rippleN = normalize(vec3((r1 * 0.14 + r2 * 0.09), 1.0, (r2 * 0.14 - r1 * 0.09)));

         vec3 viewDir = normalize(cameraPosition - vWorldPos);
         float fresnel = pow(max(1.0 - max(dot(rippleN, viewDir), 0.0), 0.0001), 2.8);
         vec3 waterCol = mix(baseWater, uSkyTint, fresnel * 0.68);

         // Crisp dual-lobe animated sun glitter track across river ripples
         vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
         float ndh = max(dot(rippleN, halfVec), 0.0001);
         float specTight = pow(ndh, 110.0) * 1.9;
         float specBroad = pow(ndh, 24.0) * 0.34;
         waterCol += uSunColor * (specTight + specBroad);

         // Turquoise crest & whitewater bank shimmer
         float foam = smoothstep(0.28, 0.46, vWaveH + r1 * 0.14) * (1.0 - shoreBand * 0.62);
         waterCol = mix(waterCol, vec3(0.9, 0.98, 1.0), foam * 0.34);

         // Smooth alluvial silt-brown water tint for Sông Soài Rạp (Phà Bình Khánh)
         float srMask = smoothstep(332.0, 358.0, vWorldPos.z) * (1.0 - smoothstep(474.0, 504.0, vWorldPos.z));
         if (srMask > 0.001) {
           vec3 siltShallow = vec3(0.56, 0.43, 0.25);
           vec3 siltDeep = vec3(0.39, 0.29, 0.16);
           float srBank = clamp(min(abs(vWorldPos.z - 356.0), abs(vWorldPos.z - 476.0)) / 26.0, 0.0, 1.0);
           vec3 siltBase = mix(siltShallow, siltDeep, srBank);
           vec3 siltLit = mix(siltBase, uSkyTint * 0.72, fresnel * 0.32) + uSunColor * (specTight * 0.7 + specBroad * 0.22);
           waterCol = mix(waterCol, siltLit, srMask * 0.92);
         }

         diffuseColor.rgb = waterCol;`
      );
  };
  const oceanGeo = new THREE.PlaneGeometry(2600, 3000, 44, 48);
  oceanGeo.rotateX(-Math.PI / 2);
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.position.set(80, OCEAN_BASE_Y, 480);
  ocean.receiveShadow = false;
  group.add(ocean);

  // Subtle river wake foam strip along Bến Bạch Đằng embankment
  const foamGeo = new THREE.PlaneGeometry(4.2, 390);
  foamGeo.rotateX(-Math.PI / 2);
  const shoreFoam = new THREE.Mesh(
    foamGeo,
    new THREE.MeshBasicMaterial({
      color: 0xdff8ff,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
  );
  shoreFoam.position.set(RIVER_WEST_X + 2.2, -0.36, 0);
  group.add(shoreFoam);

  // Soft sunlit tropical clouds drifting over Saigon
  const clouds: { mesh: THREE.Group; baseX: number; speed: number }[] = [];
  const cloudMat = new THREE.MeshBasicMaterial({
    color: 0xf4f8fc,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });
  for (let i = 0; i < 12; i++) {
    const cg = new THREE.Group();
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(8 + (p % 2) * 4.5, 8, 6), cloudMat);
      puff.scale.set(1.9, 0.46, 1.3);
      puff.position.set((p - 1) * 11, (p % 2) * 2.4, (p % 3) * 3.5);
      cg.add(puff);
    }
    const bx = -240 + i * 74;
    const cy = 104 + (i % 4) * 14;
    const cz = -240 + ((i * 93) % 480);
    cg.position.set(bx, cy, cz);
    group.add(cg);
    clouds.push({ mesh: cg, baseX: bx, speed: 2.0 + (i % 3) * 0.7 });
  }

  // Dinner cruise yachts & Saigon River vessels bobbing along the channel
  const yachtDefs: Array<[number, number, number, number]> = [
    [214, -108, 0.05, 0xda251d],
    [228, 72, Math.PI - 0.08, 0xfacc15],
    [206, -48, 0.12, 0x16a34a],
  ];
  for (let i = 0; i < yachtDefs.length; i++) {
    const [yx, yz, ry, col] = yachtDefs[i];
    const ym = createYacht(col);
    ym.position.set(yx, -0.6, yz);
    ym.rotation.y = ry;
    // Proud Vietnamese flag at stern of every Saigon River cruise yacht!
    const yf = createVietnamFlag(0.55, textures.vietnamFlag, false);
    yf.group.position.set(0, 4.4, 5.2);
    ym.add(yf.group);
    flags.push(yf.handle);
    group.add(ym);
    yachts.push({ mesh: ym, baseY: -0.6, phase: i * 1.7 });
    // Solid river-layer hull collider so speedboats & jet skis cannot clip through yachts
    addBoxProp(yx, yz, 4.6, 12.2, 5.2, 'river');
  }

  // Circling blimp high over Saigon skyline
  const blimp = createViceBlimp();
  blimp.position.set(80, 118, -30);
  group.add(blimp);

  // 2. District 1 Mainland (West Bank: x=-206..166) & Bến Bạch Đằng Embankment
  const d1Land = new THREE.Mesh(
    new THREE.BoxGeometry(372, 1.4, 390),
    new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.94, metalness: 0.01 })
  );
  d1Land.position.set(-20, -0.7, 0);
  d1Land.receiveShadow = true;
  group.add(d1Land);

  // Concrete granite seawall along Sông Sài Gòn West Bank
  const seawallMat = new THREE.MeshStandardMaterial({ color: 0xb7bcc4, roughness: 0.8 });
  const westWall = new THREE.Mesh(new THREE.BoxGeometry(2.4, 4.4, 392), seawallMat);
  westWall.position.set(RIVER_WEST_X - 0.8, -1.8, 0);
  westWall.receiveShadow = true;
  group.add(westWall);

  // Bến Bạch Đằng granite promenade (x=148..166)
  const bachDangDeck = new THREE.Mesh(
    new THREE.BoxGeometry(18, 0.24, 386),
    new THREE.MeshStandardMaterial({
      map: textures.sidewalk,
      bumpMap: textures.sidewalkBump,
      bumpScale: 0.04,
      color: 0xe6e0d4,
      roughness: 0.82,
    })
  );
  bachDangDeck.position.set(157, 0.08, 0);
  bachDangDeck.receiveShadow = true;
  group.add(bachDangDeck);

  // Riverfront balustrade railing (InstancedMesh posts + continuous top rail), benches, shade trees & flags along Bến Bạch Đằng
  const railPostMat = new THREE.MeshStandardMaterial({ color: 0xd0d5dc, roughness: 0.65 });
  const bollardCoords: number[] = [];
  for (let bz = -168; bz <= 168; bz += 12) {
    if (Math.abs(bz - BRIDGE_MAIN_Z) < 12 || Math.abs(bz - BRIDGE_SOUTH_Z) < 12) continue;
    bollardCoords.push(bz);
    if (Math.abs(bz) % 36 === 0) {
      addVietnamFlag(RIVER_WEST_X - 3.6, 0.14, bz, 1.08, 0);
    }
  }
  const bollardGeo = new THREE.BoxGeometry(0.4, 1.08, 0.4);
  const bollardInst = new THREE.InstancedMesh(bollardGeo, railPostMat, bollardCoords.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < bollardCoords.length; i++) {
    dummy.position.set(RIVER_WEST_X - 1.1, 0.66, bollardCoords[i]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bollardInst.setMatrixAt(i, dummy.matrix);
  }
  bollardInst.instanceMatrix.needsUpdate = true;
  bollardInst.computeBoundingSphere();
  group.add(bollardInst);
  for (const bz of bollardCoords) {
    addPole(RIVER_WEST_X - 1.1, bz, 0.36, 1.3);
  }

  // Continuous sleek riverfront handrail segments flanking bridges & leaving open pier walkways
  for (const [sz, ez] of [
    [-174, -81.8],
    [-74.2, -14],
    [14, 28.2],
    [35.8, 126],
    [154, 174],
  ] as Array<[number, number]>) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, ez - sz), railPostMat);
    rail.position.set(RIVER_WEST_X - 1.1, 1.2, (sz + ez) / 2);
    group.add(rail);
    addBoxProp(RIVER_WEST_X - 1.1, (sz + ez) / 2, 0.42, ez - sz, 1.25);
  }

  // Stone benches, sidewalk coffee tables & shade trees along Bến Bạch Đằng promenade
  const benchMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.78 });
  for (let bz = -110; bz <= 110; bz += 28) {
    if (Math.abs(bz - BRIDGE_MAIN_Z) < 15 || Math.abs(bz - 32) < 12) continue;
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.52, 2.4), benchMat);
    bench.position.set(RIVER_WEST_X - 4.8, 0.42, bz);
    group.add(bench);
    addBoxProp(RIVER_WEST_X - 4.8, bz, 0.96, 2.64, 0.85);
    if (bz % 56 === 0) {
      const umb = createBeachUmbrella(bz > 0 ? 0xdc2626 : 0x0284c7);
      umb.position.set(154.5, 0.2, bz + 8);
      group.add(umb);
      const tbl = createCafeTableSet(bz > 0 ? 0x2563eb : 0xdc2626);
      tbl.position.set(154.5, 0.2, bz + 8);
      group.add(tbl);
      addPole(154.5, bz + 8, 1.12, 2.8);
    }
  }
  for (const tz of [-64, -28, 60, 96]) {
    const shadeTree = createBroadleafTree(0.95, tz === 60 ? 0xa855f7 : undefined);
    shadeTree.position.set(152.0, 0.14, tz);
    group.add(shadeTree);
    addPole(152.0, tz, 0.68, 5.4);
  }
  // Bạch Đằng pier waiting pavilion canopy (Waterbus station)
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 });
  const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.28, 5.8), canopyMat);
  canopyRoof.position.set(162, 4.1, 32);
  group.add(canopyRoof);
  for (const [px, pz] of [[158, 29.6], [166, 29.6], [158, 34.4], [166, 34.4]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 4.0, 6), railPostMat);
    leg.position.set(px, 2.1, pz);
    group.add(leg);
    addPole(px, pz, 0.24, 4.2);
  }
  const bdCart = createBanhMiCart(0xdc2626);
  bdCart.position.set(154.2, 0.2, 44);
  bdCart.rotation.y = Math.PI / 2;
  group.add(bdCart);
  addBoxProp(154.2, 44, 0.96, 1.82, 2.2);

  // Bến Bạch Đằng Signboard Arch facing Nguyễn Huệ / River
  const bdArch = new THREE.Group();
  bdArch.position.set(157, 0.18, 32);
  const bdSign = new THREE.Mesh(
    new THREE.PlaneGeometry(10.5, 2.5),
    new THREE.MeshBasicMaterial({ map: textures.bachDangSign, side: THREE.DoubleSide })
  );
  bdSign.position.set(0, 5.2, 0);
  bdSign.rotation.y = Math.PI / 2;
  bdArch.add(bdSign);
  for (const lz of [-4.6, 4.6]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 5.4, 8), railPostMat);
    leg.position.set(0, 2.7, lz);
    bdArch.add(leg);
    addPole(157, 32 + lz, 0.28, 5.5);
  }
  group.add(bdArch);

  // Floating Boat Piers extending into Sông Sài Gòn for Waterbuses / Speedboats / Jet Skis
  const pierWoodMat = new THREE.MeshStandardMaterial({
    map: textures.boardwalkWood,
    bumpMap: textures.boardwalkBump,
    bumpScale: 0.05,
    roughness: 0.82,
  });
  const pilingMat = new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.9 });

  // Main Bạch Đằng Waterbus Pier (x=166..196, z=28..36)
  const mainPier = new THREE.Mesh(new THREE.BoxGeometry(30, 0.36, 8), pierWoodMat);
  mainPier.position.set(181, 0.14, 32);
  mainPier.receiveShadow = true;
  group.add(mainPier);
  for (let px = 172; px <= 194; px += 10) {
    for (const pz of [28.4, 35.6]) {
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 4.8, 8), pilingMat);
      pil.position.set(px, -1.9, pz);
      group.add(pil);
      addPole(px, pz, 0.42, 4.8, 'river');
    }
  }
  addVietnamFlag(195, 0.32, 28.6, 0.85, 0, false);
  addPole(195, 28.6, 0.52, 7.6);

  // North Ba Son Boat Slip (x=166..194, z=-82..-74)
  const northDock = new THREE.Mesh(new THREE.BoxGeometry(28, 0.36, 8), pierWoodMat);
  northDock.position.set(180, 0.14, -78);
  northDock.receiveShadow = true;
  group.add(northDock);
  for (let px = 172; px <= 192; px += 10) {
    for (const pz of [-81.6, -74.4]) {
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 4.8, 8), pilingMat);
      pil.position.set(px, -1.9, pz);
      group.add(pil);
      addPole(px, pz, 0.42, 4.8, 'river');
    }
  }
  addVietnamFlag(193, 0.32, -81.4, 0.82, 0, false);
  addPole(193, -81.4, 0.52, 7.6);

  // 2b. Thủ Thiêm / Vinhomes Central Park East Bank (x=264..412, z=-195..195)
  const eastLand = new THREE.Mesh(
    new THREE.BoxGeometry(EAST_BANK_MAX_X - RIVER_EAST_X, 1.4, 390),
    new THREE.MeshStandardMaterial({ map: textures.grass, color: 0x6ba662, roughness: 0.92 })
  );
  eastLand.position.set((RIVER_EAST_X + EAST_BANK_MAX_X) / 2, -0.7, 0);
  eastLand.receiveShadow = true;
  group.add(eastLand);

  const eastWall = new THREE.Mesh(new THREE.BoxGeometry(2.4, 4.4, 392), seawallMat);
  eastWall.position.set(RIVER_EAST_X + 0.8, -1.8, 0);
  eastWall.receiveShadow = true;
  group.add(eastWall);

  // East bank riverside walkway with waving Vietnam flags facing District 1
  const eastProm = new THREE.Mesh(
    new THREE.BoxGeometry(10, 0.2, 386),
    new THREE.MeshStandardMaterial({ map: textures.sidewalk, color: 0xe8e4da, roughness: 0.82 })
  );
  eastProm.position.set(RIVER_EAST_X + 6, 0.08, 0);
  eastProm.receiveShadow = true;
  group.add(eastProm);

  for (let ez = -140; ez <= 140; ez += 35) {
    if (Math.abs(ez - BRIDGE_MAIN_Z) < 12 || Math.abs(ez - BRIDGE_SOUTH_Z) < 12) continue;
    addVietnamFlag(RIVER_EAST_X + 4.5, 0.14, ez, 1.05, Math.PI);
  }

  // East bank boulevard & Landmark 81 grand stone plaza
  const eastRoad = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 300),
    new THREE.MeshStandardMaterial({ map: textures.roadStraight, roughness: 0.82 })
  );
  eastRoad.rotation.x = -Math.PI / 2;
  eastRoad.position.set(292, 0.04, 0);
  eastRoad.receiveShadow = true;
  group.add(eastRoad);

  const l81Plaza = new THREE.Mesh(
    new THREE.BoxGeometry(84, 0.18, 92),
    new THREE.MeshStandardMaterial({ map: textures.sidewalk, color: 0xebe6dc, roughness: 0.78 })
  );
  l81Plaza.position.set(LANDMARK_81_POS.x, 0.06, LANDMARK_81_POS.z);
  l81Plaza.receiveShadow = true;
  group.add(l81Plaza);

  const l81Conn = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 14),
    new THREE.MeshStandardMaterial({ map: textures.roadStraight, roughness: 0.82 })
  );
  l81Conn.rotation.x = -Math.PI / 2;
  l81Conn.rotation.z = Math.PI / 2;
  l81Conn.position.set(308, 0.05, 0);
  group.add(l81Conn);

  // Iconic Landmark 81 Tower + Vinhomes Park Trees + Monumental Flags!
  const landmark81Mesh = createLandmark81(textures.landmark81Sign);
  landmark81Mesh.position.set(LANDMARK_81_POS.x, 0.14, LANDMARK_81_POS.z);
  group.add(landmark81Mesh);
  colliders.push({
    minX: LANDMARK_81_POS.x - 18.5,
    maxX: LANDMARK_81_POS.x + 18.5,
    minZ: LANDMARK_81_POS.z - 18.5,
    maxZ: LANDMARK_81_POS.z + 18.5,
    height: 140,
  });

  // Grand Vietnamese Flag Plaza in front of Landmark 81
  addVietnamFlag(LANDMARK_81_POS.x - 28, 0.14, -18, 1.55, 0);
  addVietnamFlag(LANDMARK_81_POS.x - 28, 0.14, 18, 1.55, 0);
  addVietnamFlag(LANDMARK_81_POS.x - 32, 0.14, 0, 1.85, 0);

  // Vinhomes Central Park lush riverside palms & walkways
  for (let pz = -135; pz <= 135; pz += 24) {
    for (const px of [279, 316, 386]) {
      if (px === 316 && Math.abs(pz) < 38) continue;
      if (px === 279 && (Math.abs(pz) < 16 || Math.abs(pz - 140) < 16)) continue;
      const pxPos = px + (rand() - 0.5) * 4;
      const pzPos = pz + (rand() - 0.5) * 5;
      const palm = createPalmTree(9.2 + rand() * 4, 0.18);
      palm.group.position.set(pxPos, 0.08, pzPos);
      palm.group.rotation.y = rand() * Math.PI * 2;
      group.add(palm.group);
      palmCrowns.push(palm);
      addPole(pxPos, pzPos, 0.52, 9.0);
    }
  }

  // Modern East Bank supporting skyline apartment towers behind Vinhomes Park
  const vTowers: Array<[number, number, number, number, number]> = [
    [358, -96, 22, 22, 54],
    [364, 98, 22, 22, 48],
    [328, -112, 20, 20, 42],
    [332, 114, 20, 20, 46],
  ];
  for (const [vx, vz, vw, vd, vh] of vTowers) {
    const tMat = new THREE.MeshStandardMaterial({
      map: textures.glassTower.map,
      emissiveMap: textures.glassTower.emissiveMap,
      emissive: 0xffffff,
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.65,
    });
    buildingEmissiveMats.push(tMat);
    const tb = new THREE.Mesh(new THREE.BoxGeometry(vw, vh, vd), tMat);
    tb.position.set(vx, vh / 2, vz);
    tb.castShadow = true;
    tb.receiveShadow = true;
    group.add(tb);
    colliders.push({ minX: vx - vw / 2, maxX: vx + vw / 2, minZ: vz - vd / 2, maxZ: vz + vd / 2, height: vh });
  }

  // 2c. Bridges Across Sông Sài Gòn: Cầu Ba Son (z=0) & Cầu Thủ Thiêm (z=140)
  const baSonBridge = createBaSonBridge(textures.vietnamFlag, flags, {
    isMain: true,
    roadTex: textures.roadStraight,
    startX: BRIDGE_START_X,
    endX: BRIDGE_END_X,
    maxY: 8.4,
  });
  baSonBridge.position.set(0, 0, BRIDGE_MAIN_Z);
  group.add(baSonBridge);

  const thuThiemBridge = createBaSonBridge(textures.vietnamFlag, flags, {
    isMain: false,
    roadTex: textures.roadStraight,
    startX: BRIDGE_START_X,
    endX: BRIDGE_END_X,
    maxY: 6.4,
  });
  thuThiemBridge.position.set(0, 0, BRIDGE_SOUTH_Z);
  group.add(thuThiemBridge);

  // Solid layered bridge colliders: guardrails, slanted pylons & concrete river piers
  const addBridgeColliders = (bridgeZ: number, deckW: number, isMain: boolean) => {
    const railOffset = deckW / 2 - 0.12;
    const riverLen = RIVER_EAST_X - RIVER_WEST_X;
    const riverCx = (RIVER_WEST_X + RIVER_EAST_X) / 2;
    const westApproachLen = RIVER_WEST_X - BRIDGE_START_X;
    const eastApproachLen = BRIDGE_END_X - RIVER_EAST_X;
    for (const side of [-1, 1]) {
      const rz = bridgeZ + side * railOffset;
      // Wide solid ramp guardrails prevent high-speed cars & walking players from clipping through bridge sides
      addBoxProp(BRIDGE_START_X + westApproachLen / 2, rz, westApproachLen, 1.25, 3.0, 'all');
      addBoxProp(RIVER_EAST_X + eastApproachLen / 2, rz, eastApproachLen, 1.25, 3.0, 'all');
      // River-span deck guardrails (active on bridge so boats still cruise underneath!)
      addBoxProp(riverCx, rz, riverLen, 1.25, 12.0, 'bridge');
    }
    // Concrete river piers spaced across Sông Sài Gòn (matches i=4, 11, 18 in createBaSonBridge)
    const segLen = (BRIDGE_END_X - BRIDGE_START_X) / 22;
    for (const pi of [4, 11, 18]) {
      const px = BRIDGE_START_X + (pi + 0.5) * segLen;
      addBoxProp(px, bridgeZ, 3.2, deckW * 0.78, 8.6, 'river');
    }
    // Asymmetric slanted white pylon bases on Cầu Ba Son
    if (isMain) {
      for (const side of [-1, 1]) {
        addBoxProp(216, bridgeZ + side * (deckW / 2 + 0.35), 3.4, 2.8, 56, 'bridge');
      }
    }
  };
  addBridgeColliders(BRIDGE_MAIN_Z, 16.5, true);
  addBridgeColliders(BRIDGE_SOUTH_Z, 14.5, false);

  // Subtle river channel navigation buoys
  const buoys: { mesh: THREE.Group; baseX: number; baseZ: number; phase: number }[] = [];
  const buoySpots: Array<[number, number, number]> = [
    [194, -40, 0xda251d], [238, -40, 0xfacc15],
    [194, 58, 0xda251d], [238, 58, 0xfacc15],
    [216, -138, 0xda251d], [216, 108, 0xfacc15],
  ];
  for (let i = 0; i < buoySpots.length; i++) {
    const [bx, bz, col] = buoySpots[i];
    addPole(bx, bz, 0.78, 2.4, 'river');
    const bg = new THREE.Group();
    const bFloat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 0.75, 0.85, 10),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 })
    );
    const bPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.85, 6),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.5 })
    );
    bPole.position.y = 0.65;
    bg.add(bFloat, bPole);
    bg.position.set(bx, OCEAN_BASE_Y, bz);
    group.add(bg);
    buoys.push({ mesh: bg, baseX: bx, baseZ: bz, phase: i * 0.9 });
  }

  // 3. District 1 Asphalt Road Network
  const roadStraightNS = new THREE.MeshStandardMaterial({
    map: textures.roadStraight,
    bumpMap: textures.roadBump,
    bumpScale: 0.05,
    roughnessMap: textures.roadRoughness,
    roughness: 0.86,
    metalness: 0.14,
    envMapIntensity: 0.65,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const interMat = new THREE.MeshStandardMaterial({
    map: textures.roadIntersection,
    bumpMap: textures.roadBump,
    bumpScale: 0.05,
    roughnessMap: textures.roadRoughness,
    roughness: 0.78,
    metalness: 0.14,
    envMapIntensity: 0.65,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  roadMats.push(roadStraightNS, interMat);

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
        const sEW = new THREE.Mesh(segGeoEW, roadStraightNS);
        sEW.position.set(rx + 35, 0.04, rz);
        sEW.receiveShadow = true;
        group.add(sEW);
      }
    }
  }

  // Subtle warm/gold city accent lights (2 key lights keeps night fragment shader fast)
  const poolLights: Array<[number, number, number, number]> = [
    [35, 16, -35, 0xffd27d],
    [105, 18, -35, 0x38bdf8],
  ];
  for (const [lx, ly, lz, col] of poolLights) {
    const pl = new THREE.PointLight(col, 24, 52, 1.5);
    pl.position.set(lx, ly, lz);
    group.add(pl);
    accentLights.push(pl);
  }

  // Zero-cost GTA 6 Additive Neon & Golden Street Glow Pools (no PointLight shader cost!)
  const poolTex = createNeonPoolTexture();
  const poolGeo = new THREE.PlaneGeometry(1, 1);
  poolGeo.rotateX(-Math.PI / 2);
  const poolDefs: Array<[number, number, number, number]> = [
    // Nguyễn Huệ neon coral & warm gold walkway glow
    [35, -35, 34, 0xffa85c],
    [35, -62, 26, 0xff4f92],
    [35, -10, 26, 0x38e8ff],
    // Chợ Bến Thành & Bưu Điện
    [35, 35, 30, 0xffc857],
    [-35, -35, 28, 0xffbe6b],
    [-35, 35, 26, 0xffb366],
    // Bitexco cyber-cyan & coral downtown
    [105, -35, 32, 0x38d8ff],
    [105, 0, 24, 0xff4f88],
    [70, -70, 22, 0x38d8ff],
    [0, 0, 26, 0xffb05c],
    // Bến Bạch Đằng waterfront
    [156, 32, 28, 0xff8d6b],
    [156, -24, 24, 0x38e8ff],
    [156, -78, 22, 0xff4f92],
    // Landmark 81 & Thủ Thiêm
    [342, 0, 56, 0x38d8ff],
    [292, 0, 28, 0xff62a5],
  ];
  const poolMatByColor = new Map<number, THREE.MeshBasicMaterial>();
  for (const [px, pz, scale, col] of poolDefs) {
    let mat = poolMatByColor.get(col);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({
        map: poolTex,
        color: col,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      poolMatByColor.set(col, mat);
      neonPoolMats.push(mat);
    }
    const pm = new THREE.Mesh(poolGeo, mat);
    pm.position.set(px, 0.19, pz);
    pm.scale.set(scale, 1, scale);
    group.add(pm);
  }

  // 4. District 1 Sidewalks, Heritage Landmarks & Urban Blocks
  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalk,
    bumpMap: textures.sidewalkBump,
    bumpScale: 0.04,
    roughness: 0.88,
    metalness: 0.02,
  });

  const lampPalette = [0xfacc15, 0xff8c42, 0x38bdf8, 0x4ade80, 0xf8fafc];

  // Shared District 1 building material pools (reduces draw/material state switches by ~10x!)
  const tinRoofMats = [0x475569, 0x1e40af, 0x991b1b, 0x166534].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.72, metalness: 0.25 })
  );
  const glassRoofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.36, metalness: 0.45 });
  const railTrimMat = new THREE.MeshStandardMaterial({ color: 0x2a3647, roughness: 0.42, metalness: 0.65 });
  const acMat = new THREE.MeshStandardMaterial({ color: 0xe8edf5, roughness: 0.45, metalness: 0.25 });
  const inoxTankMat = new THREE.MeshStandardMaterial({ color: 0xd9e4f2, roughness: 0.18, metalness: 0.92 });
  const villaRoofMat = new THREE.MeshStandardMaterial({ color: 0xaa4228, roughness: 0.78 });
  const villaWallMat = new THREE.MeshStandardMaterial({ color: 0xf7d67b, roughness: 0.74 });
  const villaShutterMat = new THREE.MeshStandardMaterial({ color: 0x1f6b4b, roughness: 0.62 });
  const towerNeonTrimMats = [0xff4da6, 0x38bdf8, 0xfbbf24].map((c) => {
    const m = new THREE.MeshStandardMaterial({
      color: c,
      emissive: c,
      emissiveIntensity: 1.9,
      roughness: 0.2,
    });
    neonTrimMats.push(m);
    return m;
  });
  const sharedGlassWallMat = new THREE.MeshStandardMaterial({
    map: textures.glassTower.map,
    emissiveMap: textures.glassTower.emissiveMap,
    roughnessMap: textures.glassTower.roughnessMap,
    bumpMap: textures.glassTower.bumpMap,
    bumpScale: 0.08,
    emissive: 0xffffff,
    emissiveIntensity: 0.55,
    roughness: 0.12,
    metalness: 0.88,
    envMapIntensity: 1.9,
  });
  buildingEmissiveMats.push(sharedGlassWallMat);
  const sharedFacadeMats = textures.facades.map((fp) => {
    const m = new THREE.MeshStandardMaterial({
      map: fp.map,
      emissiveMap: fp.emissiveMap,
      roughnessMap: fp.roughnessMap,
      bumpMap: fp.bumpMap,
      bumpScale: 0.09,
      emissive: 0xffffff,
      emissiveIntensity: 0.55,
      roughness: 1.0,
      metalness: 0.14,
      envMapIntensity: 1.15,
    });
    buildingEmissiveMats.push(m);
    return m;
  });
  const sharedVnSignMats = textures.vnShopSigns.map((tex) => new THREE.MeshBasicMaterial({ map: tex }));

  for (let bx = 0; bx < 4; bx++) {
    for (let bz = 0; bz < 4; bz++) {
      const cx = (ROAD_COORDS[bx] + ROAD_COORDS[bx + 1]) / 2;
      const cz = (ROAD_COORDS[bz] + ROAD_COORDS[bz + 1]) / 2;
      const blockSize = 54;

      const slab = new THREE.Mesh(new THREE.BoxGeometry(blockSize, 0.14, blockSize), sidewalkMat);
      slab.position.set(cx, 0.07, cz);
      slab.receiveShadow = true;
      group.add(slab);

      const lampColor = lampPalette[(bx + bz) % lampPalette.length];
      for (const [lx, lz, rot] of [
        [cx - 24, cz - 24, 0],
        [cx + 24, cz + 24, Math.PI],
      ]) {
        const lamp = createStreetLamp(lampColor);
        lamp.group.position.set(lx, 0.14, lz);
        lamp.group.rotation.y = rot;
        group.add(lamp.group);
        lampBulbMats.push(lamp.bulbMat);
        addPole(lx, lz, 0.5, 7.0);
      }

      // 1) PHỐ ĐI BỘ NGUYỄN HUỆ (bx=2, bz=1 -> cx=35, cz=-35)
      if (bx === 2 && bz === 1) {
        const graniteSlab = new THREE.Mesh(
          new THREE.BoxGeometry(blockSize - 1, 0.18, blockSize - 1),
          new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.72 })
        );
        graniteSlab.position.set(cx, 0.1, cz);
        graniteSlab.receiveShadow = true;
        group.add(graniteSlab);

        // Central lotus fountain
        const poolOuter = new THREE.Mesh(
          new THREE.CylinderGeometry(8.5, 9.2, 0.72, 24),
          new THREE.MeshStandardMaterial({ color: 0xe8e2d8, roughness: 0.65 })
        );
        poolOuter.position.set(cx, 0.48, cz);
        const waterDisk = new THREE.Mesh(
          new THREE.CylinderGeometry(7.7, 7.7, 0.78, 24),
          new THREE.MeshStandardMaterial({
            color: 0x22d3ee,
            emissive: 0x0e7490,
            emissiveIntensity: 0.55,
            roughness: 0.14,
          })
        );
        waterDisk.position.set(cx, 0.48, cz);
        const lotus = new THREE.Mesh(
          new THREE.OctahedronGeometry(2.1, 0),
          new THREE.MeshStandardMaterial({
            color: 0xfacc15,
            emissive: 0xd97706,
            emissiveIntensity: 0.5,
            metalness: 0.6,
            roughness: 0.25,
          })
        );
        lotus.position.set(cx, 3.4, cz);
        lotus.scale.set(1, 1.35, 1);
        group.add(poolOuter, waterDisk, lotus);
        colliders.push({ minX: cx - 8.5, maxX: cx + 8.5, minZ: cz - 8.5, maxZ: cz + 8.5, height: 4 });

        // Double proud row of waving Vietnam flags lining Phố Đi Bộ Nguyễn Huệ!
        for (const ox of [-18, 18]) {
          for (const oz of [-16, 0, 16]) {
            addVietnamFlag(cx + ox, 0.18, cz + oz, 1.12, 0);
          }
        }
        // Monumental Vietnam flag beside Nguyễn Huệ arch
        const nhSign = new THREE.Mesh(
          new THREE.PlaneGeometry(14, 3.0),
          new THREE.MeshBasicMaterial({ map: textures.nguyenHueSign, side: THREE.DoubleSide })
        );
        nhSign.position.set(cx, 6.2, cz - 23.5);
        group.add(nhSign);
        for (const lx of [-6.8, 6.8]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 6.4, 0.45), railPostMat);
          post.position.set(cx + lx, 3.2, cz - 23.5);
          group.add(post);
          addBoxProp(cx + lx, cz - 23.5, 0.52, 0.52, 6.4);
        }

        // Corner palm planters, flowerbeds, benches, sidewalk café & bánh mì cart on Nguyễn Huệ!
        for (const [px, pz] of [[-19, -20], [19, -20], [-19, 20], [19, 20]]) {
          const palm = createPalmTree(8.8, 0.18);
          palm.group.position.set(cx + px, 0.18, cz + pz);
          group.add(palm.group);
          palmCrowns.push(palm);
          addPole(cx + px, cz + pz, 0.52, 8.8);
        }
        const flowerBedMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.85 });
        const flowerMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.8 });
        for (const [fx, fz] of [[-13, -12], [13, -12], [-13, 12], [13, 12]]) {
          const bed = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.55, 1.8), flowerBedMat);
          bed.position.set(cx + fx, 0.42, cz + fz);
          const hedge = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 1.25), new THREE.MeshStandardMaterial({ color: 0x3b8c47, roughness: 0.88 }));
          hedge.position.set(cx + fx, 0.82, cz + fz);
          const blooms = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 0.8), flowerMat);
          blooms.position.set(cx + fx, 1.06, cz + fz);
          group.add(bed, hedge, blooms);
          addBoxProp(cx + fx, cz + fz, 3.92, 1.94, 1.2);
        }
        for (const [tx, tz, scol, ucol] of [
          [-15.5, 4, 0x2563eb, 0xdc2626],
          [15.5, 4, 0xdc2626, 0x0284c7],
          [-15.5, -5, 0x16a34a, 0xf59e0b],
          [15.5, -5, 0x2563eb, 0x16a34a],
        ] as Array<[number, number, number, number]>) {
          const set = createCafeTableSet(scol);
          set.position.set(cx + tx, 0.19, cz + tz);
          const umb = createBeachUmbrella(ucol);
          umb.position.set(cx + tx, 0.19, cz + tz);
          group.add(set, umb);
          addPole(cx + tx, cz + tz, 1.12, 2.8);
        }
        const nhCart = createBanhMiCart(0xea580c);
        nhCart.position.set(cx + 12.5, 0.19, cz + 17.5);
        nhCart.rotation.y = Math.PI;
        group.add(nhCart);
        addBoxProp(cx + 12.5, cz + 17.5, 1.88, 1.04, 2.2);
        for (const bz of [-16, 16]) {
          const bench = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.48, 0.72), benchMat);
          bench.position.set(cx, 0.42, cz + bz);
          group.add(bench);
          addBoxProp(cx, cz + bz, 2.96, 0.9, 0.78);
        }
        continue;
      }

      // 2) CHỢ BẾN THÀNH (bx=2, bz=2 -> cx=35, cz=35)
      if (bx === 2 && bz === 2) {
        const market = createBenThanhMarket(textures.clockDial, textures.benThanhSign);
        market.position.set(cx, 0.14, cz - 2);
        group.add(market);
        // Waving Vietnam flag proudly crowning Chợ Bến Thành Clock Tower!
        addVietnamFlag(cx, 22.4, cz + 11.5, 0.92, 0, false);
        addVietnamFlag(cx - 21, 0.14, cz + 19, 1.0, 0);
        addVietnamFlag(cx + 21, 0.14, cz + 19, 1.0, 0);
        const btCart = createBanhMiCart(0xdc2626);
        btCart.position.set(cx - 12, 0.16, cz + 19.5);
        group.add(btCart);
        addBoxProp(cx - 12, cz + 19.5, 1.88, 1.04, 2.2);
        const btCafe = createCafeTableSet(0xdc2626);
        btCafe.position.set(cx + 12, 0.16, cz + 19.5);
        group.add(btCafe);
        addPole(cx + 12, cz + 19.5, 1.12, 0.95);
        colliders.push({ minX: cx - 18.2, maxX: cx + 18.2, minZ: cz - 16.5, maxZ: cz + 16.5, height: 18 });
        continue;
      }

      // 3) NHÀ THỜ ĐỨC BÀ SÀI GÒN (bx=1, bz=1 -> cx=-35, cz=-35)
      if (bx === 1 && bz === 1) {
        const parkGrass = new THREE.Mesh(
          new THREE.BoxGeometry(49, 0.18, 49),
          new THREE.MeshStandardMaterial({ color: 0x4f9451, roughness: 0.92 })
        );
        parkGrass.position.set(cx, 0.1, cz);
        parkGrass.receiveShadow = true;
        group.add(parkGrass);
        const cathedral = createNotreDameCathedral();
        cathedral.position.set(cx, 0.18, cz - 2);
        group.add(cathedral);
        // White marble statue pedestal in courtyard garden facing south
        const ped = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.8, 2.2), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65 }));
        ped.position.set(cx, 1.08, cz + 17.5);
        const statue = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 2.1, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }));
        statue.position.set(cx, 2.9, cz + 17.5);
        group.add(ped, statue);
        addBoxProp(cx, cz + 17.5, 2.3, 2.3, 3.8);
        for (const [tx, tz] of [[-19, -18], [19, -18], [-19, 10], [19, 10]]) {
          const t = createBroadleafTree(1.05, tx < 0 ? 0xa855f7 : undefined);
          t.position.set(cx + tx, 0.18, cz + tz);
          group.add(t);
          addPole(cx + tx, cz + tz, 0.62, 5.4);
        }
        addVietnamFlag(cx - 18, 0.18, cz + 18, 1.05, 0);
        addVietnamFlag(cx + 18, 0.18, cz + 18, 1.05, 0);
        colliders.push({ minX: cx - 8.5, maxX: cx + 8.5, minZ: cz - 17, maxZ: cz + 14.5, height: 26 });
        continue;
      }

      // 4) BƯU ĐIỆN TRUNG TÂM SÀI GÒN (bx=1, bz=2 -> cx=-35, cz=35)
      if (bx === 1 && bz === 2) {
        const postOffice = createCentralPostOffice();
        postOffice.position.set(cx, 0.14, cz);
        postOffice.rotation.y = Math.PI; // Face north toward Nhà Thờ Đức Bà
        group.add(postOffice);
        for (const tx of [-19, 19]) {
          const t = createBroadleafTree(0.95);
          t.position.set(cx + tx, 0.14, cz - 14);
          group.add(t);
          addPole(cx + tx, cz - 14, 0.58, 5.2);
        }
        const poBench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.48, 0.72), benchMat);
        poBench.position.set(cx - 9, 0.38, cz - 15.5);
        const poBench2 = poBench.clone();
        poBench2.position.x = cx + 9;
        group.add(poBench, poBench2);
        addBoxProp(cx - 9, cz - 15.5, 3.36, 0.9, 0.78);
        addBoxProp(cx + 9, cz - 15.5, 3.36, 0.9, 0.78);
        addVietnamFlag(cx - 16, 0.14, cz - 18, 1.0, 0);
        addVietnamFlag(cx + 16, 0.14, cz - 18, 1.0, 0);
        colliders.push({ minX: cx - 17.5, maxX: cx + 17.5, minZ: cz - 10, maxZ: cz + 10, height: 14 });
        continue;
      }

      // 5) THÁP BITEXCO FINANCIAL TOWER (bx=3, bz=1 -> cx=105, cz=-35)
      if (bx === 3 && bz === 1) {
        const bitexco = createBitexcoTower();
        bitexco.position.set(cx - 2, 0.14, cz);
        group.add(bitexco);
        addVietnamFlag(cx + 19, 0.14, cz - 16, 1.15, 0);
        addVietnamFlag(cx + 19, 0.14, cz + 16, 1.15, 0);
        colliders.push({ minX: cx - 17, maxX: cx + 13, minZ: cz - 12, maxZ: cz + 12, height: 78 });
        continue;
      }

      // 5B) GARAGE SÀI GÒN & RỬA XE BỌT NƯỚC (bx=3, bz=3 -> cx=105, cz=105)
      if (bx === 3 && bz === 3) {
        continue;
      }

      // 5C) SHOWROOM SAIGON AUTO (bx=2, bz=3 -> cx=35, cz=105) — separate from Garage
      if (bx === 2 && bz === 3) {
        continue;
      }

      // 5D) SÀI GÒN NIGHTCLUB / Quán BAR Đêm (bx=1, bz=0 -> cx=-35, cz=-105)
      if (bx === 1 && bz === 0) {
        continue;
      }

      // 6) Cảng Sài Gòn Container Yard (bx=0, bz>=2)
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

      // Regular Saigon Quận 1 blocks: 4 walk-in furnished shops, French colonial villas, Vietnamese tube-houses & modern glass shophouses
      const isRiverfront = bx === 3;
      const isColonialZone = (bx === 1 && bz === 0) || (bx === 0 && bz === 1);
      const isModernZone = (bx === 2 && bz === 0) || (bx === 3 && bz === 0);
      const subSlots: Array<[number, number, number, number]> = [
        [-11.5, -11.5, 19, 19],
        [11.5, -11.5, 19, 19],
        [-11.5, 11.5, 19, 19],
        [11.5, 11.5, 19, 19],
      ];

      for (let s = 0; s < subSlots.length; s++) {
        const [ox, oz, bw, bd] = subSlots[s];
        const px = cx + ox;
        const pz = cz + oz;

        // Place our 4 signature walk-in furnished Vietnamese buildings right along prime sidewalks!
        let walkIn: 'cafe' | 'taphoa' | 'pho' | 'nhapho' | null = null;
        let walkRot = 0;
        if (bx === 3 && bz === 2 && s === 1) { walkIn = 'cafe'; walkRot = Math.PI / 2; }      // Facing Bến Bạch Đằng (+X)
        else if (bx === 3 && bz === 2 && s === 3) { walkIn = 'taphoa'; walkRot = Math.PI / 2; } // Facing Road x=140 (+X)
        else if (bx === 2 && bz === 0 && s === 3) { walkIn = 'pho'; walkRot = 0; }              // Facing Nguyễn Huệ (+Z)
        else if (bx === 3 && bz === 0 && s === 3) { walkIn = 'nhapho'; walkRot = 0; }           // Facing Bitexco (+Z)

        if (walkIn) {
          const built = createWalkInBuilding(walkIn, px, pz, walkRot, textures);
          group.add(built.group);
          interiors.push(built.zone);
          for (const w of built.walls) colliders.push(w);
          // Add cozy sidewalk table in front of walk-in café & phở!
          if (walkIn === 'cafe') {
            const set = createCafeTableSet(0x2563eb);
            set.position.set(px + 9.2, 0.16, pz + 3.2);
            const umb = createBeachUmbrella(0xdc2626);
            umb.position.set(px + 9.2, 0.16, pz + 3.2);
            group.add(set, umb);
            addPole(px + 9.2, pz + 3.2, 1.12, 2.8);
          } else if (walkIn === 'pho') {
            const set = createCafeTableSet(0xdc2626);
            set.position.set(px - 3.6, 0.16, pz + 8.6);
            group.add(set);
            addPole(px - 3.6, pz + 8.6, 1.12, 0.95);
          }
          continue;
        }

        if (isColonialZone) {
          // French colonial yellow stucco villa with terracotta hipped roof, portico & green shutter balconies
          const vh = 10 + (s % 2) * 3.5;
          const vBody = new THREE.Mesh(new THREE.BoxGeometry(bw - 1.5, vh, bd - 1.5), villaWallMat);
          vBody.position.set(px, 0.14 + vh / 2, pz);
          vBody.castShadow = true;
          vBody.receiveShadow = true;
          const vRoof = new THREE.Mesh(new THREE.ConeGeometry((bw - 0.5) * 0.72, 4.4, 4), villaRoofMat);
          vRoof.rotation.y = Math.PI / 4;
          vRoof.position.set(px, 0.14 + vh + 2.2, pz);
          const vTrim = new THREE.Mesh(new THREE.BoxGeometry(bw - 0.8, 0.58, bd - 0.8), railTrimMat);
          vTrim.position.set(px, 0.14 + vh, pz);
          const vPortico = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.42, 0.35, 2.2), villaRoofMat);
          vPortico.position.set(px, 0.14 + 4.2, pz + bd / 2 - 0.15);
          const vShutterL = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.4, 0.25), villaShutterMat);
          vShutterL.position.set(px - bw * 0.22, 0.14 + 6.8, pz + bd / 2 - 0.68);
          const vShutterR = vShutterL.clone();
          vShutterR.position.x = px + bw * 0.22;
          const vBalc = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.68, 0.22, 1.0), villaWallMat);
          vBalc.position.set(px, 0.14 + 5.2, pz + bd / 2 - 0.35);
          const vRail = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.68, 0.1, 0.1), railTrimMat);
          vRail.position.set(px, 0.14 + 6.1, pz + bd / 2 + 0.12);
          group.add(vBody, vRoof, vTrim, vPortico, vShutterL, vShutterR, vBalc, vRail);
          colliders.push({
            minX: px - (bw - 1.5) / 2,
            maxX: px + (bw - 1.5) / 2,
            minZ: pz - (bd - 1.5) / 2,
            maxZ: pz + (bd - 1.5) / 2,
            height: vh,
          });
          continue;
        }

        const isGlass = isRiverfront || isModernZone ? rand() > 0.3 : rand() > 0.72;
        const h = isRiverfront ? 18 + rand() * 22 : isModernZone ? 16 + rand() * 18 : 11 + rand() * 16;
        const wallMat = isGlass
          ? sharedGlassWallMat
          : sharedFacadeMats[(bx + bz + s) % sharedFacadeMats.length];
        const roofMat = isGlass
          ? glassRoofMat
          : tinRoofMats[(bx + bz + s) % tinRoofMats.length];

        const building = new THREE.Mesh(
          new THREE.BoxGeometry(bw, h, bd),
          [wallMat, wallMat, roofMat, roofMat, wallMat, wallMat]
        );
        building.position.set(px, 0.14 + h / 2, pz);
        building.castShadow = true;
        building.receiveShadow = true;
        group.add(building);

        const crown = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.64, 1.6, bd * 0.64), roofMat);
        crown.position.set(px, 0.14 + h + 0.8, pz);
        group.add(crown);

        // Glass Tower vertical architectural corner fins & glowing Vice City rooftop neon band
        if (isGlass) {
          const finGeo = new THREE.BoxGeometry(0.45, h + 0.4, 0.45);
          for (const fx of [-1, 1]) {
            for (const fz of [-1, 1]) {
              const fin = new THREE.Mesh(finGeo, railTrimMat);
              fin.position.set(px + fx * (bw / 2 - 0.05), 0.14 + h / 2, pz + fz * (bd / 2 - 0.05));
              group.add(fin);
            }
          }
          const neonMat = towerNeonTrimMats[(bx + bz + s) % towerNeonTrimMats.length];
          const neonBand = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.25, 0.34, bd + 0.25), neonMat);
          neonBand.position.set(px, 0.14 + h - 0.28, pz);
          group.add(neonBand);
        }

        // Authentic Vietnamese tube-house details (mái tôn awning + struts, railings, AC unit, rooftop bồn nước, signage)
        if (!isGlass) {
          const awning = new THREE.Mesh(
            new THREE.BoxGeometry(bw * 0.88, 0.18, 2.3),
            tinRoofMats[(bx + s) % tinRoofMats.length]
          );
          awning.position.set(px, 0.14 + 4.2, pz + bd / 2 + 1.0);
          awning.rotation.x = 0.22;
          const strutGeo = new THREE.BoxGeometry(0.12, 1.2, 0.12);
          const strutL = new THREE.Mesh(strutGeo, railTrimMat);
          strutL.position.set(px - bw * 0.36, 0.14 + 3.55, pz + bd / 2 + 1.4);
          strutL.rotation.x = 0.45;
          const strutR = strutL.clone();
          strutR.position.x = px + bw * 0.36;
          addPole(px - bw * 0.36, pz + bd / 2 + 1.4, 0.24, 4.1);
          addPole(px + bw * 0.36, pz + bd / 2 + 1.4, 0.24, 4.1);

          const balc = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.78, 0.26, 1.15), railTrimMat);
          balc.position.set(px, 0.14 + 8.0, pz + bd / 2 + 0.48);
          const balcRail = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.78, 0.12, 0.1), inoxTankMat);
          balcRail.position.set(px, 0.14 + 8.95, pz + bd / 2 + 1.0);
          const ac = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.68, 0.52), acMat);
          ac.position.set(px + bw * 0.28, 0.14 + 6.4, pz + bd / 2 + 0.28);
          const waterTank = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.1, 10), inoxTankMat);
          waterTank.rotation.z = Math.PI / 2;
          waterTank.position.set(px - bw * 0.2, 0.14 + h + 2.4, pz + bd * 0.1);
          group.add(awning, strutL, strutR, balc, balcRail, ac, waterTank);

          if ((bx + bz + s) % 2 === 0) {
            const vSign = new THREE.Mesh(
              new THREE.PlaneGeometry(8.6, 2.0),
              sharedVnSignMats[(bx * 3 + bz + s) % sharedVnSignMats.length]
            );
            vSign.position.set(px, 0.14 + 5.6, pz + bd / 2 + 0.14);
            group.add(vSign);
          }
        }

        // Riverfront neon/brand signs facing Bến Bạch Đằng
        if (isRiverfront && (s === 1 || s === 3)) {
          const signBoard = new THREE.Mesh(
            new THREE.PlaneGeometry(11.0, 2.5),
            sharedVnSignMats[(bz + s) % sharedVnSignMats.length]
          );
          signBoard.rotation.y = Math.PI / 2;
          signBoard.position.set(px + bw / 2 + 0.25, 0.14 + 6.2, pz);
          group.add(signBoard);
        }

        // Occasional rooftop Vietnamese flag for authentic holiday/civic vibe
        if (s === 0 && (bx + bz) % 2 === 0) {
          addVietnamFlag(px, 0.14 + h + 1.5, pz, 0.7, 0, false);
        }

        colliders.push({
          minX: px - bw / 2,
          maxX: px + bw / 2,
          minZ: pz - bd / 2,
          maxZ: pz + bd / 2,
          height: h,
        });
      }
    }
  }

  // 5. Three Dedicated Off-Road Venues: Garage & Foam Wash, Separate Showroom, and Walk-in Nightclub BAR
  // (Old roadside ring at (70, 70) removed!)
  const garageVenue = createGarageAndWashVenue(105, 105, Math.PI);
  group.add(garageVenue.group);
  for (const w of garageVenue.walls) colliders.push(w);
  const garagePos = garageVenue.bayPos;
  const garageRing = garageVenue.ring;

  const showroomVenue = createShowroomVenue(35, 105, Math.PI);
  group.add(showroomVenue.group);
  interiors.push(showroomVenue.zone);
  for (const w of showroomVenue.walls) colliders.push(w);

  const barVenue = createNightclubVenue(-35, -105, 0);
  group.add(barVenue.group);
  interiors.push(barVenue.zone);
  for (const w of barVenue.walls) colliders.push(w);

  // Phố đi bộ Nguyễn Huệ dynamic real-life event props (hidden by default; appear randomly with advance alert)
  const nhEvents = createNguyenHueEventProps(35, -24);
  group.add(nhEvents.root);

  // 6. Riverside Palms along Bến Bạch Đằng & Quận 1 boulevards
  for (let z = -155; z <= 155; z += 26) {
    if (Math.abs(z - BRIDGE_MAIN_Z) < 12 || Math.abs(z - BRIDGE_SOUTH_Z) < 12) continue;
    const palm = createPalmTree(9.0 + rand() * 3.2, 0.18);
    palm.group.position.set(151.5, 0.08, z);
    palm.group.rotation.y = rand() * Math.PI * 2;
    group.add(palm.group);
    palmCrowns.push(palm);
    addPole(151.5, z, 0.52, 9.0);
  }

  // 7. Traffic Lights & Zebra Crosswalks at Quận 1 Intersections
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

    const nsA = createTrafficLight();
    nsA.group.position.set(ix - 8.7, 0.06, iz - 8.7);
    nsA.group.rotation.y = 0;
    const nsB = createTrafficLight();
    nsB.group.position.set(ix + 8.7, 0.06, iz + 8.7);
    nsB.group.rotation.y = Math.PI;
    const ewA = createTrafficLight();
    ewA.group.position.set(ix + 8.7, 0.06, iz - 8.7);
    ewA.group.rotation.y = -Math.PI / 2;
    const ewB = createTrafficLight();
    ewB.group.position.set(ix - 8.7, 0.06, iz + 8.7);
    ewB.group.rotation.y = Math.PI / 2;
    group.add(nsA.group, nsB.group, ewA.group, ewB.group);
    // Exact vertical steel pole colliders (0.64m covers base flange + pole + secondary signal head; mast arm stays overhead)
    addPole(ix - 8.7, iz - 8.7, 0.64, 6.2);
    addPole(ix + 8.7, iz + 8.7, 0.64, 6.2);
    addPole(ix + 8.7, iz - 8.7, 0.64, 6.2);
    addPole(ix - 8.7, iz + 8.7, 0.64, 6.2);

    trafficLights.push({
      x: ix,
      z: iz,
      phaseOffset: (idx % 3) * 5.2,
      nsLights: [nsA, nsB],
      ewLights: [ewA, ewB],
      state: 'ns_green',
    });
  }

  // Outdoor Park Workout Station near Bến Bạch Đằng
  const gymPos = { x: 156, z: -22 };
  const gymStation = createMuscleBeachGym();
  gymStation.position.set(gymPos.x, 0.14, gymPos.z);
  gymStation.scale.set(0.86, 0.86, 0.86);
  group.add(gymStation);
  const gs = 0.86;
  // Pull-up rig posts, bench press racks, dumbbell rack & sign post
  addPole(gymPos.x + (-2.2 - 1.8) * gs, gymPos.z - 4.2 * gs, 0.22, 3.1 * gs);
  addPole(gymPos.x + (-2.2 + 1.8) * gs, gymPos.z - 4.2 * gs, 0.22, 3.1 * gs);
  addPole(gymPos.x + 4.5 * gs, gymPos.z - 6.5 * gs, 0.2, 3.2 * gs);
  addBoxProp(gymPos.x + 1.8 * gs, gymPos.z - 3.8 * gs, 1.0 * gs, 1.65 * gs, 1.2 * gs);
  addBoxProp(gymPos.x + 1.8 * gs, gymPos.z + 0.8 * gs, 1.0 * gs, 1.65 * gs, 1.2 * gs);
  addBoxProp(gymPos.x - 3.4 * gs, gymPos.z + 3.2 * gs, 0.85 * gs, 3.2 * gs, 1.0 * gs);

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

  // 9. Saigon Mission Beacons
  const beaconInfos: MissionBeaconInfo[] = [
    {
      type: 'delivery',
      title: 'Giao Hàng Bến Bạch Đằng',
      desc: 'Lấy kiện hàng mật ở Cảng Sài Gòn rồi giao về Bến Bạch Đằng trong 70 giây.',
      reward: 3500,
      x: 132,
      z: 35,
      color: 0x26e8ff,
    },
    {
      type: 'takedown',
      title: 'Truy Quét Băng Đảng Q.1',
      desc: 'Hạ gục 4 tên tay sai băng đảng tại khu vực Phố Đi Bộ Nguyễn Huệ.',
      reward: 5000,
      x: 70,
      z: -35,
      color: 0xff3b5c,
    },
    {
      type: 'escape',
      title: 'Phá Vòng Vây CSGT',
      desc: 'Mức truy nã 3 sao ngay lập tức! Thoát khỏi CSGT TP.HCM trong 40 giây.',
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

  // Southern Open-World Expansion: Quận 7 - Nhà Bè -> Phà Bình Khánh -> Cần Giờ
  const expansion = buildWorldExpansion(
    textures.roadStraight,
    textures.vietnamFlag,
    textures.contactShadow
  );
  group.add(expansion.group);
  for (const c of expansion.colliders) colliders.push(c);
  for (const p of expansion.propColliders) propColliders.push(p);
  for (const fl of expansion.flags) flags.push(fl);
  for (const bm of expansion.lampBulbMats) lampBulbMats.push(bm);
  for (const tl of expansion.trafficLights) {
    trafficLights.push({
      x: tl.x,
      z: tl.z,
      phaseOffset: tl.phaseOffset,
      nsLights: tl.nsLights,
      ewLights: tl.ewLights,
      state: 'ns_green',
    });
  }

  const getWaterSurfaceY = (x: number, z: number, time: number): number => {
    const w1 = Math.sin(x * 0.068 + time * 1.45) * 0.24;
    const w2 = Math.cos(-z * 0.055 + time * 1.15) * 0.2;
    const w3 = Math.sin((x + z) * 0.18 + time * 2.1) * 0.06;
    return OCEAN_BASE_Y + w1 + w2 + w3;
  };

  const isOnPierOrDock = (x: number, z: number): boolean => {
    if (x >= 165 && x <= 197 && z >= 28 && z <= 36) return true;
    if (x >= 165 && x <= 195 && z >= -82 && z <= -74) return true;
    return false;
  };

  const isOnBridge = (x: number, z: number): boolean => {
    if (x >= BRIDGE_START_X && x <= BRIDGE_END_X) {
      if (Math.abs(z - BRIDGE_MAIN_Z) <= 8.5) return true;
      if (Math.abs(z - BRIDGE_SOUTH_Z) <= 7.5) return true;
    }
    return false;
  };

  const isWater = (x: number, z: number): boolean => {
    if (isOnPierOrDock(x, z)) return false;
    // Check Southern Expansion (Q7, Sông Soài Rạp, live Ferry deck, Cần Giờ, Biển 30/4)
    const expWater = isExpansionWater(
      x,
      z,
      expansion.ferry.z,
      expansion.ferry.northFlapAngle < 0.35,
      expansion.ferry.southFlapAngle < 0.35
    );
    if (expWater !== null) return expWater;
    // Saigon River channel stays water so boats/cano cruise cleanly UNDER Cầu Ba Son!
    if (x > RIVER_WEST_X && x < RIVER_EAST_X) return true;
    // District 1 West Bank
    if (x >= -206 && x <= RIVER_WEST_X && z >= -195 && z <= 195) return false;
    // Thủ Thiêm / Vinhomes East Bank
    if (x >= RIVER_EAST_X && x <= EAST_BANK_MAX_X && z >= -195 && z <= 195) return false;
    return true;
  };

  const getDistrictName = (x: number, z: number): string => {
    const expDist = getExpansionDistrictName(x, z);
    if (expDist) return expDist;
    if (isOnBridge(x, z)) {
      return Math.abs(z - BRIDGE_MAIN_Z) <= 8.5 ? 'Cầu Ba Son · Sông Sài Gòn' : 'Cầu Thủ Thiêm';
    }
    if (isOnPierOrDock(x, z)) return 'Bến Bạch Đằng · Bến Tàu';
    if (isWater(x, z)) return 'Sông Sài Gòn';
    if (x >= RIVER_EAST_X) {
      if (Math.hypot(x - LANDMARK_81_POS.x, z - LANDMARK_81_POS.z) < 48) {
        return 'Landmark 81 · Vinhomes';
      }
      return 'Khu Đô Thị Thủ Thiêm';
    }
    if (x > 147) return 'Bến Bạch Đằng · Quận 1';
    if (x >= 70 && x <= 140 && z >= -70 && z <= 0) return 'Tháp Bitexco · Quận 1';
    if (x >= 0 && x <= 70 && z >= -70 && z <= 0) return 'Phố Đi Bộ Nguyễn Huệ';
    if (x >= 0 && x <= 70 && z >= 0 && z <= 70) return 'Chợ Bến Thành · Quận 1';
    if (x >= -70 && x <= 0 && z >= -70 && z <= 0) return 'Nhà Thờ Đức Bà';
    if (x >= -70 && x <= 0 && z >= 0 && z <= 70) return 'Bưu Điện Trung Tâm';
    if (Math.hypot(x - garagePos.x, z - garagePos.z) < 22 || Math.hypot(x - 105, z - 105) < 26) {
      return 'Garage & Rửa Xe Sài Gòn';
    }
    if (Math.hypot(x - showroomVenue.entryPos.x, z - showroomVenue.entryPos.z) < 24 || Math.hypot(x - 35, z - 105) < 26) {
      return 'Showroom Saigon Auto';
    }
    if (Math.hypot(x - barVenue.danceCenter.x, z - barVenue.danceCenter.z) < 24 || Math.hypot(x - -35, z - -105) < 26) {
      return 'Sài Gòn Nightclub (Quán BAR)';
    }
    if (x < -70 && z > 40) return 'Cảng Sài Gòn';
    return 'Trung Tâm Quận 1 · TP.HCM';
  };

  const getGroundHeight = (
    x: number,
    z: number,
    currentY?: number
  ): { y: number; slopeBoost: number; onRamp: boolean } => {
    // Elevated arched decks of Cầu Ba Son & Cầu Thủ Thiêm
    if (x >= BRIDGE_START_X && x <= BRIDGE_END_X) {
      if (Math.abs(z - BRIDGE_MAIN_Z) <= 8.5) {
        return {
          y: getBridgeDeckY(x, BRIDGE_START_X, BRIDGE_END_X, 8.4) + 0.1,
          slopeBoost: 0,
          onRamp: false,
        };
      }
      if (Math.abs(z - BRIDGE_SOUTH_Z) <= 7.5) {
        return {
          y: getBridgeDeckY(x, BRIDGE_START_X, BRIDGE_END_X, 6.4) + 0.1,
          slopeBoost: 0,
          onRamp: false,
        };
      }
    }
    if (isOnPierOrDock(x, z)) {
      return { y: 0.32, slopeBoost: 0, onRamp: false };
    }
    // Southern Expansion ground (Huỳnh Tấn Phát, ramps, live Ferry deck/stairs/balcony, Cần Giờ, Biển 30/4)
    const expY = getExpansionGroundHeight(
      x,
      z,
      expansion.ferry.z,
      expansion.ferry.northFlapAngle < 0.35,
      expansion.ferry.southFlapAngle < 0.35,
      currentY
    );
    if (expY !== null) {
      return { y: expY, slopeBoost: 0, onRamp: false };
    }
    if (x > RIVER_WEST_X && x < RIVER_EAST_X) {
      return { y: -3.6, slopeBoost: 0, onRamp: false };
    }
    if (x < -206 || x > EAST_BANK_MAX_X || z < -195 || z > 195) {
      return { y: -3.6, slopeBoost: 0, onRamp: false };
    }
    // Walk-in furnished shop interiors have raised floor slab at y = 0.30
    for (const iz of interiors) {
      if (x >= iz.minX && x <= iz.maxX && z >= iz.minZ && z <= iz.maxZ) {
        return { y: 0.3, slopeBoost: 0, onRamp: false };
      }
    }
    // Bến Bạch Đằng promenade deck
    if (x >= 148 && x <= RIVER_WEST_X && z >= -195 && z <= 195) {
      return { y: 0.14, slopeBoost: 0, onRamp: false };
    }
    // District 1 raised sidewalks (54x54 slabs inside 70m road grid) & Phố Đi Bộ Nguyễn Huệ plaza
    for (let bx = 0; bx < 4; bx++) {
      const cx = (ROAD_COORDS[bx] + ROAD_COORDS[bx + 1]) / 2;
      if (Math.abs(x - cx) <= 27) {
        for (let bz = 0; bz < 4; bz++) {
          const cz = (ROAD_COORDS[bz] + ROAD_COORDS[bz + 1]) / 2;
          if (Math.abs(z - cz) <= 27) {
            return { y: bx === 2 && bz === 1 ? 0.18 : 0.14, slopeBoost: 0, onRamp: false };
          }
        }
      }
    }
    // Landmark 81 East Bank stone plaza
    if (Math.abs(x - LANDMARK_81_POS.x) <= 42 && Math.abs(z - LANDMARK_81_POS.z) <= 46) {
      return { y: 0.15, slopeBoost: 0, onRamp: false };
    }
    return { y: 0.04, slopeBoost: 0, onRamp: false };
  };

  // 3 Interactive Saigon Hold-Up Stores
  const storeDefs = [
    { id: 'nguyen_hue_mart', name: 'Cửa Hàng Nguyễn Huệ', x: 64, z: -24, reward: 950, color: 0xffc83d },
    { id: 'ben_thanh_jewel', name: 'Tiệm Vàng Bến Thành', x: 60, z: 54, reward: 1500, color: 0x38e8ff },
    { id: 'harbor_vault', name: 'Kho Tiền Cảng Sài Gòn', x: -76, z: 112, reward: 1850, color: 0xff4f88 },
  ];
  const stores: StoreSpot[] = storeDefs.map((def) => {
    const sg = new THREE.Group();
    sg.position.set(def.x, 0.08, def.z);
    const ringGeo = new THREE.RingGeometry(2.1, 2.75, 28);
    ringGeo.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        color: def.color,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
      })
    );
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
    addPole(def.x, def.z, 0.44, 3.6);

    return { id: def.id, name: def.name, x: def.x, z: def.z, reward: def.reward, cooldown: 0, ring };
  });

  return {
    group,
    colliders,
    propColliders,
    interiors,
    ramps,
    barrels,
    stores,
    trafficLights,
    gymPos,
    beaconMeshes,
    palmCrowns,
    flags,
    yachts,
    blimp,
    shoreFoam,
    clouds,
    garagePos,
    garageWashPos: garageVenue.washPos,
    garageRing,
    garageWashRing: garageVenue.washRing,
    garageWashNozzleMat: garageVenue.washNozzleMat,
    garageWashStaffSpots: garageVenue.washStaffSpots,
    garageMechStaffSpots: garageVenue.mechStaffSpots,
    garageBayHeading: garageVenue.bayHeading,
    garageWashHeading: garageVenue.washHeading,
    showroomPos: showroomVenue.entryPos,
    showroomSpawnPos: showroomVenue.spawnPos,
    showroomRing: showroomVenue.ring,
    showroomTurntables: showroomVenue.turntables,
    showroomStaffSpots: showroomVenue.staffSpots,
    nhEvents,
    expansion,
    barPos: barVenue.entryPos,
    barCounterPos: barVenue.counterPos,
    barDanceCenter: barVenue.danceCenter,
    barDancerSpots: barVenue.dancerSpots,
    barBartenderSpot: barVenue.bartenderSpot,
    barDjSpot: barVenue.djSpot,
    barParkedSpots: barVenue.parkedSpots,
    barDanceTiles: barVenue.danceTiles,
    barLasers: barVenue.lasers,
    accentLights,
    oceanMat,
    oceanUniforms,
    buildingEmissiveMats,
    neonTrimMats,
    lampBulbMats,
    roadMats,
    neonPoolMats,
    roadCoords: ROAD_COORDS,
    worldHalfSize: WORLD_HALF,
    beachX: BEACH_START_X,
    riverBounds: { westX: RIVER_WEST_X, eastX: RIVER_EAST_X },
    bridgeZs: [BRIDGE_MAIN_Z, BRIDGE_SOUTH_Z],
    landmark81: LANDMARK_81_POS,
    islandPos: { x: LANDMARK_81_POS.x, z: LANDMARK_81_POS.z, radius: 24 },
    buoys,
    isWater,
    isOnBridge,
    getWaterSurfaceY,
    getDistrictName,
    getGroundHeight,
    ...(() => {
      const CELL = 24;
      const cellKey = (cx: number, cz: number): number => (cx + 128) * 512 + (cz + 128);
      const boxGrid = new Map<number, number[]>();
      const propGrid = new Map<number, number[]>();

      for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];
        const minCx = Math.floor(c.minX / CELL);
        const maxCx = Math.floor(c.maxX / CELL);
        const minCz = Math.floor(c.minZ / CELL);
        const maxCz = Math.floor(c.maxZ / CELL);
        for (let cx = minCx; cx <= maxCx; cx++) {
          for (let cz = minCz; cz <= maxCz; cz++) {
            const k = cellKey(cx, cz);
            let bucket = boxGrid.get(k);
            if (!bucket) {
              bucket = [];
              boxGrid.set(k, bucket);
            }
            bucket.push(i);
          }
        }
      }

      for (let i = 0; i < propColliders.length; i++) {
        const p = propColliders[i];
        const minCx = Math.floor((p.x - p.radius) / CELL);
        const maxCx = Math.floor((p.x + p.radius) / CELL);
        const minCz = Math.floor((p.z - p.radius) / CELL);
        const maxCz = Math.floor((p.z + p.radius) / CELL);
        for (let cx = minCx; cx <= maxCx; cx++) {
          for (let cz = minCz; cz <= maxCz; cz++) {
            const k = cellKey(cx, cz);
            let bucket = propGrid.get(k);
            if (!bucket) {
              bucket = [];
              propGrid.set(k, bucket);
            }
            bucket.push(i);
          }
        }
      }

      const boxSeen = new Int32Array(colliders.length);
      const propSeen = new Int32Array(propColliders.length);
      let boxStamp = 1;
      let propStamp = 1;
      const boxOut: BoxCollider[] = [];
      const propOut: CylinderCollider[] = [];

      const queryColliders = (x: number, z: number, radius: number): BoxCollider[] => {
        boxOut.length = 0;
        boxStamp = (boxStamp + 1) | 0;
        if (boxStamp <= 0) {
          boxSeen.fill(0);
          boxStamp = 1;
        }
        const minCx = Math.floor((x - radius) / CELL);
        const maxCx = Math.floor((x + radius) / CELL);
        const minCz = Math.floor((z - radius) / CELL);
        const maxCz = Math.floor((z + radius) / CELL);
        for (let cx = minCx; cx <= maxCx; cx++) {
          for (let cz = minCz; cz <= maxCz; cz++) {
            const bucket = boxGrid.get(cellKey(cx, cz));
            if (!bucket) continue;
            for (let i = 0; i < bucket.length; i++) {
              const idx = bucket[i];
              if (boxSeen[idx] !== boxStamp) {
                boxSeen[idx] = boxStamp;
                boxOut.push(colliders[idx]);
              }
            }
          }
        }
        return boxOut;
      };

      const queryPropColliders = (x: number, z: number, radius: number): CylinderCollider[] => {
        propOut.length = 0;
        propStamp = (propStamp + 1) | 0;
        if (propStamp <= 0) {
          propSeen.fill(0);
          propStamp = 1;
        }
        const minCx = Math.floor((x - radius) / CELL);
        const maxCx = Math.floor((x + radius) / CELL);
        const minCz = Math.floor((z - radius) / CELL);
        const maxCz = Math.floor((z + radius) / CELL);
        for (let cx = minCx; cx <= maxCx; cx++) {
          for (let cz = minCz; cz <= maxCz; cz++) {
            const bucket = propGrid.get(cellKey(cx, cz));
            if (!bucket) continue;
            for (let i = 0; i < bucket.length; i++) {
              const idx = bucket[i];
              if (propSeen[idx] !== propStamp) {
                propSeen[idx] = propStamp;
                propOut.push(propColliders[idx]);
              }
            }
          }
        }
        return propOut;
      };

      return { queryColliders, queryPropColliders };
    })(),
  };
}
