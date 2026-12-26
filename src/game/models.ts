import * as THREE from 'three';
import { VEHICLE_SPECS, VehicleType } from './types';

const _stdMatCache = new Map<string, THREE.MeshStandardMaterial>();
function getCachedStdMat(key: string, color: number, roughness: number, metalness: number): THREE.MeshStandardMaterial {
  let m = _stdMatCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    _stdMatCache.set(key, m);
  }
  return m;
}
const _sharedVehicleGlassMat = new THREE.MeshStandardMaterial({
  color: 0x18304a,
  roughness: 0.06,
  metalness: 0.45,
  envMapIntensity: 1.55,
  transparent: true,
  opacity: 0.44,
  depthWrite: false,
  side: THREE.DoubleSide,
});
const _sharedTireMat = new THREE.MeshStandardMaterial({ color: 0x141418, roughness: 0.9, metalness: 0.05 });
const _sharedEyeMat = new THREE.MeshBasicMaterial({ color: 0x141418 });

export interface VehicleRig {
  group: THREE.Group;
  bodyTilt: THREE.Group;
  paintMat: THREE.MeshStandardMaterial;
  wheels: THREE.Object3D[];
  frontSteerPivots: THREE.Object3D[];
  brakeLightsMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  headlightBeams: THREE.Mesh[];
  underglowMesh?: THREE.Mesh;
  policeLightRed?: THREE.MeshBasicMaterial;
  policeLightBlue?: THREE.MeshBasicMaterial;
  nitroFlames: THREE.Mesh[];
  driverSeat: { x: number; y: number; z: number; scale: number; isBike?: boolean };
  passengerSeat?: { x: number; y: number; z: number; scale: number; isBike?: boolean };
  steeringWheel?: THREE.Object3D;
}

export interface CharacterRig {
  group: THREE.Group;
  shadowMesh?: THREE.Mesh;
  torsoGroup?: THREE.Group;
  headGroup?: THREE.Group;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  torsoMat: THREE.MeshStandardMaterial;
  pantsMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  hairMat: THREE.MeshStandardMaterial;
  ponytailGroup?: THREE.Object3D;
  quiffGroup?: THREE.Object3D;
  phoneProp?: THREE.Object3D;
  leftDumbbell?: THREE.Object3D;
  rightDumbbell?: THREE.Object3D;
  lootBag?: THREE.Object3D;
  headphones?: THREE.Object3D;
  briefcase?: THREE.Object3D;
  muzzleFlash?: THREE.Mesh;
  weaponMesh?: THREE.Object3D;
  marker?: THREE.Mesh;
}

export interface TrafficLightRig {
  group: THREE.Group;
  redMat: THREE.MeshStandardMaterial;
  yellowMat: THREE.MeshStandardMaterial;
  greenMat: THREE.MeshStandardMaterial;
  pedGoMat: THREE.MeshBasicMaterial;
  pedStopMat: THREE.MeshBasicMaterial;
}

export interface PalmTreeHandle {
  group: THREE.Group;
  crown: THREE.Group;
  phase: number;
}

export interface FlagHandle {
  mesh: THREE.Mesh;
  basePositions: Float32Array;
  width: number;
  phase: number;
}

export function createContactShadow(
  texture: THREE.Texture,
  width: number,
  length: number
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width, length);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    opacity: 0.62,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.03;
  return mesh;
}

function createHeadlightBeamMesh(length = 7.2, spread = 2.0): THREE.Mesh {
  const geo = new THREE.ConeGeometry(spread, length, 10, 1, true);
  // Tip at origin pointing toward -Z
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0, -length / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffeec4,
    transparent: true,
    opacity: 0.055,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.set(1, 0.28, 1);
  return mesh;
}

export function createVehicleModel(
  type: VehicleType,
  primaryColor: number,
  shadowTexture: THREE.Texture,
  secondaryColor?: number,
  options?: { isSwat?: boolean; isTaxi?: boolean; flagTex?: THREE.Texture }
): VehicleRig {
  const spec = VEHICLE_SPECS[type];
  const group = new THREE.Group();
  const bodyTilt = new THREE.Group();
  group.add(bodyTilt);

  group.add(createContactShadow(shadowTexture, spec.width * 1.48, spec.length * 1.24));

  const paintMat = new THREE.MeshStandardMaterial({
    color: primaryColor,
    roughness: type === 'truck' ? 0.36 : 0.16,
    metalness: type === 'truck' ? 0.35 : 0.72,
    envMapIntensity: 1.5,
  });

  const trimMat = getCachedStdMat(
    `vtrim_${secondaryColor ?? spec.secondaryColor ?? 0x161720}`,
    secondaryColor ?? spec.secondaryColor ?? 0x161720,
    0.44,
    0.58
  );

  const glassMat = _sharedVehicleGlassMat;
  const tireMat = _sharedTireMat;

  const rimColor = type === 'supercar' ? 0xf5cf7a : type === 'bike' ? 0xff9f43 : 0xdbe0e8;
  const rimMat = getCachedStdMat(`vrim_${rimColor}`, rimColor, 0.2, 0.92);

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff8de,
    emissive: 0xffe8a3,
    emissiveIntensity: 2.1,
    roughness: 0.1,
  });

  const brakeLightsMat = new THREE.MeshStandardMaterial({
    color: 0xff2b47,
    emissive: 0xff1e38,
    emissiveIntensity: 0.8,
    roughness: 0.2,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xeef2f7,
    roughness: 0.14,
    metalness: 0.96,
  });

  const wheels: THREE.Object3D[] = [];
  const frontSteerPivots: THREE.Object3D[] = [];
  const headlightBeams: THREE.Mesh[] = [];
  const nitroFlames: THREE.Mesh[] = [];
  let underglowMesh: THREE.Mesh | undefined;
  let policeLightRed: THREE.MeshBasicMaterial | undefined;
  let policeLightBlue: THREE.MeshBasicMaterial | undefined;

  const flameGeo = new THREE.ConeGeometry(0.11, 0.95, 8);
  flameGeo.rotateX(Math.PI / 2);
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x38e8ff,
    transparent: true,
    opacity: 0.92,
  });

  // Dedicated Sleek Sportbike Rig (PCJ-600 Vice)
  if (type === 'bike') {
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 1.38), paintMat);
    tank.position.set(0, 0.82, -0.05);
    tank.castShadow = true;
    bodyTilt.add(tank);

    const fairing = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.48, 0.72), paintMat);
    fairing.position.set(0, 0.92, -0.68);
    fairing.rotation.x = 0.26;
    fairing.castShadow = true;
    bodyTilt.add(fairing);

    const wind = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.08), glassMat);
    wind.position.set(0, 1.18, -0.82);
    wind.rotation.x = -0.68;
    bodyTilt.add(wind);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.14, 0.85), trimMat);
    seat.position.set(0, 0.96, 0.32);
    bodyTilt.add(seat);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.65), paintMat);
    tail.position.set(0, 0.98, 0.82);
    tail.rotation.x = -0.22;
    bodyTilt.add(tail);

    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 0.08), chromeMat);
    bar.position.set(0, 1.08, -0.58);
    bodyTilt.add(bar);

    // Exhaust & nitro
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.95, 8), chromeMat);
    exhaust.rotation.x = Math.PI / 2 - 0.15;
    exhaust.position.set(0.32, 0.56, 0.62);
    bodyTilt.add(exhaust);

    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.set(0.32, 0.62, 1.38);
    flame.visible = false;
    bodyTilt.add(flame);
    nitroFlames.push(flame);

    // Headlight + beam + taillight
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.08), headlightMat);
    hl.position.set(0, 0.92, -1.04);
    bodyTilt.add(hl);
    const beam = createHeadlightBeamMesh(10, 2.2);
    beam.position.set(0, 0.72, -1.05);
    bodyTilt.add(beam);
    headlightBeams.push(beam);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.08), brakeLightsMat);
    tl.position.set(0, 1.02, 1.15);
    bodyTilt.add(tl);

    // Subtle neon underglow strip
    const ugGeo = new THREE.PlaneGeometry(1.1, 2.1);
    ugGeo.rotateX(-Math.PI / 2);
    underglowMesh = new THREE.Mesh(
      ugGeo,
      new THREE.MeshBasicMaterial({
        color: 0xff5a9d,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    underglowMesh.position.y = 0.07;
    group.add(underglowMesh);

    // Vietnamese scooter / motorbike detail: rear grab rail, mirrors, exhaust heat shield & plate
    const grabRail = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.24), chromeMat);
    grabRail.position.set(0, 0.88, 0.96);
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.16, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 })
    );
    plate.position.set(0, 0.66, 1.12);
    plate.rotation.x = 0.25;
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.56), chromeMat);
    shield.position.set(0.32, 0.44, 0.62);
    bodyTilt.add(grabRail, plate, shield);
    for (const mx of [-0.42, 0.42]) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.26, 6), chromeMat);
      stalk.position.set(mx, 1.18, -0.52);
      stalk.rotation.z = mx < 0 ? 0.35 : -0.35;
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.04), trimMat);
      mirror.position.set(mx * 1.16, 1.3, -0.52);
      bodyTilt.add(stalk, mirror);
    }

    // 2 Wheels (front steers)
    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.2, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.23, 0.23, 0.23, 12);
    rimGeo.rotateZ(Math.PI / 2);
    for (const [wz, isFront] of [[-0.86, true], [0.84, false]] as Array<[number, boolean]>) {
      const pivot = new THREE.Group();
      pivot.position.set(0, 0.36, wz);
      group.add(pivot);
      const wm = new THREE.Group();
      const tire = new THREE.Mesh(wheelGeo, tireMat);
      tire.castShadow = false;
      wm.add(tire, new THREE.Mesh(rimGeo, rimMat));
      pivot.add(wm);
      wheels.push(wm);
      if (isFront) frontSteerPivots.push(pivot);
    }

    return {
      group,
      bodyTilt,
      paintMat,
      wheels,
      frontSteerPivots,
      brakeLightsMat,
      headlightMat,
      headlightBeams,
      underglowMesh,
      nitroFlames,
      driverSeat: { x: 0, y: 0.3, z: 0.24, scale: 0.9, isBike: true },
      passengerSeat: { x: 0, y: 0.36, z: 0.68, scale: 0.86, isBike: true },
    };
  }

  // Dedicated Watercraft Rigs (Seashark Jet Ski, Squalo Vice GT Speedboat, VCPD Patrol Boat)
  if (type === 'jetski' || type === 'speedboat' || type === 'patrol_boat') {
    // Remove ground contact shadow since boats float in translucent water
    if (group.children.length > 1) {
      group.remove(group.children[1]);
    }

    const deckWoodMat = new THREE.MeshStandardMaterial({
      color: 0xb78452,
      roughness: 0.78,
      metalness: 0.04,
    });
    const hullWhiteMat = getCachedStdMat(
      `boatHull_${type === 'patrol_boat' ? 1 : 0}`,
      type === 'patrol_boat' ? 0xeaf0f6 : 0xf6f8fb,
      0.18,
      0.28
    );
    const rubRailMat = new THREE.MeshStandardMaterial({
      color: type === 'patrol_boat' ? 0xff5e2b : 0x1e2536,
      roughness: 0.55,
      metalness: 0.25,
    });
    const seatMat = new THREE.MeshStandardMaterial({
      color: type === 'jetski' ? 0x171b24 : 0xe9e4d8,
      roughness: 0.75,
    });

    if (type === 'jetski') {
      // Sculpted sport hull
      const hull = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.42, 2.55), paintMat);
      hull.position.set(0, 0.2, 0.08);
      hull.castShadow = true;
      bodyTilt.add(hull);

      const bow = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.15, 4), paintMat);
      bow.rotation.x = -Math.PI / 2;
      bow.rotation.z = Math.PI / 4;
      bow.scale.set(1.18, 1, 0.48);
      bow.position.set(0, 0.24, -1.68);
      bow.castShadow = true;
      bodyTilt.add(bow);

      const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 2.45), trimMat);
      sideStripe.position.set(0, 0.34, 0.05);
      bodyTilt.add(sideStripe);

      const footwell = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.08, 1.75), rubRailMat);
      footwell.position.set(0, 0.42, 0.28);
      bodyTilt.add(footwell);

      const hood = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.34, 1.18), trimMat);
      hood.position.set(0, 0.56, -0.68);
      hood.rotation.x = 0.22;
      bodyTilt.add(hood);

      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 1.38), seatMat);
      seat.position.set(0, 0.62, 0.36);
      bodyTilt.add(seat);

      const handleBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.24), rubRailMat);
      handleBase.position.set(0, 0.78, -0.35);
      const handlebar = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.06, 0.08), chromeMat);
      handlebar.position.set(0, 0.92, -0.32);
      bodyTilt.add(handleBase, handlebar);

      const navHl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.06), headlightMat);
      navHl.position.set(0, 0.58, -1.28);
      bodyTilt.add(navHl);
      const beam = createHeadlightBeamMesh(8.5, 2.2);
      beam.position.set(0, 0.56, -1.3);
      bodyTilt.add(beam);
      headlightBeams.push(beam);

      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.32, 10), chromeMat);
      nozzle.rotation.x = Math.PI / 2;
      nozzle.position.set(0, 0.18, 1.42);
      bodyTilt.add(nozzle);

      const jetFlame = new THREE.Mesh(
        new THREE.ConeGeometry(0.2, 1.5, 8).rotateX(Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0x7ef3ff, transparent: true, opacity: 0.78 })
      );
      jetFlame.position.set(0, 0.16, 2.25);
      jetFlame.visible = false;
      bodyTilt.add(jetFlame);
      nitroFlames.push(jetFlame);

      return {
        group,
        bodyTilt,
        paintMat,
        wheels,
        frontSteerPivots,
        brakeLightsMat,
        headlightMat,
        headlightBeams,
        nitroFlames,
        driverSeat: { x: 0, y: 0.05, z: 0.24, scale: 0.88, isBike: true },
        passengerSeat: { x: 0, y: 0.1, z: 0.72, scale: 0.84, isBike: true },
      };
    }

    // Speedboat ('speedboat') & VCPD Coast Guard ('patrol_boat')
    const bw = spec.width;
    const bl = spec.length;
    const isPatrol = type === 'patrol_boat';

    const hullBody = new THREE.Mesh(
      new THREE.BoxGeometry(bw, 0.86, bl * 0.72),
      isPatrol ? paintMat : hullWhiteMat
    );
    hullBody.position.set(0, 0.34, 0.65);
    hullBody.castShadow = true;
    hullBody.receiveShadow = true;
    bodyTilt.add(hullBody);

    // Sleek tapered bow cone
    const bow = new THREE.Mesh(
      new THREE.ConeGeometry(bw * 0.62, bl * 0.44, 4),
      isPatrol ? paintMat : hullWhiteMat
    );
    bow.rotation.x = -Math.PI / 2;
    bow.rotation.z = Math.PI / 4;
    bow.scale.set(1.12, 1, 0.48);
    bow.position.set(0, 0.4, -bl * 0.41);
    bow.castShadow = true;
    bodyTilt.add(bow);

    // Accent waterline racing stripe & heavy rub-rail
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(bw + 0.08, 0.22, bl * 0.74),
      isPatrol ? rubRailMat : paintMat
    );
    stripe.position.set(0, 0.56, 0.62);
    bodyTilt.add(stripe);

    const railTrim = new THREE.Mesh(
      new THREE.BoxGeometry(bw + 0.12, 0.1, bl * 0.73),
      rubRailMat
    );
    railTrim.position.set(0, 0.76, 0.64);
    bodyTilt.add(railTrim);

    // Teak or non-slip recessed cockpit deck
    const cockpitFloor = new THREE.Mesh(
      new THREE.BoxGeometry(bw * 0.82, 0.12, bl * 0.52),
      isPatrol ? new THREE.MeshStandardMaterial({ color: 0xd0d9e4, roughness: 0.7 }) : deckWoodMat
    );
    cockpitFloor.position.set(0, 0.78, 0.85);
    bodyTilt.add(cockpitFloor);

    // Low side gunwales so occupants sit cleanly inside
    for (const sx of [-bw * 0.45, bw * 0.45]) {
      const gunwale = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.46, bl * 0.52),
        hullWhiteMat
      );
      gunwale.position.set(sx, 0.98, 0.85);
      gunwale.castShadow = true;
      bodyTilt.add(gunwale);
    }
    const transom = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.92, 0.48, 0.28), hullWhiteMat);
    transom.position.set(0, 0.98, bl * 0.36);
    bodyTilt.add(transom);

    // Bow flat sundeck pad
    const foredeck = new THREE.Mesh(
      new THREE.BoxGeometry(bw * 0.76, 0.14, bl * 0.24),
      isPatrol ? hullWhiteMat : seatMat
    );
    foredeck.position.set(0, 0.82, -1.6);
    bodyTilt.add(foredeck);

    // Wraparound tinted windshield + chrome frame
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.82, 0.52, 0.1), glassMat);
    windshield.position.set(0, 1.15, -0.58);
    windshield.rotation.x = -0.55;
    bodyTilt.add(windshield);
    for (const sx of [-bw * 0.4, bw * 0.4]) {
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 1.15), glassMat);
      sideGlass.position.set(sx, 1.12, -0.05);
      bodyTilt.add(sideGlass);
    }

    // Helm console & spinning steering wheel
    const consoleBox = new THREE.Mesh(
      new THREE.BoxGeometry(bw * 0.56, 0.48, 0.55),
      trimMat
    );
    consoleBox.position.set(0, 0.98, -0.25);
    bodyTilt.add(consoleBox);

    const steeringWheel = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.032, 6, 14),
      chromeMat
    );
    steeringWheel.position.set(-0.46, 1.24, 0.06);
    steeringWheel.rotation.x = -0.45;
    bodyTilt.add(steeringWheel);

    // Twin bucket seats & rear lounge bench
    for (const sx of [-0.46, 0.46]) {
      const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.26, 0.56), seatMat);
      seatBase.position.set(sx, 0.92, 0.58);
      const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 0.14), seatMat);
      seatBack.position.set(sx, 1.18, 0.82);
      bodyTilt.add(seatBase, seatBack);
    }
    const bench = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.72, 0.34, 0.65), seatMat);
    bench.position.set(0, 0.96, 2.05);
    bodyTilt.add(bench);

    // VCPD Patrol Boat T-Top Canopy, Radar Dome & Flashing Marine Lightbar
    if (isPatrol) {
      for (const sx of [-0.78, 0.78]) {
        for (const sz of [-0.25, 1.15]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.45, 8), chromeMat);
          leg.position.set(sx, 1.56, sz);
          bodyTilt.add(leg);
        }
      }
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.14, 1.9), hullWhiteMat);
      canopy.position.set(0, 2.3, 0.45);
      canopy.castShadow = true;
      bodyTilt.add(canopy);
      const radarDome = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.36, 0.18, 12),
        hullWhiteMat
      );
      radarDome.position.set(0, 2.48, 0.15);
      bodyTilt.add(radarDome);

      policeLightRed = new THREE.MeshBasicMaterial({ color: 0xff2244 });
      policeLightBlue = new THREE.MeshBasicMaterial({ color: 0x2299ff });
      const redBar = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.22), policeLightRed);
      redBar.position.set(-0.42, 2.44, 0.85);
      const blueBar = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.22), policeLightBlue);
      blueBar.position.set(0.42, 2.44, 0.85);
      bodyTilt.add(redBar, blueBar);
    }

    // Twin chrome outboard motors + turquoise jet-foam Nitro flames
    for (const sx of [-0.62, 0.62]) {
      const motor = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.76, 0.52),
        new THREE.MeshStandardMaterial({ color: 0x161922, roughness: 0.35, metalness: 0.65 })
      );
      motor.position.set(sx, 0.82, bl * 0.44);
      bodyTilt.add(motor);
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.55, 0.28), chromeMat);
      shaft.position.set(sx, 0.34, bl * 0.44);
      bodyTilt.add(shaft);

      const jet = new THREE.Mesh(
        new THREE.ConeGeometry(0.26, 2.2, 8).rotateX(Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0x8ef5ff, transparent: true, opacity: 0.78 })
      );
      jet.position.set(sx, 0.18, bl * 0.56 + 0.65);
      jet.visible = false;
      bodyTilt.add(jet);
      nitroFlames.push(jet);
    }

    // Bow marine navigation lights + spotlight beam
    for (const sx of [-bw * 0.34, bw * 0.34]) {
      const nl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), headlightMat);
      nl.position.set(sx, 0.74, -bl * 0.36);
      bodyTilt.add(nl);
    }
    const bowBeam = createHeadlightBeamMesh(11, 2.8);
    bowBeam.position.set(0, 0.72, -bl * 0.48);
    bodyTilt.add(bowBeam);
    headlightBeams.push(bowBeam);

    // Optional Vietnamese flag mounted cleanly at the stern
    if (options?.flagTex) {
      const mast = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.04, 1.85, 8),
        chromeMat
      );
      mast.position.set(0, 1.85, bl * 0.36);
      bodyTilt.add(mast);
      const boatFlag = new THREE.Mesh(
        new THREE.PlaneGeometry(1.12, 0.74, 8, 4),
        new THREE.MeshStandardMaterial({
          map: options.flagTex,
          side: THREE.DoubleSide,
          roughness: 0.65,
        })
      );
      boatFlag.position.set(0.56, 2.38, bl * 0.36);
      bodyTilt.add(boatFlag);
    }

    return {
      group,
      bodyTilt,
      paintMat,
      wheels,
      frontSteerPivots,
      brakeLightsMat,
      headlightMat,
      headlightBeams,
      policeLightRed,
      policeLightBlue,
      nitroFlames,
      driverSeat: { x: -0.46, y: 0.42, z: 0.52, scale: 0.78 },
      passengerSeat: { x: 0.46, y: 0.42, z: 0.52, scale: 0.78 },
      steeringWheel,
    };
  }

  // Dedicated Saigon City Bus Rig (Xe Buýt TP.HCM green/white)
  if (type === 'bus') {
    const bw = spec.width;
    const bl = spec.length;
    const bh = spec.height;
    const lowerMat = paintMat;
    const upperWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xf4f7f5,
      roughness: 0.34,
      metalness: 0.14,
    });
    const busTrimMat = new THREE.MeshStandardMaterial({ color: 0x162028, roughness: 0.65 });
    const busSeatMat = new THREE.MeshStandardMaterial({ color: 0x1e5c45, roughness: 0.8 });

    // Lower skirt
    const lower = new THREE.Mesh(new THREE.BoxGeometry(bw, 1.15, bl), lowerMat);
    lower.position.y = 0.96;
    lower.castShadow = true;
    lower.receiveShadow = true;
    bodyTilt.add(lower);

    // Classic Saigon yellow accent belt stripe
    const belt = new THREE.Mesh(
      new THREE.BoxGeometry(bw + 0.05, 0.18, bl + 0.04),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 })
    );
    belt.position.y = 1.48;
    bodyTilt.add(belt);

    // Corner pillars + sleek roof so passengers/driver remain visible inside
    for (const sx of [-bw * 0.46, bw * 0.46]) {
      for (const sz of [-bl * 0.46, -bl * 0.14, bl * 0.18, bl * 0.46]) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.38, 0.16), upperWhiteMat);
        pil.position.set(sx, 2.22, sz);
        pil.castShadow = true;
        bodyTilt.add(pil);
      }
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.24, bl), upperWhiteMat);
    roof.position.y = bh - 0.14;
    roof.castShadow = true;
    bodyTilt.add(roof);

    // Rooftop AC pods
    for (const az of [-1.4, 2.1]) {
      const ac = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.28, 2.1), upperWhiteMat);
      ac.position.set(0, bh + 0.06, az);
      bodyTilt.add(ac);
    }

    // Hollow panoramic bus windows
    const frontWin = new THREE.Mesh(new THREE.PlaneGeometry(bw * 0.92, 1.24), glassMat);
    frontWin.position.set(0, 2.2, -bl * 0.5 - 0.01);
    const backWin = new THREE.Mesh(new THREE.PlaneGeometry(bw * 0.88, 1.0), glassMat);
    backWin.rotation.y = Math.PI;
    backWin.position.set(0, 2.26, bl * 0.5 + 0.01);
    const sideWinGeo = new THREE.PlaneGeometry(bl * 0.9, 1.18);
    const lWin = new THREE.Mesh(sideWinGeo, glassMat);
    lWin.rotation.y = Math.PI / 2;
    lWin.position.set(-bw * 0.501, 2.22, 0);
    const rWin = lWin.clone();
    rWin.position.x = bw * 0.501;
    bodyTilt.add(frontWin, backWin, lWin, rWin);

    // LED Route Destination Header ("BEN THANH - LANDMARK 81")
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xffd23f });
    const routeBoard = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.28, 0.08), ledMat);
    routeBoard.position.set(0, 2.74, -bl * 0.5 - 0.02);
    bodyTilt.add(routeBoard);

    // Window mullions + side mirrors + license plates for realistic HCM City bus silhouette
    for (const mz of [-2.8, -0.9, 0.9, 2.8]) {
      for (const sx of [-bw * 0.506, bw * 0.506]) {
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.2, 0.12), busTrimMat);
        mullion.position.set(sx, 2.22, mz);
        bodyTilt.add(mullion);
      }
    }
    for (const sx of [-bw * 0.5 - 0.16, bw * 0.5 + 0.16]) {
      const mArm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.05), busTrimMat);
      mArm.position.set(sx * 0.96, 2.15, -bl * 0.45);
      const mBody = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.18), busTrimMat);
      mBody.position.set(sx, 2.02, -bl * 0.45);
      bodyTilt.add(mArm, mBody);
    }
    const busPlateMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
    const busFrontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.04), busPlateMat);
    busFrontPlate.position.set(0, 0.58, -bl * 0.5 - 0.03);
    const busRearPlate = busFrontPlate.clone();
    busRearPlate.position.z = bl * 0.5 + 0.03;
    bodyTilt.add(busFrontPlate, busRearPlate);

    // Interior bus seats & driver station
    const floor = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.92, 0.14, bl * 0.92), busTrimMat);
    floor.position.y = 1.46;
    bodyTilt.add(floor);
    for (let sz = -2.0; sz <= 3.6; sz += 1.4) {
      for (const sx of [-0.72, 0.72]) {
        const s = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.56), busSeatMat);
        s.position.set(sx, 1.72, sz);
        bodyTilt.add(s);
      }
    }
    const dash = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.88, 0.44, 0.55), busTrimMat);
    dash.position.set(0, 1.72, -bl * 0.41);
    bodyTilt.add(dash);

    const busSteering = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.03, 6, 14),
      busTrimMat
    );
    busSteering.position.set(-0.7, 1.98, -bl * 0.36);
    busSteering.rotation.x = -0.5;
    bodyTilt.add(busSteering);

    // Headlights & taillights
    for (const sx of [-0.9, 0.9]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.08), headlightMat);
      hl.position.set(sx, 0.88, -bl * 0.5 - 0.02);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.08), brakeLightsMat);
      tl.position.set(sx, 0.96, bl * 0.5 + 0.02);
      bodyTilt.add(hl, tl);
      const beam = createHeadlightBeamMesh(11.5, 2.6);
      beam.position.set(sx, 0.8, -bl * 0.52);
      bodyTilt.add(beam);
      headlightBeams.push(beam);
    }

    // 4 heavy bus wheels
    const bWheelGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.32, 14);
    bWheelGeo.rotateZ(Math.PI / 2);
    const bRimGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.35, 10);
    bRimGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz, isFront] of [
      [-bw * 0.48, -bl * 0.31, true],
      [bw * 0.48, -bl * 0.31, true],
      [-bw * 0.48, bl * 0.31, false],
      [bw * 0.48, bl * 0.31, false],
    ] as Array<[number, number, boolean]>) {
      const pivot = new THREE.Group();
      pivot.position.set(wx, 0.5, wz);
      group.add(pivot);
      const wm = new THREE.Group();
      const tire = new THREE.Mesh(bWheelGeo, tireMat);
      tire.castShadow = false;
      wm.add(tire, new THREE.Mesh(bRimGeo, rimMat));
      pivot.add(wm);
      wheels.push(wm);
      if (isFront) frontSteerPivots.push(pivot);
    }

    return {
      group,
      bodyTilt,
      paintMat,
      wheels,
      frontSteerPivots,
      brakeLightsMat,
      headlightMat,
      headlightBeams,
      nitroFlames,
      driverSeat: { x: -0.7, y: 0.96, z: -bl * 0.31, scale: 0.78 },
      passengerSeat: { x: 0.7, y: 0.96, z: -2.0, scale: 0.78 },
      steeringWheel: busSteering,
    };
  }

  const w = spec.width;
  const l = spec.length;
  const wheelRadius = type === 'truck' ? 0.48 : 0.36;
  const wheelWidth = type === 'truck' ? 0.34 : 0.26;
  const groundClearance = type === 'truck' ? 0.52 : 0.3;

  const lowerH = type === 'truck' ? 0.62 : type === 'supercar' ? 0.42 : 0.5;
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(w, lowerH, l), paintMat);
  chassis.position.y = groundClearance + lowerH / 2;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  bodyTilt.add(chassis);

  const splitter = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.14, l + 0.1), trimMat);
  splitter.position.y = groundClearance + 0.07;
  bodyTilt.add(splitter);

  const seatMat = new THREE.MeshStandardMaterial({ color: 0x1e222d, roughness: 0.78 });
  const dashMat = new THREE.MeshStandardMaterial({ color: 0x13161f, roughness: 0.62 });
  let steeringWheel: THREE.Object3D | undefined;

  // Shared helper to build a hollow transparent greenhouse cabin with seats, dashboard, steering wheel & corner pillars
  const buildHollowCabin = (opts: {
    cabW: number;
    cabH: number;
    cabL: number;
    cabZ: number;
    baseY: number;
    pillarMat: THREE.Material;
    roofMat: THREE.Material;
    roofLenScale?: number;
    seatX: number;
    seatZ: number;
  }) => {
    const { cabW, cabH, cabL, cabZ, baseY, pillarMat, roofMat, seatX, seatZ } = opts;
    const roofL = cabL * (opts.roofLenScale ?? 0.84);
    // Floor deck + dash + seats
    const dash = new THREE.Mesh(new THREE.BoxGeometry(cabW * 0.9, 0.24, 0.28), dashMat);
    dash.position.set(0, baseY + 0.14, cabZ - cabL * 0.34);
    bodyTilt.add(dash);

    // Steering wheel positioned on left (driver) side
    const swGroup = new THREE.Group();
    swGroup.position.set(-seatX, baseY + 0.3, cabZ - cabL * 0.2);
    swGroup.rotation.x = -0.35;
    const swRim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 6, 14), dashMat);
    const swSpoke = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.028, 0.02), chromeMat);
    swGroup.add(swRim, swSpoke);
    bodyTilt.add(swGroup);
    steeringWheel = swGroup;

    for (const sx of [-seatX, seatX]) {
      const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.1), seatMat);
      backrest.position.set(sx, baseY + 0.22, seatZ + 0.22);
      backrest.rotation.x = -0.14;
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.42), seatMat);
      cushion.position.set(sx, baseY + 0.04, seatZ);
      bodyTilt.add(backrest, cushion);
    }

    // 4 Corner Pillars (A & C)
    const pGeo = new THREE.BoxGeometry(0.085, cabH, 0.1);
    for (const px of [-cabW * 0.47, cabW * 0.47]) {
      const aPillar = new THREE.Mesh(pGeo, pillarMat);
      aPillar.position.set(px, baseY + cabH / 2, cabZ - cabL * 0.39);
      aPillar.rotation.x = -0.22;
      const cPillar = new THREE.Mesh(pGeo, pillarMat);
      cPillar.position.set(px, baseY + cabH / 2, cabZ + cabL * 0.39);
      cPillar.rotation.x = 0.16;
      bodyTilt.add(aPillar, cPillar);
    }

    // Thin sleek roof slab
    const roof = new THREE.Mesh(new THREE.BoxGeometry(cabW * 0.96, 0.08, roofL), roofMat);
    roof.position.set(0, baseY + cabH + 0.02, cabZ + 0.04);
    roof.castShadow = true;
    bodyTilt.add(roof);

    // Clear panoramic glass panels (front, rear, sides)
    const fGlass = new THREE.Mesh(new THREE.PlaneGeometry(cabW * 0.9, cabH * 0.95), glassMat);
    fGlass.position.set(0, baseY + cabH * 0.5, cabZ - cabL * 0.43);
    fGlass.rotation.x = -0.22;
    const bGlass = new THREE.Mesh(new THREE.PlaneGeometry(cabW * 0.9, cabH * 0.9), glassMat);
    bGlass.position.set(0, baseY + cabH * 0.5, cabZ + cabL * 0.43);
    bGlass.rotation.x = 0.16;
    const sideGeo = new THREE.PlaneGeometry(cabL * 0.78, cabH * 0.88);
    const lGlass = new THREE.Mesh(sideGeo, glassMat);
    lGlass.rotation.y = Math.PI / 2;
    lGlass.position.set(-cabW * 0.48, baseY + cabH * 0.5, cabZ);
    const rGlass = lGlass.clone();
    rGlass.position.x = cabW * 0.48;
    bodyTilt.add(fGlass, bGlass, lGlass, rGlass);
  };

  let driverSeat: VehicleRig['driverSeat'] = { x: -0.4, y: 0.18, z: 0.1, scale: 0.76 };
  let passengerSeat: VehicleRig['passengerSeat'] = { x: 0.4, y: 0.18, z: 0.1, scale: 0.76 };

  if (type === 'supercar') {
    buildHollowCabin({
      cabW: w * 0.8,
      cabH: 0.52,
      cabL: l * 0.46,
      cabZ: -0.08,
      baseY: groundClearance + lowerH,
      pillarMat: trimMat,
      roofMat: trimMat,
      roofLenScale: 0.72,
      seatX: 0.4,
      seatZ: -0.02,
    });
    driverSeat = { x: -0.4, y: -0.08, z: 0.02, scale: 0.68 };
    passengerSeat = { x: 0.4, y: -0.08, z: 0.02, scale: 0.68 };

    const wing = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.07, 0.44), trimMat);
    wing.position.set(0, groundClearance + lowerH + 0.34, l * 0.43);
    wing.rotation.x = 0.12;
    bodyTilt.add(wing);

    for (const sx of [-0.62, 0.62]) {
      const strut = new THREE.BoxGeometry(0.08, 0.32, 0.2);
      const sm = new THREE.Mesh(strut, trimMat);
      sm.position.set(sx, groundClearance + lowerH + 0.16, l * 0.42);
      bodyTilt.add(sm);
    }

    const vent = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, 0.06, 0.75), trimMat);
    vent.position.set(0, groundClearance + lowerH + 0.01, -l * 0.28);
    bodyTilt.add(vent);

    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.18, 0.16), trimMat);
    diffuser.position.set(0, groundClearance + 0.09, l * 0.5);
    bodyTilt.add(diffuser);

    const ledBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, 0.07, 0.08), brakeLightsMat);
    ledBar.position.set(0, groundClearance + lowerH * 0.72, l * 0.5 + 0.02);
    bodyTilt.add(ledBar);

    const ugGeo = new THREE.PlaneGeometry(w * 1.15, l * 0.92);
    ugGeo.rotateX(-Math.PI / 2);
    underglowMesh = new THREE.Mesh(
      ugGeo,
      new THREE.MeshBasicMaterial({
        color: 0x26e8ff,
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    underglowMesh.position.y = 0.06;
    group.add(underglowMesh);
  } else if (type === 'convertible') {
    const interior = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.18, l * 0.46), dashMat);
    interior.position.set(0, groundClearance + lowerH + 0.0, 0.15);
    bodyTilt.add(interior);
    for (const sx of [-0.42, 0.42]) {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.4, 0.14), seatMat);
      seat.position.set(sx, groundClearance + lowerH + 0.22, 0.48);
      seat.rotation.x = -0.14;
      bodyTilt.add(seat);
    }
    const swGroup = new THREE.Group();
    swGroup.position.set(-0.42, groundClearance + lowerH + 0.34, -0.34);
    swGroup.rotation.x = -0.35;
    swGroup.add(new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.022, 6, 14), dashMat));
    bodyTilt.add(swGroup);
    steeringWheel = swGroup;

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 0.48, 0.04), glassMat);
    windshield.position.set(0, groundClearance + lowerH + 0.22, -0.58);
    windshield.rotation.x = -0.48;
    bodyTilt.add(windshield);
    // Windshield chrome top frame
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 0.055, 0.06), chromeMat);
    frameTop.position.set(0, groundClearance + lowerH + 0.43, -0.48);
    bodyTilt.add(frameTop);

    driverSeat = { x: -0.42, y: 0.16, z: 0.22, scale: 0.82 };
    passengerSeat = { x: 0.42, y: 0.16, z: 0.22, scale: 0.82 };
  } else if (type === 'muscle') {
    buildHollowCabin({
      cabW: w * 0.82,
      cabH: 0.58,
      cabL: l * 0.45,
      cabZ: 0.2,
      baseY: groundClearance + lowerH,
      pillarMat: paintMat,
      roofMat: paintMat,
      seatX: 0.42,
      seatZ: 0.24,
    });
    driverSeat = { x: -0.42, y: -0.02, z: 0.24, scale: 0.72 };
    passengerSeat = { x: 0.42, y: -0.02, z: 0.24, scale: 0.72 };
    for (const sx of [-0.24, 0.24]) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, l * 0.98), trimMat);
      stripe.position.set(sx, groundClearance + lowerH + 0.015, 0);
      bodyTilt.add(stripe);
    }
    const blower = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.2, 0.65), chromeMat);
    blower.position.set(0, groundClearance + lowerH + 0.1, -l * 0.25);
    bodyTilt.add(blower);
  } else if (type === 'truck') {
    buildHollowCabin({
      cabW: w * 0.86,
      cabH: 0.74,
      cabL: l * 0.4,
      cabZ: -0.35,
      baseY: groundClearance + lowerH,
      pillarMat: paintMat,
      roofMat: paintMat,
      seatX: 0.48,
      seatZ: -0.26,
    });
    driverSeat = { x: -0.48, y: 0.4, z: -0.26, scale: 0.76 };
    passengerSeat = { x: 0.48, y: 0.4, z: -0.26, scale: 0.76 };
    const bed = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, 0.16, l * 0.42), trimMat);
    bed.position.set(0, groundClearance + lowerH + 0.02, l * 0.26);
    bodyTilt.add(bed);
    const bullbar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.75, 0.38, 0.16), chromeMat);
    bullbar.position.set(0, groundClearance + 0.36, -l * 0.52);
    bodyTilt.add(bullbar);
    if (options?.isSwat) {
      const barBase = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 0.12, 0.3),
        new THREE.MeshStandardMaterial({ color: 0x0e1118, roughness: 0.4 })
      );
      barBase.position.set(0, groundClearance + lowerH + 0.82, -0.35);
      bodyTilt.add(barBase);
      policeLightRed = new THREE.MeshBasicMaterial({ color: 0xff2244 });
      policeLightBlue = new THREE.MeshBasicMaterial({ color: 0x2299ff });
      const redBar = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.15, 0.24), policeLightRed);
      redBar.position.set(-0.36, groundClearance + lowerH + 0.88, -0.35);
      const blueBar = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.15, 0.24), policeLightBlue);
      blueBar.position.set(0.36, groundClearance + lowerH + 0.88, -0.35);
      bodyTilt.add(redBar, blueBar);
    }
  } else if (type === 'police') {
    // Vietnamese CSGT white/gold-yellow patrol cruiser with red reflective waist stripe
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9a82b, roughness: 0.38, metalness: 0.35 });
    const redStripeMat = new THREE.MeshStandardMaterial({ color: 0xda251d, roughness: 0.35 });
    const doorBand = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, lowerH * 0.56, l * 0.52), goldMat);
    doorBand.position.set(0, groundClearance + lowerH * 0.46, 0.05);
    const redLine = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, 0.09, l * 0.94), redStripeMat);
    redLine.position.set(0, groundClearance + lowerH * 0.76, 0);
    bodyTilt.add(doorBand, redLine);
    buildHollowCabin({
      cabW: w * 0.84,
      cabH: 0.6,
      cabL: l * 0.46,
      cabZ: 0.1,
      baseY: groundClearance + lowerH,
      pillarMat: paintMat,
      roofMat: paintMat,
      seatX: 0.42,
      seatZ: 0.14,
    });
    driverSeat = { x: -0.42, y: -0.02, z: 0.14, scale: 0.73 };
    passengerSeat = { x: 0.42, y: -0.02, z: 0.14, scale: 0.73 };
    const pushBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, 0.38, 0.2), chromeMat);
    pushBar.position.set(0, groundClearance + 0.26, -l * 0.52);
    bodyTilt.add(pushBar);
    const barBase = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.1, 0.28),
      new THREE.MeshStandardMaterial({ color: 0x11131a, roughness: 0.4 })
    );
    barBase.position.set(0, groundClearance + lowerH + 0.68, 0.05);
    bodyTilt.add(barBase);

    policeLightRed = new THREE.MeshBasicMaterial({ color: 0xff2244 });
    policeLightBlue = new THREE.MeshBasicMaterial({ color: 0x2299ff });
    const redBar = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.24), policeLightRed);
    redBar.position.set(-0.34, groundClearance + lowerH + 0.73, 0.05);
    bodyTilt.add(redBar);
    const blueBar = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.24), policeLightBlue);
    blueBar.position.set(0.34, groundClearance + lowerH + 0.73, 0.05);
    bodyTilt.add(blueBar);
  }

  // Optional glowing TAXI roof sign for green/yellow Saigon taxis
  if (options?.isTaxi && type !== 'police') {
    const taxiSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.22, 0.32),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xeab308,
        emissiveIntensity: 0.9,
        roughness: 0.25,
      })
    );
    taxiSign.position.set(0, groundClearance + lowerH + 0.72, 0.12);
    bodyTilt.add(taxiSign);
  }

  // Side mirrors, front chrome grille & crisp Vietnamese license plates on all cars
  for (const sx of [-w * 0.5 - 0.08, w * 0.5 + 0.08]) {
    const mirrorHousing = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.16), paintMat);
    mirrorHousing.position.set(sx, groundClearance + lowerH + 0.12, -l * 0.16);
    bodyTilt.add(mirrorHousing);
  }
  const grilleBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.44, 0.14, 0.06), chromeMat);
  grilleBar.position.set(0, groundClearance + lowerH * 0.42, -l * 0.5 - 0.02);
  bodyTilt.add(grilleBar);
  const plateMat = new THREE.MeshStandardMaterial({
    color: options?.isTaxi ? 0xfacc15 : type === 'police' ? 0x2563eb : 0xf1f5f9,
    roughness: 0.42,
  });
  const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.04), plateMat);
  frontPlate.position.set(0, groundClearance + lowerH * 0.22, -l * 0.5 - 0.03);
  const rearPlate = frontPlate.clone();
  rearPlate.position.z = l * 0.5 + 0.03;
  bodyTilt.add(frontPlate, rearPlate);

  // Headlights + soft light beams & taillights
  const hlGeo = new THREE.BoxGeometry(0.48, 0.16, 0.08);
  for (const sx of [-w * 0.32, w * 0.32]) {
    const hl = new THREE.Mesh(hlGeo, headlightMat);
    hl.position.set(sx, groundClearance + lowerH * 0.62, -l * 0.5 - 0.01);
    bodyTilt.add(hl);

    if (type === 'supercar' || type === 'police' || type === 'convertible') {
      const beam = createHeadlightBeamMesh(10, 2.3);
      beam.position.set(sx, groundClearance + lowerH * 0.48, -l * 0.52);
      bodyTilt.add(beam);
      headlightBeams.push(beam);
    }

    const tl = new THREE.Mesh(hlGeo, brakeLightsMat);
    tl.position.set(sx, groundClearance + lowerH * 0.65, l * 0.5 + 0.01);
    bodyTilt.add(tl);
  }

  // Side mirrors & rear license plate
  for (const sx of [-w * 0.54, w * 0.54]) {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.22), paintMat);
    mirror.position.set(sx, groundClearance + lowerH + 0.16, -l * 0.14);
    bodyTilt.add(mirror);
  }
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.18, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xe8e0d0, roughness: 0.6 })
  );
  plate.position.set(0, groundClearance + 0.22, l * 0.5 + 0.02);
  bodyTilt.add(plate);

  // Rear exhaust pipes + Nitro flames
  const exhaustGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.24, 10);
  exhaustGeo.rotateX(Math.PI / 2);
  for (const sx of [-0.46, 0.46]) {
    const pipe = new THREE.Mesh(exhaustGeo, chromeMat);
    pipe.position.set(sx, groundClearance + 0.08, l * 0.5 + 0.06);
    bodyTilt.add(pipe);
    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.set(sx, groundClearance + 0.08, l * 0.5 + 0.55);
    flame.visible = false;
    bodyTilt.add(flame);
    nitroFlames.push(flame);
  }

  // 4 Wheels
  const tireGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelWidth, 14);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(wheelRadius * 0.62, wheelRadius * 0.62, wheelWidth + 0.03, 10);
  rimGeo.rotateZ(Math.PI / 2);
  const wheelPositions: Array<[number, number, boolean]> = [
    [-w * 0.5, -l * 0.31, true],
    [w * 0.5, -l * 0.31, true],
    [-w * 0.5, l * 0.31, false],
    [w * 0.5, l * 0.31, false],
  ];
  for (const [wx, wz, isFront] of wheelPositions) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, wheelRadius, wz);
    group.add(pivot);
    const wheelMesh = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = false;
    wheelMesh.add(tire, new THREE.Mesh(rimGeo, rimMat));
    pivot.add(wheelMesh);
    wheels.push(wheelMesh);
    if (isFront) frontSteerPivots.push(pivot);
  }

  return {
    group,
    bodyTilt,
    paintMat,
    wheels,
    frontSteerPivots,
    brakeLightsMat,
    headlightMat,
    headlightBeams,
    underglowMesh,
    policeLightRed,
    policeLightBlue,
    nitroFlames,
    driverSeat,
    passengerSeat,
    steeringWheel,
  };
}

export function createCharacterModel(
  shirtColor: number,
  pantsColor: number,
  skinColor: number,
  shadowTexture: THREE.Texture,
  options?: {
    isPlayer?: boolean;
    isEnemy?: boolean;
    hairColor?: number;
    style?:
      | 'lucia'
      | 'jason'
      | 'npc'
      | 'enemy'
      | 'thief'
      | 'gym'
      | 'business'
      | 'jogger'
      | 'dancer'
      | 'tourist'
      | 'cop'
      | 'swat';
    hasPhone?: boolean;
    hasDumbbells?: boolean;
    hasHeadphones?: boolean;
    hasBriefcase?: boolean;
    isThief?: boolean;
    hasNonLa?: boolean;
  }
): CharacterRig {
  const group = new THREE.Group();
  const style = options?.style ?? (options?.isEnemy ? 'enemy' : options?.isThief ? 'thief' : 'npc');
  const isFeminine = style === 'lucia';
  const isProtag = options?.isPlayer || style === 'lucia' || style === 'jason';
  const isThief = Boolean(options?.isThief || style === 'thief');
  const isCop = style === 'cop';
  const isSwat = style === 'swat';
  const isLaw = isCop || isSwat;
  const isGym = style === 'gym' || Boolean(options?.hasDumbbells);
  const isJogger = style === 'jogger';
  const isDancer = style === 'dancer';
  const isBusiness = style === 'business' || Boolean(options?.hasBriefcase);
  const isTourist = style === 'tourist';

  const shadowMesh = createContactShadow(shadowTexture, 1.0, 1.0);
  group.add(shadowMesh);

  const skinMat = getCachedStdMat(`skin_${skinColor}`, skinColor, 0.62, 0.04);
  const torsoMat = getCachedStdMat(`torso_${shirtColor}`, shirtColor, 0.56, 0.08);
  const pantsMat = getCachedStdMat(`pants_${pantsColor}`, pantsColor, 0.78, 0.04);
  const hc = options?.hairColor ?? 0x241914;
  const hairMat = getCachedStdMat(`hair_${hc}`, hc, 0.68, 0.06);
  const shoeMat = getCachedStdMat('shoe_w', 0xf2f4f8, 0.42, 0.08);
  const soleMat = getCachedStdMat('sole_w', 0xd9dde6, 0.72, 0.04);
  const shoeAccColor = options?.isEnemy ? 0xff3b5c : shirtColor;
  const shoeAccentMat = getCachedStdMat(`shoeA_${shoeAccColor}`, shoeAccColor, 0.48, 0.04);
  const beltMat = getCachedStdMat('belt', 0x161922, 0.48, 0.25);
  const goldMat = getCachedStdMat('gold', 0xf5c85b, 0.22, 0.92);
  const darkLensMat = getCachedStdMat('lens', 0x0b0e16, 0.08, 0.92);
  const eyeMat = _sharedEyeMat;
  const sclMat = new THREE.MeshBasicMaterial({ color: 0xf6f6fa });
  const lipMat = new THREE.MeshStandardMaterial({
    color: isFeminine ? 0xa8555b : 0x9b6454,
    roughness: 0.6,
  });

  // Sculpted Torso Assembly (tapered V-chest + slim waist + rounded hips)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 1.08, 0);
  if (isFeminine) {
    torsoGroup.scale.set(0.88, 0.98, 0.88);
  }
  group.add(torsoGroup);

  const chestGeo = new THREE.CylinderGeometry(0.24, 0.175, 0.42, 14);
  const chest = new THREE.Mesh(chestGeo, torsoMat);
  chest.position.y = 0.12;
  chest.scale.set(1.08, 1.0, 0.72);
  chest.castShadow = true;
  torsoGroup.add(chest);

  // Soft shoulder yoke rounding the upper chest silhouette
  const yokeGeo = new THREE.CapsuleGeometry(0.115, 0.31, 6, 12);
  yokeGeo.rotateZ(Math.PI / 2);
  const yoke = new THREE.Mesh(yokeGeo, torsoMat);
  yoke.position.set(0, 0.26, 0);
  yoke.scale.set(1.0, 0.82, 0.78);
  yoke.castShadow = false;
  torsoGroup.add(yoke);

  // Subtle sculpted upper-back / jacket collar rim
  const collarGeo = new THREE.TorusGeometry(0.115, 0.028, 8, 18);
  collarGeo.rotateX(Math.PI / 2);
  const collar = new THREE.Mesh(collarGeo, beltMat);
  collar.position.set(0, 0.34, 0.01);
  collar.scale.set(1.05, 0.95, 1.0);
  torsoGroup.add(collar);

  // Waist & sculpted hips
  const waistGeo = new THREE.CylinderGeometry(0.175, 0.195, 0.2, 14);
  const waist = new THREE.Mesh(waistGeo, pantsMat);
  waist.position.y = -0.17;
  waist.scale.set(1.02, 1.0, 0.72);
  waist.castShadow = false;
  torsoGroup.add(waist);

  const hipsGeo = new THREE.SphereGeometry(0.205, 14, 10);
  const hips = new THREE.Mesh(hipsGeo, pantsMat);
  hips.position.y = -0.26;
  hips.scale.set(1.05, 0.56, 0.72);
  hips.castShadow = false;
  torsoGroup.add(hips);

  // Fitted belt with gleaming metallic buckle
  const beltGeo = new THREE.TorusGeometry(0.185, 0.024, 8, 18);
  beltGeo.rotateX(Math.PI / 2);
  const belt = new THREE.Mesh(beltGeo, beltMat);
  belt.position.y = -0.14;
  belt.scale.set(1.06, 0.75, 1.0);
  torsoGroup.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.052, 0.025), goldMat);
  buckle.position.set(0, -0.14, -0.145);
  torsoGroup.add(buckle);

  // Protagonist styling: sleek gold chain & tactical crossbody holster strap
  if (isProtag) {
    const chain = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.01, 6, 16), goldMat);
    chain.position.set(0, 0.28, -0.055);
    chain.rotation.x = Math.PI * 0.32;
    torsoGroup.add(chain);

    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.019, 6, 20), beltMat);
    strap.position.set(0, 0.08, 0);
    strap.rotation.z = 0.68;
    strap.rotation.y = Math.PI / 2;
    strap.scale.set(0.75, 1.0, 1.0);
    torsoGroup.add(strap);

    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.11), beltMat);
    pouch.position.set(-0.19, -0.12, 0.09);
    pouch.rotation.z = 0.12;
    torsoGroup.add(pouch);
  }

  // Smooth Neck & Sculpted Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.15, 12), skinMat);
  neck.position.set(0, 1.46, 0.01);
  neck.castShadow = false;
  group.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.66, 0.0);
  group.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.165, 18, 14), skinMat);
  cranium.scale.set(0.92, 1.12, 0.98);
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Subtle sculpted nose
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.068, 8), skinMat);
  nose.rotation.x = -Math.PI * 0.42;
  nose.position.set(0, -0.01, -0.168);
  headGroup.add(nose);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.036, 8, 8);
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.scale.set(0.55, 1.0, 0.72);
  leftEar.position.set(-0.152, 0.0, 0.01);
  const rightEar = leftEar.clone();
  rightEar.position.x = 0.152;
  headGroup.add(leftEar, rightEar);

  // Expressive Eyes & Mouth
  const eyeGeo = new THREE.SphereGeometry(0.017, 8, 8);
  const sclGeo = new THREE.SphereGeometry(0.022, 8, 8);
  [-0.056, 0.056].forEach((ex) => {
    const scl = new THREE.Mesh(sclGeo, sclMat);
    scl.position.set(ex, 0.028, -0.145);
    const pupil = new THREE.Mesh(eyeGeo, eyeMat);
    pupil.position.set(ex, 0.028, -0.156);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.012, 0.016), hairMat);
    brow.position.set(ex, 0.062, -0.148);
    brow.rotation.z = ex < 0 ? 0.08 : -0.08;
    headGroup.add(scl, pupil, brow);
  });

  const lips = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.04, 4, 8), lipMat);
  lips.rotation.z = Math.PI / 2;
  lips.position.set(0, -0.072, -0.148);
  headGroup.add(lips);

  // Curved Vice City Aviator Sunglasses (Lucia, Jason, Enemies, Tourists, Dancers, Cops)
  if (isProtag || options?.isEnemy || isTourist || isDancer || isCop) {
    const shades = new THREE.Group();
    shades.position.set(0, 0.032, -0.158);
    const lensGeo = new THREE.SphereGeometry(0.044, 12, 10);
    const lLens = new THREE.Mesh(lensGeo, darkLensMat);
    lLens.scale.set(1.18, 0.72, 0.35);
    lLens.position.x = -0.058;
    const rLens = lLens.clone();
    rLens.position.x = 0.058;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.01, 0.012), goldMat);
    bridge.position.y = 0.01;
    const rimBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.008, 0.012), goldMat);
    rimBar.position.y = 0.022;
    shades.add(lLens, rLens, bridge, rimBar);
    headGroup.add(shades);
  }

  // Vietnamese CSGT Golden-Khaki Peaked Cap + Red Band + Gold Star Emblem & Chest Badge
  if (isCop) {
    const capKhaki = new THREE.MeshStandardMaterial({ color: 0xd4b054, roughness: 0.52, metalness: 0.08 });
    const capRedBand = new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: 0.48 });
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.188, 0.162, 0.095, 14), capKhaki);
    crown.position.set(0, 0.15, 0.005);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.166, 0.162, 0.032, 14), capRedBand);
    band.position.set(0, 0.105, 0.005);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.022, 0.14), new THREE.MeshStandardMaterial({ color: 0x2d2415, roughness: 0.35 }));
    visor.position.set(0, 0.092, -0.15);
    visor.rotation.x = 0.2;
    const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), goldMat);
    emblem.position.set(0, 0.152, -0.172);
    headGroup.add(crown, band, visor, emblem);

    const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), goldMat);
    badge.position.set(-0.095, 0.17, -0.145);
    badge.scale.set(1, 1.15, 0.4);
    const redCollar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.03, 0.02), capRedBand);
    redCollar.position.set(0.085, 0.23, -0.13);
    const beltPouch = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.08), beltMat);
    beltPouch.position.set(0.19, -0.14, -0.02);
    torsoGroup.add(badge, redCollar, beltPouch);
  }

  // VCPD SWAT Ballistic Helmet + Visor + Armored Tactical Vest
  if (isSwat) {
    const tactMat = new THREE.MeshStandardMaterial({ color: 0x14171f, roughness: 0.58, metalness: 0.35 });
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.195, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
      tactMat
    );
    helmet.position.set(0, 0.035, 0.005);
    const visorBar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.075, 0.09), darkLensMat);
    visorBar.position.set(0, 0.04, -0.16);
    headGroup.add(helmet, visorBar);

    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.34), tactMat);
    vest.position.set(0, 0.08, 0);
    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.02), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    patch.position.set(0, 0.18, -0.176);
    const patchBack = patch.clone();
    patchBack.position.z = 0.176;
    torsoGroup.add(vest, patch, patchBack);
  }

  // Thief face bandana mask + knit beanie
  if (isThief) {
    const maskMat = new THREE.MeshStandardMaterial({ color: 0x161922, roughness: 0.9 });
    const mask = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10, 0, Math.PI * 2, Math.PI * 0.54, Math.PI * 0.4), maskMat);
    mask.scale.set(0.95, 1.0, 1.02);
    mask.position.set(0, -0.02, -0.012);
    headGroup.add(mask);

    const beanieMat = new THREE.MeshStandardMaterial({ color: 0x11131a, roughness: 0.88 });
    const beanie = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), beanieMat);
    beanie.scale.set(0.96, 1.06, 1.02);
    beanie.position.set(0, 0.035, 0.01);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.162, 0.025, 8, 16), beanieMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, 0.055, 0.01);
    headGroup.add(beanie, cuff);
  }

  // Iconic Vietnamese conical palm-leaf hat (Nón lá) for vendors & locals
  if (options?.hasNonLa) {
    const hatMat = new THREE.MeshStandardMaterial({ color: 0xe6cf9a, roughness: 0.85, side: THREE.DoubleSide });
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.22, 14, 1, true), hatMat);
    hat.position.set(0, 0.22, 0);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.012, 6, 16), new THREE.MeshStandardMaterial({ color: 0xb9965c, roughness: 0.9 }));
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 0.11, 0);
    headGroup.add(hat, rim);
  }

  // Gym / Jogger athletic headband
  if (isGym || isJogger) {
    const bandMat = new THREE.MeshStandardMaterial({
      color: isGym ? 0xff4f7a : 0x38e8ff,
      roughness: 0.65,
    });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.162, 0.018, 6, 18), bandMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(0, 0.095, 0.0);
    band.scale.set(0.96, 1.04, 1.0);
    headGroup.add(band);
  }

  // Headphones (Dancer / Jogger / optional)
  let headphones: THREE.Object3D | undefined;
  if (isDancer || options?.hasHeadphones) {
    const hp = new THREE.Group();
    const hpMat = new THREE.MeshStandardMaterial({ color: 0x1a1e2e, roughness: 0.32, metalness: 0.6 });
    const glowMat = new THREE.MeshBasicMaterial({ color: isDancer ? 0xff4da6 : 0x38e8ff });
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.016, 6, 16, Math.PI), hpMat);
    arc.position.set(0, 0.03, 0);
    hp.add(arc);
    [-0.17, 0.17].forEach((hx) => {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.04, 10), hpMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(hx, 0.015, 0.005);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.006, 6, 12), glowMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(hx + (hx > 0 ? 0.022 : -0.022), 0.015, 0.005);
      hp.add(cup, ring);
    });
    headGroup.add(hp);
    headphones = hp;
  }

  // Sculpted Multi-Piece Hair
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.172, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hairCap.scale.set(0.95, 1.08, 1.02);
  hairCap.position.set(0, 0.02, 0.016);
  hairCap.castShadow = false;
  headGroup.add(hairCap);

  const hairBackNape = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), hairMat);
  hairBackNape.scale.set(0.92, 0.85, 0.68);
  hairBackNape.position.set(0, -0.02, 0.085);
  headGroup.add(hairBackNape);

  // Lucia signature high wavy ponytail (toggled live on character switch!)
  const ponytailGroup = new THREE.Group();
  ponytailGroup.position.set(0, 0.06, 0.145);
  const scrunchie = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.016, 8, 12), goldMat);
  ponytailGroup.add(scrunchie);
  const tailMain = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.24, 6, 12), hairMat);
  tailMain.position.set(0, -0.14, 0.09);
  tailMain.rotation.x = 0.42;
  tailMain.castShadow = false;
  const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.14, 10), hairMat);
  tailTip.position.set(0, -0.31, 0.16);
  tailTip.rotation.x = Math.PI - 0.35;
  const bangL = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.1, 4, 8), hairMat);
  bangL.position.set(-0.1, 0.02, -0.25);
  bangL.rotation.z = 0.32;
  const bangR = bangL.clone();
  bangR.position.x = 0.1;
  bangR.rotation.z = -0.32;
  ponytailGroup.add(tailMain, tailTip, bangL, bangR);
  ponytailGroup.visible = style === 'lucia';
  headGroup.add(ponytailGroup);

  // Jason signature swept quiff / short textured hair top (toggled live on character switch!)
  const quiffGroup = new THREE.Group();
  const quiff = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.14, 6, 12), hairMat);
  quiff.rotation.z = Math.PI / 2;
  quiff.rotation.y = 0.18;
  quiff.position.set(0, 0.165, -0.055);
  quiff.scale.set(0.85, 1.0, 1.15);
  quiff.castShadow = false;
  const sideFade = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.145, 0.08, 14), hairMat);
  sideFade.position.set(0, 0.06, 0.01);
  sideFade.scale.set(0.96, 1.0, 1.02);
  quiffGroup.add(quiff, sideFade);
  quiffGroup.visible = style === 'jason';
  headGroup.add(quiffGroup);

  // Articulated Arms (Rounded shoulder deltoid + sleeve + skin forearm + sculpted hand)
  const shoulderX = isFeminine ? 0.255 : 0.295;
  const buildArm = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * shoulderX, 1.33, 0);

    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 10), torsoMat);
    deltoid.castShadow = false;
    pivot.add(deltoid);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.2, 6, 10), torsoMat);
    upperArm.position.set(side * 0.02, -0.14, 0);
    upperArm.rotation.z = side * 0.06;
    upperArm.castShadow = false;
    pivot.add(upperArm);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.21, 6, 10), skinMat);
    forearm.position.set(side * 0.032, -0.37, -0.015);
    forearm.rotation.x = -0.12;
    forearm.castShadow = false;
    pivot.add(forearm);

    if (side === -1 && isProtag) {
      const watch = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.012, 6, 12), goldMat);
      watch.rotation.x = Math.PI / 2;
      watch.position.set(side * 0.032, -0.45, -0.022);
      pivot.add(watch);
    }

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 10), skinMat);
    hand.scale.set(0.95, 1.12, 0.85);
    hand.position.set(side * 0.034, -0.52, -0.03);
    hand.castShadow = false;
    pivot.add(hand);

    return pivot;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  group.add(leftArm, rightArm);

  // Detailed Multi-Part Tactical Gun (attached to right hand for Player, Cops, SWAT)
  let muzzleFlash: THREE.Mesh | undefined;
  let weaponMesh: THREE.Object3D | undefined;
  if (options?.isPlayer || isLaw) {
    const gun = new THREE.Group();
    gun.position.set(0.034, -0.53, -0.05);
    gun.rotation.x = -Math.PI / 2;
    const gunMat = new THREE.MeshStandardMaterial({ color: 0x222630, roughness: 0.26, metalness: 0.86 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x15171e, roughness: 0.72, metalness: 0.2 });

    const receiverLen = isSwat ? 0.5 : 0.34;
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.075, receiverLen), gunMat);
    receiver.position.set(0, 0.02, -0.12);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, isSwat ? 0.3 : 0.22, 8), gunMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.032, isSwat ? -0.4 : -0.32);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.13, 0.06), gripMat);
    grip.position.set(0, -0.055, -0.02);
    grip.rotation.x = 0.26;
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.12, 0.05), gunMat);
    mag.position.set(0, -0.065, -0.16);
    mag.rotation.x = -0.15;
    gun.add(receiver, barrel, grip, mag);

    muzzleFlash = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xffe68a })
    );
    muzzleFlash.position.set(0, 0.032, isSwat ? -0.58 : -0.46);
    muzzleFlash.visible = false;
    gun.add(muzzleFlash);

    rightArm.add(gun);
    weaponMesh = gun;
  }

  // Articulated Legs (Tapered thigh + shin + sculpted two-tone athletic sneakers)
  const buildLeg = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * (isFeminine ? 0.115 : 0.128), 0.79, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.25, 6, 12), pantsMat);
    thigh.position.set(0, -0.18, 0);
    thigh.castShadow = false;
    pivot.add(thigh);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.26, 6, 12), pantsMat);
    shin.position.set(0, -0.5, 0.01);
    shin.castShadow = false;
    pivot.add(shin);

    // Sculpted athletic sneaker
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.71, -0.045);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.048, 0.275), soleMat);
    sole.position.y = -0.032;
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.12, 6, 10), shoeMat);
    upper.rotation.x = Math.PI / 2;
    upper.scale.set(1.02, 1.0, 0.86);
    upper.position.set(0, 0.012, -0.005);
    upper.castShadow = false;
    const accent = new THREE.Mesh(new THREE.BoxGeometry(0.138, 0.048, 0.085), shoeAccentMat);
    accent.position.set(0, 0.01, 0.07);
    shoeGroup.add(sole, upper, accent);
    pivot.add(shoeGroup);

    return pivot;
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  group.add(leftLeg, rightLeg);

  // Optional Personality Props attached to hands/back
  let lootBag: THREE.Object3D | undefined;
  if (isThief) {
    const bagGroup = new THREE.Group();
    const bagMat = new THREE.MeshStandardMaterial({ color: 0x1b2029, roughness: 0.8 });
    const strapMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55 });
    const sack = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.24, 6, 12), bagMat);
    sack.rotation.z = 0.28;
    sack.position.set(0.02, 0.08, 0.21);
    sack.castShadow = false;
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.016, 6, 12), strapMat);
    tie.position.set(0.06, 0.24, 0.2);
    bagGroup.add(sack, tie);
    torsoGroup.add(bagGroup);
    lootBag = bagGroup;
  }

  let phoneProp: THREE.Object3D | undefined;
  if (options?.hasPhone || isTourist) {
    const phone = new THREE.Group();
    const caseMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.048, 0.135, 0.016),
      new THREE.MeshStandardMaterial({ color: 0x12141c, roughness: 0.3, metalness: 0.65 })
    );
    const screenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.04, 0.115),
      new THREE.MeshBasicMaterial({ color: isTourist ? 0x67e8f9 : 0x93c5fd })
    );
    screenMesh.position.z = -0.009;
    screenMesh.rotation.y = Math.PI;
    phone.add(caseMesh, screenMesh);
    phone.position.set(0.036, -0.54, -0.075);
    rightArm.add(phone);
    phoneProp = phone;
  }

  let leftDumbbell: THREE.Object3D | undefined;
  let rightDumbbell: THREE.Object3D | undefined;
  if (isGym) {
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.35, metalness: 0.85 });
    const plateMat = new THREE.MeshStandardMaterial({ color: 0x14171f, roughness: 0.6, metalness: 0.3 });
    const buildDumbbell = () => {
      const db = new THREE.Group();
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 8), metalMat);
      bar.rotation.z = Math.PI / 2;
      const wL = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.055, 10), plateMat);
      wL.rotation.z = Math.PI / 2;
      wL.position.x = -0.1;
      const wR = wL.clone();
      wR.position.x = 0.1;
      db.add(bar, wL, wR);
      db.position.set(0, -0.54, -0.045);
      return db;
    };
    leftDumbbell = buildDumbbell();
    leftDumbbell.position.x = -0.034;
    rightDumbbell = buildDumbbell();
    rightDumbbell.position.x = 0.034;
    leftArm.add(leftDumbbell);
    rightArm.add(rightDumbbell);
  }

  let briefcase: THREE.Object3D | undefined;
  if (isBusiness) {
    const bc = new THREE.Group();
    const leather = new THREE.MeshStandardMaterial({ color: 0x3d2314, roughness: 0.45, metalness: 0.15 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.28, 0.38), leather);
    body.position.set(0, -0.16, 0);
    body.castShadow = true;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.01, 6, 12, Math.PI), beltMat);
    handle.rotation.y = Math.PI / 2;
    handle.position.set(0, -0.02, 0);
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.045), goldMat);
    clasp.position.set(0, -0.035, 0);
    bc.add(body, handle, clasp);
    bc.position.set(-0.045, -0.51, -0.02);
    leftArm.add(bc);
    briefcase = bc;
  }

  let marker: THREE.Mesh | undefined;
  if (options?.isEnemy || isThief) {
    const markerGeo = new THREE.ConeGeometry(isThief ? 0.2 : 0.28, isThief ? 0.4 : 0.56, 4);
    markerGeo.rotateX(Math.PI);
    marker = new THREE.Mesh(
      markerGeo,
      new THREE.MeshBasicMaterial({ color: isThief ? 0xf97316 : 0xff3b5c })
    );
    marker.position.y = 2.48;
    marker.visible = Boolean(options?.isEnemy);
    group.add(marker);
  }

  return {
    group,
    shadowMesh,
    torsoGroup,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    torsoMat,
    pantsMat,
    skinMat,
    hairMat,
    ponytailGroup,
    quiffGroup,
    phoneProp,
    leftDumbbell,
    rightDumbbell,
    lootBag,
    headphones,
    briefcase,
    muzzleFlash,
    weaponMesh,
    marker,
  };
}

const _palmTrunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4d35, roughness: 0.94 });
const _palmFrondMat = new THREE.MeshStandardMaterial({ color: 0x267542, roughness: 0.78, side: THREE.DoubleSide });
const _palmFrondLightMat = new THREE.MeshStandardMaterial({ color: 0x358c4c, roughness: 0.74, side: THREE.DoubleSide });
const _palmCoconutMat = new THREE.MeshStandardMaterial({ color: 0x52341c, roughness: 0.85 });
const _palmNutGeo = new THREE.SphereGeometry(0.18, 6, 6);
const _palmBladeGeo = new THREE.BoxGeometry(0.72, 0.08, 3.8);
const _palmTipGeo = new THREE.BoxGeometry(0.46, 0.06, 2.0);
const _palmSegGeos: THREE.CylinderGeometry[] = Array.from({ length: 7 }, (_, i) =>
  new THREE.CylinderGeometry(0.32 - i * 0.03, 0.36 - i * 0.03, 1.0, 6)
);

export function createPalmTree(height = 9.5, lean = 0.16): PalmTreeHandle {
  const group = new THREE.Group();
  const segments = 7;
  let px = 0;
  let py = 0;
  for (let i = 0; i < segments; i++) {
    const segH = height / segments;
    const seg = new THREE.Mesh(_palmSegGeos[i], _palmTrunkMat);
    seg.scale.y = segH * 1.09;
    const angle = lean * (i / segments);
    px += Math.sin(angle) * segH * 0.65;
    seg.position.set(px, py + segH / 2, 0);
    seg.rotation.z = -angle;
    seg.castShadow = i === 1 || i === 3;
    seg.receiveShadow = false;
    group.add(seg);
    py += segH * 0.95;
  }

  const crown = new THREE.Group();
  crown.position.set(px, py, 0);
  // Coconut cluster
  for (let c = 0; c < 4; c++) {
    const ca = (c / 4) * Math.PI * 2;
    const nut = new THREE.Mesh(_palmNutGeo, _palmCoconutMat);
    nut.position.set(Math.cos(ca) * 0.24, -0.18, Math.sin(ca) * 0.24);
    crown.add(nut);
  }
  const frondCount = 8;
  for (let i = 0; i < frondCount; i++) {
    const a = (i / frondCount) * Math.PI * 2;
    const frondPivot = new THREE.Group();
    frondPivot.rotation.y = a;
    const mat = i % 2 === 0 ? _palmFrondMat : _palmFrondLightMat;
    const blade = new THREE.Mesh(_palmBladeGeo, mat);
    blade.position.set(0, 0.25, 1.8);
    blade.rotation.x = 0.34 + (i % 3) * 0.1;
    blade.castShadow = false;
    frondPivot.add(blade);
    const tip = new THREE.Mesh(_palmTipGeo, mat);
    tip.position.set(0, -0.62, 4.18);
    tip.rotation.x = 0.88;
    tip.castShadow = false;
    frondPivot.add(tip);
    crown.add(frondPivot);
  }
  group.add(crown);
  return { group, crown, phase: Math.random() * Math.PI * 2 };
}

const _lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.42, metalness: 0.8 });
const _lampPoleGeo = new THREE.CylinderGeometry(0.11, 0.16, 6.8, 6);
const _lampArmGeo = new THREE.BoxGeometry(1.7, 0.12, 0.14);
const _lampHeadGeo = new THREE.BoxGeometry(0.65, 0.14, 0.3);
const _lampBulbCache = new Map<number, THREE.MeshStandardMaterial>();

export function createStreetLamp(neonColor: number): {
  group: THREE.Group;
  bulbMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const pole = new THREE.Mesh(_lampPoleGeo, _lampPoleMat);
  pole.position.y = 3.4;
  group.add(pole);
  const arm = new THREE.Mesh(_lampArmGeo, _lampPoleMat);
  arm.position.set(0.8, 6.75, 0);
  group.add(arm);
  let bulbMat = _lampBulbCache.get(neonColor);
  if (!bulbMat) {
    bulbMat = new THREE.MeshStandardMaterial({
      color: neonColor,
      emissive: neonColor,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    });
    _lampBulbCache.set(neonColor, bulbMat);
  }
  const head = new THREE.Mesh(_lampHeadGeo, bulbMat);
  head.position.set(1.45, 6.64, 0);
  group.add(head);
  return { group, bulbMat };
}

export function createExplosiveBarrel(): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.48, 1.28, 12),
    new THREE.MeshStandardMaterial({ color: 0xd92b2b, roughness: 0.45, metalness: 0.35 })
  );
  body.position.y = 0.64;
  body.castShadow = true;
  g.add(body);
  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.495, 0.495, 0.26, 12),
    new THREE.MeshStandardMaterial({ color: 0xf7c948, roughness: 0.5 })
  );
  stripe.position.y = 0.64;
  g.add(stripe);
  return g;
}

export function createPickupMesh(kind: 'cash' | 'health' | 'armor'): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'cash') {
    const bag = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.55, 0.32),
      new THREE.MeshStandardMaterial({
        color: 0xf5b942,
        emissive: 0xd48e1a,
        emissiveIntensity: 1.0,
        roughness: 0.25,
        metalness: 0.72,
      })
    );
    bag.position.y = 0.9;
    g.add(bag);
    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.14, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x3b2c1a, roughness: 0.5 })
    );
    handle.position.y = 1.22;
    g.add(handle);
  } else if (kind === 'health') {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xff4f7b,
      emissive: 0xff2b60,
      emissiveIntensity: 1.15,
      roughness: 0.22,
    });
    const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.28, 0.28), mat);
    const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.9, 0.28), mat);
    h1.position.y = 0.95;
    h2.position.y = 0.95;
    g.add(h1, h2);
  } else {
    const shield = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.5, 0),
      new THREE.MeshStandardMaterial({
        color: 0x26d9f5,
        emissive: 0x0ca6d4,
        emissiveIntensity: 1.15,
        roughness: 0.18,
        metalness: 0.65,
      })
    );
    shield.position.y = 0.95;
    g.add(shield);
  }
  const ringGeo = new THREE.RingGeometry(0.65, 0.85, 24);
  ringGeo.rotateX(-Math.PI / 2);
  const ring = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({
      color: kind === 'cash' ? 0xf7c948 : kind === 'health' ? 0xff4f7b : 0x26d9f5,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    })
  );
  ring.position.y = 0.06;
  g.add(ring);
  return g;
}

export function createLifeguardTower(): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xd9cbb8, roughness: 0.82 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xd9445e, roughness: 0.64 });
  for (const [lx, lz] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.6, 0.26), woodMat);
    leg.position.set(lx, 1.8, lz);
    leg.castShadow = true;
    g.add(leg);
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.26, 3.3), woodMat);
  deck.position.y = 3.5;
  deck.castShadow = true;
  g.add(deck);

  // Railing posts around deck
  const railBar = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.1, 0.1), woodMat);
  railBar.position.set(0, 4.2, -1.55);
  g.add(railBar);

  // Wooden ramp stair facing ocean side
  const stair = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 4.4), woodMat);
  stair.position.set(-1.1, 1.8, 2.75);
  stair.rotation.x = 0.86;
  stair.castShadow = true;
  g.add(stair);

  const booth = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 1.9, 2.3),
    new THREE.MeshStandardMaterial({ color: 0x26aba4, roughness: 0.58 })
  );
  booth.position.y = 4.55;
  booth.castShadow = true;
  booth.receiveShadow = true;
  g.add(booth);

  // Dark window cutout frame
  const win = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.72, 2.38),
    new THREE.MeshStandardMaterial({ color: 0x162432, roughness: 0.22, metalness: 0.5 })
  );
  win.position.y = 4.7;
  g.add(win);

  const buoy = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.09, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xff3b3b, roughness: 0.45 })
  );
  buoy.position.set(1.22, 4.25, 0.45);
  buoy.rotation.y = Math.PI / 2;
  g.add(buoy);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.55, 1.2, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 6.0;
  roof.castShadow = true;
  g.add(roof);
  return g;
}

const _umbPoleGeo = new THREE.CylinderGeometry(0.065, 0.075, 2.75, 6);
const _umbCanopyGeo = new THREE.ConeGeometry(2.15, 0.72, 8);
const _umbCapGeo = new THREE.ConeGeometry(0.7, 0.24, 8);
const _umbPoleMat = new THREE.MeshStandardMaterial({ color: 0x855e3c, roughness: 0.8 });
const _umbCapMat = new THREE.MeshStandardMaterial({ color: 0xede6d6, roughness: 0.8 });
const _umbCanopyMatCache = new Map<number, THREE.MeshStandardMaterial>();

export function createBeachUmbrella(color: number): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(_umbPoleGeo, _umbPoleMat);
  pole.position.y = 1.37;
  g.add(pole);

  let canopyMat = _umbCanopyMatCache.get(color);
  if (!canopyMat) {
    canopyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.82, side: THREE.DoubleSide });
    _umbCanopyMatCache.set(color, canopyMat);
  }
  const canopy = new THREE.Mesh(_umbCanopyGeo, canopyMat);
  canopy.position.y = 2.68;
  canopy.castShadow = false;
  g.add(canopy);

  const cap = new THREE.Mesh(_umbCapGeo, _umbCapMat);
  cap.position.y = 2.98;
  g.add(cap);
  return g;
}

const _loungeBaseGeo = new THREE.BoxGeometry(0.86, 0.12, 1.9);
const _loungePadGeo = new THREE.BoxGeometry(0.78, 0.1, 1.2);
const _loungeBackGeo = new THREE.BoxGeometry(0.78, 0.1, 0.75);
const _loungeLegGeo = new THREE.BoxGeometry(0.1, 0.34, 0.1);
const _loungeWoodMat = new THREE.MeshStandardMaterial({ color: 0x6e4f34, roughness: 0.85 });

export function createLoungeChair(cushionColor: number): THREE.Group {
  const g = new THREE.Group();
  const cushionMat = getCachedStdMat(`lounge_${cushionColor}`, cushionColor, 0.82, 0);
  const base = new THREE.Mesh(_loungeBaseGeo, _loungeWoodMat);
  base.position.y = 0.34;
  g.add(base);
  const pad = new THREE.Mesh(_loungePadGeo, cushionMat);
  pad.position.set(0, 0.43, 0.25);
  g.add(pad);
  const back = new THREE.Mesh(_loungeBackGeo, cushionMat);
  back.position.set(0, 0.62, -0.58);
  back.rotation.x = 0.56;
  g.add(back);
  for (const [lx, lz] of [[-0.36, -0.78], [0.36, -0.78], [-0.36, 0.78], [0.36, 0.78]]) {
    const leg = new THREE.Mesh(_loungeLegGeo, _loungeWoodMat);
    leg.position.set(lx, 0.17, lz);
    g.add(leg);
  }
  return g;
}

export function createYacht(accentColor: number): THREE.Group {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.25, metalness: 0.15 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.35, metalness: 0.4 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x11253a, roughness: 0.12, metalness: 0.65 });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.1, 16), hullMat);
  hull.position.y = 0.85;
  g.add(hull);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(3.8, 6.2, 4), hullMat);
  bow.rotation.x = -Math.PI / 2;
  bow.rotation.z = Math.PI / 4;
  bow.scale.set(1.04, 1, 0.55);
  bow.position.set(0, 0.9, -10.8);
  g.add(bow);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(5.75, 0.35, 16.1), accentMat);
  stripe.position.y = 1.5;
  g.add(stripe);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.0, 8.8), hullMat);
  deck.position.set(0, 2.7, 0.5);
  g.add(deck);
  const win = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.85, 6.5), glassMat);
  win.position.set(0, 2.95, 0.2);
  g.add(win);

  const bridge = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.35, 4.6), hullMat);
  bridge.position.set(0, 4.3, 1.2);
  g.add(bridge);

  const navLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffc864 })
  );
  navLight.position.set(0, 5.4, 1.2);
  g.add(navLight);

  return g;
}

export function createViceBlimp(): THREE.Group {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(
    new THREE.SphereGeometry(1, 20, 14),
    new THREE.MeshStandardMaterial({
      color: 0x201538,
      emissive: 0x451c66,
      emissiveIntensity: 0.7,
      roughness: 0.38,
      metalness: 0.35,
    })
  );
  hull.scale.set(6.5, 5.8, 22);
  g.add(hull);

  const neonBandMat = new THREE.MeshBasicMaterial({ color: 0xff4da6 });
  const band = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.38, 8, 24), neonBandMat);
  g.add(band);

  const gondola = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 2.2, 6.5),
    new THREE.MeshStandardMaterial({ color: 0x181822, roughness: 0.5, metalness: 0.5 })
  );
  gondola.position.y = -6.6;
  g.add(gondola);

  const finMat = new THREE.MeshBasicMaterial({ color: 0x26e8ff });
  for (const ang of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.2, 6.5), finMat);
    fin.position.set(Math.sin(ang) * 4.4, Math.cos(ang) * 4.4, 14.5);
    fin.rotation.z = -ang;
    g.add(fin);
  }

  return g;
}

/**
 * Sleek Vice City intersection traffic light pole with Red / Yellow / Green lamps
 * and pedestrian Walk / Stop signal box. Faces local +Z (toward approaching traffic).
 */
const _tlPoleMat = new THREE.MeshStandardMaterial({ color: 0x252b38, roughness: 0.48, metalness: 0.78 });
const _tlHousingMat = new THREE.MeshStandardMaterial({ color: 0x151922, roughness: 0.55, metalness: 0.45 });
const _tlBaseGeo = new THREE.CylinderGeometry(0.28, 0.36, 0.32, 8);
const _tlPoleGeo = new THREE.CylinderGeometry(0.11, 0.145, 6.2, 8);
const _tlArmGeo = new THREE.CylinderGeometry(0.075, 0.09, 4.4, 6);
const _tlHeadGeo = new THREE.BoxGeometry(0.58, 1.56, 0.42);
const _tlSideHeadGeo = new THREE.BoxGeometry(0.42, 1.15, 0.32);

export function createTrafficLight(): TrafficLightRig {
  const group = new THREE.Group();

  // Vertical pole & base flange
  const base = new THREE.Mesh(_tlBaseGeo, _tlPoleMat);
  base.position.y = 0.16;
  const pole = new THREE.Mesh(_tlPoleGeo, _tlPoleMat);
  pole.position.y = 3.1;
  group.add(base, pole);

  // Horizontal mast arm extending toward road center (+X)
  const arm = new THREE.Mesh(_tlArmGeo, _tlPoleMat);
  arm.rotation.z = Math.PI / 2;
  arm.position.set(2.2, 5.95, 0);
  group.add(arm);

  // Signal head hanging from arm
  const head = new THREE.Mesh(_tlHeadGeo, _tlHousingMat);
  head.position.set(3.4, 5.45, 0.06);
  group.add(head);

  // Side pole secondary signal head for pedestrians/near cars
  const sideHead = new THREE.Mesh(_tlSideHeadGeo, _tlHousingMat);
  sideHead.position.set(0, 3.85, 0.24);
  group.add(sideHead);

  const redMat = new THREE.MeshStandardMaterial({
    color: 0x3b0f14,
    emissive: 0xff2233,
    emissiveIntensity: 0.05,
    roughness: 0.25,
  });
  const yellowMat = new THREE.MeshStandardMaterial({
    color: 0x3b2c0a,
    emissive: 0xffb800,
    emissiveIntensity: 0.05,
    roughness: 0.25,
  });
  const greenMat = new THREE.MeshStandardMaterial({
    color: 0x0b3822,
    emissive: 0x22f07a,
    emissiveIntensity: 0.05,
    roughness: 0.25,
  });

  const lensGeo = new THREE.CircleGeometry(0.175, 12);
  const addHeadLamps = (cx: number, cy: number, cz: number, scale: number) => {
    const r = new THREE.Mesh(lensGeo, redMat);
    r.position.set(cx, cy + 0.45 * scale, cz);
    r.scale.setScalar(scale);
    const y = new THREE.Mesh(lensGeo, yellowMat);
    y.position.set(cx, cy, cz);
    y.scale.setScalar(scale);
    const g = new THREE.Mesh(lensGeo, greenMat);
    g.position.set(cx, cy - 0.45 * scale, cz);
    g.scale.setScalar(scale);
    group.add(r, y, g);
  };

  // Main overhead lights (facing both +Z and -Z so clearly legible from both approaches)
  addHeadLamps(3.4, 5.45, 0.28, 1.0);
  const backFace = (mat: THREE.MeshStandardMaterial, oy: number) => {
    const m = new THREE.Mesh(lensGeo, mat);
    m.rotation.y = Math.PI;
    m.position.set(3.4, 5.45 + oy, -0.16);
    group.add(m);
  };
  backFace(redMat, 0.45);
  backFace(yellowMat, 0);
  backFace(greenMat, -0.45);

  // Near-pole lamps
  addHeadLamps(0, 3.85, 0.41, 0.72);

  // Pedestrian Walk / Don't Walk indicator box at eye level
  const pedBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.28), _tlHousingMat);
  pedBox.position.set(0.28, 2.35, 0);
  group.add(pedBox);

  const pedStopMat = new THREE.MeshBasicMaterial({ color: 0x3b1214 });
  const pedGoMat = new THREE.MeshBasicMaterial({ color: 0x103326 });
  const pStop = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.2), pedStopMat);
  pStop.position.set(0.28, 2.48, 0.15);
  const pGo = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.2), pedGoMat);
  pGo.position.set(0.28, 2.22, 0.15);
  group.add(pStop, pGo);

  return { group, redMat, yellowMat, greenMat, pedGoMat, pedStopMat };
}

/**
 * Muscle Beach Vice outdoor workout station (pull-up rig, bench press, dumbbell rack & rubber mats).
 */
export function createMuscleBeachGym(): THREE.Group {
  const g = new THREE.Group();
  const matSurface = new THREE.MeshStandardMaterial({ color: 0x1c202c, roughness: 0.92 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x19c2b8, roughness: 0.45, metalness: 0.4 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x454e60, roughness: 0.32, metalness: 0.82 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0xd93860, roughness: 0.65 });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0x151820, roughness: 0.6, metalness: 0.35 });

  // Rubberized outdoor workout deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.16, 15.5), matSurface);
  deck.position.y = 0.08;
  deck.receiveShadow = true;
  g.add(deck);

  const edge = new THREE.Mesh(new THREE.BoxGeometry(10.7, 0.06, 15.7), trimMat);
  edge.position.y = 0.05;
  g.add(edge);

  // Overhead Pull-Up Bar Rig
  const rigX = -2.2;
  const rigZ = -4.2;
  [-1.8, 1.8].forEach((ox) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 3.1, 10), steelMat);
    post.position.set(rigX + ox, 1.55, rigZ);
    post.castShadow = true;
    g.add(post);
  });
  const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 3.9, 10), trimMat);
  topBar.rotation.z = Math.PI / 2;
  topBar.position.set(rigX, 2.95, rigZ);
  g.add(topBar);

  // Flat Bench Press + Barbell
  const buildBench = (bx: number, bz: number) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(bx, 0.16, bz);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.44, 1.4), steelMat);
    frame.position.y = 0.22;
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 1.55), padMat);
    cushion.position.y = 0.48;
    cushion.castShadow = true;
    [-0.48, 0.48].forEach((rx) => {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.25, 0.1), steelMat);
      rack.position.set(rx, 0.62, -0.55);
      bGroup.add(rack);
    });
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.2, 8), steelMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 1.22, -0.55);
    [-0.92, 0.92].forEach((px) => {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.09, 12), plateMat);
      plate.rotation.z = Math.PI / 2;
      plate.position.set(px, 1.22, -0.55);
      plate.castShadow = true;
      bGroup.add(plate);
    });
    bGroup.add(frame, cushion, bar);
    g.add(bGroup);
  };
  buildBench(1.8, -3.8);
  buildBench(1.8, 0.8);

  // Dumbbell Rack
  const rack = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.78, 3.2), steelMat);
  rack.position.set(-3.4, 0.55, 3.2);
  rack.castShadow = true;
  g.add(rack);
  for (let i = 0; i < 4; i++) {
    const pz = 2.0 + i * 0.8;
    const db = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.36, 10), plateMat);
    db.rotation.z = Math.PI / 2;
    db.position.set(-3.4, 1.0, pz);
    g.add(db);
  }

  // Two bright exercise mats for jumping jacks / curls
  const yogaColors = [0x38bdf8, 0xff4f7a];
  yogaColors.forEach((col, i) => {
    const ym = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.05, 2.1),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.78 })
    );
    ym.position.set(-0.2 + i * 2.1, 0.19, 4.9);
    g.add(ym);
  });

  // Compact Vice Gym overhead arch sign pole
  const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.4, 8), steelMat);
  signPost.position.set(4.5, 1.7, -6.5);
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.9, 3.2),
    new THREE.MeshStandardMaterial({ color: 0x161924, emissive: 0x19c2b8, emissiveIntensity: 0.85, roughness: 0.4 })
  );
  signBoard.position.set(4.5, 3.2, -5.0);
  g.add(signPost, signBoard);

  return g;
}

export interface PoliceChopperRig {
  group: THREE.Group;
  mainRotor: THREE.Group;
  tailRotor: THREE.Group;
  redStrobe: THREE.MeshBasicMaterial;
  blueStrobe: THREE.MeshBasicMaterial;
  spotlightCone: THREE.Mesh;
}

/**
 * VCPD Tactical Air Support Helicopter (activates at Wanted 4-5 stars).
 */
export function createPoliceChopper(): PoliceChopperRig {
  const group = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x151e30, roughness: 0.35, metalness: 0.65 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xeef2f7, roughness: 0.38, metalness: 0.3 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0b1626,
    roughness: 0.08,
    metalness: 0.45,
    transparent: true,
    opacity: 0.65,
  });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x101319, roughness: 0.45, metalness: 0.8 });

  // Sleek fuselage cabin
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.0, 5.4), hullMat);
  body.castShadow = true;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 10), glassMat);
  nose.scale.set(0.95, 0.72, 1.3);
  nose.position.set(0, -0.05, -2.55);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.66, 0.34, 4.6), stripeMat);
  stripe.position.set(0, -0.25, 0);
  const tailBoom = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.72, 5.8), hullMat);
  tailBoom.position.set(0, 0.35, 5.1);
  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.9, 1.1), stripeMat);
  tailFin.position.set(0, 0.9, 7.6);
  group.add(body, nose, stripe, tailBoom, tailFin);

  // Landing skids
  [-1.15, 1.15].forEach((sx) => {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.4, 8), darkMetal);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(sx, -1.55, -0.2);
    const strutF = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.85, 0.1), darkMetal);
    strutF.position.set(sx * 0.88, -1.15, -1.2);
    strutF.rotation.z = sx > 0 ? -0.2 : 0.2;
    const strutB = strutF.clone();
    strutB.position.z = 0.8;
    group.add(skid, strutF, strutB);
  });

  // Main spinning rotor
  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 1.35, -0.2);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.45, 10), darkMetal);
  mainRotor.add(hub);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.06, 0.34), darkMetal);
    blade.rotation.y = (i * Math.PI) / 2;
    blade.position.y = 0.2;
    mainRotor.add(blade);
  }
  group.add(mainRotor);

  // Tail rotor
  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.28, 1.1, 7.7);
  for (let i = 0; i < 2; i++) {
    const tb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.9, 0.16), darkMetal);
    tb.rotation.x = (i * Math.PI) / 2;
    tailRotor.add(tb);
  }
  group.add(tailRotor);

  // Tail strobes
  const redStrobe = new THREE.MeshBasicMaterial({ color: 0xff2244 });
  const blueStrobe = new THREE.MeshBasicMaterial({ color: 0x2299ff });
  const rLamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), redStrobe);
  rLamp.position.set(-0.2, 1.92, 7.6);
  const bLamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), blueStrobe);
  bLamp.position.set(0.2, 1.92, 7.6);
  group.add(rLamp, bLamp);

  // Soft downward tracking searchlight cone (NormalBlending so it never whites out the screen!)
  const coneGeo = new THREE.ConeGeometry(7.2, 34, 16, 1, true);
  coneGeo.translate(0, -17, 0);
  const spotlightCone = new THREE.Mesh(
    coneGeo,
    new THREE.MeshBasicMaterial({
      color: 0xeaf4ff,
      transparent: true,
      opacity: 0.085,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  spotlightCone.position.set(0, -1.0, -2.1);
  group.add(spotlightCone);

  return { group, mainRotor, tailRotor, redStrobe, blueStrobe, spotlightCone };
}

/**
 * Vietnamese National Flag (Cờ Đỏ Sao Vàng) on stainless flagpole with waving cloth mesh.
 */
export function createVietnamFlag(
  scale: number,
  flagTex: THREE.Texture,
  withStand = true
): { group: THREE.Group; handle: FlagHandle } {
  const group = new THREE.Group();
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe6ecf5,
    roughness: 0.22,
    metalness: 0.88,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf5c842,
    roughness: 0.2,
    metalness: 0.92,
  });

  const poleH = 8.4 * scale;
  const poleR = 0.09 * scale;
  if (withStand) {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45 * scale, 0.62 * scale, 0.36 * scale, 12),
      new THREE.MeshStandardMaterial({ color: 0xb8b2a6, roughness: 0.72 })
    );
    base.position.y = 0.18 * scale;
    base.receiveShadow = true;
    group.add(base);
  }

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(poleR * 0.72, poleR, poleH, 10),
    chromeMat
  );
  pole.position.y = poleH / 2;
  pole.castShadow = true;
  group.add(pole);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(poleR * 1.45, 10, 10), goldMat);
  finial.position.y = poleH + poleR * 0.9;
  group.add(finial);

  const fw = 3.6 * scale;
  const fh = 2.4 * scale; // Strict 3:2 proportion
  const geo = new THREE.PlaneGeometry(fw, fh, 12, 6);
  // Shift pivot to hoist edge so flag waves naturally out from the pole
  geo.translate(fw / 2, 0, 0);
  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const basePositions = new Float32Array(posAttr.array);

  const mat = new THREE.MeshStandardMaterial({
    map: flagTex,
    side: THREE.DoubleSide,
    roughness: 0.62,
    metalness: 0.04,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(poleR * 0.7, poleH - fh * 0.56, 0);
  mesh.castShadow = true;
  group.add(mesh);

  return {
    group,
    handle: { mesh, basePositions, width: fw, phase: Math.random() * Math.PI * 2 },
  };
}

/**
 * Iconic Vincom Landmark 81 — 25 bundled bamboo-inspired glass skyscraper tubes (~132m tall).
 */
export function createLandmark81(signTex?: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x3b8ab8,
    emissive: 0x0d3654,
    emissiveIntensity: 0.42,
    roughness: 0.14,
    metalness: 0.78,
    envMapIntensity: 1.5,
  });
  const ribMat = new THREE.MeshStandardMaterial({
    color: 0xcbe8ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.6,
  });
  const baseStoneMat = new THREE.MeshStandardMaterial({ color: 0xe6e4de, roughness: 0.62 });

  // Podium plaza base
  const podium = new THREE.Mesh(new THREE.BoxGeometry(36, 10, 36), baseStoneMat);
  podium.position.y = 5;
  podium.castShadow = true;
  podium.receiveShadow = true;
  g.add(podium);

  // 5x5 grid of stepped glass tubes replicating the signature bamboo silhouette
  const heightMatrix = [
    [34, 52, 68, 52, 34],
    [52, 86, 104, 82, 48],
    [68, 106, 128, 98, 62],
    [48, 78, 94, 74, 44],
    [32, 46, 58, 44, 30],
  ];
  const cell = 5.4;
  for (let ix = 0; ix < 5; ix++) {
    for (let iz = 0; iz < 5; iz++) {
      const h = heightMatrix[ix][iz];
      const tube = new THREE.Mesh(new THREE.BoxGeometry(cell - 0.18, h, cell - 0.18), glassMat);
      const tx = (ix - 2) * cell;
      const tz = (iz - 2) * cell;
      tube.position.set(tx, h / 2, tz);
      // Only cast shadow from central core tube so Landmark 81 doesn't render 25 redundant shadow volumes!
      tube.castShadow = ix === 2 && iz === 2;
      tube.receiveShadow = true;
      g.add(tube);

      // Slanted rooftop LED cap trim
      const cap = new THREE.Mesh(new THREE.BoxGeometry(cell - 0.1, 0.55, cell - 0.1), ribMat);
      cap.position.set(tx, h + 0.1, tz);
      g.add(cap);
    }
  }

  // Tall stainless needle spire crowning Landmark 81
  const spire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.85, 22, 10),
    new THREE.MeshStandardMaterial({ color: 0xeef6ff, metalness: 0.9, roughness: 0.18 })
  );
  spire.position.y = 139;
  g.add(spire);
  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xff3b5c })
  );
  beacon.position.y = 150;
  g.add(beacon);

  if (signTex) {
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 4.2),
      new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
    );
    sign.position.set(-18.2, 6.2, 0);
    sign.rotation.y = -Math.PI / 2;
    g.add(sign);
  }
  return g;
}

/**
 * Iconic Bitexco Financial Tower — tapered lotus-bud skyscraper with projecting circular helipad.
 */
export function createBitexcoTower(): THREE.Group {
  const g = new THREE.Group();
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x2f6d94,
    emissive: 0x0d2842,
    emissiveIntensity: 0.35,
    roughness: 0.16,
    metalness: 0.78,
    envMapIntensity: 1.5,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xd8e8f5, roughness: 0.3, metalness: 0.75 });

  // Tapered elliptical lotus-bud segments
  const tiers: Array<[number, number, number, number]> = [
    [13.5, 11.8, 22, 11],
    [11.8, 10.6, 22, 33],
    [10.6, 8.8, 18, 53],
    [8.8, 6.2, 14, 69],
  ];
  for (const [rBot, rTop, h, cy] of tiers) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 20), glassMat);
    seg.scale.set(1.18, 1, 0.78);
    seg.position.y = cy;
    seg.castShadow = true;
    seg.receiveShadow = true;
    g.add(seg);
  }

  // Signature projecting circular helipad on floor 52
  const padArm = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.35, 7.2), trimMat);
  padArm.position.set(10.2, 54.5, 0);
  g.add(padArm);
  const padDisk = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 6.4, 0.9, 24), trimMat);
  padDisk.position.set(13.8, 55.2, 0);
  padDisk.castShadow = true;
  g.add(padDisk);
  const padH = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 4.9, 24).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
  );
  padH.position.set(13.8, 55.7, 0);
  g.add(padH);

  // Diagonal crown ring
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 6.6, 1.4, 20), trimMat);
  crown.scale.set(1.18, 1, 0.78);
  crown.position.y = 76.2;
  crown.rotation.z = 0.08;
  g.add(crown);

  return g;
}

/**
 * Historic Chợ Bến Thành — cream-yellow Indochine hall, terracotta roofs & central square clock tower.
 */
export function createBenThanhMarket(
  clockTex: THREE.Texture,
  signTex: THREE.Texture
): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1dca1, roughness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xe6e0d2, roughness: 0.72 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xb64a32, roughness: 0.85 });
  const gateDark = new THREE.MeshStandardMaterial({ color: 0x3b2a1d, roughness: 0.88 });

  // Main market hall
  const hall = new THREE.Mesh(new THREE.BoxGeometry(36, 9.2, 28), wallMat);
  hall.position.y = 4.6;
  hall.castShadow = true;
  hall.receiveShadow = true;
  g.add(hall);

  // Sloped terracotta gable roof
  const mainRoof = new THREE.Mesh(new THREE.ConeGeometry(24, 5.2, 4), roofMat);
  mainRoof.rotation.y = Math.PI / 4;
  mainRoof.scale.set(1.22, 1, 0.94);
  mainRoof.position.y = 11.7;
  mainRoof.castShadow = true;
  g.add(mainRoof);

  // 4 Arched gate portals
  for (const [gx, gz, ry] of [
    [0, -14.2, Math.PI],
    [0, 14.2, 0],
    [-18.2, 0, -Math.PI / 2],
    [18.2, 0, Math.PI / 2],
  ]) {
    const portal = new THREE.Mesh(new THREE.BoxGeometry(6.8, 6.2, 1.4), gateDark);
    portal.position.set(gx, 3.1, gz);
    portal.rotation.y = ry;
    g.add(portal);
  }

  // Iconic Central Clock Tower at South/Main entrance (facing +Z)
  const tower = new THREE.Mesh(new THREE.BoxGeometry(7.2, 18.5, 7.2), wallMat);
  tower.position.set(0, 9.25, 13.5);
  tower.castShadow = true;
  g.add(tower);

  const towerCap = new THREE.Mesh(new THREE.ConeGeometry(5.6, 4.4, 4), roofMat);
  towerCap.rotation.y = Math.PI / 4;
  towerCap.position.set(0, 20.6, 13.5);
  g.add(towerCap);

  // White clock trim & 4 clock dials
  const dialMat = new THREE.MeshBasicMaterial({ map: clockTex });
  for (const [dx, dz, ry] of [
    [0, 3.66, 0],
    [0, -3.66, Math.PI],
    [3.66, 0, Math.PI / 2],
    [-3.66, 0, -Math.PI / 2],
  ]) {
    const dial = new THREE.Mesh(new THREE.CircleGeometry(1.75, 20), dialMat);
    dial.position.set(dx, 14.8, 13.5 + dz);
    dial.rotation.y = ry;
    g.add(dial);
  }

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(11.5, 2.4),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  sign.position.set(0, 7.6, 17.3);
  g.add(sign);

  // Side accent cornice, market stall awnings & glowing clock bezel
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(37.2, 0.7, 29.2), trimMat);
  cornice.position.y = 9.2;
  g.add(cornice);

  const awningColors = [0xdc2626, 0x0284c7, 0x16a34a, 0xea580c];
  for (let i = -1; i <= 1; i += 2) {
    const aMat = new THREE.MeshStandardMaterial({ color: awningColors[(i + 1) % 4], roughness: 0.78 });
    const awningF = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.16, 2.8), aMat);
    awningF.position.set(i * 11, 4.4, 15.1);
    awningF.rotation.x = 0.24;
    const awningB = awningF.clone();
    awningB.position.z = -15.1;
    awningB.rotation.x = -0.24;
    g.add(awningF, awningB);
  }
  const clockBezelMat = new THREE.MeshStandardMaterial({ color: 0xf7f3ea, roughness: 0.4 });
  for (const [dx, dz, ry] of [
    [0, 3.63, 0],
    [0, -3.63, Math.PI],
    [3.63, 0, Math.PI / 2],
    [-3.63, 0, -Math.PI / 2],
  ]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.14, 6, 20), clockBezelMat);
    ring.position.set(dx, 14.8, 13.5 + dz);
    ring.rotation.y = ry;
    g.add(ring);
  }
  // Warm portal transom glow at main south entrance
  const warmGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 5.2),
    new THREE.MeshBasicMaterial({ color: 0xffd27a })
  );
  warmGlow.position.set(0, 2.9, 14.95);
  g.add(warmGlow);

  return g;
}

/**
 * Iconic Nhà Thờ Đức Bà Sài Gòn — terracotta red-brick cathedral with twin bell towers & pointed spires.
 */
export function createNotreDameCathedral(): THREE.Group {
  const g = new THREE.Group();
  const brickMat = new THREE.MeshStandardMaterial({ color: 0xba4b35, roughness: 0.82 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf1ebe0, roughness: 0.75 });
  const slateMat = new THREE.MeshStandardMaterial({ color: 0x454c58, roughness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf5c842, metalness: 0.9, roughness: 0.25 });

  // Main nave body
  const nave = new THREE.Mesh(new THREE.BoxGeometry(15, 13, 30), brickMat);
  nave.position.y = 6.5;
  nave.castShadow = true;
  nave.receiveShadow = true;
  g.add(nave);

  const naveRoof = new THREE.Mesh(new THREE.ConeGeometry(12.2, 6.2, 4), slateMat);
  naveRoof.rotation.y = Math.PI / 4;
  naveRoof.scale.set(0.92, 1, 1.85);
  naveRoof.position.y = 16;
  g.add(naveRoof);

  // Rose window above main front portal (+Z)
  const rose = new THREE.Mesh(
    new THREE.CircleGeometry(2.6, 20),
    new THREE.MeshStandardMaterial({ color: 0x263f6b, emissive: 0x162b54, emissiveIntensity: 0.4 })
  );
  rose.position.set(0, 9.6, 15.1);
  g.add(rose);

  // Twin bell towers with zinc-slate spires & golden crosses
  for (const tx of [-5.8, 5.8]) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(5.6, 25, 5.6), brickMat);
    tower.position.set(tx, 12.5, 13.2);
    tower.castShadow = true;
    g.add(tower);

    const band = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.75, 6.0), trimMat);
    band.position.set(tx, 18.5, 13.2);
    g.add(band);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(3.6, 12.5, 4), slateMat);
    spire.rotation.y = Math.PI / 4;
    spire.position.set(tx, 31.2, 13.2);
    spire.castShadow = true;
    g.add(spire);

    // Golden Cross
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.5, 0.28), goldMat);
    vBar.position.set(tx, 38.4, 13.2);
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.28, 0.28), goldMat);
    hBar.position.set(tx, 38.8, 13.2);
    g.add(vBar, hBar);

    // Recessed Gothic louver arch window on each bell tower
    const bWin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 4.4, 0.3), slateMat);
    bWin.position.set(tx, 21.8, 16.0);
    g.add(bWin);
  }

  // Front entrance portal frames, rose tracery ring & side stained glass lancets
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.85 });
  const mainDoor = new THREE.Mesh(new THREE.BoxGeometry(3.8, 5.4, 0.6), doorMat);
  mainDoor.position.set(0, 2.7, 15.1);
  const doorTrim = new THREE.Mesh(new THREE.BoxGeometry(4.6, 6.2, 0.35), trimMat);
  doorTrim.position.set(0, 3.1, 14.95);
  const roseRing = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.22, 6, 20), trimMat);
  roseRing.position.set(0, 9.6, 15.18);
  g.add(doorTrim, mainDoor, roseRing);

  const glassSideMat = new THREE.MeshStandardMaterial({ color: 0x2a4f7d, emissive: 0x162b54, emissiveIntensity: 0.32 });
  for (const lz of [-9, -3, 3, 9]) {
    for (const sx of [-7.58, 7.58]) {
      const lancet = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.8, 1.5), glassSideMat);
      lancet.position.set(sx, 6.8, lz);
      g.add(lancet);
    }
  }

  return g;
}

/**
 * Historic Bưu Điện Trung Tâm Sài Gòn — colonial pastel yellow stucco & green arched shutters.
 */
export function createCentralPostOffice(): THREE.Group {
  const g = new THREE.Group();
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xf4ce6a, roughness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.7 });
  const shutterMat = new THREE.MeshStandardMaterial({ color: 0x2f6e52, roughness: 0.68 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x8f3f2d, roughness: 0.85 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(34, 10.5, 19), yellowMat);
  body.position.y = 5.25;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Vaulted center hall roof
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 34.4, 16, 1, false, 0, Math.PI), roofMat);
  roof.rotation.z = Math.PI / 2;
  roof.rotation.y = Math.PI / 2;
  roof.position.y = 10.5;
  roof.scale.set(1, 0.62, 1);
  g.add(roof);

  // Green arched colonial windows along front facade
  for (let wx = -12; wx <= 12; wx += 4.8) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.1, 4.4, 0.35), shutterMat);
    win.position.set(wx, 5.1, 9.6);
    g.add(win);
  }

  // Classical pediment, pilasters & front portico entrance
  const ped = new THREE.Mesh(new THREE.BoxGeometry(14, 1.2, 20), trimMat);
  ped.position.y = 10.6;
  const portico = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.8, 2.6), trimMat);
  portico.position.set(0, 6.4, 10.6);
  const archDoor = new THREE.Mesh(new THREE.BoxGeometry(4.4, 5.4, 0.4), shutterMat);
  archDoor.position.set(0, 2.7, 9.65);
  const clockDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.25, 16),
    new THREE.MeshBasicMaterial({ color: 0xfef9e7 })
  );
  clockDisc.position.set(0, 8.9, 9.75);
  g.add(ped, portico, archDoor, clockDisc);
  for (let px = -15.5; px <= 15.5; px += 6.2) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.95, 10.4, 0.65), trimMat);
    pil.position.set(px, 5.2, 9.65);
    g.add(pil);
  }

  return g;
}

/**
 * Arched Bridge Deck Height helper shared between city physics & Cầu Ba Son / Cầu Thủ Thiêm mesh.
 */
export function getBridgeDeckY(
  x: number,
  startX: number,
  endX: number,
  maxY: number
): number {
  const t = THREE.MathUtils.clamp((x - startX) / (endX - startX), 0, 1);
  return Math.sin(t * Math.PI) * maxY;
}

/**
 * Iconic Cầu Ba Son (cable-stayed asymmetric slanted white pylon) crossing Sông Sài Gòn
 * with Vietnamese national flags waving along both railings.
 */
export function createBaSonBridge(
  flagTex: THREE.Texture,
  flagsOut: FlagHandle[],
  options?: { isMain?: boolean; roadTex?: THREE.Texture; maxY?: number; startX?: number; endX?: number }
): THREE.Group {
  const g = new THREE.Group();
  const isMain = options?.isMain ?? true;
  const startX = options?.startX ?? 146;
  const endX = options?.endX ?? 284;
  const maxY = options?.maxY ?? (isMain ? 8.4 : 6.4);
  const deckW = isMain ? 16.5 : 14.5;

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: 0.38, metalness: 0.25 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x8e96a2, roughness: 0.85 });
  const roadMat = options?.roadTex
    ? new THREE.MeshStandardMaterial({ map: options.roadTex, roughness: 0.82 })
    : new THREE.MeshStandardMaterial({ color: 0x262932, roughness: 0.86 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0xdce4ef, roughness: 0.45, metalness: 0.65 });
  const cableMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

  // Segmented smooth arched deck so vehicles ride smoothly up & down
  const segs = 22;
  const segLen = (endX - startX) / segs;
  for (let i = 0; i < segs; i++) {
    const x0 = startX + i * segLen;
    const x1 = x0 + segLen;
    const y0 = getBridgeDeckY(x0, startX, endX, maxY);
    const y1 = getBridgeDeckY(x1, startX, endX, maxY);
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const slope = Math.atan2(y1 - y0, x1 - x0);
    const len = Math.hypot(x1 - x0, y1 - y0) + 0.14;

    const slab = new THREE.Mesh(new THREE.BoxGeometry(len, 0.72, deckW), concreteMat);
    slab.position.set(cx, cy - 0.36, 0);
    slab.rotation.z = slope;
    slab.castShadow = true;
    slab.receiveShadow = true;
    g.add(slab);

    const asphalt = new THREE.Mesh(new THREE.BoxGeometry(len, 0.12, deckW - 2.2), roadMat);
    asphalt.position.set(cx, cy + 0.02, 0);
    asphalt.rotation.z = slope;
    asphalt.receiveShadow = true;
    g.add(asphalt);

    // Side safety guardrails
    for (const sz of [-deckW / 2 + 0.25, deckW / 2 - 0.25]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.95, 0.32), railMat);
      rail.position.set(cx, cy + 0.48, sz);
      rail.rotation.z = slope;
      g.add(rail);
    }

    // River piers spaced wide enough for speedboats to cruise underneath
    if (i === 4 || i === 11 || i === 18) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(2.4, cy + 5.5, deckW * 0.72), concreteMat);
      pier.position.set(cx, (cy - 5.5) / 2, 0);
      pier.castShadow = true;
      g.add(pier);
    }

    // Vietnamese flags proudly lining both sides of Cầu Ba Son!
    if (isMain ? i % 3 === 1 : i % 5 === 2) {
      for (const sz of [-deckW / 2 + 0.25, deckW / 2 - 0.25]) {
        const fl = createVietnamFlag(0.85, flagTex, false);
        fl.group.position.set(cx, cy + 0.85, sz);
        g.add(fl.group);
        flagsOut.push(fl.handle);
      }
    }
  }

  // Asymmetric slanted white cable-stayed pylon for Cầu Ba Son
  if (isMain) {
    const pylonX = 216;
    const baseY = -4.2;
    const topX = 204;
    const topY = 56;
    for (const lz of [-deckW / 2 - 0.8, deckW / 2 + 0.8]) {
      const dir = new THREE.Vector3(topX - pylonX, topY - baseY, -lz * 0.28);
      const len = dir.length();
      const leg = new THREE.Mesh(new THREE.BoxGeometry(2.6, len, 2.2), whiteMat);
      leg.position.set((pylonX + topX) / 2, (baseY + topY) / 2, lz * 0.86);
      leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      leg.castShadow = true;
      g.add(leg);
    }
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, deckW * 0.9), whiteMat);
    crossBeam.position.set(topX + 1.4, topY - 4, 0);
    g.add(crossBeam);

    // Sleek fan of white stay cables anchoring both deck spans
    const anchorXs = [156, 168, 180, 192, 224, 238, 252, 266, 278];
    for (const ax of anchorXs) {
      const ay = getBridgeDeckY(ax, startX, endX, maxY) + 0.4;
      for (const side of [-1, 1]) {
        const pStart = new THREE.Vector3(topX + 1.0, topY - 6 + Math.abs(ax - 210) * -0.09, side * 5.2);
        const pEnd = new THREE.Vector3(ax, ay, side * (deckW / 2 - 0.3));
        const dist = pStart.distanceTo(pEnd);
        const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, dist, 5), cableMat);
        cable.position.copy(pStart).add(pEnd).multiplyScalar(0.5);
        cable.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          pEnd.clone().sub(pStart).normalize()
        );
        g.add(cable);
      }
    }

    // Monumental Vietnamese Flag atop Cầu Ba Son pylon
    const crownFlag = createVietnamFlag(1.45, flagTex, false);
    crownFlag.group.position.set(topX + 1.2, topY - 2.6, 0);
    g.add(crownFlag.group);
    flagsOut.push(crownFlag.handle);
  }

  return g;
}

export interface RoadblockRig {
  group: THREE.Group;
  redLamp: THREE.MeshBasicMaterial;
  blueLamp: THREE.MeshBasicMaterial;
}

/**
 * CSGT / CSCĐ tactical roadblock barricade (spawns dynamically at Wanted 3-5 stars).
 * Can be rammed and smashed apart at high speed!
 */
export function createRoadblockBarricade(): RoadblockRig {
  const group = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f9, roughness: 0.45 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xda251d, roughness: 0.42 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x2a3140, roughness: 0.5, metalness: 0.6 });
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xff621a, roughness: 0.55 });

  // Horizontal striped barrier beam (3.6m wide)
  const segCount = 6;
  const segW = 0.6;
  for (let i = 0; i < segCount; i++) {
    const seg = new THREE.Mesh(
      new THREE.BoxGeometry(segW, 0.36, 0.14),
      i % 2 === 0 ? redMat : whiteMat
    );
    seg.position.set((i - (segCount - 1) / 2) * segW, 0.92, 0);
    seg.castShadow = true;
    group.add(seg);
  }
  const lowBar = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.18, 0.12), whiteMat);
  lowBar.position.set(0, 0.48, 0);
  group.add(lowBar);

  // Steel A-frame legs
  for (const lx of [-1.45, 1.45]) {
    const legF = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.15, 0.1), steelMat);
    legF.position.set(lx, 0.54, 0.22);
    legF.rotation.x = -0.32;
    const legB = legF.clone();
    legB.position.z = -0.22;
    legB.rotation.x = 0.32;
    group.add(legF, legB);
  }

  // Flashing red & blue strobe beacons on top
  const redLamp = new THREE.MeshBasicMaterial({ color: 0xff2244 });
  const blueLamp = new THREE.MeshBasicMaterial({ color: 0x2299ff });
  const lampL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), redLamp);
  lampL.position.set(-1.35, 1.24, 0);
  const lampR = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), blueLamp);
  lampR.position.set(1.35, 1.24, 0);
  group.add(lampL, lampR);

  // Flanking reflective orange traffic cones
  for (const cx of [-2.45, 2.45]) {
    const coneBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.46), steelMat);
    coneBase.position.set(cx, 0.04, 0.28);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.65, 8), coneMat);
    cone.position.set(cx, 0.38, 0.28);
    cone.castShadow = false;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.14, 8), whiteMat);
    band.position.set(cx, 0.46, 0.28);
    group.add(coneBase, cone, band);
  }

  return { group, redLamp, blueLamp };
}

/**
 * Authentic Vietnamese sidewalk Bánh Mì cart (xe bánh mì Sài Gòn) — lightweight composite prop.
 */
const _bmSteelMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.35, metalness: 0.72 });
const _bmGlassMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.42, roughness: 0.08 });
const _bmDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
const _bmBreadMat = new THREE.MeshStandardMaterial({ color: 0xd99142, roughness: 0.88 });
const _bmBaseGeo = new THREE.BoxGeometry(1.65, 0.86, 0.82);
const _bmCabGeo = new THREE.BoxGeometry(1.55, 0.56, 0.72);
const _bmRoofGeo = new THREE.BoxGeometry(1.95, 0.08, 1.22);
const _bmPoleGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6);
const _bmBreadGeo = new THREE.BoxGeometry(0.95, 0.14, 0.36);
const _bmWheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.08, 8);

export function createBanhMiCart(awningColor = 0xdc2626): THREE.Group {
  const g = new THREE.Group();
  const awningMat = getCachedStdMat(`bm_awn_${awningColor}`, awningColor, 0.78, 0);

  const base = new THREE.Mesh(_bmBaseGeo, _bmSteelMat);
  base.position.y = 0.66;
  const cabinet = new THREE.Mesh(_bmCabGeo, _bmGlassMat);
  cabinet.position.y = 1.37;
  const roof = new THREE.Mesh(_bmRoofGeo, awningMat);
  roof.position.y = 2.15;
  roof.rotation.x = 0.08;
  g.add(base, cabinet, roof);

  for (const [px, pz] of [[-0.78, -0.36], [0.78, -0.36], [-0.78, 0.36], [0.78, 0.36]]) {
    const p = new THREE.Mesh(_bmPoleGeo, _bmSteelMat);
    p.position.set(px, 1.62, pz);
    g.add(p);
  }
  const bread = new THREE.Mesh(_bmBreadGeo, _bmBreadMat);
  bread.position.set(-0.15, 1.2, 0);
  g.add(bread);

  for (const wx of [-0.62, 0.62]) {
    const wheel = new THREE.Mesh(_bmWheelGeo, _bmDarkMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.22, 0.42);
    g.add(wheel);
  }
  return g;
}

const _cafeTableMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.35 });
const _cafeCupMat = new THREE.MeshStandardMaterial({ color: 0x3f230f, roughness: 0.3 });
const _cafeTopGeo = new THREE.BoxGeometry(0.92, 0.05, 0.72);
const _cafeLegGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.54, 6);
const _cafeCupGeo = new THREE.CylinderGeometry(0.045, 0.036, 0.12, 6);
const _cafeStoolGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);

export function createCafeTableSet(stoolColor = 0x2563eb): THREE.Group {
  const g = new THREE.Group();
  const stoolMat = getCachedStdMat(`cafe_stool_${stoolColor}`, stoolColor, 0.55, 0);

  const top = new THREE.Mesh(_cafeTopGeo, _cafeTableMat);
  top.position.y = 0.54;
  g.add(top);
  for (const [lx, lz] of [[-0.4, -0.3], [0.4, -0.3], [-0.4, 0.3], [0.4, 0.3]]) {
    const leg = new THREE.Mesh(_cafeLegGeo, _cafeTableMat);
    leg.position.set(lx, 0.27, lz);
    g.add(leg);
  }
  const cup = new THREE.Mesh(_cafeCupGeo, _cafeCupMat);
  cup.position.set(0.16, 0.62, 0.06);
  g.add(cup);

  for (const sx of [-0.68, 0.68]) {
    const stool = new THREE.Mesh(_cafeStoolGeo, stoolMat);
    stool.position.set(sx, 0.16, 0);
    g.add(stool);
  }
  return g;
}

const _blTrunkMat = new THREE.MeshStandardMaterial({ color: 0x5b4231, roughness: 0.92 });
const _blLeafDarkMat = new THREE.MeshStandardMaterial({ color: 0x2e6f3d, roughness: 0.85 });
const _blTrunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 4.2, 6);
const _blCanopyGeo1 = new THREE.IcosahedronGeometry(2.3, 0);
const _blCanopyGeo2 = new THREE.IcosahedronGeometry(1.75, 0);
const _blCanopyGeo3 = new THREE.IcosahedronGeometry(1.45, 0);

export function createBroadleafTree(scale = 1.0, blossomColor?: number): THREE.Group {
  const g = new THREE.Group();
  const leafLight = getCachedStdMat(`bl_leaf_${blossomColor ?? 0x4ca353}`, blossomColor ?? 0x4ca353, 0.82, 0);

  const trunk = new THREE.Mesh(_blTrunkGeo, _blTrunkMat);
  trunk.position.y = 2.1;
  trunk.castShadow = true;
  g.add(trunk);

  const c1 = new THREE.Mesh(_blCanopyGeo1, _blLeafDarkMat);
  c1.scale.set(1.25, 0.72, 1.25);
  c1.position.set(0, 4.9, 0);
  const c2 = new THREE.Mesh(_blCanopyGeo2, leafLight);
  c2.scale.set(1.15, 0.75, 1.15);
  c2.position.set(0.9, 5.7, 0.6);
  const c3 = new THREE.Mesh(_blCanopyGeo3, leafLight);
  c3.scale.set(1.1, 0.7, 1.1);
  c3.position.set(-1.1, 5.2, -0.5);
  g.add(c1, c2, c3);

  g.scale.setScalar(scale);
  return g;
}

