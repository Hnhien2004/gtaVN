import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ViceAudioEngine } from './audio';
import { BarrelEntity, buildViceCity, BuiltCity, ROAD_COORDS, StoreSpot } from './city';
import {
  BEACH_304_PLAZA_Z,
  BEACH_304_POS,
  BEACH_304_SEAWALL_Z,
  CAN_GIO_END_Z,
  CAN_GIO_START_Z,
  FERRY_BK_BOOTH_Z,
  FERRY_BK_WAIT_MAX_Z,
  FERRY_BK_WAIT_MIN_Z,
  FERRY_CAPACITY,
  FERRY_DECK_LENGTH,
  FERRY_DECK_WIDTH,
  FERRY_DECK_Y,
  FERRY_EXIT_BK_Z,
  FERRY_EXIT_NHABE_Z,
  FERRY_NHABE_BOOTH_Z,
  FERRY_NHABE_WAIT_MAX_Z,
  FERRY_NHABE_WAIT_MIN_Z,
  FERRY_Z_BINHKHANH,
  FERRY_Z_NHABE,
  FerryTerminalRefs,
  LANE_BIKE_X,
  LANE_CAR_X,
  MEMORIAL_POS,
  MONKEY_ISLAND_POS,
  Q7_END_Z,
  Q7_START_Z,
  RIVER_SR_NORTH_Z,
  RIVER_SR_SOUTH_Z,
} from './expansion';
import {
  CharacterRig,
  createCharacterModel,
  createPickupMesh,
  createPoliceChopper,
  createRoadblockBarricade,
  createVehicleModel,
  PoliceChopperRig,
  RoadblockRig,
  VehicleRig,
} from './models';
import { GameSettings, loadSettings, saveSettings } from './settings';
import {
  createProceduralTextures,
  createSkyGradientTexture,
  createSunGlowTexture,
  ProceduralTexturePack,
} from './textures';
import {
  ActiveMissionState,
  BarDrinkItem,
  CameraMode,
  CharacterId,
  CHARACTERS,
  GamePhase,
  GameSaveData,
  hasCarDoors,
  HudSnapshot,
  HudToast,
  isTwoWheelerType,
  isWatercraftType,
  LockedTargetHud,
  MinimapEntity,
  MinimapFrame,
  MissionBeaconInfo,
  MissionType,
  NearbyStoreHud,
  NguyenHueEventKind,
  PED_PERSONALITY_LABELS,
  PED_TRAIT_LABELS,
  PedPersonality,
  PedTrait,
  PhoneMessage,
  RADIO_STATIONS,
  RadioStationId,
  SAIGON_LANDMARKS,
  SavedStats,
  SaveSummary,
  StoreRobberyHud,
  TestDriveHud,
  TimeOfDay,
  TouchInputState,
  VEHICLE_SPECS,
  VehicleType,
  VehicleUpgrades,
  VenueCinematicState,
  ViceTokEvent,
  WANTED_TIERS,
  WeaponId,
  WEAPONS,
  WeatherMode,
} from './types';

interface VehicleEntity {
  id: number;
  type: VehicleType;
  rig: VehicleRig;
  x: number;
  y: number;
  z: number;
  vy: number;
  heading: number;
  speed: number;
  lateralVel: number;
  steerAngle: number;
  health: number;
  maxHealth: number;
  isPolice: boolean;
  aiLaneAxis: 'x' | 'z';
  aiDir: 1 | -1;
  aiSpeed: number;
  aiTurnCooldown: number;
  lightPhase: number;
  onGround: boolean;
  airTime: number;
  destroyed: boolean;
  nearMissCooldown: number;
  isCashTruck?: boolean;
  isParked?: boolean;
  isSwat?: boolean;
  deployCooldown?: number;
  officersDeployed?: number;
  driverRig?: CharacterRig;
  driverAlive?: boolean;
  driverHp?: number;
  driverRole?: 'civilian' | 'cop' | 'swat' | 'guard';
  driverDeadSwerve?: number;
  aiNextIx: number;
  aiNextIz: number;
  aiPrevIx: number;
  aiPrevIz: number;
  aiStuckTimer?: number;
  seaWaypoints?: Array<[number, number]>;
  seaWpIdx?: number;
  leftDoorAngle?: number;
  leftDoorTarget?: number;
  rightDoorAngle?: number;
  rightDoorTarget?: number;
  aiHijackHold?: boolean;
  civState?: 'driving' | 'pulling_over' | 'parked_wait';
  civStopTimer?: number;
  policeRole?: 'intercept' | 'flank_l' | 'flank_r' | 'pit' | 'bike';
  isPoliceBike?: boolean;
  eventGroup?: 'touring' | 'racer' | 'priority' | 'funeral' | 'bar_parked' | 'showroom_display';
  priorityKind?: 'fire' | 'military' | 'ambulance' | 'rescue' | 'hearse';
  hasSiren?: boolean;
  eventLife?: number;
  dirtLevel?: number;
  glassBroken?: boolean;
  driverSlumped?: boolean;
  crackOverlay?: THREE.Mesh;
  ferryLocked?: boolean;
  ferryLocalX?: number;
  ferryLocalZ?: number;
  ferryRole?: 'queued_bike' | 'queued_car' | 'on_ferry' | 'exiting';
  ferryDock?: 'nhabe' | 'binhkhanh';
  ferryExitTargetZ?: number;
  highwayRoute?: { minZ: number; maxZ: number; laneX: number; dir: 1 | -1; cruiseSpeed: number };
  playerOwned?: boolean;
}

interface EjectedDriverEntity {
  rig: CharacterRig;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  heading: number;
  pitch: number;
  roll: number;
  bounced: boolean;
  timer: number;
  phase: 'air' | 'stunned' | 'standup' | 'flee';
  role: 'civilian' | 'cop' | 'swat' | 'guard';
  inWater: boolean;
}

interface VehicleAnimState {
  mode: 'enter' | 'exit';
  vehicle: VehicleEntity;
  phase:
    | 'approaching'
    | 'opening_door'
    | 'pulling_driver'
    | 'entering'
    | 'closing_door'
    | 'exiting_open'
    | 'exiting_step'
    | 'exiting_close';
  timer: number;
  duration: number;
  startX: number;
  startY: number;
  startZ: number;
  doorSide: -1 | 1;
  isCarjack: boolean;
  ejectedTriggered: boolean;
  draggedDriverRig?: CharacterRig;
  draggedDriverRole?: 'civilian' | 'cop' | 'swat' | 'guard';
  draggedDriverStart?: [number, number, number];
  partnerStepStart?: [number, number, number];
  partnerStepEnd?: [number, number];
  doorSlamPlayed?: boolean;
  hasDoors: boolean;
  isBike: boolean;
  isBoat: boolean;
  wasAliveDriver: boolean;
  exitPos: [number, number];
}

interface PedEntity {
  id: number;
  rig: CharacterRig;
  x: number;
  z: number;
  baseY?: number;
  heading: number;
  speed: number;
  isEnemy: boolean;
  isCop?: boolean;
  isSwat?: boolean;
  personality: PedPersonality;
  trait?: PedTrait;
  hp: number;
  alive: boolean;
  respawnTimer: number;
  walkPhase: number;
  shootCooldown: number;
  patrolTargetX: number;
  patrolTargetZ: number;
  panicTimer?: number;
  stateTimer?: number;
  crossIntersectionIdx?: number;
  crossAxis?: 'x' | 'z';
  crossSide?: -1 | 1;
  crossDir?: -1 | 1;
  crossState?: 'waiting' | 'crossing';
  gymExercise?: 'curl' | 'press' | 'jacks';
  jogPoints?: Array<{ x: number; z: number }>;
  jogIdx?: number;
  thiefState?: 'prowl' | 'flee';
  thiefCooldown?: number;
  selfieFlashTimer?: number;
  muzzleTimer?: number;
}

interface PickupEntity {
  kind: 'cash' | 'health' | 'armor';
  x: number;
  z: number;
  value: number;
  mesh: THREE.Group;
  alive: boolean;
  respawnTimer: number;
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scaleRate: number;
}

interface SkidMark {
  mesh: THREE.Mesh;
  life: number;
}

interface Shockwave {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface Tracer {
  line: THREE.Line;
  life: number;
}

const STORAGE_KEY = 'vice_coast_vi_stats_v1';
const GAME_SAVE_KEY = 'saigon_vi_full_save_v1';
const GARAGE_COLORS = [0xff3b5c, 0x19c2b8, 0xf5b324, 0x9b5de5, 0x00e5ff, 0x22c55e, 0xf4f4f8];

const _vec3 = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _camTargetPos = new THREE.Vector3();
const _lookAtPos = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _muzzlePos = new THREE.Vector3();
const _chopperBodyWorld = new THREE.Vector3();
const _chopperNoseWorld = new THREE.Vector3();
const _chopperBoomWorld = new THREE.Vector3();
const _chopperRearBoomWorld = new THREE.Vector3();
const _chopperTailWorld = new THREE.Vector3();
const _gunnerHeadWorld = new THREE.Vector3();
const _gunnerBodyWorld = new THREE.Vector3();
const _gunnerMuzzleWorld = new THREE.Vector3();
const _driverHeadWorld = new THREE.Vector3();
const _driverBodyWorld = new THREE.Vector3();

function loadStats(): SavedStats {
  const defaultUpgrades: VehicleUpgrades = { engineLevel: 0, nitroLevel: 0, armorLevel: 0 };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        bestCash: 1500,
        missionsCompleted: 0,
        totalStunts: 0,
        totalTakedowns: 0,
        followers: 1200,
        robberiesCompleted: 0,
        upgrades: defaultUpgrades,
        discoveredLandmarks: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<SavedStats>;
    return {
      bestCash: Number(parsed.bestCash ?? 1500),
      missionsCompleted: Number(parsed.missionsCompleted ?? 0),
      totalStunts: Number(parsed.totalStunts ?? 0),
      totalTakedowns: Number(parsed.totalTakedowns ?? 0),
      followers: Number(parsed.followers ?? 1200),
      robberiesCompleted: Number(parsed.robberiesCompleted ?? 0),
      upgrades: {
        engineLevel: Math.min(3, Math.max(0, Number(parsed.upgrades?.engineLevel ?? 0))),
        nitroLevel: Math.min(3, Math.max(0, Number(parsed.upgrades?.nitroLevel ?? 0))),
        armorLevel: Math.min(3, Math.max(0, Number(parsed.upgrades?.armorLevel ?? 0))),
      },
      discoveredLandmarks: Array.isArray(parsed.discoveredLandmarks)
        ? parsed.discoveredLandmarks.filter((id): id is string => typeof id === 'string')
        : [],
    };
  } catch {
    return {
      bestCash: 1500,
      missionsCompleted: 0,
      totalStunts: 0,
      totalTakedowns: 0,
      followers: 1200,
      robberiesCompleted: 0,
      upgrades: defaultUpgrades,
      discoveredLandmarks: [],
    };
  }
}

function saveStats(stats: SavedStats): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage errors
  }
}

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export class ViceGameEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTexturePack;
  private city: BuiltCity;
  private audio: ViceAudioEngine;
  private isSoftwareGl: boolean;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fillLight: THREE.DirectionalLight;
  private skyMesh: THREE.Mesh;
  private sunDisc: THREE.Mesh;
  private sunHalo: THREE.Sprite;
  private rainLines: THREE.LineSegments;
  private rainPositions: Float32Array;
  private rainSeeds: Float32Array;
  private dustMotes: THREE.Points;
  private dustPositions: Float32Array;
  private pmremGenerator: THREE.PMREMGenerator;
  private currentEnvRT: THREE.WebGLRenderTarget | null = null;

  // Game State
  private phase: GamePhase = 'title';
  private timeOfDay: TimeOfDay = 'day';
  private weather: WeatherMode = 'clear';
  private wetness = 0;
  private slipstreaming = false;
  private prevThrottle = 0;
  private backfireCooldown = 0;
  private camRoll = 0;
  private character: CharacterId = 'lucia';
  private cameraMode: CameraMode = 'chase';
  private playerRig: CharacterRig;
  private partnerRig: CharacterRig;
  private partnerX = 149.8;
  private partnerZ = 43.2;
  private partnerHeading = 0;
  private partnerWalkPhase = 0;
  private partnerShootCooldown = 0;
  private playerX = 148;
  private playerY = 0;
  private playerZ = 42;
  private playerVy = 0;
  private playerHeading = 0;
  private playerOnGround = true;
  private playerWalkPhase = 0;
  private playerVehicle: VehicleEntity | null = null;
  private vehicleAnim: VehicleAnimState | null = null;
  private ejectedDrivers: EjectedDriverEntity[] = [];
  private lastSummonType: VehicleType = 'supercar';
  private cameraYaw = 0;
  private cameraPitch = 0.16;
  private targetCameraYaw = 0;
  private targetCameraPitch = 0.16;
  private lastMouseMoveTime = -999;
  private camPivotX = 0;
  private camPivotY = 1.6;
  private camPivotZ = 42;
  private camPivotInit = false;
  private camShoulderOffset = 0;
  private camDist = 6.4;
  private recoilKickArm = 0;
  private reticleBloom = 0;
  private headshotTimer = 0;
  private prevShadowSnapX = Number.NaN;
  private prevShadowSnapZ = Number.NaN;
  private shadowMoved = true;
  private cameraShake = 0;
  private titleOrbitAngle = 0.55;

  private health = 100;
  private armor = 65;
  private stamina = 100;
  private focus = 100;
  private focusActive = false;
  private weaponWheelOpen = false;
  private activeRobbery: { store: StoreSpot; elapsed: number; duration: number } | null = null;
  private viceTok: ViceTokEvent | null = null;
  private viceTokTimer = 0;
  private viceTokSeq = 1;
  private cashTruckRespawnTimer = 0;
  private cash = 1500;
  private nitro = 100;
  private wantedStars = 0;
  private wantedScore = 0;
  private wantedEscapeTimer = 0;
  private wantedCooling = false;
  private bustedProgress = 0;
  private chopper: PoliceChopperRig | null = null;
  private chopperAngle = 0;
  private chopperHp = 260;
  private readonly chopperMaxHp = 260;
  private chopperCrashing = false;
  private chopperCrashTimer = 0;
  private chopperRespawnTimer = 0;
  private chopperHitFlashTimer = 0;
  private leftGunnerAlive = true;
  private leftGunnerHp = 65;
  private leftGunnerCooldown = 1.6;
  private leftGunnerBurstLeft = 0;
  private leftGunnerMuzzleTimer = 0;
  private rightGunnerAlive = true;
  private rightGunnerHp = 55;
  private rightGunnerCooldown = 3.2;
  private rightGunnerAimTimer = 0;
  private rightGunnerMuzzleTimer = 0;
  private fallingGunners: Array<{
    group: THREE.Group;
    vx: number;
    vy: number;
    vz: number;
    rx: number;
    rz: number;
    life: number;
  }> = [];
  private weapon: WeaponId = 'pistol';
  private ammo = 999;
  private magAmmo: Record<WeaponId, number> = {
    unarmed: 0,
    pistol: WEAPONS.pistol.magSize,
    smg: WEAPONS.smg.magSize,
    rifle: WEAPONS.rifle.magSize,
  };
  private reloadTimer = 0;
  private fireCooldown = 0;
  private muzzleTimer = 0;
  private hitmarkerTimer = 0;
  private killConfirmTimer = 0;
  private recoilReturnPitch = 0;
  private recoilReturnYaw = 0;
  private crosshairTarget: 'none' | 'enemy' | 'vehicle' | 'chopper' | 'object' = 'none';
  private punchTimer = 0;
  private punchSide: 1 | -1 = 1;
  private lockedTarget: { kind: 'ped' | 'barrel'; ref: PedEntity | BarrelEntity } | null = null;
  private isAiming = false;
  private isCrouching = false;
  private isSwimming = false;
  private swimPhase = 0;
  private swimEntryTimer = 0;
  private swimSpeedCur = 0;
  private waterFlooded = false;
  private floodedToastShown = false;
  private splashCooldown = 0;
  private sprintToggled = false;
  private rollTimer = 0;
  private rollDuration = 0.56;
  private rollCooldown = 0;
  private rollDirX = 0;
  private rollDirZ = 0;
  private headlightsOn = true;
  private mouseLockDesired = false;
  private lastKnownPlayerX = 0;
  private lastKnownPlayerZ = 0;
  private lastSeenTimer = 0;
  private lastSeenVehicleId: number | null = null;
  private policeBoatCheckTimer = 0;
  private prevPlayerWasInVehicle = false;
  private copListScratch: VehicleEntity[] = [];
  private shockwavePool: THREE.Mesh[] = [];
  private debrisPool: THREE.Mesh[] = [];
  private settings: GameSettings = loadSettings();
  private radioStation: RadioStationId = this.settings.defaultRadio;
  private savedStats: SavedStats = loadStats();
  private garageOpen = false;
  private washOpen = false;
  private showroomOpen = false;
  private barOpen = false;
  private barDancing = false;
  private barDrunkLevel = 0;
  private washTimer = 0;
  private washVehicle: VehicleEntity | null = null;
  private phoneOpen = false;
  private phoneMessages: PhoneMessage[] = [];
  private nextPhoneMsgId = 1;
  private cameraModeActive = false;
  private flashlightOn = false;
  private flashlightLight!: THREE.SpotLight;
  private flashlightTarget!: THREE.Object3D;
  private gameDay = 1; // 1 = Thứ 2
  private gameMinute = 540; // 09:00 AM start (1 game minute = 1 real second -> 24 min = 1 day)
  private lastAutoTimeBucket: TimeOfDay = 'day';
  private activeCinematic: {
    kind: 'wash' | 'tune';
    tunePart?: 'engine' | 'nitro' | 'armor' | 'paint';
    vehicle: VehicleEntity;
    elapsed: number;
    duration: number;
    returnX: number;
    returnZ: number;
    returnHeading: number;
    propGroup?: THREE.Group;
  } | null = null;
  private testDriveState: {
    vehicle: VehicleEntity;
    timeLeft: number;
    total: number;
    returnX: number;
    returnY: number;
    returnZ: number;
    returnHeading: number;
  } | null = null;
  private washStaffRigs: Array<{ rig: CharacterRig; baseX: number; baseZ: number; baseYaw: number }> = [];
  private mechStaffRigs: Array<{ rig: CharacterRig; baseX: number; baseZ: number; baseYaw: number }> = [];
  private nhEventKind: NguyenHueEventKind = 'none';
  private nhEventPhase: 'announcing' | 'active' = 'active';
  private nhEventTimer = 18;
  private nhEventCooldown = 0;
  private nhEventNpcs: Array<{ rig: CharacterRig; baseX: number; baseZ: number; baseYaw: number; isSinger?: boolean }> = [];
  // --- Binh Khanh Ferry 5-State Machine ---
  private ferryPhase: 'unloading' | 'boarding' | 'closing' | 'crossing' = 'boarding';
  private ferryDock: 'nhabe' | 'binhkhanh' = 'nhabe';
  private ferryTargetDock: 'nhabe' | 'binhkhanh' = 'binhkhanh';
  private ferryTimer = 15;
  private ferryCrossingElapsed = 0;
  private ferryCrossingDuration = 20;
  private ferryWaitCycleTimer = 30;
  private ferryNpcSpawnTimer = 0;
  private ferryPrevZ = FERRY_Z_NHABE;
  private ferryPlayerLocked = false;
  private ferryChugTimer = 0;
  private ferrySmokeTimer = 0;
  private ferryRampClankCooldown = 0;
  private ferryWasOnRamp = false;
  private grillSmokeTimer = 0;
  private ownedVehicles: VehicleType[] = ['scooter'];
  private saveSummary: SaveSummary | null = null;
  private hasSave = false;
  private autoSaveTimer = 0;
  private eventSpawnTimer = 18;
  private activeEventLabel: string | null = null;
  private activeEventTimer = 0;
  private barEventTimer = 24;
  private upgrades: VehicleUpgrades = {
    engineLevel: this.savedStats.upgrades?.engineLevel ?? 0,
    nitroLevel: this.savedStats.upgrades?.nitroLevel ?? 0,
    armorLevel: this.savedStats.upgrades?.armorLevel ?? 0,
  };
  private discoveredLandmarks: Set<string> = new Set(this.savedStats.discoveredLandmarks ?? []);
  private roadblocks: Array<{
    rig: RoadblockRig;
    x: number;
    z: number;
    rotY: number;
    intact: boolean;
    phase: number;
  }> = [];
  private npcInteractCooldown = 0;
  private nearbyNpcPrompt: HudSnapshot['nearbyNpcPrompt'] = null;
  private landmarkCheckTimer = 0;
  private garageColorIdx = 0;

  // Combo System
  private comboPoints = 0;
  private comboMultiplier = 1;
  private comboTimer = 0;
  private driftScoreAccum = 0;

  // Entities
  private vehicles: VehicleEntity[] = [];
  private nextVehicleId = 1;
  private peds: PedEntity[] = [];
  private nextPedId = 1;
  private pickups: PickupEntity[] = [];
  private particles: Particle[] = [];
  private skidMarks: SkidMark[] = [];
  private shockwaves: Shockwave[] = [];
  private tracers: Tracer[] = [];
  private sharedParticleGeo = new THREE.SphereGeometry(0.42, 6, 6);
  private sharedSparkGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
  private sharedSkidMat = new THREE.MeshBasicMaterial({
    color: 0x101014,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  private particlePool: THREE.Mesh[] = [];
  private tracerPool: THREE.Line[] = [];
  private fpsAccum = 0;
  private fpsFrames = 0;
  private autoRenderScale = 1.0;
  private autoDisableBloom = false;
  private frameCounter = 0;
  private lowFpsStreak = 0;
  private highFpsStreak = 0;
  private sharedSkidGeo = new THREE.PlaneGeometry(0.44, 1.15);
  private sharedRingGeo = new THREE.RingGeometry(0.6, 1.4, 28);
  private sharedScorchGeo = new THREE.CircleGeometry(3.4, 20);
  private sharedScorchMat = new THREE.MeshBasicMaterial({
    color: 0x0e0b0d,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  private sharedDebrisGeo = new THREE.BoxGeometry(0.44, 0.16, 0.34);
  private sharedDebrisMat = new THREE.MeshStandardMaterial({
    color: 0x262932,
    roughness: 0.55,
    metalness: 0.72,
  });
  private scorchMarks: Array<{ mesh: THREE.Mesh; life: number }> = [];
  private debrisList: Array<{
    mesh: THREE.Mesh;
    vx: number;
    vy: number;
    vz: number;
    rx: number;
    ry: number;
    rz: number;
    life: number;
  }> = [];
  private pendingExplosions: Array<{ x: number; z: number; delay: number }> = [];
  private flashLight!: THREE.PointLight;
  private flashLightTimer = 0;
  private worldPosCache = new WeakMap<THREE.Object3D, [number, number]>();
  private hitstopTimer = 0;
  private damageFlash = 0;
  private explosionFovKick = 0;
  private lightningCooldown = 6.5;
  private lightningFlash = 0;
  private thunderDelay = -1;
  private rainSplashTimer = 0;

  // Mission State
  private activeMission: {
    type: MissionType;
    title: string;
    objective: string;
    timeLeft: number;
    stage: number;
    progress: number;
    total: number;
    reward: number;
    targetX: number;
    targetZ: number;
  } | null = null;
  private missionMarkerMesh: THREE.Group;

  // Input State
  private keys = new Set<string>();
  private pointerDown = false;
  private rightMouseDrag = false;
  private pointerLocked = false;
  private lastHoverPointerValid = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private touchInput: TouchInputState = {
    moveX: 0,
    moveY: 0,
    sprint: false,
    brake: false,
    action: false,
    fire: false,
    nitro: false,
  };

  // Loop & Toast
  private frameId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private hudTimer = 0;
  private toast: HudToast | null = null;
  private toastTimer = 0;
  private toastSeq = 1;
  private disposed = false;

  // DOM Handlers
  private handleKeyDown: (e: KeyboardEvent) => void;
  private handleKeyUp: (e: KeyboardEvent) => void;
  private handleResize: () => void;
  private handlePointerDown: (e: PointerEvent) => void;
  private handleMouseDown: (e: MouseEvent) => void;
  private handleMouseUp: (e: MouseEvent) => void;
  private handlePointerMove: (e: PointerEvent) => void;
  private handlePointerUp: (e: PointerEvent) => void;
  private handlePointerLeave: () => void;
  private handlePointerLockChange: () => void;
  private handleContextMenu: (e: MouseEvent) => void;
  private handleWheel: (e: WheelEvent) => void;
  private handleBlur: () => void;
  private handleContextLost: (e: Event) => void;

  constructor(container: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.audio = new ViceAudioEngine();
    this.sharedSkidGeo.rotateX(-Math.PI / 2);
    this.sharedRingGeo.rotateX(-Math.PI / 2);

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = Math.max(1, container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    const initialDpr = this.isSoftwareGl
      ? 1
      : Math.max(0.5, Math.min(window.devicePixelRatio, 1.35) * this.settings.renderScale);
    this.renderer.setPixelRatio(initialDpr);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.settings.shadowsEnabled;
    this.renderer.shadowMap.type = this.isSoftwareGl
      ? THREE.PCFShadowMap
      : THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.setSize(width, height);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.5, 900);

    // GPU-only selective UnrealBloom post-processing (crisp neon/sun gleams without washing out mattes)
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.floor(width / 3), Math.floor(height / 3)),
        0.26,
        0.4,
        1.18
      );
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    }

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.pmremGenerator.compileEquirectangularShader();

    this.hemiLight = new THREE.HemisphereLight(0xffb49f, 0x31244d, 0.52);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffbd72, 2.05);
    this.sunLight.position.set(165, 62, -105);
    this.sunLight.castShadow = !this.isSoftwareGl && this.settings.shadowsEnabled;
    const shadowSize = 1024;
    this.sunLight.shadow.mapSize.width = shadowSize;
    this.sunLight.shadow.mapSize.height = shadowSize;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 340;
    const d = 58;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.00038;
    this.sunLight.shadow.normalBias = 0.026;
    this.sunLight.shadow.radius = 2.6;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.fillLight = new THREE.DirectionalLight(0x56ccf2, 0.44);
    this.fillLight.position.set(-120, 62, 92);
    this.scene.add(this.fillLight);

    this.sharedScorchGeo.rotateX(-Math.PI / 2);
    this.flashLight = new THREE.PointLight(0xff8c2b, 0, 58, 1.4);
    this.flashLight.visible = true;
    this.scene.add(this.flashLight);

    this.skyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(620, 24, 16),
      new THREE.MeshBasicMaterial({
        map: createSkyGradientTexture('sunset'),
        side: THREE.BackSide,
        fog: false,
      })
    );
    this.scene.add(this.skyMesh);

    this.sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(36, 32),
      new THREE.MeshBasicMaterial({ color: 0xffe4a8, fog: false })
    );
    this.sunDisc.position.set(420, 58, -160);
    this.sunDisc.lookAt(0, 20, 0);
    this.scene.add(this.sunDisc);

    // Zero-cost volumetric atmospheric Sun/Moon glow halo billboard
    this.sunHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createSunGlowTexture(),
        color: 0xffd28c,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    this.sunHalo.position.copy(this.sunDisc.position);
    this.sunHalo.scale.set(260, 260, 1);
    this.scene.add(this.sunHalo);

    // Single-draw-call GPU Tropical Rain Curtain (320 slanted streaks following camera)
    const rainCount = 320;
    this.rainPositions = new Float32Array(rainCount * 6);
    this.rainSeeds = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      this.rainSeeds[i * 3] = (Math.random() - 0.5) * 68;
      this.rainSeeds[i * 3 + 1] = Math.random() * 28;
      this.rainSeeds[i * 3 + 2] = (Math.random() - 0.5) * 68;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    this.rainLines = new THREE.LineSegments(
      rainGeo,
      new THREE.LineBasicMaterial({
        color: 0xc8e4ff,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      })
    );
    this.rainLines.visible = false;
    this.rainLines.frustumCulled = false;
    this.scene.add(this.rainLines);

    // Single-draw-call floating golden-hour atmospheric motes near camera
    const moteCount = 90;
    this.dustPositions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      this.dustPositions[i * 3] = (Math.random() - 0.5) * 56;
      this.dustPositions[i * 3 + 1] = 1.0 + Math.random() * 14;
      this.dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 56;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(this.dustPositions, 3));
    this.dustMotes = new THREE.Points(
      moteGeo,
      new THREE.PointsMaterial({
        color: 0xffe4b8,
        size: 0.24,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.dustMotes.frustumCulled = false;
    this.scene.add(this.dustMotes);

    this.textures = createProceduralTextures(this.renderer);
    this.city = buildViceCity(this.textures);
    this.scene.add(this.city.group);

    this.missionMarkerMesh = new THREE.Group();
    const mBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.6, 2.1, 32, 18, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xf7c948,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    mBeam.position.y = 16;
    const mRingGeo = new THREE.RingGeometry(2.6, 3.6, 28);
    mRingGeo.rotateX(-Math.PI / 2);
    const mRing = new THREE.Mesh(
      mRingGeo,
      new THREE.MeshBasicMaterial({ color: 0xf7c948, side: THREE.DoubleSide })
    );
    mRing.position.y = 0.14;
    this.missionMarkerMesh.add(mBeam, mRing);
    this.missionMarkerMesh.visible = false;
    this.scene.add(this.missionMarkerMesh);

    this.chopper = createPoliceChopper();
    this.chopper.group.visible = false;
    this.scene.add(this.chopper.group);
    this.scene.add(this.chopper.sniperLaser);

    const charInfo = CHARACTERS[this.character];
    this.playerRig = createCharacterModel(
      charInfo.shirtColor,
      charInfo.pantsColor,
      charInfo.skinColor,
      this.textures.contactShadow,
      { isPlayer: true, hairColor: charInfo.hairColor, style: this.character }
    );
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.scene.add(this.playerRig.group);

    // GTA 6 Duo Partner (Jason accompanies Lucia, and vice versa)
    const partnerStyle = this.character === 'lucia' ? 'jason' : 'lucia';
    const partnerInfo = CHARACTERS[partnerStyle];
    this.partnerRig = createCharacterModel(
      partnerInfo.shirtColor,
      partnerInfo.pantsColor,
      partnerInfo.skinColor,
      this.textures.contactShadow,
      { isPlayer: true, hairColor: partnerInfo.hairColor, style: partnerStyle }
    );
    this.partnerRig.group.position.set(this.partnerX, 0, this.partnerZ);
    this.scene.add(this.partnerRig.group);

    // Real 3D Flashlight SpotLight controlled via Smartphone (Key M)
    this.flashlightLight = new THREE.SpotLight(0xfff4d6, 0, 42, Math.PI / 5.2, 0.45, 1.3);
    this.flashlightLight.visible = true;
    this.flashlightTarget = new THREE.Object3D();
    this.scene.add(this.flashlightLight);
    this.scene.add(this.flashlightTarget);
    this.flashlightLight.target = this.flashlightTarget;

    this.audio.setVolumes(this.settings.masterVolume, this.settings.sfxVolume, this.settings.radioVolume);
    this.audio.setMuted(this.settings.muted);
    this.audio.setRadioStation(this.settings.defaultRadio);
    this.applyTimeOfDay('day');
    this.populateWorld();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.handleKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab', 'AltLeft', 'AltRight'].includes(e.code)) {
        e.preventDefault();
      }
      this.audio.unlock();
      this.keys.add(e.code);

      if (this.phase === 'playing') {
        // Strict ESC Priority Stack: Cinematic → Test Drive → Phone Camera → Phone → Modals → Weapon Wheel → Pause
        if (this.activeCinematic) {
          if (e.code === 'Escape' || e.code === 'KeyP') {
            this.skipCinematic();
          }
          return;
        }
        if (this.garageOpen || this.washOpen || this.showroomOpen || this.barOpen) {
          if (e.code === 'Escape' || e.code === 'KeyP') {
            if (this.garageOpen) this.closeGarage();
            if (this.washOpen) this.closeWashModal();
            if (this.showroomOpen) this.closeShowroom();
            if (this.barOpen) this.closeBar();
          }
          return;
        }
        if (e.code === 'KeyM' && !e.repeat) {
          this.togglePhone();
          return;
        }
        if (e.code === 'KeyP' || e.code === 'Escape') {
          if (this.testDriveState) {
            this.endTestDrive(true);
            return;
          }
          if (this.cameraModeActive) {
            this.exitPhoneCamera();
            return;
          }
          if (this.phoneOpen) {
            this.closePhone();
            return;
          }
          if (this.weaponWheelOpen) {
            this.weaponWheelOpen = false;
            this.emitHud();
            return;
          }
          this.togglePause();
          return;
        }
        const kb = this.settings.keybinds;
        if (!e.repeat) {
          if (e.code === kb.sprint && this.settings.sprintMode === 'toggle' && !this.playerVehicle) {
            this.sprintToggled = !this.sprintToggled;
          }
          if (e.code === kb.enterVehicle && !this.testDriveState) this.toggleVehicle();
          if (e.code === kb.camera) this.cycleCameraMode();
          if (e.code === kb.callCar) {
            if (!this.playerVehicle && this.nearbyNpcPrompt) {
              this.interactWithNpc('intimidate');
            } else {
              this.summonVehicle();
            }
          }
          if (e.code === kb.switchChar || e.code === 'AltLeft') this.switchCharacter();
          if (e.code === kb.focus) this.toggleFocus();
          if (e.code === kb.weaponUnarmed || e.code === 'Backquote') this.setWeapon('unarmed');
          if (e.code === kb.weapon1) this.setWeapon('pistol');
          if (e.code === kb.weapon2) this.setWeapon('smg');
          if (e.code === kb.weapon3) this.setWeapon('rifle');
          if (e.code === 'KeyB') {
            this.weaponWheelOpen = true;
            this.lastHoverPointerValid = false;
            this.emitHud();
          }
          if (e.code === 'KeyZ') this.togglePointerLock();
          if (e.code === 'KeyK') this.toggleMute();
          if (e.code === 'KeyL') this.toggleWeather();

          if (this.playerVehicle) {
            // Vehicle context controls (GTA 6 standard)
            if (e.code === kb.radio) this.cycleRadio();
            if (e.code === kb.horn) {
              if (this.isPlayerOnFerry() && this.ferryPhase === 'boarding') {
                this.triggerFerryEarlyDepart();
              } else {
                this.audio.playHorn();
              }
            }
            if (e.code === 'Space' && this.isPlayerOnFerry()) {
              if (this.ferryPhase === 'boarding') this.triggerFerryEarlyDepart();
              else if (this.ferryPhase === 'crossing') this.skipFerryCrossing();
            }
            if (e.code === kb.headlights) this.toggleHeadlights();
            if (e.code === kb.interact) {
              if (this.tryBuyFerryTicket()) return;
              if (this.isNearWashBay()) this.openWashModal();
              else if (this.isNearGarage()) this.useGarage();
            }
          } else {
            // On-foot context controls (GTA 6 standard)
            if (e.code === kb.headlights && this.nearbyNpcPrompt) {
              this.interactWithNpc('greet');
            }
            if (e.code === kb.horn && this.isPlayerOnFerry() && this.ferryPhase === 'boarding') {
              this.triggerFerryEarlyDepart();
            }
            if (e.code === 'Space' && this.isPlayerOnFerry()) {
              if (this.ferryPhase === 'boarding') {
                this.triggerFerryEarlyDepart();
                return;
              }
              if (this.ferryPhase === 'crossing') {
                this.skipFerryCrossing();
                return;
              }
            }
            if (e.code === kb.crouch) {
              this.isCrouching = !this.isCrouching;
              if (this.isCrouching) this.sprintToggled = false;
              this.emitHud();
            }
            if (e.code === kb.roll || (e.code === 'Space' && this.isAiming)) {
              this.startTacticalRoll();
            }
            if (e.code === kb.reload) this.startReload();
            if (e.code === kb.interact) this.handleInteract();
          }
        }
      } else if (this.phase === 'paused' && (e.code === 'KeyP' || e.code === 'Escape')) {
        this.togglePause();
      }
    };
    this.handleKeyUp = (e) => {
      this.keys.delete(e.code);
      if (e.code === 'KeyB' && this.weaponWheelOpen) {
        this.weaponWheelOpen = false;
        this.emitHud();
      }
    };
    this.handleResize = () => {
      if (this.disposed) return;
      const w = this.container.clientWidth || window.innerWidth;
      const h = Math.max(1, this.container.clientHeight || window.innerHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.composer?.setSize(w, h);
      this.bloomPass?.resolution.set(Math.floor(w / 2), Math.floor(h / 2));
    };
    this.handlePointerDown = (e) => {
      this.audio.unlock();
      if (this.phase !== 'playing') return;
      if (e.pointerType === 'touch') {
        if (e.button === 0) this.pointerDown = true;
      }
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.lastHoverPointerValid = true;
    };
    this.handleMouseDown = (e) => {
      this.audio.unlock();
      if (this.phase !== 'playing') return;
      if (e.button === 2) {
        this.rightMouseDrag = true;
        if (!this.playerVehicle && !this.isAiming) {
          this.isAiming = true;
          this.acquireLockTarget();
          this.emitHud();
        }
      } else if (e.button === 0) {
        this.pointerDown = true;
        // Strict Z-only pointer lock: left-clicking NEVER re-locks the mouse automatically!
      }
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.lastHoverPointerValid = true;
    };
    this.handleMouseUp = (e) => {
      if (e.button === 0) this.pointerDown = false;
      if (e.button === 2) {
        this.rightMouseDrag = false;
        if (this.isAiming || this.lockedTarget) {
          this.isAiming = false;
          this.lockedTarget = null;
          this.emitHud();
        }
      }
    };
    this.handlePointerMove = (e) => {
      if (this.phase !== 'playing') {
        this.lastHoverPointerValid = false;
        return;
      }
      // Sync multi-button mouse bitmask so Left-Click fires reliably even while holding Right-Click ADS!
      if (e.pointerType === 'mouse') {
        const leftHeld = (e.buttons & 1) !== 0;
        const rightHeld = (e.buttons & 2) !== 0;
        if (leftHeld !== this.pointerDown) this.pointerDown = leftHeld;
        if (rightHeld !== this.rightMouseDrag) {
          this.rightMouseDrag = rightHeld;
          if (!this.playerVehicle && rightHeld !== this.isAiming) {
            this.isAiming = rightHeld;
            if (rightHeld) this.acquireLockTarget();
            else this.lockedTarget = null;
            this.emitHud();
          }
        }
      }

      const sens = this.settings.mouseSensitivity;
      const invY = this.settings.invertY ? -1 : 1;
      let dx = 0;
      let dy = 0;
      let applyLook = false;

      if (this.pointerLocked) {
        dx = THREE.MathUtils.clamp(e.movementX || 0, -160, 160);
        dy = THREE.MathUtils.clamp(e.movementY || 0, -160, 160);
        applyLook = true;
      } else if (this.rightMouseDrag || (e.buttons & 2) !== 0) {
        if (this.lastHoverPointerValid) {
          dx = THREE.MathUtils.clamp(e.clientX - this.lastPointerX, -160, 160);
          dy = THREE.MathUtils.clamp(e.clientY - this.lastPointerY, -160, 160);
          applyLook = true;
        }
        this.lastHoverPointerValid = true;
      }

      if (applyLook && (dx !== 0 || dy !== 0)) {
        const adsSens = !this.playerVehicle && this.isAiming ? 0.68 : 1.0;
        const yawScale = (this.pointerLocked ? 0.0034 : 0.0052) * adsSens;
        const pitchScale = (this.pointerLocked ? 0.0028 : 0.0042) * adsSens;
        const minPitch = this.playerVehicle ? -0.58 : -1.15; // Negative = look UP nearly straight overhead!
        const maxPitch = this.playerVehicle ? 1.02 : 1.12;  // Positive = look DOWN at street!
        this.targetCameraYaw -= dx * yawScale * sens;
        this.targetCameraPitch = THREE.MathUtils.clamp(
          this.targetCameraPitch + dy * pitchScale * sens * invY,
          minPitch,
          maxPitch
        );
        this.lastMouseMoveTime = this.elapsed;
        // Player moving mouse cancels pending recoil recovery for 100% manual PC aim feel
        this.recoilReturnPitch = 0;
        this.recoilReturnYaw = 0;
      }
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    };
    this.handlePointerUp = (e) => {
      if (e.pointerType === 'touch' && e.button === 0) this.pointerDown = false;
    };
    this.handlePointerLeave = () => {
      this.lastHoverPointerValid = false;
    };
    this.handlePointerLockChange = () => {
      const locked = document.pointerLockElement === this.renderer.domElement;
      this.pointerLocked = locked;
      if (!locked) {
        this.mouseLockDesired = false;
      }
      this.lastHoverPointerValid = false;
      this.emitHud();
    };
    this.handleBlur = () => {
      this.pointerDown = false;
      this.rightMouseDrag = false;
      this.lastHoverPointerValid = false;
      this.keys.clear();
      if (this.isAiming || this.lockedTarget) {
        this.isAiming = false;
        this.lockedTarget = null;
        this.emitHud();
      }
    };
    this.handleContextMenu = (e) => e.preventDefault();
    this.handleWheel = (e) => {
      if (this.phase === 'playing') {
        const order: WeaponId[] = ['unarmed', 'pistol', 'smg', 'rifle'];
        const cur = order.indexOf(this.weapon);
        const next = (cur + (e.deltaY > 0 ? 1 : -1) + order.length) % order.length;
        this.setWeapon(order[next]);
      }
    };
    this.handleContextLost = (e) => e.preventDefault();

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('blur', this.handleBlur);
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    canvas.addEventListener('pointerleave', this.handlePointerLeave);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    canvas.addEventListener('contextmenu', this.handleContextMenu);
    canvas.addEventListener('wheel', this.handleWheel, { passive: true });
    canvas.addEventListener('webglcontextlost', this.handleContextLost);

    this.refreshSaveSummary();
    this.lastTime = performance.now();
    this.emitHud();
    this.tick();
  }

  private populateWorld(): void {
    // Parked Hero Supercar (empty to jump straight in) + Curbside Occupied Vehicles (live NPC drivers to carjack immediately!)
    const heroSpots: Array<[VehicleType, number, number, number, number, boolean]> = [
      ['supercar', 143.5, 38, 0, 0xff3b5c, false],
      ['jdm', 143.5, 46.2, 0, 0x1e60e8, true],
      ['taxi', 136.5, 34.0, Math.PI, 0xf4b91a, true],
      ['suv', 132.5, 46, Math.PI, 0x181c26, true],
      ['scooter', 146.2, 29.5, 0.3, 0xf2f4f8, true],
      ['sportbike', 146.5, 33.5, 0.25, 0xdc1e3a, true],
      ['convertible', 136.5, 16, Math.PI, 0x19c2b8, true],
      ['muscle', 74, -4, 0, 0x263869, false],
      ['truck', -66.5, 62, 0, 0xf5b324, false],
    ];
    for (const [t, hx, hz, hh, hc, hasDriver] of heroSpots) {
      const hv = this.spawnVehicle(t, hx, hz, hh, hc, false, false, t === 'taxi');
      hv.isParked = true;
      if (hasDriver) this.assignNpcDriver(hv);
    }

    // Roaming GTA 6 Armored Cash Truck (Gold Securicor Event)
    const cashTruck = this.spawnVehicle('truck', 70 - 3.4, 28, Math.PI, 0xfbbf24, false);
    cashTruck.isCashTruck = true;
    cashTruck.maxHealth = 180;
    cashTruck.health = 180;
    cashTruck.aiSpeed = 11;
    this.assignInitialGridRoute(cashTruck, 3, 2, 0, 1);
    this.assignNpcDriver(cashTruck, { shirt: 0x1e293b, pants: 0x0f172a, isGuard: true });

    // Living Saigon Traffic (Vietnamese Scooters, Superbikes, Taxis, Luxury SUV, JDM, Ambulance 115, Buses)
    const bikeColors = [0xda251d, 0xfacc15, 0x0ea5e9, 0x16a34a, 0xf97316, 0x1e293b, 0xf8fafc];
    const carColors = [0xf8fafc, 0x159c52, 0xf4b91a, 0x3b82f6, 0xe11d48, 0x64748b, 0x20d3c2];
    const trafficSpecs: Array<{
      type: VehicleType;
      ix: number;
      iz: number;
      dx: number;
      dz: number;
      offset: number;
      isTaxi?: boolean;
      color?: number;
    }> = [
      { type: 'scooter', ix: 4, iz: 2, dx: 0, dz: -1, offset: 22, color: 0xf2f4f8 },
      { type: 'sportbike', ix: 4, iz: 1, dx: 0, dz: 1, offset: 26, color: 0xdc1e3a },
      { type: 'bus', ix: 4, iz: 3, dx: 0, dz: -1, offset: 32, color: 0x168a4b },
      { type: 'taxi', ix: 4, iz: 0, dx: -1, dz: 0, offset: 30, isTaxi: true, color: 0xf4b91a },
      { type: 'scooter', ix: 3, iz: 2, dx: 0, dz: -1, offset: 38, color: 0x181c26 },
      { type: 'suv', ix: 3, iz: 1, dx: -1, dz: 0, offset: 28, color: 0x1e293b },
      { type: 'bike', ix: 3, iz: 3, dx: 1, dz: 0, offset: 30 },
      { type: 'taxi', ix: 2, iz: 2, dx: 1, dz: 0, offset: 25, isTaxi: true, color: 0x159c52 },
      { type: 'ambulance', ix: 2, iz: 1, dx: 0, dz: 1, offset: 34, color: 0xf6f8fb },
      { type: 'scooter', ix: 2, iz: 3, dx: 0, dz: -1, offset: 32, color: 0xda251d },
      { type: 'jdm', ix: 1, iz: 2, dx: -1, dz: 0, offset: 30, color: 0x1e60e8 },
      { type: 'sportbike', ix: 1, iz: 1, dx: 0, dz: -1, offset: 26, color: 0x0ea5e9 },
      { type: 'truck', ix: 1, iz: 3, dx: 1, dz: 0, offset: 32 },
      { type: 'scooter', ix: 0, iz: 2, dx: 0, dz: 1, offset: 28, color: 0x64748b },
      { type: 'convertible', ix: 0, iz: 4, dx: 1, dz: 0, offset: 32 },
      { type: 'suv', ix: 3, iz: 4, dx: 1, dz: 0, offset: 30, color: 0x3b4254 },
      { type: 'bike', ix: 2, iz: 0, dx: 1, dz: 0, offset: 24 },
      { type: 'supercar', ix: 3, iz: 2, dx: -1, dz: 0, offset: 42 },
      { type: 'jdm', ix: 2, iz: 2, dx: 0, dz: -1, offset: 22, color: 0xff3b5c },
      { type: 'taxi', ix: 1, iz: 0, dx: 1, dz: 0, offset: 26, isTaxi: true, color: 0xf4b91a },
      { type: 'ambulance', ix: 3, iz: 3, dx: -1, dz: 0, offset: 36, color: 0xf6f8fb },
    ];
    for (let i = 0; i < trafficSpecs.length; i++) {
      const ts = trafficSpecs[i];
      const nix = THREE.MathUtils.clamp(ts.ix + ts.dx, 0, ROAD_COORDS.length - 1);
      const niz = THREE.MathUtils.clamp(ts.iz + ts.dz, 0, ROAD_COORDS.length - 1);
      const rcx = ROAD_COORDS[ts.ix];
      const rcz = ROAD_COORDS[ts.iz];
      const laneOffX = ts.dz < 0 ? 3.4 : ts.dz > 0 ? -3.4 : 0;
      const laneOffZ = ts.dx > 0 ? 3.4 : ts.dx < 0 ? -3.4 : 0;
      const sx = rcx + ts.dx * ts.offset + laneOffX;
      const sz = rcz + ts.dz * ts.offset + laneOffZ;
      const heading = Math.atan2(-ts.dx, -ts.dz);
      const col =
        ts.color ??
        (isTwoWheelerType(ts.type)
          ? bikeColors[i % bikeColors.length]
          : carColors[i % carColors.length]);
      const v = this.spawnVehicle(ts.type, sx, sz, heading, col, false, false, Boolean(ts.isTaxi));
      v.aiSpeed =
        ts.type === 'bus'
          ? 9.5
          : ts.type === 'ambulance'
            ? 14.2
            : ts.type === 'sportbike'
              ? 17.5 + (i % 3) * 1.5
              : ts.type === 'scooter'
                ? 12.2 + (i % 3) * 1.2
                : ts.type === 'jdm' || ts.type === 'supercar'
                  ? 15.8 + (i % 2) * 1.6
                  : 11.8 + (i % 3) * 2.0;
      v.aiPrevIx = ts.ix;
      v.aiPrevIz = ts.iz;
      v.aiNextIx = nix;
      v.aiNextIz = niz;
      v.aiLaneAxis = ts.dx !== 0 ? 'x' : 'z';
      v.aiDir = (ts.dx !== 0 ? ts.dx : ts.dz) as 1 | -1;
      this.assignNpcDriver(v);
    }

    // Vietnamese CSGT Patrol Cruisers (White & Golden-Yellow with red reflective stripe)
    const cop1 = this.spawnVehicle('police', -3.4, -20, Math.PI, 0xf4f6f9, true);
    cop1.aiSpeed = 14.5;
    this.assignInitialGridRoute(cop1, 2, 1, 0, 1);
    this.assignNpcDriver(cop1, { isCop: true });

    const cop2 = this.spawnVehicle('police', 136.6, -90, Math.PI, 0xf4f6f9, true);
    cop2.aiSpeed = 14;
    this.assignInitialGridRoute(cop2, 4, 0, 0, 1);
    this.assignNpcDriver(cop2, { isCop: true });

    // Moored Hero Watercraft at Bến Bạch Đằng Waterbus Pier & North Ba Son Dock
    const heroBoats: Array<[VehicleType, number, number, number, number]> = [
      ['speedboat', 199, 25.5, -Math.PI / 2, 0xda251d],
      ['jetski', 199, 38.5, -Math.PI / 2, 0x18d8e8],
      ['airboat', 199, 51.5, -Math.PI / 2, 0x4b6344],
      ['yacht', 207, 10.0, 0, 0xf7f9fc],
      ['fishing_boat', 199, -58.5, -Math.PI / 2, 0x265fa8],
      ['jetski', 197, -84.5, -Math.PI / 2, 0xff6b2b],
      ['speedboat', 198, -71.5, -Math.PI / 2, 0xf5b942],
    ];
    for (const [bt, bx, bz, bh, bc] of heroBoats) {
      const bv = this.spawnVehicle(bt, bx, bz, bh, bc, false);
      bv.isParked = true;
      bv.y = this.city.getWaterSurfaceY(bx, bz, 0);
      bv.rig.group.position.set(bx, bv.y, bz);
      if (bt === 'fishing_boat' || bt === 'airboat') {
        this.assignNpcDriver(bv, { shirt: 0x0ea5e9, pants: 0x1e293b });
      }
    }

    // Cruising Saigon River Vessels passing cleanly UNDER Cầu Ba Son!
    const aiBoat1 = this.spawnVehicle('speedboat', 214, -40, Math.PI, 0xf5b942, false);
    aiBoat1.aiSpeed = 15;
    aiBoat1.seaWaypoints = [
      [212, -145], [212, -65], [212, 35], [212, 120], [238, 120], [238, -145],
    ];
    aiBoat1.seaWpIdx = 2;
    this.assignNpcDriver(aiBoat1, { shirt: 0xf1f5f9, pants: 0x0ea5e9 });

    const aiAirboat = this.spawnVehicle('airboat', 230, -92, Math.PI, 0x557548, false);
    aiAirboat.aiSpeed = 16;
    aiAirboat.seaWaypoints = [
      [230, -140], [230, -20], [230, 105], [208, 105], [208, -140],
    ];
    aiAirboat.seaWpIdx = 1;
    this.assignNpcDriver(aiAirboat, { shirt: 0xf97316, pants: 0x3b4d66 });

    const aiFishing = this.spawnVehicle('fishing_boat', 244, 24, 0, 0x1d6ea8, false);
    aiFishing.aiSpeed = 7.5;
    aiFishing.seaWaypoints = [
      [244, 130], [244, -20], [244, -135], [218, -135], [218, 130],
    ];
    aiFishing.seaWpIdx = 1;
    this.assignNpcDriver(aiFishing, { shirt: 0x38bdf8, pants: 0x262936 });

    const aiJet = this.spawnVehicle('jetski', 238, 52, 0, 0xffb703, false);
    aiJet.aiSpeed = 18;
    aiJet.seaWaypoints = [
      [238, -120], [242, -30], [238, 85], [202, 85], [202, -120],
    ];
    aiJet.seaWpIdx = 3;
    this.assignNpcDriver(aiJet, { shirt: 0xff4f7a, pants: 0x1e293b });

    const coastGuard = this.spawnVehicle('patrol_boat', 224, 18, Math.PI, 0xf4f6f9, true);
    coastGuard.aiSpeed = 14.5;
    coastGuard.seaWaypoints = [
      [226, -155], [226, 0], [226, 155], [204, 155], [204, -155],
    ];
    coastGuard.seaWpIdx = 2;
    this.assignNpcDriver(coastGuard, { isCop: true });

    const shirtPalette = [0xff6b81, 0x38bdf8, 0xfbbf24, 0x34d399, 0xf1f5f9, 0xc084fc, 0xfb7185, 0xf97316, 0x14b8a6];
    const pantsPalette = [0x1e293b, 0x3b4d66, 0x47392e, 0xe2e8f0, 0x262936];
    const skinPalette = [0xe8c39e, 0xcf9b72, 0xa8704a, 0xf2d1b3];
    const hairPalette = [0x241914, 0x4a3321, 0x1a1414, 0x7a512a, 0x33221a];

    const addPed = (
      personality: PedPersonality,
      x: number,
      z: number,
      opts?: Partial<PedEntity> & {
        shirt?: number;
        pants?: number;
        skin?: number;
        hair?: number;
        style?: 'npc' | 'thief' | 'gym' | 'business' | 'jogger' | 'dancer' | 'tourist';
        hasNonLa?: boolean;
      }
    ) => {
      const idx = this.nextPedId;
      const traits: PedTrait[] = ['friendly', 'shy', 'bold', 'grumpy', 'chill'];
      const trait: PedTrait = opts?.trait ?? traits[(idx * 7 + Math.floor(Math.random() * 5)) % traits.length];
      const style =
        opts?.style ??
        (personality === 'thief'
          ? 'thief'
          : personality === 'gym'
          ? 'gym'
          : personality === 'jogger'
          ? 'jogger'
          : personality === 'dancer'
          ? 'dancer'
          : personality === 'business'
          ? 'business'
          : personality === 'selfie' || personality === 'beach_chill'
          ? 'tourist'
          : 'npc');

      const rig = createCharacterModel(
        opts?.shirt ?? (personality === 'thief' ? 0x181c24 : personality === 'business' ? 0x202736 : shirtPalette[idx % shirtPalette.length]),
        opts?.pants ?? (personality === 'thief' ? 0x101319 : personality === 'business' ? 0x151924 : pantsPalette[idx % pantsPalette.length]),
        opts?.skin ?? skinPalette[idx % skinPalette.length],
        this.textures.contactShadow,
        {
          hairColor: opts?.hair ?? hairPalette[idx % hairPalette.length],
          style,
          hasPhone: personality === 'phone' || personality === 'selfie',
          hasDumbbells: personality === 'gym',
          hasHeadphones: personality === 'dancer' || (personality === 'jogger' && idx % 2 === 0),
          hasBriefcase: personality === 'business',
          isThief: personality === 'thief',
          hasNonLa: opts?.hasNonLa ?? (personality === 'street_vendor' || (personality === 'walker' && idx % 7 === 0)),
        }
      );
      const baseY = opts?.baseY ?? 0.12;
      rig.group.position.set(x, baseY, z);
      this.scene.add(rig.group);
      this.peds.push({
        id: this.nextPedId++,
        rig,
        x,
        z,
        baseY,
        heading: opts?.heading ?? Math.random() * Math.PI * 2,
        speed:
          opts?.speed ??
          (personality === 'jogger'
            ? 5.9
            : personality === 'business'
            ? 3.1
            : personality === 'thief'
            ? 2.6
            : personality === 'walker' || personality === 'crosser'
            ? 2.4 + Math.random() * 0.7
            : 1.4),
        isEnemy: false,
        personality,
        trait,
        hp: personality === 'gym' ? 60 : personality === 'thief' ? 45 : 40,
        alive: true,
        respawnTimer: 0,
        walkPhase: Math.random() * Math.PI * 2,
        shootCooldown: 0,
        patrolTargetX: opts?.patrolTargetX ?? x + (Math.random() - 0.5) * 34,
        patrolTargetZ: opts?.patrolTargetZ ?? z + (Math.random() - 0.5) * 34,
        stateTimer: opts?.stateTimer ?? Math.random() * 4,
        crossIntersectionIdx: opts?.crossIntersectionIdx,
        crossAxis: opts?.crossAxis,
        crossSide: opts?.crossSide,
        crossDir: opts?.crossDir,
        crossState: opts?.crossState,
        gymExercise: opts?.gymExercise,
        jogPoints: opts?.jogPoints,
        jogIdx: opts?.jogIdx,
        thiefState: personality === 'thief' ? 'prowl' : undefined,
        thiefCooldown: personality === 'thief' ? 3 + Math.random() * 4 : undefined,
        selfieFlashTimer: personality === 'selfie' ? 2 + Math.random() * 3 : undefined,
      });
    };

    // 1. Muscle Beach Vice Outdoor Gym Crew (immediately visible across Ocean Drive)
    const gx = this.city.gymPos.x;
    const gz = this.city.gymPos.z;
    addPed('gym', gx - 0.2, gz + 4.9, { baseY: 0.16, heading: Math.PI / 2, gymExercise: 'jacks', shirt: 0x38bdf8, pants: 0x1e293b });
    addPed('gym', gx + 1.9, gz + 4.9, { baseY: 0.16, heading: Math.PI / 2, gymExercise: 'curl', shirt: 0xff4f7a, pants: 0x181c24 });
    addPed('gym', gx - 2.2, gz - 1.2, { baseY: 0.16, heading: 0, gymExercise: 'press', shirt: 0xfbbf24, pants: 0x1e293b });
    addPed('gym', gx - 1.5, gz + 2.8, { baseY: 0.16, heading: Math.PI / 2, gymExercise: 'curl', shirt: 0x34d399, pants: 0x111827 });

    // 2. Traffic-Light Crosswalk Pedestrians (waiting for red/green walk signals!)
    const crossSpecs: Array<{ idx: number; axis: 'x' | 'z'; side: -1 | 1; dir: -1 | 1 }> = [
      { idx: 1, axis: 'x', side: 1, dir: 1 },   // Ocean Dr & 0 (south crosswalk)
      { idx: 1, axis: 'z', side: -1, dir: 1 },  // Ocean Dr & 0 (west crosswalk)
      { idx: 2, axis: 'x', side: -1, dir: -1 }, // Ocean Dr & 70
      { idx: 0, axis: 'x', side: 1, dir: -1 },  // Ocean Dr & -70
      { idx: 4, axis: 'x', side: 1, dir: 1 },   // Downtown 70 & 0
      { idx: 7, axis: 'z', side: 1, dir: -1 },  // Central 0 & 0
    ];
    for (const cs of crossSpecs) {
      const tl = this.city.trafficLights[cs.idx];
      if (!tl) continue;
      const sx = cs.axis === 'x' ? tl.x - cs.dir * 9.3 : tl.x + cs.side * 8.5;
      const sz = cs.axis === 'x' ? tl.z + cs.side * 8.5 : tl.z - cs.dir * 9.3;
      addPed('crosser', sx, sz, {
        crossIntersectionIdx: cs.idx,
        crossAxis: cs.axis,
        crossSide: cs.side,
        crossDir: cs.dir,
        crossState: 'waiting',
        heading: cs.axis === 'x' ? (cs.dir > 0 ? -Math.PI / 2 : Math.PI / 2) : cs.dir > 0 ? Math.PI : 0,
      });
    }

    // 3. Phone Callers (talking with glowing smartphone near ear!)
    const phoneSpots: Array<[number, number, number]> = [
      [150.5, 22, -Math.PI / 2],
      [151.5, -36, Math.PI],
      [81, -11, 0.4],
      [-58, 12, -1.1],
    ];
    for (const [px, pz, h] of phoneSpots) {
      addPed('phone', px, pz, { heading: h, baseY: 0.14 });
    }

    // 4. Athletic Joggers (sprinting along Ocean Drive boardwalk & beach loop)
    const boardwalkLoop = [
      { x: 151.5, z: -85 },
      { x: 151.5, z: 85 },
      { x: 155.0, z: 85 },
      { x: 155.0, z: -85 },
    ];
    addPed('jogger', 151.5, 26, { baseY: 0.16, jogPoints: boardwalkLoop, jogIdx: 1, shirt: 0x38e8ff });
    addPed('jogger', 154.2, -10, { baseY: 0.16, jogPoints: boardwalkLoop, jogIdx: 3, shirt: 0xff4f7a });
    addPed('jogger', 151.8, -56, { baseY: 0.16, jogPoints: boardwalkLoop, jogIdx: 1, shirt: 0xfbbf24 });
    addPed('jogger', 130.0, 28, {
      baseY: 0.12,
      jogPoints: [
        { x: 130, z: 58 },
        { x: 130, z: -58 },
        { x: 80, z: -58 },
        { x: 80, z: 58 },
      ],
      jogIdx: 1,
      shirt: 0x34d399,
    });

    // 5. Sneaky Thieves (prowling near shops & sidewalks, snatch cash & flee!)
    const thiefSpots: Array<[number, number]> = [
      [149.2, -14], // Right between Ocean Drive 24/7 and Gym!
      [62, -26],    // Near Neon Plaza / Jewel Store
      [131, 44],    // Near Ocean Drive spawn
    ];
    for (const [tx, tz] of thiefSpots) {
      addPed('thief', tx, tz, { baseY: 0.12 });
    }

    // 6. Street Dancers (grooving with glowing neon headphones)
    addPed('dancer', 152.5, 4, { baseY: 0.16, heading: Math.PI / 2, shirt: 0xc084fc });
    addPed('dancer', 35, -18, { baseY: 0.12, heading: 0, shirt: 0xff4f9e });
    addPed('dancer', 152.0, 56, { baseY: 0.16, heading: Math.PI / 2, shirt: 0x26e8ff });

    // 7. Selfie / ViceTok Tourists (holding phone out for photos with occasional flash!)
    addPed('selfie', 153.5, 36, { baseY: 0.16, heading: -Math.PI * 0.72, shirt: 0xfb7185 });
    addPed('selfie', 168.5, 16, { baseY: 0.04, heading: -Math.PI / 2, shirt: 0xfbbf24 });
    addPed('selfie', 148.5, -62, { baseY: 0.14, heading: -Math.PI * 0.65, shirt: 0x38bdf8 });

    // 8. Hurrying Businesspeople with Leather Briefcases
    addPed('business', 129, 10, { heading: Math.PI });
    addPed('business', 59, 14, { heading: 0 });
    addPed('business', -11, -18, { heading: Math.PI / 2 });

    // 9. Chatting Pairs (standing face-to-face gesturing while talking!)
    const chatPairs: Array<[number, number]> = [
      [149.8, 12],
      [60, -10],
    ];
    for (const [cx, cz] of chatPairs) {
      addPed('chatter', cx - 0.65, cz, { baseY: 0.14, heading: -Math.PI / 2 });
      addPed('chatter', cx + 0.65, cz, { baseY: 0.14, heading: Math.PI / 2 });
    }

    // 10. Beach Chillers relaxing by the sand & umbrellas
    addPed('beach_chill', 169, 28, { baseY: 0.02, heading: -Math.PI / 2 });
    addPed('beach_chill', 173, -38, { baseY: 0.02, heading: -Math.PI / 2 });
    addPed('beach_chill', 174, 62, { baseY: 0.02, heading: -Math.PI / 2 });

    // 11. Casual Sidewalk Walkers
    const walkerSpots: Array<[number, number]> = [
      [151, 46],
      [130, -24],
      [81, 32],
      [11, 20],
      [-59, -32],
    ];
    for (const [wx, wz] of walkerSpots) {
      addPed('walker', wx, wz, { baseY: 0.12 });
    }

    // 12. Dense Authentic Saigon Crowds: Phố đi bộ Nguyễn Huệ, Bến Bạch Đằng, Chợ Bến Thành & Nhà thờ Đức Bà!
    // Phố đi bộ Nguyễn Huệ (bustling pedestrian boulevard: walkers, selfie, chatter, dancers, vendor & café sitters)
    const nhCrowd: Array<[PedPersonality, number, number, boolean?]> = [
      ['walker', 25, -24], ['walker', 44, -22], ['walker', 23, -46], ['walker', 46, -45],
      ['selfie', 35, -24], ['selfie', 29, -42], ['chatter', 31, -21], ['chatter', 32.3, -21],
      ['dancer', 42, -32], ['phone', 27, -36],
      ['street_vendor', 47.5, -19.2, true], // Bánh mì cart vendor with nón lá
      ['cafe_sitter', 19.6, -31], ['cafe_sitter', 50.4, -31], ['cafe_sitter', 19.6, -40],
    ];
    for (const [pers, nx, nz, nl] of nhCrowd) {
      addPed(pers, nx, nz, { baseY: 0.19, hasNonLa: nl, speed: pers === 'walker' ? 2.0 + Math.random() * 0.7 : 0.8 });
    }

    // Bến Bạch Đằng riverside promenade crowd
    const bdCrowd: Array<[PedPersonality, number, number, boolean?]> = [
      ['walker', 153, -42], ['walker', 156, 12], ['walker', 154, 54], ['walker', 155, -20],
      ['selfie', 162, 24], ['chatter', 159, 36], ['chatter', 160.3, 36],
      ['street_vendor', 153.2, 44, true],
      ['cafe_sitter', 154.5, 64.5], ['beach_chill', 161, -56],
    ];
    for (const [pers, bx, bz, nl] of bdCrowd) {
      addPed(pers, bx, bz, { baseY: 0.2, hasNonLa: nl });
    }

    // Chợ Bến Thành bustling entrance & market stalls
    const btCrowd: Array<[PedPersonality, number, number, boolean?]> = [
      ['walker', 25, 55], ['walker', 42, 56], ['selfie', 35, 57],
      ['street_vendor', 23, 54.5, true], ['street_vendor', 47, 54.5, true],
      ['cafe_sitter', 47, 55.2], ['chatter', 31, 56], ['chatter', 32.3, 56],
    ];
    for (const [pers, bx, bz, nl] of btCrowd) {
      addPed(pers, bx, bz, { baseY: 0.16, hasNonLa: nl });
    }

    // Nhà thờ Đức Bà & Bưu điện Trung tâm visitors + Walk-in café/phở patrons
    const otherSpots: Array<[PedPersonality, number, number, boolean?]> = [
      ['selfie', -35, -19], ['walker', -26, -24], ['walker', -44, -20], ['chatter', -35, 20],
      ['cafe_sitter', 125.6, 26.7], ['cafe_sitter', 117.5, 23.5], // Outside & inside walk-in Quán Cà Phê!
      ['street_vendor', 114, 46.5, true], // Inside Tiệm Tạp Hóa 24H
      ['cafe_sitter', 46.5, -94.2], // Inside Quán Phở & Bánh Mì!
    ];
    for (const [pers, ox, oz, nl] of otherSpots) {
      addPed(pers, ox, oz, { baseY: 0.18, hasNonLa: nl });
    }

    // Safe-zone swimmers relaxing & swimming freestyle in Saigon River off Bến Bạch Đằng
    const swimmerSpots: Array<[number, number]> = [
      [176, 18],
      [184, 34],
      [179, -22],
      [188, -40],
      [175, 58],
      [186, -68],
      [182, 74],
      [190, 8],
    ];
    for (let i = 0; i < swimmerSpots.length; i++) {
      const [sx, sz] = swimmerSpots[i];
      addPed('swimmer', sx, sz, {
        baseY: -0.15,
        heading: i % 2 === 0 ? 0 : Math.PI,
        speed: 1.85 + Math.random() * 0.65,
      });
    }

    // Nightclub BAR interior NPCs (female dancers, DJ & bartender) + VIP parked cars outside
    for (let i = 0; i < this.city.barDancerSpots.length; i++) {
      const ds = this.city.barDancerSpots[i];
      addPed('dancer', ds.x, ds.z, { baseY: 0.34, heading: ds.yaw, speed: 0.1 });
    }
    addPed('chatter', this.city.barBartenderSpot.x, this.city.barBartenderSpot.z, {
      baseY: 0.34,
      heading: this.city.barBartenderSpot.yaw,
    });
    addPed('dancer', this.city.barDjSpot.x, this.city.barDjSpot.z, {
      baseY: 0.34,
      heading: this.city.barDjSpot.yaw,
    });
    const barCars: Array<[VehicleType, number]> = [
      ['supercar', 0xff2d85],
      ['jdm', 0x38bdf8],
      ['sportbike', 0xfacc15],
      ['convertible', 0xa855f7],
    ];
    for (let i = 0; i < this.city.barParkedSpots.length; i++) {
      const bp = this.city.barParkedSpots[i];
      const [bt, bc] = barCars[i % barCars.length];
      const bv = this.spawnVehicle(bt, bp.x, bp.z, bp.heading, bc, false);
      bv.isParked = true;
      bv.eventGroup = 'bar_parked';
    }

    // Showcase display vehicles mounted directly on the 3 rotating Showroom turntables
    const showroomCars: Array<[VehicleType, number]> = [
      ['jdm', 0x1e60e8],
      ['supercar', 0xff3b5c],
      ['sportbike', 0xfacc15],
    ];
    for (let i = 0; i < this.city.showroomTurntables.length; i++) {
      const tt = this.city.showroomTurntables[i];
      const [st, sc] = showroomCars[i % showroomCars.length];
      const disp = createVehicleModel(st, sc, this.textures.contactShadow);
      disp.group.position.set(0, 0.18, 0);
      disp.group.scale.setScalar(0.88);
      tt.add(disp.group);
    }

    // Showroom Staff NPCs (1 advisor behind desk + 2 floor attendants beside turntables)
    for (const sp of this.city.showroomStaffSpots) {
      addPed(sp.role === 'advisor' ? 'business' : 'chatter', sp.x, sp.z, {
        baseY: 0.34,
        heading: sp.yaw,
        shirt: sp.role === 'advisor' ? 0x0f172a : 0xfbbf24,
        pants: 0x111827,
        speed: 0.05,
      });
    }

    // 2 Car Wash Staff NPCs (blue uniforms flanking the foam bay)
    this.washStaffRigs = [];
    for (const ws of this.city.garageWashStaffSpots) {
      const rig = createCharacterModel(0x0ea5e9, 0x0f172a, 0xd8a882, this.textures.contactShadow, {
        hairColor: 0x1e1812,
        style: 'npc',
      });
      rig.group.position.set(ws.x, 0.2, ws.z);
      rig.group.rotation.y = ws.yaw;
      this.scene.add(rig.group);
      this.washStaffRigs.push({ rig, baseX: ws.x, baseZ: ws.z, baseYaw: ws.yaw });
    }

    // 2 Garage Mechanic Staff NPCs (dark green/red coveralls inside workshop bay)
    this.mechStaffRigs = [];
    for (const ms of this.city.garageMechStaffSpots) {
      const rig = createCharacterModel(0x16a34a, 0x1e293b, 0xcfa078, this.textures.contactShadow, {
        hairColor: 0x241911,
        style: 'npc',
      });
      rig.group.position.set(ms.x, 0.2, ms.z);
      rig.group.rotation.y = ms.yaw;
      this.scene.add(rig.group);
      this.mechStaffRigs.push({ rig, baseX: ms.x, baseZ: ms.z, baseYaw: ms.yaw });
    }

    // Extra ambient pedestrians talking/texting on glowing smartphones around Saigon streets
    const phoneStreetSpots: Array<[number, number, number]> = [
      [82, -20, 0.3],
      [12, -32, -0.5],
      [58, 22, 1.4],
      [-20, 12, 2.2],
      [148, -12, -1.5],
      [96, 48, 0.9],
    ];
    for (const [px, pz, pyaw] of phoneStreetSpots) {
      addPed('phone', px, pz, { baseY: 0.14, heading: pyaw, speed: 1.4 });
    }

    // --- Southern Expansion Ambient Population (Q7 Container Trucks, Ferry Queues, Can Gio) ---
    this.spawnExpansionTrafficAndQueues(addPed);

    const pickupCoords: Array<['cash' | 'health' | 'armor', number, number, number]> = [
      ['cash', 152, 18, 500],
      ['cash', 158, -15, 750],
      ['cash', 35, -18, 1000],
      ['cash', -70, -70, 800],
      ['cash', -105, 105, 1200],
      ['cash', 140, -100, 600],
      ['health', 149, -45, 50],
      ['health', 0, 0, 50],
      ['health', -70, 80, 50],
      ['armor', 62, -35, 50],
      ['armor', 148, 88, 50],
      ['armor', -115, 70, 50],
      ['cash', 312, 18, 3000], // Vinhomes Central Park / Landmark 81 bonus cash!
    ];
    for (const [kind, x, z, value] of pickupCoords) {
      const mesh = createPickupMesh(kind);
      const gy = this.city.getGroundHeight(x, z).y;
      mesh.position.set(x, gy, z);
      this.scene.add(mesh);
      this.pickups.push({ kind, x, z, value, mesh, alive: true, respawnTimer: 0 });
    }
  }

  private spawnVehicle(
    type: VehicleType,
    x: number,
    z: number,
    heading: number,
    color: number,
    isPolice: boolean,
    isSwat = false,
    isTaxi = false
  ): VehicleEntity {
    const rig = createVehicleModel(type, color, this.textures.contactShadow, undefined, {
      isSwat,
      isTaxi,
      isPolice,
      flagTex: isWatercraftType(type) ? this.textures.vietnamFlag : undefined,
    });
    const isBoat = isWatercraftType(type);
    const spawnY = isBoat ? this.city.getWaterSurfaceY(x, z, 0) : 0.04;
    rig.group.position.set(x, spawnY, z);
    rig.group.rotation.y = heading;
    this.updateVehicleLightsForTime(rig);
    this.scene.add(rig.group);
    const maxH =
      isSwat
        ? 240
        : type === 'yacht'
          ? 280
          : type === 'ambulance' || type === 'bus' || type === 'suv'
            ? 190
            : isPolice
              ? 135
              : isTwoWheelerType(type) || type === 'jetski'
                ? 95
                : 150;
    const entity: VehicleEntity = {
      id: this.nextVehicleId++,
      type,
      rig,
      x,
      y: isBoat ? spawnY : 0.04,
      z,
      vy: 0,
      heading,
      speed: 0,
      lateralVel: 0,
      steerAngle: 0,
      health: maxH,
      maxHealth: maxH,
      isPolice,
      aiLaneAxis: 'z',
      aiDir: 1,
      aiSpeed: 13,
      aiTurnCooldown: 1,
      lightPhase: Math.random() * 10,
      onGround: true,
      airTime: 0,
      destroyed: false,
      nearMissCooldown: 0,
      isSwat,
      deployCooldown: 1.5,
      officersDeployed: 0,
      aiPrevIx: 2,
      aiPrevIz: 2,
      aiNextIx: 2,
      aiNextIz: 3,
      leftDoorAngle: 0,
      leftDoorTarget: 0,
      rightDoorAngle: 0,
      rightDoorTarget: 0,
      dirtLevel: isBoat ? 0 : Math.floor(Math.random() * 28),
      glassBroken: false,
      driverSlumped: false,
    };
    this.vehicles.push(entity);
    return entity;
  }

  private assignInitialGridRoute(
    v: VehicleEntity,
    prevIx: number,
    prevIz: number,
    dirX: number,
    dirZ: number
  ): void {
    v.aiPrevIx = prevIx;
    v.aiPrevIz = prevIz;
    v.aiNextIx = THREE.MathUtils.clamp(prevIx + dirX, 0, ROAD_COORDS.length - 1);
    v.aiNextIz = THREE.MathUtils.clamp(prevIz + dirZ, 0, ROAD_COORDS.length - 1);
    v.aiLaneAxis = dirX !== 0 ? 'x' : 'z';
    v.aiDir = (dirX !== 0 ? dirX : dirZ) as 1 | -1;
  }

  private mountCharacterInSeat(
    rig: CharacterRig,
    vehicle: VehicleEntity,
    seat: { x: number; y: number; z: number; scale: number; isBike?: boolean },
    isDriver: boolean
  ): void {
    vehicle.rig.bodyTilt.add(rig.group);
    rig.group.visible = true;
    rig.group.position.set(seat.x, seat.y, seat.z);
    rig.group.rotation.set(0, 0, 0);
    rig.group.scale.setScalar(seat.scale);
    if (rig.shadowMesh) rig.shadowMesh.visible = false;
    if (rig.weaponMesh) rig.weaponMesh.visible = false;
    if (rig.marker) rig.marker.visible = false;

    if (seat.isBike) {
      // Sportbike straddle posture leaning slightly forward gripping handlebars
      rig.leftLeg.rotation.set(-0.78, 0, -0.26);
      rig.rightLeg.rotation.set(-0.78, 0, 0.26);
      rig.leftArm.rotation.set(isDriver ? -1.18 : -0.78, 0, isDriver ? 0.14 : 0.22);
      rig.rightArm.rotation.set(isDriver ? -1.18 : -0.78, 0, isDriver ? -0.14 : -0.22);
      if (rig.torsoGroup) rig.torsoGroup.rotation.set(isDriver ? 0.22 : 0.16, 0, 0);
    } else {
      // Seated in car bucket seat: knees bent forward, hands gripping steering wheel or relaxed
      rig.leftLeg.rotation.set(-1.38, 0, -0.05);
      rig.rightLeg.rotation.set(-1.38, 0, 0.05);
      rig.leftArm.rotation.set(isDriver ? -1.15 : -0.58, 0, isDriver ? 0.18 : -0.08);
      rig.rightArm.rotation.set(isDriver ? -1.15 : -0.58, 0, isDriver ? -0.18 : 0.08);
      if (rig.torsoGroup) rig.torsoGroup.rotation.set(0.05, 0, 0);
    }
    if (rig.headGroup) rig.headGroup.rotation.set(0, 0, 0);
  }

  private dismountCharacter(
    rig: CharacterRig,
    x: number,
    y: number,
    z: number,
    heading: number,
    showWeapon = false
  ): void {
    this.scene.add(rig.group);
    rig.group.visible = true;
    rig.group.position.set(x, y, z);
    rig.group.rotation.set(0, heading, 0);
    rig.group.scale.setScalar(1);
    if (rig.shadowMesh) rig.shadowMesh.visible = true;
    if (rig.weaponMesh) rig.weaponMesh.visible = showWeapon;
    rig.leftLeg.rotation.set(0, 0, 0);
    rig.rightLeg.rotation.set(0, 0, 0);
    rig.leftArm.rotation.set(0, 0, 0);
    rig.rightArm.rotation.set(0, 0, 0);
    if (rig.torsoGroup) rig.torsoGroup.rotation.set(0, 0, 0);
    if (rig.headGroup) rig.headGroup.rotation.set(0, 0, 0);
  }

  private assignNpcDriver(
    v: VehicleEntity,
    opts?: { shirt?: number; pants?: number; isCop?: boolean; isSwat?: boolean; isGuard?: boolean }
  ): void {
    if (v.driverRig) {
      v.driverRig.group.removeFromParent();
      v.driverRig = undefined;
    }
    const shirts = [0xff6b81, 0x38bdf8, 0xfbbf24, 0x34d399, 0xf1f5f9, 0xc084fc, 0xf97316];
    const pants = [0x1e293b, 0x3b4d66, 0x262936, 0x47392e];
    const skins = [0xe8c39e, 0xcf9b72, 0xa8704a, 0xf2d1b3];
    const hairs = [0x241914, 0x4a3321, 0x1a1414, 0x7a512a];
    const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
    const driver = createCharacterModel(
      opts?.isSwat ? 0x141822 : opts?.isCop ? 0xd4b054 : opts?.shirt ?? pick(shirts),
      opts?.isSwat ? 0x101319 : opts?.isCop ? 0x6b5a34 : opts?.pants ?? pick(pants),
      pick(skins),
      this.textures.contactShadow,
      {
        hairColor: pick(hairs),
        style: opts?.isSwat
          ? 'swat'
          : opts?.isCop
          ? 'cop'
          : opts?.isGuard
          ? 'business'
          : Math.random() > 0.5
          ? 'jason'
          : 'tourist',
      }
    );
    this.mountCharacterInSeat(driver, v, v.rig.driverSeat, true);
    v.driverRig = driver;
    v.driverAlive = true;
    v.driverRole = opts?.isSwat ? 'swat' : opts?.isCop ? 'cop' : opts?.isGuard ? 'guard' : 'civilian';
    v.driverHp = opts?.isSwat ? 85 : opts?.isCop ? 60 : opts?.isGuard ? 55 : 38;
    v.driverDeadSwerve = 0;
  }

  private updateVehicleLightsForTime(rig: VehicleRig): void {
    const showBeams = this.headlightsOn && this.timeOfDay !== 'day';
    const isPlayerCar = this.playerVehicle?.rig === rig;
    const beamVisible = isPlayerCar ? this.headlightsOn && (this.timeOfDay !== 'day' || true) : showBeams;
    const shouldShow = isPlayerCar ? this.headlightsOn : showBeams;
    for (const b of rig.headlightBeams) b.visible = isPlayerCar ? beamVisible && this.timeOfDay !== 'day' : showBeams;
    if (rig.underglowMesh) {
      rig.underglowMesh.visible = this.timeOfDay !== 'day';
      (rig.underglowMesh.material as THREE.MeshBasicMaterial).opacity =
        this.timeOfDay === 'night' ? 0.42 : 0.24;
    }
    rig.headlightMat.emissiveIntensity = shouldShow ? (this.timeOfDay === 'day' ? 1.15 : 2.5) : 0.25;
  }

  public getSettings(): GameSettings {
    return {
      ...this.settings,
      keybinds: { ...this.settings.keybinds },
    };
  }

  public applySettings(next: GameSettings): void {
    const prevRadio = this.settings.defaultRadio;
    this.settings = {
      ...next,
      keybinds: { ...next.keybinds },
    };
    saveSettings(this.settings);

    // Graphics live updates
    if (!this.isSoftwareGl) {
      this.autoRenderScale = 1.0;
      this.autoDisableBloom = false;
      this.lowFpsStreak = 0;
      this.highFpsStreak = 0;
      this.fpsAccum = 0;
      this.fpsFrames = 0;
      const targetDpr = Math.max(0.5, Math.min(window.devicePixelRatio, 1.35) * this.settings.renderScale);
      this.renderer.setPixelRatio(targetDpr);
      const w = this.container.clientWidth || window.innerWidth;
      const h = Math.max(1, this.container.clientHeight || window.innerHeight);
      this.renderer.setSize(w, h);
      this.composer?.setSize(w, h);
      this.bloomPass?.resolution.set(Math.floor(w / 2), Math.floor(h / 2));
      this.renderer.shadowMap.enabled = this.settings.shadowsEnabled;
      this.renderer.shadowMap.needsUpdate = true;
      this.sunLight.castShadow = this.settings.shadowsEnabled;
      if (this.bloomPass) this.bloomPass.enabled = this.settings.bloomEnabled;
    }

    // Fog density scaling with current time of day
    this.applyFogForCurrentTime();

    // Audio live updates
    this.audio.setVolumes(this.settings.masterVolume, this.settings.sfxVolume, this.settings.radioVolume);
    this.audio.setMuted(this.settings.muted);
    if (this.settings.defaultRadio !== prevRadio) {
      this.setRadioStation(this.settings.defaultRadio);
    }

    // Pointer lock cleanup when switching back to right_drag
    if (this.settings.mouseMode === 'right_drag' && document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }

    this.emitHud();
  }

  private applyFogForCurrentTime(): void {
    // Crisp linear Fog keeps nearby streets razor-sharp & saturated while fading distant horizon
    const scale = this.settings.fogDensity === 'light' ? 1.35 : this.settings.fogDensity === 'heavy' ? 0.72 : 1.0;
    const rainScale = this.weather === 'rain' ? 0.74 : 1.0;
    const nearBase = this.timeOfDay === 'day' ? 130 : this.timeOfDay === 'sunset' ? 110 : 90;
    const farBase = this.timeOfDay === 'day' ? 490 : this.timeOfDay === 'sunset' ? 460 : 420;
    const color =
      this.weather === 'rain'
        ? this.timeOfDay === 'day'
          ? 0x5c738f
          : this.timeOfDay === 'sunset'
            ? 0x6f4058
            : 0x0a0d22
        : this.timeOfDay === 'sunset'
          ? 0xbd626f
          : this.timeOfDay === 'day'
            ? 0x7cbbe8
            : 0x0f0d26;
    this.scene.fog = new THREE.Fog(color, nearBase * scale * rainScale, farBase * scale * rainScale);
  }

  public setWeather(mode: WeatherMode): void {
    this.weather = mode;
    this.rainLines.visible = mode === 'rain';
    this.applyFogForCurrentTime();
    this.updateNeonPoolsAndWetness(1.0);
    this.showToast(
      mode === 'rain' ? 'Mưa Rào Nhiệt Đới' : 'Trời Quang Nắng Đẹp',
      mode === 'rain' ? 'Mặt đường phản chiếu ánh đèn Sài Gòn · Phím L' : 'Phím L để bật/tắt mưa',
      'info'
    );
    this.emitHud();
  }

  public toggleWeather(): void {
    this.setWeather(this.weather === 'clear' ? 'rain' : 'clear');
  }

  private updateNeonPoolsAndWetness(dt: number): void {
    const targetWet = this.weather === 'rain' ? 1.0 : 0.0;
    this.wetness = dt >= 1 ? this.wetness : THREE.MathUtils.damp(this.wetness, targetWet, 0.65, dt);

    // Dynamically drop road roughness & raise specular env reflection during tropical rain!
    const dryRough = 0.84;
    const wetRough = 0.16;
    const curRough = THREE.MathUtils.lerp(dryRough, wetRough, this.wetness);
    const curEnv = THREE.MathUtils.lerp(0.65, 2.05, this.wetness);
    const curMetal = THREE.MathUtils.lerp(0.14, 0.32, this.wetness);
    for (const rm of this.city.roadMats) {
      rm.roughness = curRough;
      rm.envMapIntensity = curEnv;
      rm.metalness = curMetal;
    }

    // Zero-cost additive neon pools intensify dramatically at night, sunset, & on wet rain asphalt!
    const basePool =
      this.timeOfDay === 'night' ? 0.36 : this.timeOfDay === 'sunset' ? 0.16 : 0.0;
    const poolOpacity = basePool + this.wetness * (this.timeOfDay === 'day' ? 0.06 : 0.22);
    for (const pm of this.city.neonPoolMats) {
      pm.opacity = poolOpacity;
    }
  }

  private updateAtmosphere(dt: number): void {
    this.updateNeonPoolsAndWetness(dt);

    // Sync rain curtain around camera with zero heap allocations
    if (this.weather === 'rain') {
      const cx = this.camera.position.x;
      const cy = this.camera.position.y;
      const cz = this.camera.position.z;
      const count = this.rainSeeds.length / 3;
      const fall = 38 * dt;
      for (let i = 0; i < count; i++) {
        let ry = this.rainSeeds[i * 3 + 1] - fall;
        if (ry < -4) ry += 28;
        this.rainSeeds[i * 3 + 1] = ry;
        const rx = cx + this.rainSeeds[i * 3];
        const rz = cz + this.rainSeeds[i * 3 + 2];
        const baseY = Math.max(0.1, cy - 8 + ry);
        const idx = i * 6;
        this.rainPositions[idx] = rx;
        this.rainPositions[idx + 1] = baseY;
        this.rainPositions[idx + 2] = rz;
        this.rainPositions[idx + 3] = rx - 0.18;
        this.rainPositions[idx + 4] = baseY - 1.35;
        this.rainPositions[idx + 5] = rz - 0.08;
      }
      this.rainLines.geometry.attributes.position.needsUpdate = true;
      (this.rainLines.material as THREE.LineBasicMaterial).color.setHex(
        this.timeOfDay === 'sunset' ? 0xffc8c0 : this.timeOfDay === 'night' ? 0x9fc4ff : 0xd8ecff
      );

      // Subtle pavement rain splash puffs around camera for tactile tropical storm feel
      this.rainSplashTimer -= dt;
      if (this.rainSplashTimer <= 0 && !this.isSoftwareGl) {
        this.rainSplashTimer = 0.085;
        const sa = Math.random() * Math.PI * 2;
        const sr = 2.5 + Math.random() * 14;
        const sx = cx + Math.cos(sa) * sr;
        const sz = cz + Math.sin(sa) * sr;
        this.spawnParticle(sx, 0.14, sz, 0xcbe9ff, 0, 1.45, 0, 0.22, 0.26, 0.85);
      }

      // Dramatic tropical lightning flashes + delayed rolling thunder audio
      this.lightningCooldown -= dt;
      if (this.lightningCooldown <= 0) {
        this.lightningCooldown = 8 + Math.random() * 11;
        this.lightningFlash = 1.0;
        this.thunderDelay = 0.45 + Math.random() * 0.9;
        if (!this.isSoftwareGl) {
          this.flashLight.color.setHex(0xcbe8ff);
          this.flashLight.position.set(cx + (Math.random() - 0.5) * 40, 32, cz + (Math.random() - 0.5) * 40);
          this.flashLight.intensity = 160;
          this.flashLightTimer = 0.18;
        }
      }
      if (this.thunderDelay > 0) {
        this.thunderDelay -= dt;
        if (this.thunderDelay <= 0) {
          this.thunderDelay = -1;
          this.audio.playThunder(0.85);
          this.cameraShake = Math.max(this.cameraShake, 0.14);
        }
      }
    }
    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 4.5);
      const baseHemi = this.timeOfDay === 'day' ? 0.62 : this.timeOfDay === 'sunset' ? 0.52 : 0.46;
      if (this.lightningFlash === 0) {
        this.hemiLight.intensity = baseHemi;
        this.applyFogForCurrentTime();
      } else {
        this.hemiLight.intensity = baseHemi + this.lightningFlash * 1.65;
      }
    }

    // Gentle sunlit golden dust motes drifting around camera (invisible in heavy rain/night)
    const showMotes = this.weather === 'clear' && this.timeOfDay !== 'night';
    if (this.dustMotes.visible !== showMotes) this.dustMotes.visible = showMotes;
    if (showMotes) {
      const cx = this.camera.position.x;
      const cz = this.camera.position.z;
      const count = this.dustPositions.length / 3;
      for (let i = 0; i < count; i++) {
        let mx = this.dustPositions[i * 3] + Math.sin(this.elapsed * 0.4 + i) * 0.45 * dt;
        let my = this.dustPositions[i * 3 + 1] + Math.cos(this.elapsed * 0.6 + i * 1.7) * 0.25 * dt;
        let mz = this.dustPositions[i * 3 + 2] + Math.cos(this.elapsed * 0.35 + i) * 0.35 * dt;
        if (mx < -28) mx += 56;
        if (mx > 28) mx -= 56;
        if (mz < -28) mz += 56;
        if (mz > 28) mz -= 56;
        if (my < 0.8) my = 14;
        if (my > 14.5) my = 1.0;
        this.dustPositions[i * 3] = mx;
        this.dustPositions[i * 3 + 1] = my;
        this.dustPositions[i * 3 + 2] = mz;
      }
      this.dustMotes.position.set(cx, 0, cz);
      this.dustMotes.geometry.attributes.position.needsUpdate = true;
    }
  }

  private updateViceEnvironment(mode: TimeOfDay): void {
    const envScene = new THREE.Scene();
    const tex = createSkyGradientTexture(mode);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(20, 16, 12),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide })
    );
    envScene.add(dome);
    // Add bright sun, zenith, and Vice City horizon bounce strips for rich clearcoat & glass reflections!
    const panelGeo = new THREE.PlaneGeometry(16, 4.5);
    const panelCol = mode === 'day' ? 0xfff8e2 : mode === 'sunset' ? 0xffb36b : 0xff4da6;
    const panelMat = new THREE.MeshBasicMaterial({ color: panelCol, side: THREE.DoubleSide });
    const panel = new THREE.Mesh(panelGeo, panelMat);
    panel.position.set(10, 6.2, -12);
    panel.lookAt(0, 0, 0);
    envScene.add(panel);

    const accentGeo = new THREE.PlaneGeometry(14, 3.6);
    const accentCol = mode === 'day' ? 0xc8f0ff : mode === 'sunset' ? 0xff4788 : 0x38bdf8;
    const accentMat = new THREE.MeshBasicMaterial({ color: accentCol, side: THREE.DoubleSide });
    const accent = new THREE.Mesh(accentGeo, accentMat);
    accent.position.set(-11, 3.2, 10);
    accent.lookAt(0, 0, 0);
    envScene.add(accent);

    const zenithGeo = new THREE.PlaneGeometry(18, 10);
    const zenithCol = mode === 'day' ? 0xe6f6ff : mode === 'sunset' ? 0x9b7dff : 0x1e2c6b;
    const zenithMat = new THREE.MeshBasicMaterial({ color: zenithCol, side: THREE.DoubleSide });
    const zenith = new THREE.Mesh(zenithGeo, zenithMat);
    zenith.position.set(0, 14, 0);
    zenith.rotation.x = Math.PI / 2;
    envScene.add(zenith);

    const rimGeo = new THREE.PlaneGeometry(12, 2.8);
    const rimCol = mode === 'day' ? 0x9be7ff : mode === 'sunset' ? 0x38d9ff : 0xf43f5e;
    const rimMat = new THREE.MeshBasicMaterial({ color: rimCol, side: THREE.DoubleSide });
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.position.set(-10, 2.4, -10);
    rim.lookAt(0, 0, 0);
    envScene.add(rim);

    const groundColor = mode === 'day' ? 0x2c566e : mode === 'sunset' ? 0x351e40 : 0x0b0a20;
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshBasicMaterial({ color: groundColor })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -4;
    envScene.add(ground);

    if (this.currentEnvRT) this.currentEnvRT.dispose();
    this.currentEnvRT = this.pmremGenerator.fromScene(envScene, 0.025);
    this.scene.environment = this.currentEnvRT.texture;
    this.scene.environmentIntensity = mode === 'day' ? 0.94 : mode === 'sunset' ? 1.08 : 0.74;
    tex.dispose();
    dome.geometry.dispose();
    (dome.material as THREE.Material).dispose();
    panelGeo.dispose();
    panelMat.dispose();
    accentGeo.dispose();
    accentMat.dispose();
    zenithGeo.dispose();
    zenithMat.dispose();
    rimGeo.dispose();
    rimMat.dispose();
    ground.geometry.dispose();
    (ground.material as THREE.Material).dispose();
  }

  public startReload(): void {
    if (this.weapon === 'unarmed' || this.reloadTimer > 0) return;
    const spec = WEAPONS[this.weapon];
    if (this.magAmmo[this.weapon] >= spec.magSize) return;
    this.reloadTimer = spec.reloadTime;
    this.audio.playReload();
    this.emitHud();
  }

  public toggleHeadlights(): void {
    this.headlightsOn = !this.headlightsOn;
    if (this.playerVehicle) this.updateVehicleLightsForTime(this.playerVehicle.rig);
    this.showToast(this.headlightsOn ? 'Đèn pha: BẬT' : 'Đèn pha: TẮT', 'Nhấn H để bật/tắt', 'info');
    this.emitHud();
  }

  private startTacticalRoll(): void {
    if (this.rollTimer > 0 || this.rollCooldown > 0 || !this.playerOnGround || this.playerVehicle) return;
    const camFwdX = -Math.sin(this.cameraYaw);
    const camFwdZ = -Math.cos(this.cameraYaw);
    const camRightX = Math.cos(this.cameraYaw);
    const camRightZ = -Math.sin(this.cameraYaw);
    const kb = this.settings.keybinds;
    const fwd =
      (this.keys.has(kb.forward) || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has(kb.backward) || this.keys.has('ArrowDown') ? 1 : 0);
    const side =
      (this.keys.has(kb.right) || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has(kb.left) || this.keys.has('ArrowLeft') ? 1 : 0);
    const len = Math.hypot(fwd, side);
    if (len > 0.05) {
      this.rollDirX = (camFwdX * fwd + camRightX * side) / len;
      this.rollDirZ = (camFwdZ * fwd + camRightZ * side) / len;
    } else {
      this.rollDirX = -Math.sin(this.playerHeading);
      this.rollDirZ = -Math.cos(this.playerHeading);
    }
    this.rollDuration = 0.56;
    this.rollTimer = this.rollDuration;
    this.rollCooldown = 0.86;
    this.isCrouching = false;
    this.audio.playRoll();
    for (let i = 0; i < 4; i++) {
      this.spawnParticle(
        this.playerX + (Math.random() - 0.5) * 0.65,
        this.playerY + 0.18,
        this.playerZ + (Math.random() - 0.5) * 0.65,
        0xd8dce8,
        -this.rollDirX * (1.2 + Math.random() * 1.4) + (Math.random() - 0.5) * 1.2,
        0.7 + Math.random() * 0.9,
        -this.rollDirZ * (1.2 + Math.random() * 1.4) + (Math.random() - 0.5) * 1.2,
        0.34,
        0.55,
        1.1
      );
    }
  }

  private togglePointerLock(): void {
    if (this.phase !== 'playing') return;
    if (document.pointerLockElement === this.renderer.domElement) {
      this.mouseLockDesired = false;
      try {
        document.exitPointerLock?.();
      } catch {
        // Ignore exit lock error
      }
      this.showToast('Đã thoát chuột', 'Nhấn Z để khóa chuột lại · Esc Tạm dừng', 'info');
    } else {
      this.mouseLockDesired = true;
      this.lastHoverPointerValid = false;
      try {
        const maybePromise = this.renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
        maybePromise?.catch?.(() => {
          // Fallback to smooth free-look while Z lock flag is active
        });
      } catch {
        // Ignore lock restriction errors
      }
      this.showToast('Đã khóa chuột vào game', 'Nhấn Z để thoát chuột · Esc Tạm dừng', 'info');
    }
    this.emitHud();
  }

  private refreshSaveSummary(): void {
    try {
      const raw = localStorage.getItem(GAME_SAVE_KEY);
      if (!raw) {
        this.hasSave = false;
        this.saveSummary = null;
        return;
      }
      const data = JSON.parse(raw) as GameSaveData;
      if (!data || typeof data.cash !== 'number') {
        this.hasSave = false;
        this.saveSummary = null;
        return;
      }
      this.hasSave = true;
      this.saveSummary = {
        savedAt: data.savedAt || '',
        cash: data.cash,
        character: data.character === 'jason' ? 'jason' : 'lucia',
        timeOfDay: data.timeOfDay || 'day',
        missionsCompleted: data.savedStats?.missionsCompleted ?? 0,
        ownedCount: Array.isArray(data.ownedVehicles) ? data.ownedVehicles.length : 1,
      };
    } catch {
      this.hasSave = false;
      this.saveSummary = null;
    }
  }

  public saveGame(manual = false): void {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const savedAt = `${pad(now.getHours())}:${pad(now.getMinutes())} · ${pad(now.getDate())}/${pad(now.getMonth() + 1)}`;
    const px = this.playerVehicle ? this.playerVehicle.x : this.playerX;
    const py = this.playerVehicle ? this.playerVehicle.y : this.playerY;
    const pz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
    const heading = this.playerVehicle ? this.playerVehicle.heading : this.playerHeading;
    const activeMission: ActiveMissionState | null = this.activeMission
      ? {
          type: this.activeMission.type,
          title: this.activeMission.title,
          objective: this.activeMission.objective,
          timeLeft: this.activeMission.timeLeft,
          progress: this.activeMission.progress,
          total: this.activeMission.total,
          targetDist: Math.round(Math.hypot(px - this.activeMission.targetX, pz - this.activeMission.targetZ)),
          reward: this.activeMission.reward,
        }
      : null;

    const payload: GameSaveData = {
      version: 1,
      savedAt,
      cash: Math.round(this.cash),
      character: this.character,
      playerX: Number(px.toFixed(2)),
      playerY: Number(py.toFixed(2)),
      playerZ: Number(pz.toFixed(2)),
      playerHeading: Number(heading.toFixed(3)),
      timeOfDay: this.timeOfDay,
      gameDay: this.gameDay,
      gameMinute: Math.floor(this.gameMinute),
      weather: this.weather,
      health: Math.round(this.health),
      armor: Math.round(this.armor),
      stamina: Math.round(this.stamina),
      focus: Math.round(this.focus),
      nitro: Math.round(this.nitro),
      weapon: this.weapon,
      magAmmo: this.magAmmo[this.weapon],
      wantedStars: this.wantedStars,
      wantedScore: Math.round(this.wantedScore),
      upgrades: { ...this.upgrades },
      ownedVehicles: [...this.ownedVehicles],
      activeMission,
      discoveredLandmarks: Array.from(this.discoveredLandmarks),
      savedStats: { ...this.savedStats, upgrades: { ...this.upgrades }, discoveredLandmarks: Array.from(this.discoveredLandmarks) },
    };

    try {
      localStorage.setItem(GAME_SAVE_KEY, JSON.stringify(payload));
      saveStats(payload.savedStats);
      this.hasSave = true;
      this.saveSummary = {
        savedAt,
        cash: payload.cash,
        character: payload.character,
        timeOfDay: payload.timeOfDay,
        missionsCompleted: payload.savedStats.missionsCompleted,
        ownedCount: payload.ownedVehicles.length,
      };
      if (manual) {
        this.showToast('Đã lưu game!', `Lúc ${savedAt} · $${payload.cash.toLocaleString('en-US')}`, 'cash');
      }
    } catch {
      if (manual) {
        this.showToast('Không thể lưu game', 'Bộ nhớ trình duyệt đã đầy hoặc bị khóa', 'warn');
      }
    }
    this.emitHud();
  }

  public continueGame(): void {
    this.audio.unlock();
    try {
      const raw = localStorage.getItem(GAME_SAVE_KEY);
      if (raw) {
        const data = JSON.parse(raw) as GameSaveData;
        this.cash = typeof data.cash === 'number' ? data.cash : 1500;
        if (data.character && data.character !== this.character) {
          this.switchCharacter();
        }
        this.applyTimeOfDay(data.timeOfDay || 'day');
        if (typeof data.gameDay === 'number') this.gameDay = Math.max(1, Math.floor(data.gameDay));
        if (typeof data.gameMinute === 'number') this.gameMinute = THREE.MathUtils.clamp(data.gameMinute, 0, 1439);
        if (data.weather && data.weather !== this.weather) {
          this.weather = data.weather;
        }
        this.health = THREE.MathUtils.clamp(data.health ?? 100, 15, 100);
        this.armor = THREE.MathUtils.clamp(data.armor ?? 65, 0, 100);
        this.stamina = THREE.MathUtils.clamp(data.stamina ?? 100, 20, 100);
        this.focus = THREE.MathUtils.clamp(data.focus ?? 100, 0, 100);
        this.nitro = THREE.MathUtils.clamp(data.nitro ?? 100, 0, 100);
        if (data.weapon && WEAPONS[data.weapon]) {
          this.setWeapon(data.weapon);
          if (typeof data.magAmmo === 'number') {
            this.magAmmo[data.weapon] = THREE.MathUtils.clamp(data.magAmmo, 0, WEAPONS[data.weapon].magSize);
          }
        }
        this.upgrades = {
          engineLevel: data.upgrades?.engineLevel ?? 0,
          nitroLevel: data.upgrades?.nitroLevel ?? 0,
          armorLevel: data.upgrades?.armorLevel ?? 0,
        };
        this.ownedVehicles = Array.isArray(data.ownedVehicles) && data.ownedVehicles.length > 0
          ? data.ownedVehicles
          : ['scooter'];
        this.discoveredLandmarks = new Set(Array.isArray(data.discoveredLandmarks) ? data.discoveredLandmarks : []);
        if (data.savedStats) {
          this.savedStats = { ...this.savedStats, ...data.savedStats };
        }
        this.playerVehicle = null;
        this.playerX = typeof data.playerX === 'number' ? data.playerX : 148;
        this.playerY = typeof data.playerY === 'number' ? Math.max(0, data.playerY) : 0.14;
        this.playerZ = typeof data.playerZ === 'number' ? data.playerZ : 42;
        // Safety: if saved mid-river on Sông Soài Rạp, land cleanly on nearest ferry terminal
        if (this.playerZ > RIVER_SR_NORTH_Z - 1 && this.playerZ < RIVER_SR_SOUTH_Z + 1) {
          this.playerX = LANE_BIKE_X;
          this.playerZ =
            Math.abs(this.playerZ - RIVER_SR_NORTH_Z) < Math.abs(this.playerZ - RIVER_SR_SOUTH_Z)
              ? FERRY_NHABE_WAIT_MAX_Z - 6
              : FERRY_BK_WAIT_MIN_Z + 6;
          this.playerY = 0.08;
        }
        this.ferryPlayerLocked = false;
        this.playerHeading = typeof data.playerHeading === 'number' ? data.playerHeading : 0;
        this.partnerX = this.playerX + 1.8;
        this.partnerZ = this.playerZ + 1.2;
        this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
        this.wantedStars = THREE.MathUtils.clamp(data.wantedStars ?? 0, 0, 5);
        this.wantedScore = data.wantedScore ?? WANTED_TIERS[this.wantedStars].threshold;
        this.garageOpen = false;
        this.showroomOpen = false;
        this.barOpen = false;
        this.barDancing = false;
      }
    } catch {
      // Fall back to starting cleanly
    }
    this.lastHoverPointerValid = false;
    this.mouseLockDesired = false;
    this.phase = 'playing';
    this.showToast('Đã tiếp tục hành trình!', 'Nhấn Z khóa/mở chuột · Esc mở menu tạm dừng', 'info');
    this.emitHud();
  }

  public newGame(): void {
    this.audio.unlock();
    try {
      localStorage.removeItem(GAME_SAVE_KEY);
    } catch {
      // ignore storage errors
    }
    this.cash = 1500;
    this.upgrades = { engineLevel: 0, nitroLevel: 0, armorLevel: 0 };
    this.ownedVehicles = ['scooter'];
    this.discoveredLandmarks = new Set();
    this.barDancing = false;
    this.barDrunkLevel = 0;
    this.garageOpen = false;
    this.washOpen = false;
    this.showroomOpen = false;
    this.barOpen = false;
    this.phoneOpen = false;
    this.cameraModeActive = false;
    this.activeCinematic = null;
    if (this.testDriveState) this.endTestDrive(false);
    this.gameDay = 1;
    this.gameMinute = 10 * 60;
    this.hasSave = false;
    this.saveSummary = null;
    this.resetPlayerAfterFail();
    this.lastHoverPointerValid = false;
    this.mouseLockDesired = false;
    this.phase = 'playing';
    this.saveGame(false);
    this.showToast(
      'Chào mừng đến Sài Gòn VI · TP.HCM',
      'Nhấn Z để khóa/mở chuột · Esc mở menu tạm dừng',
      'info'
    );
    this.emitHud();
  }

  public returnToLobby(): void {
    if (this.phase === 'playing' || this.phase === 'paused') {
      this.saveGame(false);
    }
    this.garageOpen = false;
    this.washOpen = false;
    this.showroomOpen = false;
    this.barOpen = false;
    this.phoneOpen = false;
    this.cameraModeActive = false;
    this.activeCinematic = null;
    if (this.testDriveState) this.endTestDrive(false);
    this.barDancing = false;
    this.pointerDown = false;
    this.rightMouseDrag = false;
    this.isAiming = false;
    this.mouseLockDesired = false;
    this.lastHoverPointerValid = false;
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.refreshSaveSummary();
    this.phase = 'title';
    this.emitHud();
  }

  public startGame(): void {
    if (this.hasSave) {
      this.continueGame();
    } else {
      this.newGame();
    }
  }

  public restartGame(): void {
    this.audio.unlock();
    this.resetPlayerAfterFail();
    this.lastHoverPointerValid = false;
    this.mouseLockDesired = false;
    this.phase = 'playing';
    this.emitHud();
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.pointerDown = false;
      this.rightMouseDrag = false;
      this.isAiming = false;
      this.lockedTarget = null;
      this.mouseLockDesired = false;
      this.lastHoverPointerValid = false;
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    } else if (this.phase === 'paused') {
      this.lastHoverPointerValid = false;
      this.phase = 'playing';
    }
    this.emitHud();
  }

  public toggleMute(): void {
    this.audio.unlock();
    const nextMuted = !this.audio.isMuted();
    this.audio.setMuted(nextMuted);
    this.settings.muted = nextMuted;
    saveSettings(this.settings);
    this.emitHud();
  }

  public setRadioStation(station: RadioStationId): void {
    this.audio.unlock();
    this.radioStation = station;
    this.audio.setRadioStation(station);
    const info = RADIO_STATIONS.find((r) => r.id === station);
    if (info) this.showToast(info.name, info.genre, 'info');
    this.emitHud();
  }

  public cycleRadio(): void {
    const idx = RADIO_STATIONS.findIndex((r) => r.id === this.radioStation);
    this.setRadioStation(RADIO_STATIONS[(idx + 1) % RADIO_STATIONS.length].id);
  }

  public setWeapon(w: WeaponId): void {
    if (this.weapon === w) return;
    this.weapon = w;
    this.reloadTimer = 0;
    this.fireCooldown = Math.min(this.fireCooldown, 0.08);
    if (this.playerRig.weaponMesh) {
      this.playerRig.weaponMesh.visible = !this.playerVehicle && w !== 'unarmed';
    }
    this.emitHud();
  }

  public cycleCameraMode(): void {
    const order: CameraMode[] = ['chase', 'far', 'hood'];
    this.cameraMode = order[(order.indexOf(this.cameraMode) + 1) % order.length];
    const label =
      this.cameraMode === 'chase' ? 'Góc 3 Gần' : this.cameraMode === 'far' ? 'Góc 3 Xa' : 'Góc Mui Xe';
    this.showToast(`Camera: ${label}`, 'Nhấn V để đổi góc nhìn', 'info');
    this.emitHud();
  }

  public setWeaponWheelOpen(open: boolean): void {
    this.weaponWheelOpen = open;
    this.lastHoverPointerValid = false;
    this.emitHud();
  }

  public switchCharacter(): void {
    const prevChar = this.character;
    this.character = prevChar === 'lucia' ? 'jason' : 'lucia';
    const info = CHARACTERS[this.character];
    const partnerInfo = CHARACTERS[prevChar];

    const applyStyle = (rig: CharacterRig, style: 'lucia' | 'jason') => {
      const isLucia = style === 'lucia';
      if (rig.ponytailGroup) rig.ponytailGroup.visible = isLucia;
      if (rig.quiffGroup) rig.quiffGroup.visible = !isLucia;
      if (rig.torsoGroup) {
        rig.torsoGroup.scale.set(isLucia ? 0.88 : 1, isLucia ? 0.98 : 1, isLucia ? 0.88 : 1);
      }
      const shoulderX = isLucia ? 0.255 : 0.295;
      rig.leftArm.position.x = -shoulderX;
      rig.rightArm.position.x = shoulderX;
      const hipX = isLucia ? 0.115 : 0.128;
      rig.leftLeg.position.x = -hipX;
      rig.rightLeg.position.x = hipX;
    };

    this.playerRig.torsoMat.color.setHex(info.shirtColor);
    this.playerRig.pantsMat.color.setHex(info.pantsColor);
    this.playerRig.skinMat.color.setHex(info.skinColor);
    this.playerRig.hairMat.color.setHex(info.hairColor);
    applyStyle(this.playerRig, this.character);

    this.partnerRig.torsoMat.color.setHex(partnerInfo.shirtColor);
    this.partnerRig.pantsMat.color.setHex(partnerInfo.pantsColor);
    this.partnerRig.skinMat.color.setHex(partnerInfo.skinColor);
    this.partnerRig.hairMat.color.setHex(partnerInfo.hairColor);
    applyStyle(this.partnerRig, prevChar);

    if (!this.playerVehicle) {
      const oldX = this.playerX;
      const oldZ = this.playerZ;
      this.playerX = this.partnerX;
      this.playerZ = this.partnerZ;
      this.partnerX = oldX;
      this.partnerZ = oldZ;
      this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
      this.partnerRig.group.position.set(this.partnerX, 0, this.partnerZ);
    } else {
      // Keep Lucia & Jason seated cleanly after swapping styles inside the vehicle!
      this.mountCharacterInSeat(this.playerRig, this.playerVehicle, this.playerVehicle.rig.driverSeat, true);
      if (this.playerVehicle.rig.passengerSeat) {
        this.mountCharacterInSeat(this.partnerRig, this.playerVehicle, this.playerVehicle.rig.passengerSeat, false);
      }
    }

    if (this.character === 'jason') {
      this.armor = Math.min(100, this.armor + 15);
    }
    this.audio.playCharacterSwitch();
    this.cameraShake = Math.max(this.cameraShake, 0.22);
    this.showToast(`Nhân vật: ${info.name}`, info.perk, 'info');
    this.emitHud();
  }

  public toggleFocus(): void {
    if (!this.focusActive && this.focus > 15) {
      this.focusActive = true;
    } else {
      this.focusActive = false;
    }
    this.emitHud();
  }

  public summonVehicle(requestedType?: VehicleType): void {
    const type = requestedType ?? this.lastSummonType;
    this.lastSummonType = type;
    if (this.vehicleAnim) {
      this.showToast('Đang lên/xuống xe', 'Chờ hoạt cảnh hoàn tất rồi gọi xe', 'info');
      return;
    }
    if (this.playerVehicle && this.playerVehicle.type === type && !requestedType) {
      this.showToast('Đang lái xe này rồi', 'Nhấn F để xuống xe trước khi gọi', 'info');
      return;
    }
    const spec = VEHICLE_SPECS[type];
    const isBoat = isWatercraftType(type);

    // Find safe spawn position (Bến Bạch Đằng dock for boats, near player for land vehicles)
    let sx = this.playerX + Math.cos(this.playerHeading) * 5.2;
    let sz = this.playerZ - Math.sin(this.playerHeading) * 5.2;
    let heading = this.playerHeading;

    if (isBoat) {
      sx = type === 'yacht' ? 210 : 201;
      sz = THREE.MathUtils.clamp(this.playerZ, -95, 95);
      heading = 0;
    } else {
      const candidates: Array<[number, number]> = [
        [this.playerX + Math.cos(this.playerHeading) * 5.2, this.playerZ - Math.sin(this.playerHeading) * 5.2],
        [this.playerX - Math.cos(this.playerHeading) * 5.2, this.playerZ + Math.sin(this.playerHeading) * 5.2],
        [this.playerX - Math.sin(this.playerHeading) * 6.0, this.playerZ - Math.cos(this.playerHeading) * 6.0],
        [this.playerX + Math.sin(this.playerHeading) * 6.0, this.playerZ + Math.cos(this.playerHeading) * 6.0],
      ];
      let found = false;
      for (const [cx, cz] of candidates) {
        if (!this.isInsideBuilding(cx, cz, Math.max(1.8, spec.width * 0.65))) {
          sx = cx;
          sz = cz;
          found = true;
          break;
        }
      }
      if (!found) {
        this.showToast('Không đủ chỗ gọi xe', 'Hãy bước ra mặt đường thoáng hơn', 'warn');
        return;
      }
    }

    // Reuse an existing parked matching vehicle if possible (except hero index 0 mismatch)
    let target = this.vehicles.find(
      (v) => v.type === type && v.isParked && v !== this.playerVehicle && !v.destroyed
    );
    if (!target) {
      target = this.spawnVehicle(
        type,
        sx,
        sz,
        heading,
        spec.defaultColor,
        type === 'police',
        false,
        type === 'taxi'
      );
    }
    target.x = sx;
    target.z = sz;
    target.y = isBoat ? this.city.getWaterSurfaceY(sx, sz, this.elapsed) : 0.04;
    target.vy = 0;
    target.heading = heading;
    target.speed = 0;
    target.lateralVel = 0;
    target.health = target.maxHealth;
    target.destroyed = false;
    target.isParked = true;
    target.leftDoorTarget = hasCarDoors(type) ? 0.42 : 0;
    target.rightDoorTarget = 0;
    target.rig.group.position.set(sx, target.y, sz);
    target.rig.group.rotation.y = heading;

    this.audio.playHorn();
    this.showToast(
      `${spec.name} đã tới!`,
      isBoat ? 'Đã neo tại Bến Bạch Đằng · Bơi hoặc ra bờ sông nhấn F' : 'Nhấn F để mở cửa lên xe',
      'info'
    );
    this.emitHud();
  }

  public useGarage(): void {
    if (!this.isNearGarage()) return;
    if (!this.playerVehicle) {
      this.showToast('Cần lái xe vào xưởng', 'Xưởng Độ Xe Sài Gòn để sửa chữa, sơn màu và độ xe', 'info');
      return;
    }
    this.playerVehicle.speed = 0;
    this.playerVehicle.lateralVel = 0;
    this.washOpen = false;
    this.garageOpen = true;
    this.pointerDown = false;
    this.isAiming = false;
    this.weaponWheelOpen = false;
    this.phoneOpen = false;
    this.keys.clear();
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.emitHud();
  }

  public closeGarage(): void {
    if (!this.garageOpen) return;
    this.garageOpen = false;
    this.lastHoverPointerValid = false;
    this.emitHud();
  }

  public openWashModal(): void {
    if (!this.isNearWashBay()) return;
    if (!this.playerVehicle) {
      this.showToast('Cần lái xe vào vòm rửa', 'Đưa xe vào Rửa Xe Bọt Nước để rửa 3 bước', 'info');
      return;
    }
    this.playerVehicle.speed = 0;
    this.playerVehicle.lateralVel = 0;
    this.garageOpen = false;
    this.washOpen = true;
    this.pointerDown = false;
    this.isAiming = false;
    this.weaponWheelOpen = false;
    this.phoneOpen = false;
    this.keys.clear();
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.emitHud();
  }

  public closeWashModal(): void {
    if (!this.washOpen) return;
    this.washOpen = false;
    this.lastHoverPointerValid = false;
    this.emitHud();
  }

  public garageRepair(): void {
    if (!this.playerVehicle) return;
    const cost = 250;
    if (this.cash < cost) {
      this.showToast('Cần $250', 'Không đủ tiền sửa xe và nạp Nitro', 'warn');
      return;
    }
    this.cash -= cost;
    const baseMax = VEHICLE_SPECS[this.playerVehicle.type].type === 'truck' ? 140 : 100;
    this.playerVehicle.maxHealth = this.getVehicleMaxHealth(baseMax);
    this.playerVehicle.health = this.playerVehicle.maxHealth;
    this.playerVehicle.glassBroken = false;
    if (this.playerVehicle.crackOverlay) this.playerVehicle.crackOverlay.visible = false;
    this.nitro = 100;
    this.audio.playGarageSpray();
    this.spawnShockwave(this.playerVehicle.x, this.playerVehicle.z, 0x4ade80, 0.55);
    this.showToast('Sửa xe hoàn tất!', 'Độ bền 100%, kính nguyên & Bình Nitro đã đầy', 'cash');
    this.emitHud();
  }

  public garagePaint(hex: number): void {
    if (!this.playerVehicle) return;
    const cost = 200;
    if (this.cash < cost) {
      this.showToast('Cần $200', 'Không đủ tiền sơn màu mới', 'warn');
      return;
    }
    this.cash -= cost;
    this.playerVehicle.rig.paintMat.color.setHex(hex);
    this.garageColorIdx = (this.garageColorIdx + 1) % GARAGE_COLORS.length;
    this.audio.playGarageSpray();
    this.spawnShockwave(this.playerVehicle.x, this.playerVehicle.z, hex, 0.5);
    this.showToast('Sơn xe mới hoàn tất!', 'Đã phủ lớp sơn bóng tại Độ Xe Sài Gòn', 'cash');
    this.emitHud();
  }

  public garageUpgrade(kind: 'engine' | 'nitro' | 'armor'): void {
    const key = kind === 'engine' ? 'engineLevel' : kind === 'nitro' ? 'nitroLevel' : 'armorLevel';
    const current = this.upgrades[key];
    if (current >= 3) {
      this.showToast('Đã đạt cấp tối đa', 'Hạng mục này đã nâng cấp bậc 3/3', 'info');
      return;
    }
    const costs = [800, 1600, 2800];
    const cost = costs[current];
    if (this.cash < cost) {
      this.showToast(`Cần $${cost.toLocaleString('en-US')}`, 'Không đủ tiền nâng cấp xe', 'warn');
      return;
    }
    this.cash -= cost;
    this.upgrades[key] = current + 1;
    this.savedStats.upgrades = { ...this.upgrades };
    saveStats(this.savedStats);
    if (kind === 'armor' && this.playerVehicle) {
      const baseMax = this.playerVehicle.type === 'truck' ? 140 : 100;
      this.playerVehicle.maxHealth = this.getVehicleMaxHealth(baseMax);
      this.playerVehicle.health = this.playerVehicle.maxHealth;
    } else if (kind === 'nitro') {
      this.nitro = 100;
    }
    this.audio.playPickup('cash');
    const label = kind === 'engine' ? 'Động Cơ' : kind === 'nitro' ? 'Bình Nitro' : 'Giáp Thân Xe';
    this.showToast(`Nâng cấp ${label} Lv.${this.upgrades[key]}!`, 'Đang phát cắt cảnh lắp ráp cùng 2 thợ máy...', 'cash');
    if (this.playerVehicle) {
      this.garageOpen = false;
      this.startVenueCinematic('tune', this.playerVehicle, kind);
    }
    this.saveGame(false);
    this.emitHud();
  }

  public garageSwapPlate(): void {
    if (this.wantedStars <= 0) {
      this.showToast('Không có lệnh truy nã', 'Hiện CSGT không truy đuổi bạn', 'info');
      return;
    }
    const cost = 1200;
    if (this.cash < cost) {
      this.showToast('Cần $1,200', 'Không đủ tiền đổi biển số giả', 'warn');
      return;
    }
    this.cash -= cost;
    this.wantedStars = Math.max(0, this.wantedStars - 2);
    this.wantedScore = WANTED_TIERS[this.wantedStars].threshold;
    this.wantedEscapeTimer = 0;
    this.wantedCooling = false;
    if (this.wantedStars === 0) this.clearLawUnits();
    this.audio.playGarageSpray();
    this.showToast(
      'Đổi biển số thành công!',
      this.wantedStars === 0 ? 'Đã xóa sạch truy nã CSGT' : `Giảm còn ${this.wantedStars} sao truy nã`,
      'cash'
    );
    this.emitHud();
  }

  public garageWash(): void {
    if (!this.playerVehicle) return;
    const cost = 120;
    if (this.cash < cost) {
      this.showToast('Cần $120', 'Không đủ tiền rửa xe bọt nước', 'warn');
      return;
    }
    this.cash -= cost;
    this.washOpen = false;
    this.washVehicle = this.playerVehicle;
    this.washTimer = 18.0;
    this.audio.playGarageSpray();
    this.startVenueCinematic('wash', this.playerVehicle);
    this.showToast('Bắt đầu rửa xe 3 bước!', 'Phun nước · Bọt tuyết · Xả sạch & chùi khô', 'cash');
    this.saveGame(false);
    this.emitHud();
  }

  private createTuningProp(part: 'engine' | 'nitro' | 'armor' | 'paint'): THREE.Group {
    const g = new THREE.Group();
    if (part === 'engine') {
      const block = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.52, 0.88),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.85 })
      );
      const cover = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.16, 0.68),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.5 })
      );
      cover.position.y = 0.3;
      g.add(block, cover);
    } else if (part === 'nitro') {
      for (const sx of [-0.26, 0.26]) {
        const tank = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.16, 0.82, 12),
          new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.22, metalness: 0.72 })
        );
        tank.rotation.x = Math.PI / 2;
        tank.position.set(sx, 0, 0);
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.12, 0.16, 10),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 })
        );
        cap.rotation.x = Math.PI / 2;
        cap.position.set(sx, 0, -0.46);
        g.add(tank, cap);
      }
    } else {
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.18, 2.2),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.32, metalness: 0.88 })
      );
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.06, 0.35),
        new THREE.MeshBasicMaterial({ color: 0x4ade80 })
      );
      trim.position.y = 0.1;
      g.add(plate, trim);
    }
    return g;
  }

  private startVenueCinematic(kind: 'wash' | 'tune', vehicle: VehicleEntity, tunePart?: 'engine' | 'nitro' | 'armor' | 'paint'): void {
    const returnX = vehicle.x;
    const returnZ = vehicle.z;
    const returnHeading = vehicle.heading;
    const bayX = kind === 'wash' ? this.city.garageWashPos.x : this.city.garagePos.x;
    const bayZ = kind === 'wash' ? this.city.garageWashPos.z : this.city.garagePos.z;
    const bayH = kind === 'wash' ? this.city.garageWashHeading : this.city.garageBayHeading;
    vehicle.speed = 0;
    vehicle.lateralVel = 0;
    vehicle.x = bayX;
    vehicle.z = bayZ;
    vehicle.heading = bayH;
    vehicle.rig.group.position.set(bayX, vehicle.y, bayZ);
    vehicle.rig.group.rotation.y = bayH;
    this.keys.clear();
    this.pointerDown = false;
    this.isAiming = false;
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    let propGroup: THREE.Group | undefined;
    if (kind === 'tune' && tunePart) {
      propGroup = this.createTuningProp(tunePart);
      propGroup.position.set(bayX, vehicle.y + 3.2, bayZ);
      this.scene.add(propGroup);
    }
    this.activeCinematic = {
      kind,
      tunePart,
      vehicle,
      elapsed: 0,
      duration: kind === 'wash' ? 18.0 : 16.0,
      returnX,
      returnZ,
      returnHeading,
      propGroup,
    };
    this.emitHud();
  }

  public skipCinematic(): void {
    if (!this.activeCinematic) return;
    this.finishVenueCinematic(true);
  }

  private finishVenueCinematic(skipped = false): void {
    const cin = this.activeCinematic;
    if (!cin) return;
    const v = cin.vehicle;
    if (cin.kind === 'wash') {
      v.dirtLevel = 0;
      v.rig.paintMat.roughness = 0.06;
      v.rig.paintMat.metalness = 0.72;
      this.washTimer = 0;
      this.washVehicle = null;
      this.city.garageWashNozzleMat.color.setHex(0x38bdf8);
      this.showToast(
        skipped ? 'Đã bỏ qua cắt cảnh rửa xe' : 'Xe sạch bóng như mới!',
        'Đã hoàn tất 3 bước rửa bọt tuyết & lau khô',
        'cash'
      );
    } else {
      if (cin.propGroup) {
        cin.propGroup.removeFromParent();
      }
      this.showToast(
        skipped ? 'Đã bỏ qua cắt cảnh độ xe' : 'Lắp đặt hoàn tất!',
        'Chi tiết mới đã sẵn sàng vận hành',
        'cash'
      );
    }
    // Reset staff back to idle positions
    for (const s of this.washStaffRigs) {
      s.rig.group.position.set(s.baseX, 0.2, s.baseZ);
      s.rig.group.rotation.y = s.baseYaw;
      s.rig.leftArm.rotation.set(0, 0, 0);
      s.rig.rightArm.rotation.set(0, 0, 0);
    }
    for (const s of this.mechStaffRigs) {
      s.rig.group.position.set(s.baseX, 0.2, s.baseZ);
      s.rig.group.rotation.y = s.baseYaw;
      s.rig.leftArm.rotation.set(0, 0, 0);
      s.rig.rightArm.rotation.set(0, 0, 0);
    }
    this.activeCinematic = null;
    this.emitHud();
  }

  private getCinematicHud(): VenueCinematicState | null {
    const cin = this.activeCinematic;
    if (!cin) return null;
    if (cin.kind === 'wash') {
      const idx = cin.elapsed < 6 ? 1 : cin.elapsed < 12 ? 2 : 3;
      const label =
        idx === 1
          ? 'Phun nước áp lực cao toàn xe, đẩy trôi bụi bẩn'
          : idx === 2
            ? 'Phủ bọt tuyết chuyên sâu · 2 nhân viên chà thân xe'
            : 'Phun xả sạch & lau khô đánh bóng sáng loáng';
      return {
        kind: 'wash',
        title: 'Rửa Xe Bọt Nước',
        stepIndex: idx,
        totalSteps: 3,
        stepLabel: label,
        elapsed: cin.elapsed,
        duration: cin.duration,
      };
    }
    const idx = cin.elapsed < 5 ? 1 : cin.elapsed < 11 ? 2 : 3;
    const partLabel =
      cin.tunePart === 'engine'
        ? 'khối động cơ mới'
        : cin.tunePart === 'nitro'
          ? 'cặp bình Nitro kép'
          : 'tấm giáp gia cường';
    const label =
      idx === 1
        ? '2 thợ máy tiếp cận & mở khoang kỹ thuật'
        : idx === 2
          ? `Hạ & lắp đặt ${partLabel} kèm tia lửa siết ốc`
          : 'Đóng nắp, thử máy & xả áp suất hoàn tất';
    return {
      kind: 'tune',
      tunePart: cin.tunePart,
      title: 'Garage Độ Xe Sài Gòn',
      stepIndex: idx,
      totalSteps: 3,
      stepLabel: label,
      elapsed: cin.elapsed,
      duration: cin.duration,
    };
  }

  public openShowroom(): void {
    if (!this.isNearShowroom()) return;
    this.showroomOpen = true;
    this.pointerDown = false;
    this.isAiming = false;
    this.weaponWheelOpen = false;
    this.keys.clear();
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.emitHud();
  }

  public closeShowroom(): void {
    if (!this.showroomOpen) return;
    this.showroomOpen = false;
    this.lastHoverPointerValid = false;
    this.emitHud();
  }

  public showroomBuy(type: VehicleType, price: number): void {
    if (this.ownedVehicles.includes(type)) {
      this.showroomSelect(type);
      return;
    }
    if (this.cash < price) {
      this.showToast(`Cần $${price.toLocaleString('en-US')}`, 'Không đủ tiền mua xe tại Showroom', 'warn');
      return;
    }
    this.cash -= price;
    this.ownedVehicles.push(type);
    this.audio.playPickup('cash');
    this.showToast(`Đã mua ${VEHICLE_SPECS[type].name}!`, 'Xe đã được lưu vào kho Showroom của bạn', 'cash');
    this.saveGame(false);
    this.showroomSelect(type);
  }

  public showroomSelect(type: VehicleType): void {
    if (!this.ownedVehicles.includes(type)) return;
    const spec = VEHICLE_SPECS[type];
    const isBoat = isWatercraftType(type);
    const sx = isBoat ? 201 : this.city.showroomSpawnPos.x;
    const sz = isBoat ? 32 : this.city.showroomSpawnPos.z;
    const sh = isBoat ? 0 : this.city.showroomSpawnPos.heading;
    const v = this.spawnVehicle(type, sx, sz, sh, spec.defaultColor, false);
    v.isParked = true;
    this.showroomOpen = false;
    this.lastHoverPointerValid = false;
    this.audio.playHorn();
    this.showToast(
      `Đã lấy ${spec.name}!`,
      isBoat ? 'Tàu đã neo tại Bến Bạch Đằng' : 'Xe đã đậu sẵn trước cửa Showroom',
      'info'
    );
    this.emitHud();
  }

  public startTestDrive(type: VehicleType): void {
    if (this.testDriveState) {
      this.endTestDrive(false);
    }
    const spec = VEHICLE_SPECS[type];
    const isBoat = isWatercraftType(type);
    const returnX = this.playerVehicle ? this.playerVehicle.x : this.playerX;
    const returnY = this.playerVehicle ? this.playerVehicle.y : this.playerY;
    const returnZ = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
    const returnHeading = this.playerVehicle ? this.playerVehicle.heading : this.playerHeading;

    const sx = isBoat ? 201 : this.city.showroomSpawnPos.x;
    const sz = isBoat ? 32 : this.city.showroomSpawnPos.z;
    const sh = isBoat ? 0 : this.city.showroomSpawnPos.heading;
    const v = this.spawnVehicle(type, sx, sz, sh, spec.defaultColor, false);
    v.isParked = false;
    this.playerVehicle = v;
    this.playerRig.group.visible = false;
    this.playerX = sx;
    this.playerZ = sz;
    this.showroomOpen = false;
    this.phoneOpen = false;
    this.testDriveState = {
      vehicle: v,
      timeLeft: 30,
      total: 30,
      returnX,
      returnY,
      returnZ,
      returnHeading,
    };
    this.audio.playHorn();
    this.showToast(`Lái thử ${spec.name} (30s)`, 'Nhấn Esc để thoát lái thử bất cứ lúc nào', 'info');
    this.emitHud();
  }

  public endTestDrive(notify = true): void {
    const td = this.testDriveState;
    if (!td) return;
    if (this.playerVehicle === td.vehicle) {
      this.playerVehicle = null;
      this.playerRig.group.visible = true;
    }
    const idx = this.vehicles.indexOf(td.vehicle);
    if (idx !== -1) this.vehicles.splice(idx, 1);
    td.vehicle.rig.group.removeFromParent();
    if (td.vehicle.driverRig) td.vehicle.driverRig.group.removeFromParent();
    this.playerX = this.city.showroomPos.x;
    this.playerY = this.city.getGroundHeight(this.city.showroomPos.x, this.city.showroomPos.z).y;
    this.playerZ = this.city.showroomPos.z;
    this.playerHeading = this.city.showroomSpawnPos.heading;
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.testDriveState = null;
    if (notify) {
      this.showToast('Kết thúc lái thử Showroom', 'Bạn có thể mua xe ngay nếu ưng ý', 'info');
    }
    this.emitHud();
  }

  // --- Interactive Smartphone (Key M) ---
  public togglePhone(): void {
    if (this.phase !== 'playing' || this.activeCinematic) return;
    if (this.cameraModeActive) {
      this.exitPhoneCamera();
      return;
    }
    this.phoneOpen = !this.phoneOpen;
    if (this.phoneOpen) {
      this.pointerDown = false;
      this.isAiming = false;
      this.weaponWheelOpen = false;
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    }
    this.emitHud();
  }

  public closePhone(): void {
    if (!this.phoneOpen && !this.cameraModeActive) return;
    this.phoneOpen = false;
    this.cameraModeActive = false;
    this.lastHoverPointerValid = false;
    this.emitHud();
  }

  public enterPhoneCamera(): void {
    this.cameraModeActive = true;
    this.phoneOpen = true;
    this.emitHud();
  }

  public exitPhoneCamera(): void {
    this.cameraModeActive = false;
    this.emitHud();
  }

  public capturePhonePhoto(): void {
    try {
      this.renderer.render(this.scene, this.camera);
      const url = this.renderer.domElement.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `saigon-vi-${Date.now()}.png`;
      a.click();
      this.audio.playPickup('cash');
      this.showToast('Đã chụp ảnh!', 'Ảnh đã lưu về máy của bạn', 'info');
    } catch {
      this.showToast('Không thể chụp ảnh', 'Trình duyệt chặn xuất ảnh canvas', 'warn');
    }
  }

  public toggleFlashlight(): void {
    this.flashlightOn = !this.flashlightOn;
    this.flashlightLight.intensity = this.flashlightOn ? 95 : 0;
    this.showToast(this.flashlightOn ? 'Đã bật đèn pin' : 'Đã tắt đèn pin', '', 'info');
    this.emitHud();
  }

  private pushPhoneMessage(sender: string, text: string, tag: 'event' | 'service' | 'city' = 'city'): void {
    const label = this.formatGameClock().timeOnly;
    this.phoneMessages.unshift({ id: this.nextPhoneMsgId++, sender, text, time: label, tag });
    if (this.phoneMessages.length > 12) this.phoneMessages.length = 12;
  }

  public callPhoneService(service: 'fire' | 'ambulance' | 'taxi' | 'mechanic' | 'personal'): void {
    const px = this.playerVehicle ? this.playerVehicle.x : this.playerX;
    const pz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
    if (service === 'personal') {
      this.summonVehicle();
      this.pushPhoneMessage('Garage', 'Xe cá nhân đã được giao đến cạnh bạn.', 'service');
      this.closePhone();
      return;
    }
    if (service === 'mechanic') {
      if (this.cash < 200) {
        this.showToast('Cần $200', 'Không đủ tiền gọi thợ cứu hộ lưu động', 'warn');
        return;
      }
      this.cash -= 200;
      if (this.playerVehicle) {
        this.playerVehicle.health = this.playerVehicle.maxHealth;
        this.playerVehicle.glassBroken = false;
        this.playerVehicle.dirtLevel = 0;
        if (this.playerVehicle.crackOverlay) this.playerVehicle.crackOverlay.visible = false;
        this.nitro = 100;
        this.audio.playGarageSpray();
        this.showToast('Thợ cứu hộ đã sửa xong!', 'Xe đạt 100% độ bền & sạch kính', 'cash');
      } else {
        this.showToast('Thợ cứu hộ đang tới', 'Không thấy xe bạn đang lái', 'info');
      }
      this.pushPhoneMessage('Cứu Hộ 24/7', 'Kỹ thuật viên đã xử lý xong xe cho bạn.', 'service');
      this.emitHud();
      return;
    }
    if (service === 'taxi') {
      if (this.cash < 80) {
        this.showToast('Cần $80', 'Không đủ tiền gọi Vina Taxi', 'warn');
        return;
      }
      this.cash -= 80;
      const v = this.spawnVehicle('taxi', px + 7, pz + 4, this.playerHeading, 0xf4b91a, false, false, true);
      v.isParked = true;
      this.showToast('Vina Taxi đã tới!', 'Xe đậu ngay gần bạn', 'info');
      this.pushPhoneMessage('Vina Taxi', 'Tài xế đã có mặt tại điểm đón của bạn.', 'service');
      this.closePhone();
      return;
    }
    if (service === 'ambulance') {
      if (this.cash < 150) {
        this.showToast('Cần $150', 'Không đủ phí gọi Cấp Cứu 115', 'warn');
        return;
      }
      this.cash -= 150;
      this.health = 100;
      const amb = this.spawnVehicle('ambulance', px + 9, pz - 4, this.playerHeading, 0xf6f8fb, false);
      amb.hasSiren = true;
      amb.priorityKind = 'ambulance';
      amb.eventGroup = 'priority';
      amb.eventLife = 35;
      this.showToast('Cấp Cứu 115 đã tới!', 'Đã sơ cứu hồi đầy 100% máu', 'cash');
      this.pushPhoneMessage('115 Sài Gòn', 'Xe cấp cứu đã tới hỗ trợ y tế.', 'service');
      this.closePhone();
      return;
    }
    if (service === 'fire') {
      const ft = this.spawnVehicle('firetruck', px - 10, pz + 5, this.playerHeading, 0xdc1e26, false);
      ft.hasSiren = true;
      ft.priorityKind = 'fire';
      ft.eventGroup = 'priority';
      ft.eventLife = 40;
      this.showToast('Cứu Hỏa 114 đang tới!', 'Xe chữa cháy đã có mặt hỗ trợ', 'info');
      this.pushPhoneMessage('Cảnh Sát PCCC 114', 'Đội xe chữa cháy đã điều động tới vị trí bạn.', 'service');
      this.closePhone();
    }
  }

  private formatGameClock(): { label: string; timeOnly: string; period: string } {
    const days = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'CN'];
    const dayStr = days[(this.gameDay - 1) % 7];
    const totalM = Math.floor(this.gameMinute) % 1440;
    const hh = String(Math.floor(totalM / 60)).padStart(2, '0');
    const mm = String(totalM % 60).padStart(2, '0');
    const h = Math.floor(totalM / 60);
    const period =
      h >= 5 && h < 11
        ? 'Buổi Sáng'
        : h >= 11 && h < 14
          ? 'Buổi Trưa'
          : h >= 14 && h < 17
            ? 'Buổi Chiều'
            : h >= 17 && h < 19
              ? 'Hoàng Hôn'
              : h >= 19 && h < 23
                ? 'Buổi Tối'
                : 'Đêm Khuya';
    return { label: `${dayStr} · ${hh}:${mm}`, timeOnly: `${hh}:${mm}`, period };
  }

  private getNguyenHueEventInfo() {
    if (this.nhEventKind === 'none') return null;
    const cx = this.city.nhEvents.center.x;
    const cz = this.city.nhEvents.center.z;
    const px = this.playerVehicle ? this.playerVehicle.x : this.playerX;
    const pz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
    const dist = Math.round(Math.hypot(px - cx, pz - cz));
    const meta =
      this.nhEventKind === 'dating'
        ? { title: 'Ghép Đôi Hẹn Hò', subtitle: 'Giao lưu cuối tuần tại Phố đi bộ', interactLabel: 'Tham gia Ghép Đôi (+$350)' }
        : this.nhEventKind === 'concert'
          ? { title: 'Đêm Nhạc Đường Phố', subtitle: 'Ca sĩ biểu diễn Acoustic trực tiếp', interactLabel: 'Cổ vũ Ca Sĩ (+Follower)' }
          : { title: 'Phố Lễ Hội Sài Gòn', subtitle: 'Gian hàng bán đồ ngày lễ & đèn lồng', interactLabel: 'Mua Quà Lễ Hội (-$100 · +Máu)' };
    return {
      kind: this.nhEventKind,
      title: meta.title,
      subtitle: meta.subtitle,
      phase: this.nhEventPhase,
      interactLabel: meta.interactLabel,
      dist,
      canInteract: this.nhEventPhase === 'active' && !this.playerVehicle && dist < 8.5,
    };
  }

  public interactNguyenHueEvent(): void {
    const ev = this.getNguyenHueEventInfo();
    if (!ev || !ev.canInteract || this.nhEventCooldown > 0) return;
    this.nhEventCooldown = 6;
    if (ev.kind === 'dating') {
      this.addCash(350, 'Ghép đôi thành công!');
      this.savedStats.followers += 180;
      this.showToast('Buổi hẹn hò cực vui!', '+$350 & +180 Follower Sài Gòn Tok', 'cash');
    } else if (ev.kind === 'concert') {
      this.savedStats.followers += 240;
      this.focus = 100;
      this.audio.playPickup('cash');
      this.showToast('Cổ vũ đêm nhạc!', '+240 Follower & hồi đầy Tập Trung', 'info');
    } else {
      if (this.cash < 100) {
        this.showToast('Cần $100', 'Không đủ tiền mua quà ngày lễ', 'warn');
        return;
      }
      this.cash -= 100;
      this.health = 100;
      this.armor = Math.min(100, this.armor + 30);
      this.audio.playPickup('heal');
      this.showToast('Đã mua quà ngày lễ!', 'Hồi đầy máu & +30 giáp', 'cash');
    }
    this.emitHud();
  }

  private clearNguyenHueEventNpcs(): void {
    for (const n of this.nhEventNpcs) {
      n.rig.group.removeFromParent();
    }
    this.nhEventNpcs = [];
    this.city.nhEvents.datingGroup.visible = false;
    this.city.nhEvents.concertGroup.visible = false;
    this.city.nhEvents.holidayGroup.visible = false;
  }

  private spawnNguyenHueEventScene(kind: NguyenHueEventKind): void {
    this.clearNguyenHueEventNpcs();
    if (kind === 'dating') {
      this.city.nhEvents.datingGroup.visible = true;
      for (const s of this.city.nhEvents.datingSpots) {
        const rig = createCharacterModel(0xff4f9a, 0x1e293b, 0xe0b08a, this.textures.contactShadow, {
          hairColor: 0x261810,
          style: 'npc',
        });
        rig.group.position.set(s.x, 0.2, s.z);
        rig.group.rotation.y = s.yaw;
        this.scene.add(rig.group);
        this.nhEventNpcs.push({ rig, baseX: s.x, baseZ: s.z, baseYaw: s.yaw });
      }
    } else if (kind === 'concert') {
      this.city.nhEvents.concertGroup.visible = true;
      const ss = this.city.nhEvents.concertSingerSpot;
      const singer = createCharacterModel(0xfbbf24, 0x0f172a, 0xe6bc96, this.textures.contactShadow, {
        hairColor: 0x1f1410,
        style: 'dancer',
      });
      singer.group.position.set(ss.x, 0.72, ss.z);
      singer.group.rotation.y = ss.yaw;
      this.scene.add(singer.group);
      this.nhEventNpcs.push({ rig: singer, baseX: ss.x, baseZ: ss.z, baseYaw: ss.yaw, isSinger: true });
      for (const cs of this.city.nhEvents.concertCrowdSpots) {
        const rig = createCharacterModel(0x38bdf8, 0x1e293b, 0xd8a882, this.textures.contactShadow, {
          hairColor: 0x261810,
          style: 'npc',
        });
        rig.group.position.set(cs.x, 0.2, cs.z);
        rig.group.rotation.y = cs.yaw;
        this.scene.add(rig.group);
        this.nhEventNpcs.push({ rig, baseX: cs.x, baseZ: cs.z, baseYaw: cs.yaw });
      }
    } else if (kind === 'holiday') {
      this.city.nhEvents.holidayGroup.visible = true;
      for (const hs of this.city.nhEvents.holidaySpots) {
        const rig = createCharacterModel(0xdc2626, 0x1e293b, 0xdca880, this.textures.contactShadow, {
          hairColor: 0x1e1812,
          style: 'npc',
          hasNonLa: true,
        });
        rig.group.position.set(hs.x, 0.2, hs.z);
        rig.group.rotation.y = hs.yaw;
        this.scene.add(rig.group);
        this.nhEventNpcs.push({ rig, baseX: hs.x, baseZ: hs.z, baseYaw: hs.yaw });
      }
    }
  }

  public openBar(): void {
    if (!this.isNearBarCounter()) return;
    this.barOpen = true;
    this.pointerDown = false;
    this.isAiming = false;
    this.weaponWheelOpen = false;
    this.keys.clear();
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.emitHud();
  }

  public closeBar(): void {
    if (!this.barOpen) return;
    this.barOpen = false;
    this.lastHoverPointerValid = false;
    this.emitHud();
  }

  public orderBarDrink(drink: BarDrinkItem): void {
    if (this.cash < drink.price) {
      this.showToast(`Cần $${drink.price}`, 'Không đủ tiền gọi đồ uống tại Bar', 'warn');
      return;
    }
    this.cash -= drink.price;
    this.health = Math.min(100, this.health + drink.heal);
    this.focus = Math.min(100, this.focus + drink.focusGain);
    this.barDrunkLevel = Math.min(1, this.barDrunkLevel + drink.buzz);
    this.audio.playPickup('heal');
    this.showToast(`Đã rót ${drink.name}`, `+${drink.heal} máu · Phê ${Math.round(this.barDrunkLevel * 100)}%`, 'cash');
    this.emitHud();
  }

  public toggleBarDance(): void {
    if (this.playerVehicle) return;
    this.barDancing = !this.barDancing;
    this.barOpen = false;
    this.isAiming = false;
    this.showToast(
      this.barDancing ? 'Đang quẩy hết mình!' : 'Đã dừng nhảy',
      this.barDancing ? 'Nhấn E hoặc di chuyển để dừng nhảy' : 'Quay lại thưởng thức nhạc & đồ uống',
      'info'
    );
    this.emitHud();
  }

  private isNearGarage(): boolean {
    const px = this.playerVehicle ? this.playerVehicle.x : this.playerX;
    const pz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
    return Math.hypot(px - this.city.garagePos.x, pz - this.city.garagePos.z) < 9.5;
  }

  private isNearWashBay(): boolean {
    const px = this.playerVehicle ? this.playerVehicle.x : this.playerX;
    const pz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
    return Math.hypot(px - this.city.garageWashPos.x, pz - this.city.garageWashPos.z) < 8.5;
  }

  private isNearShowroom(): boolean {
    const px = this.playerVehicle ? this.playerVehicle.x : this.playerX;
    const pz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
    return Math.hypot(px - this.city.showroomPos.x, pz - this.city.showroomPos.z) < 9.5;
  }

  private isNearBarCounter(): boolean {
    if (this.playerVehicle) return false;
    return Math.hypot(this.playerX - this.city.barCounterPos.x, this.playerZ - this.city.barCounterPos.z) < 5.5;
  }

  private isNearBarDanceFloor(): boolean {
    if (this.playerVehicle) return false;
    return Math.hypot(this.playerX - this.city.barDanceCenter.x, this.playerZ - this.city.barDanceCenter.z) < 6.2;
  }

  private getNearbyStore(): StoreSpot | null {
    if (this.playerVehicle) return null;
    for (const s of this.city.stores) {
      if (Math.hypot(this.playerX - s.x, this.playerZ - s.z) < 6.5) return s;
    }
    return null;
  }

  public triggerStoreRobbery(): void {
    if (this.activeRobbery || this.playerVehicle) return;
    const store = this.getNearbyStore();
    if (!store) return;
    if (store.cooldown > 0) {
      this.showToast(store.name, `Cửa hàng đang đóng cửa (${Math.ceil(store.cooldown)}s)`, 'info');
      return;
    }
    this.activeRobbery = { store, elapsed: 0, duration: 5.0 };
    this.audio.playWantedUp();
    this.addWantedHeat(28);
    this.showToast(`Đang cướp ${store.name}!`, 'Giữ vị trí trong vòng tròn 5 giây', 'warn');
    this.emitHud();
  }

  private handleInteract(): void {
    if (this.tryBuyFerryTicket()) return;
    const nh = this.getNguyenHueEventInfo();
    if (this.isNearWashBay() && this.playerVehicle) {
      this.openWashModal();
    } else if (this.isNearGarage() && this.playerVehicle) {
      this.useGarage();
    } else if (this.isNearShowroom()) {
      this.openShowroom();
    } else if (this.isNearBarCounter()) {
      this.openBar();
    } else if (this.isNearBarDanceFloor() || this.barDancing) {
      this.toggleBarDance();
    } else if (nh && nh.canInteract) {
      this.interactNguyenHueEvent();
    } else if (this.getNearbyStore() && !this.playerVehicle) {
      this.triggerStoreRobbery();
    } else {
      this.tryStartNearbyMission();
    }
  }

  public applyTimeOfDay(mode: TimeOfDay): void {
    this.timeOfDay = mode;
    const skyMat = this.skyMesh.material as THREE.MeshBasicMaterial;
    if (skyMat.map) skyMat.map.dispose();
    skyMat.map = createSkyGradientTexture(mode);
    skyMat.needsUpdate = true;

    this.updateViceEnvironment(mode);

    if (mode === 'sunset') {
      this.scene.background = new THREE.Color(0xb0536d);
      this.sunLight.color.setHex(0xffbd72);
      this.sunLight.intensity = 2.05;
      this.sunLight.position.set(165, 62, -105);
      this.hemiLight.color.setHex(0xffb49f);
      this.hemiLight.groundColor.setHex(0x31244d);
      this.hemiLight.intensity = 0.52;
      this.fillLight.color.setHex(0x56ccf2);
      this.fillLight.intensity = 0.44;
      this.sunDisc.visible = true;
      (this.sunDisc.material as THREE.MeshBasicMaterial).color.setHex(0xffcf7a);
      this.sunHalo.visible = true;
      (this.sunHalo.material as THREE.SpriteMaterial).color.setHex(0xff925c);
      (this.sunHalo.material as THREE.SpriteMaterial).opacity = 0.84;
      this.sunHalo.scale.set(320, 320, 1);
      (this.dustMotes.material as THREE.PointsMaterial).color.setHex(0xffcf94);
      (this.dustMotes.material as THREE.PointsMaterial).opacity = 0.48;
      this.city.oceanMat.color.setHex(0x0f5678);
      this.city.oceanUniforms.uSunDir.value.set(0.82, 0.34, -0.45).normalize();
      this.city.oceanUniforms.uSunColor.value.setHex(0xffd27d);
      this.city.oceanUniforms.uShallowColor.value.setHex(0x1da8ba);
      this.city.oceanUniforms.uDeepColor.value.setHex(0x0f3b62);
      this.city.oceanUniforms.uSkyTint.value.setHex(0xff9890);
      this.setEmissiveLevel(0.82, 1.95, 2.0, 42);
      if (this.bloomPass) {
        this.bloomPass.threshold = 1.16;
        this.bloomPass.strength = 0.28;
        this.bloomPass.radius = 0.42;
      }
      this.renderer.toneMappingExposure = 1.1;
      for (const c of this.city.clouds) {
        c.mesh.visible = true;
        c.mesh.children.forEach((p) => {
          ((p as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setHex(0xffb5a3);
          ((p as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.36;
        });
      }
    } else if (mode === 'day') {
      this.scene.background = new THREE.Color(0x429ce8);
      this.sunLight.color.setHex(0xfff4db);
      this.sunLight.intensity = 1.92;
      this.sunLight.position.set(130, 165, -75);
      this.hemiLight.color.setHex(0x9bd4ff);
      this.hemiLight.groundColor.setHex(0x524c46);
      this.hemiLight.intensity = 0.62;
      this.fillLight.color.setHex(0x8bd8ff);
      this.fillLight.intensity = 0.38;
      this.sunDisc.visible = false;
      this.sunHalo.visible = true;
      (this.sunHalo.material as THREE.SpriteMaterial).color.setHex(0xfff6d9);
      (this.sunHalo.material as THREE.SpriteMaterial).opacity = 0.54;
      this.sunHalo.scale.set(240, 240, 1);
      (this.dustMotes.material as THREE.PointsMaterial).color.setHex(0xfff7dc);
      (this.dustMotes.material as THREE.PointsMaterial).opacity = 0.32;
      this.city.oceanMat.color.setHex(0x0a7b9c);
      this.city.oceanUniforms.uSunDir.value.set(0.55, 0.72, -0.35).normalize();
      this.city.oceanUniforms.uSunColor.value.setHex(0xfff8df);
      this.city.oceanUniforms.uShallowColor.value.setHex(0x18cbd6);
      this.city.oceanUniforms.uDeepColor.value.setHex(0x085170);
      this.city.oceanUniforms.uSkyTint.value.setHex(0x8ad8ff);
      this.setEmissiveLevel(0.06, 0.32, 0.16, 0);
      if (this.bloomPass) {
        this.bloomPass.threshold = 2.05;
        this.bloomPass.strength = 0.06;
        this.bloomPass.radius = 0.28;
      }
      this.renderer.toneMappingExposure = 1.02;
      for (const c of this.city.clouds) {
        c.mesh.visible = true;
        c.mesh.children.forEach((p) => {
          ((p as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setHex(0xf4f9ff);
          ((p as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.46;
        });
      }
    } else {
      this.scene.background = new THREE.Color(0x0b0a22);
      this.sunLight.color.setHex(0x98afff);
      this.sunLight.intensity = 0.78;
      this.sunLight.position.set(-120, 140, 80);
      this.hemiLight.color.setHex(0x3a2a75);
      this.hemiLight.groundColor.setHex(0x120e26);
      this.hemiLight.intensity = 0.46;
      this.fillLight.color.setHex(0xff4da6);
      this.fillLight.intensity = 0.48;
      this.sunDisc.visible = true;
      (this.sunDisc.material as THREE.MeshBasicMaterial).color.setHex(0xd4e2ff);
      this.sunHalo.visible = true;
      (this.sunHalo.material as THREE.SpriteMaterial).color.setHex(0x9bb5ff);
      (this.sunHalo.material as THREE.SpriteMaterial).opacity = 0.44;
      this.sunHalo.scale.set(190, 190, 1);
      this.city.oceanMat.color.setHex(0x07233f);
      this.city.oceanUniforms.uSunDir.value.set(-0.55, 0.52, 0.45).normalize();
      this.city.oceanUniforms.uSunColor.value.setHex(0xcfe2ff);
      this.city.oceanUniforms.uShallowColor.value.setHex(0x104c75);
      this.city.oceanUniforms.uDeepColor.value.setHex(0x05172e);
      this.city.oceanUniforms.uSkyTint.value.setHex(0x4c3491);
      this.setEmissiveLevel(1.75, 2.55, 2.6, 72);
      if (this.bloomPass) {
        this.bloomPass.threshold = 0.96;
        this.bloomPass.strength = 0.42;
        this.bloomPass.radius = 0.46;
      }
      this.renderer.toneMappingExposure = 1.14;
      for (const c of this.city.clouds) c.mesh.visible = false;
    }

    this.applyFogForCurrentTime();
    this.updateNeonPoolsAndWetness(1.0);
    for (const v of this.vehicles) this.updateVehicleLightsForTime(v.rig);
    this.emitHud();
  }

  private setEmissiveLevel(buildings: number, neon: number, lamps: number, pointInt: number): void {
    for (const m of this.city.buildingEmissiveMats) m.emissiveIntensity = buildings;
    for (const m of this.city.neonTrimMats) m.emissiveIntensity = neon;
    for (const m of this.city.lampBulbMats) m.emissiveIntensity = lamps;
    const enableLights = pointInt > 0;
    for (const pl of this.city.accentLights) {
      pl.visible = enableLights;
      pl.intensity = pointInt;
    }
  }

  public setTouchInput(partial: Partial<TouchInputState>): void {
    this.touchInput = { ...this.touchInput, ...partial };
  }

  public triggerVehicleToggle(): void {
    this.audio.unlock();
    if (this.phase === 'playing') this.toggleVehicle();
  }

  public triggerStartMission(): void {
    this.audio.unlock();
    if (this.phase === 'playing') this.handleInteract();
  }

  public spawnQuickPoliceChase(): void {
    this.audio.unlock();
    if (this.phase !== 'playing') return;
    this.addWantedHeat(85);
    this.showToast('Báo Động Đỏ CSGT!', 'Cảnh sát TP.HCM đang truy đuổi bạn', 'warn');
  }

  private resetPlayerAfterFail(): void {
    this.health = 100;
    this.armor = this.character === 'jason' ? 70 : 50;
    this.focus = 100;
    this.focusActive = false;
    this.nitro = 100;
    this.comboPoints = 0;
    this.comboMultiplier = 1;
    this.comboTimer = 0;
    this.wantedStars = 0;
    this.wantedScore = 0;
    this.wantedCooling = false;
    this.wantedEscapeTimer = 0;
    this.bustedProgress = 0;
    this.clearLawUnits();
    this.activeMission = null;
    this.missionMarkerMesh.visible = false;
    this.clearMissionEnemies();

    this.playerVehicle = null;
    if (this.vehicleAnim) {
      this.vehicleAnim.vehicle.leftDoorTarget = 0;
      this.vehicleAnim.vehicle.rightDoorTarget = 0;
      this.vehicleAnim.vehicle.aiHijackHold = false;
      if (this.vehicleAnim.draggedDriverRig) {
        this.vehicleAnim.draggedDriverRig.group.removeFromParent();
      }
      this.vehicleAnim = null;
    }
    for (const ed of this.ejectedDrivers) {
      ed.rig.group.removeFromParent();
    }
    this.ejectedDrivers = [];
    this.isAiming = false;
    this.lockedTarget = null;
    this.punchTimer = 0;
    this.stamina = 100;
    this.weaponWheelOpen = false;
    this.garageOpen = false;
    this.showroomOpen = false;
    this.barOpen = false;
    this.barDancing = false;
    this.activeRobbery = null;
    this.isCrouching = false;
    this.isSwimming = false;
    this.waterFlooded = false;
    this.floodedToastShown = false;
    this.sprintToggled = false;
    this.rollTimer = 0;
    this.reloadTimer = 0;
    this.magAmmo = {
      unarmed: 0,
      pistol: WEAPONS.pistol.magSize,
      smg: WEAPONS.smg.magSize,
      rifle: WEAPONS.rifle.magSize,
    };
    this.playerX = 148;
    this.playerY = 0;
    this.playerZ = 42;
    this.partnerX = 149.8;
    this.partnerZ = 43.2;
    this.playerVy = 0;
    this.playerHeading = 0;
    this.dismountCharacter(this.playerRig, this.playerX, this.playerY, this.playerZ, this.playerHeading, this.weapon !== 'unarmed');
    this.dismountCharacter(this.partnerRig, this.partnerX, 0, this.partnerZ, this.playerHeading, false);

    const heroCar = this.vehicles[0];
    if (heroCar) {
      heroCar.x = 143.5;
      heroCar.z = 38;
      heroCar.y = 0.04;
      heroCar.speed = 0;
      heroCar.lateralVel = 0;
      heroCar.heading = 0;
      heroCar.health = heroCar.maxHealth;
      heroCar.destroyed = false;
    }
  }

  private addCombo(points: number, reason?: string): void {
    this.comboPoints += points;
    this.comboTimer = 4.2;
    this.comboMultiplier = Math.min(8, 1 + Math.floor(this.comboPoints / 450));
    if (reason) {
      this.showToast(`${reason} +${points}`, `Combo x${this.comboMultiplier}`, 'cash');
    }
  }

  private triggerViceTok(caption: string, followerGain = 180): void {
    const handles = ['@saigon.live', '@quan1.drift', '@ben.thanh', '@bachdang.cam', '@landmark81.vn', '@sg.scanner'];
    const handle = handles[Math.floor(Math.random() * handles.length)];
    this.savedStats.followers += followerGain;
    saveStats(this.savedStats);
    const likesNum = (followerGain * 0.08 + 1.2 + Math.random() * 4.5).toFixed(1);
    this.viceTok = {
      id: this.viceTokSeq++,
      handle,
      caption,
      likes: `${likesNum}K`,
    };
    this.viceTokTimer = 4.2;
  }

  private alertNearbyCivilians(x: number, z: number, radius = 28): void {
    for (const p of this.peds) {
      if (!p.alive || p.isEnemy) continue;
      if (Math.hypot(p.x - x, p.z - z) < radius) {
        p.panicTimer = 5.5 + Math.random() * 2.5;
      }
    }
  }

  private showToast(title: string, subtitle?: string, tone: HudToast['tone'] = 'info'): void {
    this.toast = { id: this.toastSeq++, title, subtitle, tone };
    this.toastTimer = 2.8;
    this.emitHud();
  }

  private addCash(amount: number, reason?: string): void {
    this.cash += amount;
    if (this.cash > this.savedStats.bestCash) {
      this.savedStats.bestCash = this.cash;
      saveStats(this.savedStats);
    }
    if (reason) {
      this.showToast(`+$${amount.toLocaleString('en-US')}`, reason, 'cash');
    }
  }

  private addWantedHeat(points: number): void {
    const prevStars = this.wantedStars;
    // Scale heat smoothly according to GTA 6 progressive tiers (prevents instant jumps from 0 to 4!)
    const maxAllowedJump = prevStars + 1;
    this.wantedScore = Math.min(820, this.wantedScore + points);

    let computed = 0;
    for (let s = 1; s <= 5; s++) {
      if (this.wantedScore >= WANTED_TIERS[s].threshold) computed = s;
    }
    this.wantedStars = Math.min(5, Math.min(computed, maxAllowedJump));
    // Keep score clamped gently if rate-capped at +1 star per single crime
    if (computed > maxAllowedJump) {
      const capScore = WANTED_TIERS[Math.min(5, maxAllowedJump + 1)].threshold - 20;
      this.wantedScore = Math.min(this.wantedScore, capScore);
    }

    this.wantedEscapeTimer = 0;
    this.wantedCooling = false;
    if (this.wantedStars > prevStars) {
      const tier = WANTED_TIERS[this.wantedStars];
      this.audio.playWantedUp();
      this.showToast(
        `Truy Nã ${this.wantedStars} Sao · ${tier.label}`,
        `Độ khó thoát: ${tier.escapeSeconds}s ngoài tầm mắt (${tier.sightRange}m)`,
        'warn'
      );
    }
    this.ensurePoliceCount();
  }

  private ensurePoliceCount(): void {
    if (this.wantedStars <= 0) return;
    const tier = WANTED_TIERS[this.wantedStars];
    const px = this.playerVehicle ? this.playerVehicle.x : this.playerX;
    const pz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
    const playerInSea = this.city.isWater(px, pz) || px > 162;

    if (playerInSea) {
      const boatCount = this.vehicles.filter((v) => v.isPolice && isWatercraftType(v.type) && !v.destroyed).length;
      const desiredBoats = Math.min(this.wantedStars >= 4 ? 3 : 2, tier.maxVehicles + 1);
      if (boatCount < desiredBoats) {
        const sx = THREE.MathUtils.clamp(px + (Math.random() > 0.5 ? 58 : -38), 182, 420);
        const sz = THREE.MathUtils.clamp(pz + (Math.random() > 0.5 ? 55 : -55), -220, 220);
        const pb = this.spawnVehicle(
          'patrol_boat',
          this.city.isWater(sx, sz) ? sx : 212,
          sz,
          Math.atan2(-(px - sx), -(pz - sz)),
          0x162038,
          true
        );
        pb.aiSpeed = 22 + this.wantedStars * 2;
        this.assignNpcDriver(pb, { isCop: true });
      }
      if (this.city.isWater(px, pz)) return;
    }

    const currentCops = this.vehicles.filter((v) => v.isPolice && !isWatercraftType(v.type) && !v.destroyed).length;
    if (currentCops < tier.maxVehicles) {
      const needSwat =
        tier.useSwat &&
        !this.vehicles.some((v) => v.isPolice && v.isSwat && !v.destroyed) &&
        this.wantedStars >= 4;
      const copBikeCount = this.vehicles.filter((v) => v.isPolice && v.isPoliceBike && !v.destroyed).length;
      const needCopBike = !needSwat && this.wantedStars >= 2 && copBikeCount < (this.wantedStars >= 4 ? 2 : 1);
      const angle = Math.random() * Math.PI * 2;
      const dist = needCopBike ? 64 + Math.random() * 24 : 78 + Math.random() * 28;
      const sx = THREE.MathUtils.clamp(px + Math.cos(angle) * dist, -172, 146);
      const sz = THREE.MathUtils.clamp(pz + Math.sin(angle) * dist, -172, 172);
      if (!this.isInsideBuilding(sx, sz, 3.2)) {
        const vType: VehicleType = needSwat ? 'truck' : needCopBike ? 'sportbike' : 'police';
        const vColor = needSwat ? 0x161a24 : needCopBike ? 0xf4f6f9 : 0xf4f6f9;
        const cop = this.spawnVehicle(
          vType,
          sx,
          sz,
          Math.atan2(-(px - sx), -(pz - sz)),
          vColor,
          true,
          needSwat
        );
        cop.isPoliceBike = needCopBike;
        cop.policeRole = needCopBike
          ? 'bike'
          : currentCops === 0
            ? 'intercept'
            : currentCops % 2 === 1
              ? 'flank_l'
              : 'flank_r';
        cop.aiSpeed = needSwat ? 16.5 : needCopBike ? 23.5 : 18.0;
        this.assignNpcDriver(cop, { isCop: !needSwat, isSwat: needSwat });
      }
    }
  }

  private deployFootOfficer(v: VehicleEntity): void {
    const tier = WANTED_TIERS[this.wantedStars];
    if (!tier || this.wantedStars <= 0) return;
    const activeFootCops = this.peds.filter((p) => p.alive && p.isCop).length;
    if (activeFootCops >= tier.maxFootCops) return;
    if ((v.officersDeployed ?? 0) >= (v.isSwat ? 2 : 1)) return;

    const side = (v.officersDeployed ?? 0) === 0 ? -1 : 1;
    const ox = v.x + Math.cos(v.heading) * (side * 2.4);
    const oz = v.z - Math.sin(v.heading) * (side * 2.4);
    const isSwat = Boolean(v.isSwat || (tier.useSwat && activeFootCops >= 2));

    const rig = createCharacterModel(
      isSwat ? 0x141822 : 0xd4b054,
      isSwat ? 0x101319 : 0x6b5a34,
      0xd9ad88,
      this.textures.contactShadow,
      {
        style: isSwat ? 'swat' : 'cop',
        hairColor: 0x1e1612,
      }
    );
    rig.group.position.set(ox, 0.12, oz);
    this.scene.add(rig.group);
    this.peds.push({
      id: this.nextPedId++,
      rig,
      x: ox,
      z: oz,
      baseY: 0.12,
      heading: Math.atan2(-(this.playerX - ox), -(this.playerZ - oz)),
      speed: isSwat ? 4.4 : 3.9,
      isEnemy: true,
      isCop: true,
      isSwat,
      personality: 'walker',
      hp: isSwat ? 95 : 58,
      alive: true,
      respawnTimer: 0,
      walkPhase: 0,
      shootCooldown: isSwat ? 0.65 : 1.0,
      patrolTargetX: ox,
      patrolTargetZ: oz,
    });
    v.officersDeployed = (v.officersDeployed ?? 0) + 1;
    v.deployCooldown = 7.5;
  }

  private clearLawUnits(): void {
    this.peds = this.peds.filter((p) => {
      if (p.isCop) {
        this.scene.remove(p.rig.group);
        return false;
      }
      return true;
    });
    for (const v of this.vehicles) {
      if (v.isPolice) {
        v.officersDeployed = 0;
        v.deployCooldown = 2;
      }
    }
    if (this.chopper) {
      this.chopper.group.visible = false;
      this.chopper.sniperLaser.visible = false;
      this.resetChopperState();
    }
    for (const rb of this.roadblocks) {
      this.scene.remove(rb.rig.group);
    }
    this.roadblocks = [];
  }

  private getVehicleMaxHealth(baseMax: number): number {
    return Math.round(baseMax * (1 + this.upgrades.armorLevel * 0.25));
  }

  private smashRoadblock(rb: { rig: RoadblockRig; x: number; z: number; rotY: number; intact: boolean; phase: number }, byWeapon = false): void {
    if (!rb.intact) return;
    rb.intact = false;
    rb.rig.group.visible = false;
    this.audio.playCrash(byWeapon ? 0.65 : 1.0);
    this.cameraShake = Math.max(this.cameraShake, byWeapon ? 0.22 : 0.42);
    this.addCombo(150, 'Phá chốt chặn CSGT!');
    for (let i = 0; i < 12; i++) {
      const col = i % 2 === 0 ? 0xda251d : i % 3 === 0 ? 0xf4f6f9 : 0xf97316;
      this.spawnParticle(
        rb.x + (Math.random() - 0.5) * 2.2,
        0.65 + Math.random() * 0.6,
        rb.z + (Math.random() - 0.5) * 1.0,
        col,
        (Math.random() - 0.5) * 10,
        3 + Math.random() * 6,
        (Math.random() - 0.5) * 10,
        0.55 + Math.random() * 0.35,
        0.55,
        0.4,
        true
      );
    }
  }

  private updateRoadblocks(dt: number): void {
    const spots: Array<[number, number, number]> = [
      [146, 0, Math.PI / 2], // Đầu Cầu Ba Son
      [70, 0, 0],
      [0, -70, 0],
      [140, 35, 0],
      [70, -35, 0],
    ];
    const desired = this.wantedStars >= 3 ? Math.min(spots.length, this.wantedStars - 1) : 0;

    if (desired === 0 && this.roadblocks.length > 0) {
      for (const rb of this.roadblocks) this.scene.remove(rb.rig.group);
      this.roadblocks = [];
      return;
    }

    while (this.roadblocks.length < desired) {
      const idx = this.roadblocks.length;
      const [bx, bz, rotY] = spots[idx];
      const rig = createRoadblockBarricade();
      const gy = this.city.getGroundHeight(bx, bz).y;
      rig.group.position.set(bx, gy, bz);
      rig.group.rotation.y = rotY;
      this.scene.add(rig.group);
      this.roadblocks.push({ rig, x: bx, z: bz, rotY, intact: true, phase: idx * 1.2 });
    }

    for (const rb of this.roadblocks) {
      if (!rb.intact) continue;
      rb.phase += dt * 7.5;
      const flash = Math.sin(rb.phase) > 0;
      rb.rig.redLamp.color.setHex(flash ? 0xff1e38 : 0x3a0c14);
      rb.rig.blueLamp.color.setHex(flash ? 0x0b1f3a : 0x22aaff);

      if (this.playerVehicle) {
        const d = Math.hypot(this.playerVehicle.x - rb.x, this.playerVehicle.z - rb.z);
        if (d < 3.2) {
          this.smashRoadblock(rb, false);
          const armorDmgMult = Math.pow(0.82, this.upgrades.armorLevel);
          this.playerVehicle.health = Math.max(15, this.playerVehicle.health - 9 * armorDmgMult);
          this.playerVehicle.speed *= 0.72;
        }
      }
    }
  }

  private findClosestSocialNpc(): PedEntity | null {
    if (this.playerVehicle || this.isSwimming) return null;
    let best: PedEntity | null = null;
    let bestD = 5.5;
    for (const p of this.peds) {
      if (!p.alive || p.isCop || p.isEnemy) continue;
      const d = Math.hypot(p.x - this.playerX, p.z - this.playerZ);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  private interactWithNpc(action: 'greet' | 'intimidate'): void {
    if (this.npcInteractCooldown > 0) return;
    const npc = this.findClosestSocialNpc();
    if (!npc) return;
    this.npcInteractCooldown = 3.0;
    npc.heading = Math.atan2(-(this.playerX - npc.x), -(this.playerZ - npc.z));

    const trait = npc.trait ?? 'chill';
    if (action === 'greet') {
      const gain = trait === 'friendly' ? 40 : trait === 'chill' ? 28 : trait === 'grumpy' ? 10 : 20;
      this.savedStats.followers += gain;
      saveStats(this.savedStats);
      this.audio.playPickup('cash');
      const reply =
        trait === 'friendly'
          ? `Vui vẻ vẫy tay chào lại! (+${gain} follower)`
          : trait === 'shy'
          ? `Mỉm cười ngượng ngùng gật đầu (+${gain} follower)`
          : trait === 'grumpy'
          ? `Gật nhẹ cho qua chuyện (+${gain} follower)`
          : `Thoải mái gật đầu chào bạn (+${gain} follower)`;
      this.showToast(`Chào hỏi (${PED_TRAIT_LABELS[trait]})`, reply, 'info');
      this.spawnParticle(npc.x, 1.9, npc.z, trait === 'grumpy' ? 0xf59e0b : 0x38e8ff, 0, 1.8, 0, 0.55, 0.35, 0.5);
    } else {
      if (npc.personality === 'thief') {
        npc.thiefState = 'flee';
        npc.thiefCooldown = 18;
        npc.panicTimer = 9;
        const dropX = npc.x + (Math.random() - 0.5) * 1.4;
        const dropZ = npc.z + (Math.random() - 0.5) * 1.4;
        const mesh = createPickupMesh('cash');
        mesh.position.set(dropX, this.city.getGroundHeight(dropX, dropZ).y, dropZ);
        this.scene.add(mesh);
        this.pickups.push({ kind: 'cash', x: dropX, z: dropZ, value: 450, mesh, alive: true, respawnTimer: 9999 });
        this.audio.playPickup('cash');
        this.showToast('Hô đứng lại thành công!', 'Tên trộm làm rơi túi tiền $450 và bỏ chạy', 'cash');
      } else {
        npc.panicTimer = trait === 'shy' ? 11 : trait === 'bold' ? 3.5 : 7.5;
        this.addWantedHeat(trait === 'grumpy' || trait === 'bold' ? 16 : 10);
        if (this.activeRobbery) {
          this.activeRobbery.elapsed += 1.6;
          this.showToast('Đẩy nhanh phi vụ!', 'Người dân hoảng sợ — tốc độ cướp tăng mạnh', 'warn');
        } else {
          const reactMsg =
            trait === 'shy'
              ? 'Người dân rụt rè hoảng hốt bỏ chạy ngay!'
              : trait === 'grumpy'
              ? 'Cằn nhằn gắt gỏng rồi lùi lại gọi CSGT!'
              : trait === 'bold'
              ? 'Đứng nhìn cứng rắn không hề nao núng (+16 nhiệt)'
              : 'Họ bỏ chạy tán loạn (+10 nhiệt CSGT)';
          this.showToast(`Hăm dọa (${PED_TRAIT_LABELS[trait]})`, reactMsg, 'warn');
        }
      }
    }
    this.emitHud();
  }

  private checkLandmarks(): void {
    const px = this.playerVehicle ? this.playerVehicle.x : this.playerX;
    const pz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
    for (const lm of SAIGON_LANDMARKS) {
      if (this.discoveredLandmarks.has(lm.id)) continue;
      if (Math.hypot(px - lm.x, pz - lm.z) <= lm.radius) {
        this.discoveredLandmarks.add(lm.id);
        this.savedStats.discoveredLandmarks = Array.from(this.discoveredLandmarks);
        this.savedStats.followers += lm.followers;
        this.cash += lm.reward;
        if (this.cash > this.savedStats.bestCash) this.savedStats.bestCash = this.cash;
        saveStats(this.savedStats);
        this.audio.playPickup('mission');
        this.spawnShockwave(px, pz, 0xfacc15, 0.75);
        this.showToast(
          `Check-in: ${lm.name}!`,
          `+$${lm.reward.toLocaleString('en-US')} · +${lm.followers} follower (${this.discoveredLandmarks.size}/${SAIGON_LANDMARKS.length})`,
          'mission'
        );
        this.triggerViceTok(`Check-in ${lm.name} cực nét giữa Sài Gòn!`, 0);
        this.emitHud();
      }
    }
  }

  private getNearestEnterableVehicle(maxDist = 6.2): VehicleEntity | null {
    let best: VehicleEntity | null = null;
    let bestD = Infinity;
    for (const v of this.vehicles) {
      if (v.destroyed) continue;
      const limit = isWatercraftType(v.type) ? Math.max(maxDist, 9.5) : maxDist;
      const d = Math.hypot(v.x - this.playerX, v.z - this.playerZ);
      if (d < limit && d < bestD) {
        bestD = d;
        best = v;
      }
    }
    return best;
  }

  private getDoorWorldPoint(
    v: VehicleEntity,
    side: -1 | 1,
    outwardExtra = 0.78,
    zOffset = 0
  ): [number, number] {
    const spec = VEHICLE_SPECS[v.type];
    const localX = side * (spec.width * 0.5 + outwardExtra);
    const localZ = v.rig.driverSeat.z + zOffset;
    const cosH = Math.cos(v.heading);
    const sinH = Math.sin(v.heading);
    return [v.x + localX * cosH + localZ * sinH, v.z - localX * sinH + localZ * cosH];
  }

  private spawnEjectedDriver(
    v: VehicleEntity,
    side: -1 | 1,
    existingRig?: CharacterRig,
    roleOverride?: 'civilian' | 'cop' | 'swat' | 'guard',
    originOverride?: [number, number, number]
  ): void {
    const rig = existingRig ?? v.driverRig;
    if (!rig) return;
    if (!existingRig) v.driverRig = undefined;
    const role = roleOverride ?? v.driverRole ?? 'civilian';
    const [defaultDx, defaultDz] = this.getDoorWorldPoint(v, side, 0.85, 0.05);
    const dx = originOverride ? originOverride[0] : defaultDx;
    const dy = originOverride ? originOverride[1] : v.y + 0.65;
    const dz = originOverride ? originOverride[2] : defaultDz;
    // Left door outward vector (side = -1 -> car's left -X) and forward vector (-Z local)
    const outX = side * Math.cos(v.heading);
    const outZ = -side * Math.sin(v.heading);
    const fwdX = -Math.sin(v.heading);
    const fwdZ = -Math.cos(v.heading);
    const inWater = isWatercraftType(v.type);
    const groundY = inWater
      ? this.city.getWaterSurfaceY(dx, dz, this.elapsed)
      : this.city.getGroundHeight(dx, dz).y;

    this.scene.add(rig.group);
    rig.group.visible = true;
    rig.group.scale.setScalar(1);
    rig.group.rotation.order = 'YXZ';
    const launchHeading = Math.atan2(outX, outZ);
    rig.group.position.set(dx, Math.max(groundY + 0.35, dy), dz);
    rig.group.rotation.set(-0.32, launchHeading, 0);
    if (rig.torsoGroup) rig.torsoGroup.rotation.set(0, 0, 0);
    if (rig.shadowMesh) rig.shadowMesh.visible = !inWater;
    if (rig.weaponMesh) rig.weaponMesh.visible = false;

    // Throw driver straight outward past the open doorway gap slightly rearward so they tumble IN FULL CAMERA VIEW!
    const launchSpeedOut = inWater ? 5.2 : 3.7;
    const launchSpeedRear = inWater ? -0.4 : -0.65;
    this.ejectedDrivers.push({
      rig,
      x: dx,
      y: Math.max(groundY + 0.38, dy),
      z: dz,
      vx: outX * launchSpeedOut + fwdX * launchSpeedRear + (Math.random() - 0.5) * 0.35,
      vy: inWater ? 3.1 : 2.65,
      vz: outZ * launchSpeedOut + fwdZ * launchSpeedRear + (Math.random() - 0.5) * 0.35,
      heading: launchHeading,
      pitch: -0.32,
      roll: 0,
      bounced: false,
      timer: 0,
      phase: 'air',
      role,
      inWater,
    });
  }

  private updateEjectedDrivers(dt: number): void {
    for (let i = this.ejectedDrivers.length - 1; i >= 0; i--) {
      const ed = this.ejectedDrivers[i];
      ed.timer += dt;

      if (ed.phase === 'air') {
        ed.vy -= 13.8 * dt;
        ed.x += ed.vx * dt;
        ed.z += ed.vz * dt;
        ed.y += ed.vy * dt;
        ed.vx *= Math.pow(0.42, dt);
        ed.vz *= Math.pow(0.42, dt);
        // Dramatic backward tumble flat onto back (pitch -PI/2 using YXZ order)
        ed.pitch = THREE.MathUtils.lerp(ed.pitch, -1.52, Math.min(1, dt * 6.5));
        ed.roll = THREE.MathUtils.lerp(ed.roll, 0.16, Math.min(1, dt * 4.5));

        const gRes = this.resolveBuildingCollision(ed.x, ed.z, 0.45, true, ed.y);
        ed.x = gRes.x;
        ed.z = gRes.z;
        const floorY = ed.inWater
          ? this.city.getWaterSurfaceY(ed.x, ed.z, this.elapsed) - 0.25
          : this.city.getGroundHeight(ed.x, ed.z).y + 0.24;
        if (ed.y <= floorY) {
          ed.y = floorY;
          if (!ed.inWater && !ed.bounced) {
            ed.bounced = true;
            ed.vy = 1.65;
            ed.vx *= 0.65;
            ed.vz *= 0.65;
            this.spawnParticle(ed.x, floorY + 0.08, ed.z, 0xd6dce5, 0, 1.3, 0, 0.55, 0.48, 0.72);
            this.spawnParticle(ed.x + 0.3, floorY + 0.05, ed.z - 0.2, 0xcbd5e1, 0.6, 0.9, -0.4, 0.42, 0.35, 0.6);
          } else {
            if (ed.inWater) {
              this.spawnParticle(ed.x, floorY + 0.55, ed.z, 0xbef6ff, 0, 2.8, 0, 0.5, 0.65, 0.9);
            } else {
              this.spawnParticle(ed.x, floorY + 0.06, ed.z, 0xcbd5e1, 0, 1.0, 0, 0.4, 0.35, 0.6);
            }
            ed.vy = 0;
            ed.phase = 'stunned';
            ed.timer = 0;
          }
        }
        ed.rig.leftArm.rotation.set(-2.25, 0, -0.55);
        ed.rig.rightArm.rotation.set(-2.05, 0, 0.55);
        ed.rig.leftLeg.rotation.set(0.45, 0, -0.22);
        ed.rig.rightLeg.rotation.set(-0.3, 0, 0.22);
      } else if (ed.phase === 'stunned') {
        ed.x += ed.vx * dt;
        ed.z += ed.vz * dt;
        ed.vx *= Math.pow(0.08, dt);
        ed.vz *= Math.pow(0.08, dt);
        const floorY = ed.inWater
          ? this.city.getWaterSurfaceY(ed.x, ed.z, this.elapsed) - 0.25
          : this.city.getGroundHeight(ed.x, ed.z).y + 0.24;
        ed.y = floorY;
        // Slight groggy arm twitch while lying on the road
        const twitch = Math.sin(ed.timer * 7) * 0.12;
        ed.rig.leftArm.rotation.set(-2.0 + twitch, 0, -0.48);
        ed.rig.rightArm.rotation.set(-1.85 - twitch, 0, 0.48);
        if (ed.timer >= (ed.inWater ? 0.65 : 1.55)) {
          ed.phase = 'standup';
          ed.timer = 0;
        }
      } else if (ed.phase === 'standup') {
        const p = Math.min(1, ed.timer / 0.58);
        const s = p * p * (3 - 2 * p);
        const groundY = ed.inWater
          ? this.city.getWaterSurfaceY(ed.x, ed.z, this.elapsed) - 0.25
          : this.city.getGroundHeight(ed.x, ed.z).y;
        ed.y = THREE.MathUtils.lerp(groundY + 0.24, groundY, s);
        ed.pitch = THREE.MathUtils.lerp(-1.52, 0, s);
        ed.roll = THREE.MathUtils.lerp(0.16, 0, s);
        ed.rig.leftArm.rotation.set(THREE.MathUtils.lerp(-2.0, 0, s), 0, 0);
        ed.rig.rightArm.rotation.set(THREE.MathUtils.lerp(-1.85, 0, s), 0, 0);
        ed.rig.leftLeg.rotation.set(0, 0, 0);
        ed.rig.rightLeg.rotation.set(0, 0, 0);
        if (p >= 1) {
          ed.phase = 'flee';
          ed.timer = 0;
        }
      } else {
        // Scramble away from the stolen vehicle!
        const fleeAngle = Math.atan2(ed.x - this.playerX, ed.z - this.playerZ);
        ed.heading = fleeAngle;
        const spd = ed.inWater ? 2.2 : 5.4;
        ed.x += Math.sin(fleeAngle) * spd * dt;
        ed.z += Math.cos(fleeAngle) * spd * dt;
        const gRes = this.resolveBuildingCollision(ed.x, ed.z, 0.45, true, ed.y);
        ed.x = gRes.x;
        ed.z = gRes.z;
        ed.y = ed.inWater
          ? this.city.getWaterSurfaceY(ed.x, ed.z, this.elapsed) - 0.25
          : this.city.getGroundHeight(ed.x, ed.z).y;
        const sw = Math.sin(ed.timer * 13) * 0.8;
        ed.rig.leftLeg.rotation.x = sw;
        ed.rig.rightLeg.rotation.x = -sw;
        ed.rig.leftArm.rotation.x = -sw * 0.85;
        ed.rig.rightArm.rotation.x = sw * 0.85;
        if (ed.timer > 9.0 || Math.hypot(ed.x - this.playerX, ed.z - this.playerZ) > 64) {
          ed.rig.group.removeFromParent();
          this.ejectedDrivers.splice(i, 1);
          continue;
        }
      }

      ed.rig.group.rotation.order = 'YXZ';
      ed.rig.group.position.set(ed.x, ed.y, ed.z);
      ed.rig.group.rotation.set(ed.pitch, ed.heading, ed.roll);
    }
  }

  private updateVehicleAnim(dt: number): boolean {
    const a = this.vehicleAnim;
    if (!a) return false;
    const v = a.vehicle;
    a.timer += dt;

    // Keep vehicle firmly braked & paused while door/carjacking plays out
    v.aiHijackHold = true;
    v.speed = THREE.MathUtils.damp(v.speed, 0, 10, dt);
    v.lateralVel = THREE.MathUtils.damp(v.lateralVel, 0, 10, dt);

    const doorStandZ = a.hasDoors ? 0.34 : 0;
    const [doorX, doorZ] = this.getDoorWorldPoint(v, a.doorSide, 0.82, doorStandZ);
    const [seatWorldX, seatWorldZ] = this.getDoorWorldPoint(v, a.doorSide, -VEHICLE_SPECS[v.type].width * 0.5 + Math.abs(v.rig.driverSeat.x), 0);
    const seatWorldY = v.y + Math.max(0.05, v.rig.driverSeat.y);
    const faceCarHeading = Math.atan2(-(v.x - doorX), -(v.z - doorZ));
    const groundAtDoor = isWatercraftType(v.type)
      ? this.city.getWaterSurfaceY(doorX, doorZ, this.elapsed) - 0.1
      : this.city.getGroundHeight(doorX, doorZ).y;

    if (a.mode === 'enter') {
      if (a.phase === 'approaching') {
        const p = Math.min(1, a.timer / a.duration);
        const s = p * p * (3 - 2 * p);
        this.playerX = THREE.MathUtils.lerp(a.startX, doorX, s);
        this.playerZ = THREE.MathUtils.lerp(a.startZ, doorZ, s);
        this.playerY = THREE.MathUtils.lerp(a.startY, groundAtDoor, s);
        this.playerHeading = Math.atan2(-(doorX - a.startX), -(doorZ - a.startZ));
        if (Math.hypot(doorX - a.startX, doorZ - a.startZ) < 0.25) {
          this.playerHeading = faceCarHeading;
        }
        const sw = Math.sin(this.elapsed * 15) * 0.72;
        this.playerRig.leftLeg.rotation.x = sw;
        this.playerRig.rightLeg.rotation.x = -sw;
        this.playerRig.leftArm.rotation.x = -sw * 0.6;
        this.playerRig.rightArm.rotation.x = sw * 0.6;
        this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
        this.playerRig.group.rotation.set(0, this.playerHeading, 0);

        if (p >= 1) {
          a.timer = 0;
          if (a.hasDoors) {
            a.phase = 'opening_door';
            a.duration = 0.54;
            if (a.doorSide < 0) v.leftDoorTarget = a.isCarjack ? 1.34 : 1.24;
            else v.rightDoorTarget = 1.24;
            this.audio.playDoorOpen();
          } else if (a.isCarjack) {
            a.phase = 'pulling_driver';
            a.duration = 0.96;
          } else {
            a.phase = 'entering';
            a.duration = 0.44;
            a.startX = this.playerX;
            a.startY = this.playerY;
            a.startZ = this.playerZ;
          }
        }
      } else if (a.phase === 'opening_door') {
        const p = Math.min(1, a.timer / a.duration);
        const reach = Math.sin(Math.min(1, p * 1.15) * Math.PI * 0.5);
        // Right hand grasps door handle and swings door wide open!
        this.playerRig.rightArm.rotation.set(-1.45 * reach, 0, -0.22 - reach * 0.35);
        this.playerRig.leftArm.rotation.set(-0.42 * reach, 0, 0.18);
        this.playerRig.leftLeg.rotation.set(0, 0, 0);
        this.playerRig.rightLeg.rotation.set(0, 0, 0);
        if (this.playerRig.torsoGroup) {
          this.playerRig.torsoGroup.rotation.y = -0.28 * p;
          this.playerRig.torsoGroup.rotation.x = 0.14 * reach;
        }
        // Subtle half-step back as the door swings out past you
        const stepBack = Math.sin(p * Math.PI * 0.5) * 0.18;
        this.playerX = doorX - Math.cos(v.heading) * stepBack;
        this.playerZ = doorZ + Math.sin(v.heading) * stepBack;
        this.playerY = groundAtDoor;
        this.playerHeading = faceCarHeading;
        this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
        this.playerRig.group.rotation.set(0, this.playerHeading, 0);

        if (p >= 1) {
          if (this.playerRig.torsoGroup) this.playerRig.torsoGroup.rotation.set(0, 0, 0);
          a.timer = 0;
          a.startX = this.playerX;
          a.startY = this.playerY;
          a.startZ = this.playerZ;
          if (a.isCarjack) {
            a.phase = 'pulling_driver';
            a.duration = 1.18;
          } else {
            a.phase = 'entering';
            a.duration = 0.62;
          }
        }
      } else if (a.phase === 'pulling_driver') {
        const p = Math.min(1, a.timer / a.duration);
        const dragEnd = 0.46;

        // Re-parent live NPC driver to scene on frame 0 so we physically DRAG them out in full view!
        if (!a.draggedDriverRig && !a.ejectedTriggered && v.driverRig) {
          v.rig.group.updateMatrixWorld(true);
          const dr = v.driverRig;
          v.driverRig = undefined;
          dr.group.updateWorldMatrix(true, false);
          dr.group.getWorldPosition(_vec3);
          this.scene.add(dr.group);
          dr.group.visible = true;
          dr.group.scale.setScalar(1);
          dr.group.rotation.order = 'YXZ';
          dr.group.position.copy(_vec3);
          if (dr.weaponMesh) dr.weaponMesh.visible = false;
          if (dr.shadowMesh) dr.shadowMesh.visible = false;
          a.draggedDriverRig = dr;
          a.draggedDriverRole = v.driverRole ?? 'civilian';
          a.draggedDriverStart = [_vec3.x, _vec3.y, _vec3.z];
        }

        if (a.timer < dragEnd) {
          // Stage 1: Player leans into open cabin, grabs driver collar & yanks them sideways out!
          const dp = a.timer / dragEnd;
          const ds = dp * dp * (3 - 2 * dp);
          if (this.playerRig.torsoGroup) {
            this.playerRig.torsoGroup.rotation.x = THREE.MathUtils.lerp(0.55, -0.22, ds);
            this.playerRig.torsoGroup.rotation.y = THREE.MathUtils.lerp(0.18, -0.32, ds);
          }
          this.playerRig.leftArm.rotation.set(-1.65, 0, 0.25);
          this.playerRig.rightArm.rotation.set(-1.65, 0, -0.25);
          this.playerRig.leftLeg.rotation.x = -0.22 * (1 - ds);
          this.playerRig.rightLeg.rotation.x = 0.22 * (1 - ds);
          const leanX = THREE.MathUtils.lerp(doorX + Math.cos(v.heading) * 0.28, doorX - Math.cos(v.heading) * 0.24, ds);
          const leanZ = THREE.MathUtils.lerp(doorZ - Math.sin(v.heading) * 0.28, doorZ + Math.sin(v.heading) * 0.24, ds);
          this.playerX = leanX;
          this.playerZ = leanZ;
          this.playerY = groundAtDoor;
          this.playerHeading = faceCarHeading;
          this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
          this.playerRig.group.rotation.set(0, this.playerHeading, 0);

          if (a.draggedDriverRig && a.draggedDriverStart) {
            const [sx, sy, sz] = a.draggedDriverStart;
            const [pullOutX, pullOutZ] = this.getDoorWorldPoint(v, a.doorSide, 0.92, -0.02);
            const curX = THREE.MathUtils.lerp(sx, pullOutX, ds);
            const curY = THREE.MathUtils.lerp(sy, groundAtDoor + 0.52, ds);
            const curZ = THREE.MathUtils.lerp(sz, pullOutZ, ds);
            const outH = Math.atan2(a.doorSide * Math.cos(v.heading), -a.doorSide * Math.sin(v.heading));
            a.draggedDriverRig.group.position.set(curX, curY, curZ);
            a.draggedDriverRig.group.rotation.set(-0.35 * ds, THREE.MathUtils.lerp(v.heading, outH, ds), 0);
            a.draggedDriverRig.leftArm.rotation.set(-1.9 - Math.sin(dp * 16) * 0.35, 0, -0.4);
            a.draggedDriverRig.rightArm.rotation.set(-1.9 + Math.sin(dp * 16) * 0.35, 0, 0.4);
            a.draggedDriverRig.leftLeg.rotation.set(0.75 * (1 - ds), 0, -0.15);
            a.draggedDriverRig.rightLeg.rotation.set(0.6 * (1 - ds), 0, 0.15);
          }
        } else {
          // Stage 2: Shove & toss the driver tumbling across the asphalt right inside the camera frame!
          if (!a.ejectedTriggered) {
            a.ejectedTriggered = true;
            this.audio.playCarjackScuffle();
            const [pullOutX, pullOutZ] = this.getDoorWorldPoint(v, a.doorSide, 1.05, -0.04);
            this.spawnEjectedDriver(
              v,
              a.doorSide,
              a.draggedDriverRig,
              a.draggedDriverRole,
              [pullOutX, groundAtDoor + 0.58, pullOutZ]
            );
            a.draggedDriverRig = undefined;
            if (v.isPolice) this.addWantedHeat(65);
            else if (v.type === 'ambulance') this.addWantedHeat(45);
            else if (!isWatercraftType(v.type) && v.id > 5) this.addWantedHeat(36);
            this.cameraShake = Math.max(this.cameraShake, 0.26);
          }
          const fp = (a.timer - dragEnd) / Math.max(0.01, a.duration - dragEnd);
          const settle = Math.sin(Math.min(1, fp * 1.4) * Math.PI);
          if (this.playerRig.torsoGroup) {
            this.playerRig.torsoGroup.rotation.x = -0.12 * settle;
            this.playerRig.torsoGroup.rotation.y = THREE.MathUtils.lerp(-0.32, 0, fp);
          }
          this.playerRig.leftArm.rotation.set(THREE.MathUtils.lerp(-1.6, -0.3, fp), 0, 0.18);
          this.playerRig.rightArm.rotation.set(THREE.MathUtils.lerp(-1.6, -0.3, fp), 0, -0.18);
          this.playerRig.leftLeg.rotation.set(0, 0, 0);
          this.playerRig.rightLeg.rotation.set(0, 0, 0);
          const watchX = THREE.MathUtils.lerp(doorX - Math.cos(v.heading) * 0.24, doorX, fp);
          const watchZ = THREE.MathUtils.lerp(doorZ + Math.sin(v.heading) * 0.24, doorZ, fp);
          this.playerX = watchX;
          this.playerZ = watchZ;
          this.playerY = groundAtDoor;
          this.playerHeading = THREE.MathUtils.lerp(faceCarHeading - 0.35, faceCarHeading, fp);
          this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
          this.playerRig.group.rotation.set(0, this.playerHeading, 0);
        }

        if (p >= 1) {
          if (this.playerRig.torsoGroup) this.playerRig.torsoGroup.rotation.set(0, 0, 0);
          a.phase = 'entering';
          a.timer = 0;
          a.duration = 0.62;
          a.startX = this.playerX;
          a.startY = this.playerY;
          a.startZ = this.playerZ;
        }
      } else if (a.phase === 'entering') {
        const p = Math.min(1, a.timer / a.duration);
        const s = p * p * (3 - 2 * p);
        this.playerX = THREE.MathUtils.lerp(a.startX, seatWorldX, s);
        this.playerZ = THREE.MathUtils.lerp(a.startZ, seatWorldZ, s);
        this.playerY = THREE.MathUtils.lerp(a.startY, seatWorldY, s) + (a.isBike ? Math.sin(p * Math.PI) * 0.5 : 0);
        const targetH = v.heading;
        const diffH = normalizeAngle(targetH - faceCarHeading);
        this.playerHeading = normalizeAngle(faceCarHeading + diffH * Math.pow(p, 0.7));
        const stepSw = Math.sin(p * Math.PI * 2) * 0.6;
        this.playerRig.leftLeg.rotation.x = THREE.MathUtils.lerp(stepSw, -1.25, p);
        this.playerRig.rightLeg.rotation.x = THREE.MathUtils.lerp(-stepSw, -1.25, p);
        this.playerRig.leftArm.rotation.x = THREE.MathUtils.lerp(-0.4, -0.9, p);
        this.playerRig.rightArm.rotation.x = THREE.MathUtils.lerp(-0.4, -0.9, p);
        if (this.playerRig.torsoGroup) {
          this.playerRig.torsoGroup.rotation.x = a.hasDoors ? Math.sin(p * Math.PI) * 0.48 : Math.sin(p * Math.PI) * 0.2;
        }
        this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
        this.playerRig.group.rotation.set(0, this.playerHeading, 0);

        if (p >= 1) {
          if (this.playerRig.torsoGroup) this.playerRig.torsoGroup.rotation.set(0, 0, 0);
          if (v.driverRig) {
            v.driverRig.group.removeFromParent();
            v.driverRig = undefined;
          }
          v.driverAlive = false;
          v.driverDeadSwerve = 0;
          v.isParked = false;
          v.playerOwned = true;
          v.highwayRoute = undefined;
          v.ferryRole = undefined;
          v.ferryDock = undefined;
          v.ferryExitTargetZ = undefined;
          v.ferryLocked = false;
          this.isSwimming = false;
          this.waterFlooded = false;
          this.floodedToastShown = false;
          this.playerVehicle = v;
          this.mountCharacterInSeat(this.playerRig, v, v.rig.driverSeat, true);
          if (v.rig.passengerSeat) {
            if (a.hasDoors) v.rightDoorTarget = 1.05;
            this.mountCharacterInSeat(this.partnerRig, v, v.rig.passengerSeat, false);
          } else {
            this.partnerRig.group.visible = false;
          }

          if (a.hasDoors) {
            // Keep cinematic doorway camera until the door slams shut!
            a.phase = 'closing_door';
            a.timer = 0;
            a.duration = 0.48;
            a.doorSlamPlayed = false;
            v.leftDoorTarget = 0;
            v.rightDoorTarget = 0;
            this.audio.playEngineStart();
          } else {
            this.audio.playEngineStart();
            this.finishEnterAnim(v);
          }
        }
      } else if (a.phase === 'closing_door') {
        // Player reaches briefly to pull the door shut; play slam thud right as it latches!
        const p = Math.min(1, a.timer / a.duration);
        this.playerRig.leftArm.rotation.set(-0.95 * (1 - p), 0, 0.35 * (1 - p));
        if (!a.doorSlamPlayed && ((v.leftDoorAngle ?? 0) < 0.24 || a.timer >= a.duration * 0.55)) {
          a.doorSlamPlayed = true;
          this.audio.playDoorSlam();
        }
        if (a.timer >= a.duration) {
          this.finishEnterAnim(v);
        }
      }
      return true;
    }

    // ─── REAL ANIMATED EXIT SEQUENCE ───
    if (a.phase === 'exiting_open') {
      if (a.timer >= a.duration) {
        a.phase = 'exiting_step';
        a.timer = 0;
        a.duration = a.hasDoors ? 0.54 : 0.36;
        const [ex, ez] = a.exitPos;
        const playerExit = this.resolveBuildingCollision(ex, ez, 0.55);
        a.exitPos = [playerExit.x, playerExit.z];
        a.startX = seatWorldX;
        a.startY = seatWorldY;
        a.startZ = seatWorldZ;

        // Dismount player right at the open doorway seat so they visibly step out!
        this.playerVehicle = null;
        v.playerOwned = true;
        v.highwayRoute = undefined;
        v.ferryRole = undefined;
        v.ferryDock = undefined;
        v.ferryExitTargetZ = undefined;
        v.isParked = true;
        v.speed = 0;
        v.lateralVel = 0;
        const ferryZNow = this.city.expansion.ferry.z;
        v.ferryLocked =
          Math.abs(v.x) <= FERRY_DECK_WIDTH / 2 - 0.1 &&
          Math.abs(v.z - ferryZNow) <= FERRY_DECK_LENGTH / 2 + 0.6 &&
          v.y >= FERRY_DECK_Y - 0.7;
        this.dismountCharacter(this.playerRig, seatWorldX, seatWorldY, seatWorldZ, v.heading, false);
        if (v.rig.passengerSeat && this.partnerRig.group.visible) {
          const [pxStart, pzStart] = this.getDoorWorldPoint(v, 1, -VEHICLE_SPECS[v.type].width * 0.5 + Math.abs(v.rig.passengerSeat.x), 0);
          const pExit = this.resolveBuildingCollision(
            playerExit.x + Math.cos(v.heading) * (VEHICLE_SPECS[v.type].width + 1.55),
            playerExit.z - Math.sin(v.heading) * (VEHICLE_SPECS[v.type].width + 1.55),
            0.5
          );
          a.partnerStepStart = [pxStart, seatWorldY, pzStart];
          a.partnerStepEnd = [pExit.x, pExit.z];
          this.dismountCharacter(this.partnerRig, pxStart, seatWorldY, pzStart, v.heading, false);
        }
      }
      return true;
    }

    if (a.phase === 'exiting_step') {
      const p = Math.min(1, a.timer / a.duration);
      const s = p * p * (3 - 2 * p);
      const [ex, ez] = a.exitPos;
      const waterY = this.city.getWaterSurfaceY(ex, ez, this.elapsed);
      const ground = this.city.getGroundHeight(ex, ez);
      const onBridgeExit = this.city.isOnBridge(ex, ez) && v.y >= -0.25;
      const inDeepWater = !onBridgeExit && this.city.isWater(ex, ez) && waterY - ground.y > 0.65;
      const targetExitY = inDeepWater ? waterY - 0.35 : ground.y;

      this.playerX = THREE.MathUtils.lerp(a.startX, ex, s);
      this.playerZ = THREE.MathUtils.lerp(a.startZ, ez, s);
      this.playerY = THREE.MathUtils.lerp(a.startY, targetExitY, s) + (a.isBike ? Math.sin(p * Math.PI) * 0.42 : 0);
      const outHeading = Math.atan2(-(ex - a.startX), -(ez - a.startZ));
      this.playerHeading = normalizeAngle(v.heading + normalizeAngle(outHeading - v.heading) * Math.min(1, p * 1.4));
      const sw = Math.sin(p * Math.PI * 2) * 0.58;
      this.playerRig.leftLeg.rotation.x = THREE.MathUtils.lerp(-1.1, sw, p);
      this.playerRig.rightLeg.rotation.x = THREE.MathUtils.lerp(-1.1, -sw, p);
      this.playerRig.leftArm.rotation.x = -sw * 0.5;
      this.playerRig.rightArm.rotation.x = sw * 0.5;
      if (this.playerRig.torsoGroup) {
        this.playerRig.torsoGroup.rotation.x = a.hasDoors ? Math.sin(p * Math.PI) * 0.42 : 0;
      }
      this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
      this.playerRig.group.rotation.set(0, this.playerHeading, 0);

      if (a.partnerStepStart && a.partnerStepEnd) {
        const [psx, psy, psz] = a.partnerStepStart;
        const [pex, pez] = a.partnerStepEnd;
        const pGround = this.city.getGroundHeight(pex, pez).y;
        this.partnerX = THREE.MathUtils.lerp(psx, pex, s);
        this.partnerZ = THREE.MathUtils.lerp(psz, pez, s);
        const py = THREE.MathUtils.lerp(psy, inDeepWater ? waterY - 0.35 : pGround, s);
        this.partnerRig.group.position.set(this.partnerX, py, this.partnerZ);
        this.partnerRig.leftLeg.rotation.x = sw * 0.8;
        this.partnerRig.rightLeg.rotation.x = -sw * 0.8;
      }

      if (p >= 1) {
        if (this.playerRig.torsoGroup) this.playerRig.torsoGroup.rotation.set(0, 0, 0);
        this.playerRig.leftLeg.rotation.set(0, 0, 0);
        this.playerRig.rightLeg.rotation.set(0, 0, 0);
        this.isSwimming = inDeepWater;
        this.waterFlooded = false;
        this.floodedToastShown = false;
        if (!inDeepWater && this.weapon !== 'unarmed' && this.playerRig.weaponMesh) {
          this.playerRig.weaponMesh.visible = true;
        }
        v.isParked = true;
        v.speed = 0;
        v.lateralVel = 0;
        const ferryZEnd = this.city.expansion.ferry.z;
        if (
          Math.abs(v.x) <= FERRY_DECK_WIDTH / 2 - 0.1 &&
          Math.abs(v.z - ferryZEnd) <= FERRY_DECK_LENGTH / 2 + 0.6 &&
          v.y >= FERRY_DECK_Y - 0.7
        ) {
          v.ferryLocked = true;
        }
        if (a.hasDoors) {
          a.phase = 'exiting_close';
          a.timer = 0;
          a.duration = 0.38;
          a.doorSlamPlayed = false;
          v.leftDoorTarget = 0;
          v.rightDoorTarget = 0;
        } else {
          v.aiHijackHold = false;
          this.vehicleAnim = null;
          this.emitHud();
        }
      }
      return true;
    }

    if (a.phase === 'exiting_close') {
      if (!a.doorSlamPlayed && ((v.leftDoorAngle ?? 0) < 0.24 || a.timer >= a.duration * 0.55)) {
        a.doorSlamPlayed = true;
        this.audio.playDoorSlam();
      }
      if (a.timer >= a.duration) {
        v.aiHijackHold = false;
        this.vehicleAnim = null;
        this.emitHud();
      }
      return true;
    }

    return false;
  }

  private finishEnterAnim(v: VehicleEntity): void {
    v.aiHijackHold = false;
    this.vehicleAnim = null;
    this.targetCameraYaw = v.heading;
    this.targetCameraPitch = 0.24;
    this.showToast(
      `Đã lên ${VEHICLE_SPECS[v.type].name}`,
      isWatercraftType(v.type)
        ? v.type === 'airboat'
          ? 'WASD Lái Airboat · Shift Quạt Nitro · F Xuống'
          : 'WASD Lái thuyền · Shift Sóng Nitro · F Xuống bơi'
        : 'Space Drift · Shift Nitro · V Camera · R Radio',
      'info'
    );
    this.emitHud();
  }

  private toggleVehicle(): void {
    if (this.vehicleAnim) {
      // Allow quick cancel while walking up to door
      if (this.vehicleAnim.mode === 'enter' && this.vehicleAnim.phase === 'approaching') {
        this.vehicleAnim.vehicle.leftDoorTarget = 0;
        this.vehicleAnim.vehicle.rightDoorTarget = 0;
        this.vehicleAnim.vehicle.aiHijackHold = false;
        this.vehicleAnim = null;
      }
      return;
    }

    if (this.playerVehicle) {
      const v = this.playerVehicle;
      const isBoat = isWatercraftType(v.type);
      const isBike = isTwoWheelerType(v.type);
      const doors = hasCarDoors(v.type);
      const spec = VEHICLE_SPECS[v.type];
      const exitOff = isBike || v.type === 'jetski' ? 1.9 : isBoat ? spec.width * 0.5 + 1.5 : spec.width * 0.5 + 1.15;
      const cosH = Math.cos(v.heading);
      const sinH = Math.sin(v.heading);
      // Check driver-side (left) first for GTA 6 realism, then right/rear/front
      const exitCandidates: Array<[number, number]> = [
        [v.x - cosH * exitOff, v.z + sinH * exitOff],
        [v.x + cosH * exitOff, v.z - sinH * exitOff],
        [v.x + sinH * (exitOff + 1.2), v.z + cosH * (exitOff + 1.2)],
        [v.x - sinH * (exitOff + 1.2), v.z - cosH * (exitOff + 1.2)],
      ];
      let chosenExit: [number, number] = [v.x - cosH * exitOff, v.z + sinH * exitOff];
      for (const [cx, cz] of exitCandidates) {
        if (!this.isInsideBuilding(cx, cz, 0.72)) {
          chosenExit = [cx, cz];
          break;
        }
      }
      v.aiHijackHold = true;
      if (doors) {
        v.leftDoorTarget = 1.26;
        if (v.rig.passengerSeat) v.rightDoorTarget = 1.12;
        this.audio.playDoorOpen();
      }
      this.vehicleAnim = {
        mode: 'exit',
        vehicle: v,
        phase: 'exiting_open',
        timer: 0,
        duration: doors ? 0.44 : 0.14,
        startX: v.x,
        startY: v.y,
        startZ: v.z,
        doorSide: -1,
        isCarjack: false,
        ejectedTriggered: false,
        hasDoors: doors,
        isBike,
        isBoat,
        wasAliveDriver: false,
        exitPos: chosenExit,
      };
    } else {
      const near = this.getNearestEnterableVehicle(9.2);
      if (near) {
        const doors = hasCarDoors(near.type);
        const isBike = isTwoWheelerType(near.type);
        const isBoat = isWatercraftType(near.type);
        const wasAliveDriver = Boolean(near.driverRig && near.driverAlive !== false);
        const [doorX, doorZ] = this.getDoorWorldPoint(near, -1, 0.82, doors ? 0.34 : 0);
        const dist = Math.hypot(doorX - this.playerX, doorZ - this.playerZ);

        // Immediately brake & hold the targeted AI vehicle so moving traffic never escapes mid-hijack!
        near.aiHijackHold = true;
        near.speed = 0;
        near.lateralVel = 0;

        this.vehicleAnim = {
          mode: 'enter',
          vehicle: near,
          phase: 'approaching',
          timer: 0,
          duration: THREE.MathUtils.clamp(dist / 8.5, 0.24, 0.52),
          startX: this.playerX,
          startY: this.playerY,
          startZ: this.playerZ,
          doorSide: -1,
          isCarjack: wasAliveDriver,
          ejectedTriggered: false,
          hasDoors: doors,
          isBike,
          isBoat,
          wasAliveDriver,
          exitPos: [doorX, doorZ],
        };
      }
    }
  }

  private getNearbyBeacon(): MissionBeaconInfo | null {
    if (this.activeMission) return null;
    const px = this.playerVehicle ? this.playerVehicle.x : this.playerX;
    const pz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
    for (const b of this.city.beaconMeshes) {
      if (Math.hypot(px - b.info.x, pz - b.info.z) < 7.5) return b.info;
    }
    return null;
  }

  private tryStartNearbyMission(): void {
    const beacon = this.getNearbyBeacon();
    if (beacon) this.startMission(beacon);
  }

  private startMission(beacon: MissionBeaconInfo): void {
    this.audio.playPickup('mission');
    if (beacon.type === 'delivery') {
      this.activeMission = {
        type: 'delivery',
        title: beacon.title,
        objective: 'Lái xe đến Cảng Vice để nhận kiện hàng mật',
        timeLeft: 70,
        stage: 0,
        progress: 0,
        total: 2,
        reward: beacon.reward,
        targetX: -105,
        targetZ: 140,
      };
      this.setMissionMarker(this.activeMission.targetX, this.activeMission.targetZ, 0x26e8ff);
    } else if (beacon.type === 'takedown') {
      this.clearMissionEnemies();
      const spots: Array<[number, number]> = [[20, -20], [50, -20], [20, -50], [50, -50]];
      for (const [ex, ez] of spots) {
        const rig = createCharacterModel(0x181820, 0x2e1a24, 0xd6a07a, this.textures.contactShadow, {
          isEnemy: true,
          hairColor: 0x111111,
        });
        rig.group.position.set(ex, 0.12, ez);
        this.scene.add(rig.group);
        this.peds.push({
          id: this.nextPedId++,
          rig,
          x: ex,
          z: ez,
          heading: 0,
          speed: 3.4,
          isEnemy: true,
          personality: 'walker',
          hp: 65,
          alive: true,
          respawnTimer: 0,
          walkPhase: 0,
          shootCooldown: 0.9 + Math.random(),
          patrolTargetX: ex,
          patrolTargetZ: ez,
        });
      }
      this.activeMission = {
        type: 'takedown',
        title: beacon.title,
        objective: 'Hạ gục 4 tên băng đảng tại Quảng Trường Neon',
        timeLeft: 95,
        stage: 0,
        progress: 0,
        total: 4,
        reward: beacon.reward,
        targetX: 35,
        targetZ: -35,
      };
      this.setMissionMarker(35, -35, 0xff3b5c);
    } else {
      this.addWantedHeat(130);
      this.activeMission = {
        type: 'escape',
        title: beacon.title,
        objective: 'Sống sót và né truy bắt của CSGT & CSCĐ',
        timeLeft: 40,
        stage: 0,
        progress: 0,
        total: 40,
        reward: beacon.reward,
        targetX: this.playerX,
        targetZ: this.playerZ,
      };
      this.missionMarkerMesh.visible = false;
    }
    this.showToast(`Nhiệm Vụ: ${beacon.title}`, beacon.desc, 'mission');
    this.emitHud();
  }

  private setMissionMarker(x: number, z: number, color: number): void {
    this.missionMarkerMesh.position.set(x, 0.08, z);
    this.missionMarkerMesh.visible = true;
    this.missionMarkerMesh.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        ((child as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setHex(color);
      }
    });
  }

  private clearMissionEnemies(): void {
    this.peds = this.peds.filter((p) => {
      if (p.isEnemy) {
        this.scene.remove(p.rig.group);
        return false;
      }
      return true;
    });
  }

  private completeMission(): void {
    if (!this.activeMission) return;
    const reward = this.activeMission.reward;
    const title = this.activeMission.title;
    this.activeMission = null;
    this.missionMarkerMesh.visible = false;
    this.clearMissionEnemies();
    this.wantedScore = Math.max(0, this.wantedScore - 180);
    this.wantedStars = Math.min(5, Math.floor(this.wantedScore / 85));
    this.audio.playPickup('mission');
    this.savedStats.missionsCompleted += 1;
    saveStats(this.savedStats);
    this.addCash(reward, `Hoàn thành: ${title}`);
  }

  private isInsideBuilding(x: number, z: number, radius: number, buildingsOnly = false, entityY = 0): boolean {
    const boxes = this.city.queryColliders(x, z, radius + 0.5);
    for (let i = 0; i < boxes.length; i++) {
      const c = boxes[i];
      if (buildingsOnly && c.isProp) continue;
      if (c.layer === 'bridge' && entityY < 0.15) continue;
      if (c.layer === 'river' && entityY >= 2.2) continue;
      if (x + radius > c.minX && x - radius < c.maxX && z + radius > c.minZ && z - radius < c.maxZ) {
        return true;
      }
    }
    if (!buildingsOnly) {
      const props = this.city.queryPropColliders(x, z, radius + 0.5);
      for (let i = 0; i < props.length; i++) {
        const p = props[i];
        if (p.layer === 'bridge' && entityY < 0.15) continue;
        if (p.layer === 'river' && entityY >= 2.2) continue;
        const dx = x - p.x;
        const dz = z - p.z;
        const minR = radius + p.radius;
        if (dx * dx + dz * dz < minR * minR) return true;
      }
      for (const b of this.city.barrels) {
        if (!b.alive) continue;
        const dx = x - b.x;
        const dz = z - b.z;
        const minR = radius + 0.52;
        if (dx * dx + dz * dz < minR * minR) return true;
      }
    }
    return false;
  }

  private resolveBuildingCollision(
    x: number,
    z: number,
    radius: number,
    allowOcean = true,
    entityY = 0
  ): { x: number; z: number; hit: boolean; hitBarrel?: BarrelEntity } {
    let nx = x;
    let nz = z;
    let hit = false;
    let hitBarrel: BarrelEntity | undefined;

    // Spatial-hash accelerated 3-pass iterative solver (ultra-fast & anti-corner-tunneling)
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      const boxes = this.city.queryColliders(nx, nz, radius + 0.6);
      for (let i = 0; i < boxes.length; i++) {
        const c = boxes[i];
        if (c.layer === 'bridge' && entityY < 0.15) continue;
        if (c.layer === 'river' && entityY >= 2.2) continue;
        if (nx + radius > c.minX && nx - radius < c.maxX && nz + radius > c.minZ && nz - radius < c.maxZ) {
          hit = true;
          moved = true;
          const penLeft = nx + radius - c.minX;
          const penRight = c.maxX - (nx - radius);
          const penTop = nz + radius - c.minZ;
          const penBottom = c.maxZ - (nz - radius);
          const minPen = Math.min(penLeft, penRight, penTop, penBottom);
          if (minPen === penLeft) nx = c.minX - radius;
          else if (minPen === penRight) nx = c.maxX + radius;
          else if (minPen === penTop) nz = c.minZ - radius;
          else nz = c.maxZ + radius;
        }
      }

      // Smooth circle-vs-circle push-out for nearby poles, traffic lights, lamps, trees, flags & cafe umbrellas
      const props = this.city.queryPropColliders(nx, nz, radius + 0.6);
      for (let i = 0; i < props.length; i++) {
        const p = props[i];
        if (p.layer === 'bridge' && entityY < 0.15) continue;
        if (p.layer === 'river' && entityY >= 2.2) continue;
        const dx = nx - p.x;
        const dz = nz - p.z;
        const minR = radius + p.radius;
        const dSq = dx * dx + dz * dz;
        if (dSq < minR * minR) {
          hit = true;
          moved = true;
          const d = Math.sqrt(dSq);
          if (d > 0.0001) {
            const push = minR - d;
            nx += (dx / d) * push;
            nz += (dz / d) * push;
          } else {
            nx += minR;
          }
        }
      }

      // Solid intact explosive barrels (vehicles moving fast can smash & detonate them!)
      for (const b of this.city.barrels) {
        if (!b.alive) continue;
        const dx = nx - b.x;
        const dz = nz - b.z;
        const minR = radius + 0.52;
        if (Math.abs(dx) > minR || Math.abs(dz) > minR) continue;
        const dSq = dx * dx + dz * dz;
        if (dSq < minR * minR) {
          hit = true;
          moved = true;
          if (!hitBarrel) hitBarrel = b;
          const d = Math.sqrt(dSq);
          if (d > 0.0001) {
            const push = minR - d;
            nx += (dx / d) * push;
            nz += (dz / d) * push;
          } else {
            nx += minR;
          }
        }
      }

      // On-foot collision against intact police roadblock barricades
      if (radius <= 0.72) {
        for (const rb of this.roadblocks) {
          if (!rb.intact) continue;
          const dx = nx - rb.x;
          const dz = nz - rb.z;
          const broadR = 3.6 + radius;
          if (Math.abs(dx) > broadR || Math.abs(dz) > broadR) continue;
          const cosR = Math.cos(-rb.rotY);
          const sinR = Math.sin(-rb.rotY);
          const lx = dx * cosR - dz * sinR;
          const lz = dx * sinR + dz * cosR;
          const hw = 2.6 + radius;
          const hd = 0.55 + radius;
          if (Math.abs(lx) < hw && Math.abs(lz) < hd) {
            hit = true;
            moved = true;
            const pxOut = hw - Math.abs(lx);
            const pzOut = hd - Math.abs(lz);
            let nlx = lx;
            let nlz = lz;
            if (pxOut < pzOut) nlx = lx >= 0 ? hw : -hw;
            else nlz = lz >= 0 ? hd : -hd;
            const ic = Math.cos(rb.rotY);
            const is = Math.sin(rb.rotY);
            nx = rb.x + nlx * ic - nlz * is;
            nz = rb.z + nlx * is + nlz * ic;
          }
        }
      }
      if (!moved) break;
    }

    if (allowOcean) {
      if (nx < -420) { nx = -420; hit = true; }
      if (nx > 480) { nx = 480; hit = true; }
      if (nz < -320) { nz = -320; hit = true; }
      if (nz > CAN_GIO_END_Z + 180) { nz = CAN_GIO_END_Z + 180; hit = true; }
    } else {
      if (nx < -194) { nx = -194; hit = true; }
      if (nx > 410) { nx = 410; hit = true; }
      if (nz < -186) { nz = -186; hit = true; }
      if (nz > CAN_GIO_END_Z) { nz = CAN_GIO_END_Z; hit = true; }
    }
    return { x: nx, z: nz, hit, hitBarrel };
  }

  /** Pushes an on-foot actor cleanly out of all nearby vehicle hulls (2-circle oriented capsule). */
  private resolveActorVsVehicles(
    x: number,
    z: number,
    y: number,
    radius: number
  ): { x: number; z: number } {
    let nx = x;
    let nz = z;
    for (const v of this.vehicles) {
      if (v.destroyed) continue;
      if (Math.abs(nx - v.x) > 9.5 || Math.abs(nz - v.z) > 9.5) continue;
      if (Math.abs(v.y - y) > 2.5) continue;
      const spec = VEHICLE_SPECS[v.type];
      const capR = isTwoWheelerType(v.type) ? 0.56 : spec.width * 0.5;
      const off = isTwoWheelerType(v.type) ? spec.length * 0.24 : spec.length * 0.27;
      const fwdX = -Math.sin(v.heading);
      const fwdZ = -Math.cos(v.heading);
      for (const s of [-1, 1]) {
        const cx = v.x + fwdX * off * s;
        const cz = v.z + fwdZ * off * s;
        const dx = nx - cx;
        const dz = nz - cz;
        const minR = radius + capR;
        const dSq = dx * dx + dz * dz;
        if (dSq < minR * minR) {
          const d = Math.sqrt(dSq);
          if (d > 0.0001) {
            const push = minR - d;
            nx += (dx / d) * push;
            nz += (dz / d) * push;
          } else {
            nx += Math.cos(v.heading) * minR;
            nz -= Math.sin(v.heading) * minR;
          }
        }
      }
    }
    return { x: nx, z: nz };
  }

  /**
   * Iterative 3-pass oriented 3-circle vehicle hull collision (front, center, rear along heading)
   * so speeding cars, trucks, motorbikes & riders never tunnel or push back into poles, walls, or railings.
   */
  private resolveVehicleWorldCollision(
    x: number,
    z: number,
    heading: number,
    spec: (typeof VEHICLE_SPECS)[VehicleType],
    allowOcean = true,
    entityY = 0
  ): { x: number; z: number; hit: boolean; hitBarrel?: BarrelEntity } {
    const r = isTwoWheelerType(spec.type) ? 0.62 : spec.width * 0.54;
    const off = Math.max(0, spec.length * 0.5 - r);
    const fwdX = -Math.sin(heading);
    const fwdZ = -Math.cos(heading);
    let nx = x;
    let nz = z;
    let hit = false;
    let hitBarrel: BarrelEntity | undefined;
    for (let pass = 0; pass < 3; pass++) {
      let passMoved = false;
      for (const s of [off, 0, -off]) {
        const cx = nx + fwdX * s;
        const cz = nz + fwdZ * s;
        const res = this.resolveBuildingCollision(cx, cz, r, allowOcean, entityY);
        if (res.hit) {
          hit = true;
          passMoved = true;
          nx = res.x - fwdX * s;
          nz = res.z - fwdZ * s;
          if (res.hitBarrel && !hitBarrel) hitBarrel = res.hitBarrel;
        }
      }
      if (!passMoved) break;
    }
    return { x: nx, z: nz, hit, hitBarrel };
  }

  private spawnParticle(
    x: number,
    y: number,
    z: number,
    color: number,
    vx: number,
    vy: number,
    vz: number,
    maxLife: number,
    scale = 1,
    scaleRate = 0.6,
    spark = false
  ): void {
    if (this.particles.length >= 80) return;
    let mesh = this.particlePool.pop();
    if (!mesh) {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 });
      mesh = new THREE.Mesh(spark ? this.sharedSparkGeo : this.sharedParticleGeo, mat);
      this.scene.add(mesh);
    } else {
      mesh.geometry = spark ? this.sharedSparkGeo : this.sharedParticleGeo;
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(color);
      mat.opacity = 0.85;
      mesh.visible = true;
    }
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(scale);
    this.particles.push({ mesh, vx, vy, vz, life: 0, maxLife, scaleRate });
  }

  private spawnSkidMark(x: number, z: number, heading: number): void {
    if (this.skidMarks.length > 60) {
      const oldest = this.skidMarks.shift()!;
      oldest.mesh.position.set(x, 0.055, z);
      oldest.mesh.rotation.y = heading;
      oldest.life = 6.5;
      this.skidMarks.push(oldest);
      return;
    }
    const mesh = new THREE.Mesh(this.sharedSkidGeo, this.sharedSkidMat);
    mesh.position.set(x, 0.055, z);
    mesh.rotation.y = heading;
    this.scene.add(mesh);
    this.skidMarks.push({ mesh, life: 6.5 });
  }

  private spawnShockwave(x: number, z: number, color: number, maxLife = 0.5): void {
    if (this.shockwaves.length >= 16) return;
    let mesh = this.shockwavePool.pop();
    if (!mesh) {
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      mesh = new THREE.Mesh(this.sharedRingGeo, mat);
      this.scene.add(mesh);
    } else {
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(color);
      mat.opacity = 0.85;
      mesh.visible = true;
    }
    mesh.position.set(x, 0.25, z);
    mesh.scale.setScalar(1);
    this.shockwaves.push({ mesh, life: 0, maxLife });
  }

  private spawnTracer(from: THREE.Vector3, to: THREE.Vector3, color = 0xffe48a): void {
    if (this.tracers.length >= 28) return;
    let line = this.tracerPool.pop();
    if (!line) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
      const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.95 });
      line = new THREE.Line(geo, mat);
      this.scene.add(line);
    } else {
      (line.material as THREE.LineBasicMaterial).color.setHex(color);
      (line.material as THREE.LineBasicMaterial).opacity = 0.95;
      line.visible = true;
    }
    const pos = line.geometry.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    arr[0] = from.x;
    arr[1] = from.y;
    arr[2] = from.z;
    arr[3] = to.x;
    arr[4] = to.y;
    arr[5] = to.z;
    pos.needsUpdate = true;
    this.tracers.push({ line, life: 0.08 });
  }

  private spawnScorchMark(x: number, z: number): void {
    if (this.scorchMarks.length >= 24) {
      const oldest = this.scorchMarks.shift()!;
      oldest.mesh.position.set(x, 0.06, z);
      oldest.mesh.rotation.y = Math.random() * Math.PI * 2;
      oldest.mesh.scale.setScalar(0.85 + Math.random() * 0.45);
      oldest.life = 28;
      this.scorchMarks.push(oldest);
      return;
    }
    const mesh = new THREE.Mesh(this.sharedScorchGeo, this.sharedScorchMat);
    mesh.position.set(x, 0.06, z);
    mesh.rotation.y = Math.random() * Math.PI * 2;
    mesh.scale.setScalar(0.85 + Math.random() * 0.45);
    this.scene.add(mesh);
    this.scorchMarks.push({ mesh, life: 28 });
  }

  private spawnDebrisBurst(x: number, y: number, z: number, count: number): void {
    for (let i = 0; i < count; i++) {
      if (this.debrisList.length >= 42) break;
      const a = Math.random() * Math.PI * 2;
      const spd = 6 + Math.random() * 14;
      let mesh = this.debrisPool.pop();
      if (!mesh) {
        mesh = new THREE.Mesh(this.sharedDebrisGeo, this.sharedDebrisMat);
        this.scene.add(mesh);
      } else {
        mesh.visible = true;
      }
      mesh.position.set(x + (Math.random() - 0.5) * 1.1, y, z + (Math.random() - 0.5) * 1.1);
      mesh.scale.set(0.6 + Math.random() * 1.0, 0.6 + Math.random() * 0.9, 0.6 + Math.random() * 1.1);
      this.debrisList.push({
        mesh,
        vx: Math.cos(a) * spd,
        vy: 6.5 + Math.random() * 11,
        vz: Math.sin(a) * spd,
        rx: (Math.random() - 0.5) * 14,
        ry: (Math.random() - 0.5) * 14,
        rz: (Math.random() - 0.5) * 14,
        life: 2.2 + Math.random() * 1.4,
      });
    }
  }

  private triggerExplosion(x: number, z: number): void {
    const px = this.playerVehicle ? this.playerVehicle.x : this.playerX;
    const pz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
    const distToPlayer = Math.hypot(px - x, pz - z);
    const distScale = THREE.MathUtils.clamp(1 - distToPlayer / 95, 0.22, 1.0);

    this.audio.playExplosion(distScale);
    if (distToPlayer < 48) {
      this.cameraShake = Math.max(this.cameraShake, 1.05 * distScale);
      this.explosionFovKick = Math.max(this.explosionFovKick, 6.5 * distScale);
      if (distToPlayer < 22) this.hitstopTimer = Math.max(this.hitstopTimer, 0.032);
    }

    // Dynamic brief explosion PointLight illuminating surrounding cars & walls
    if (!this.isSoftwareGl) {
      this.flashLight.color.setHex(0xff8e2b);
      this.flashLight.position.set(x, 3.2, z);
      this.flashLight.intensity = 150 * distScale;
      this.flashLightTimer = 0.24;
    }

    this.spawnShockwave(x, z, 0xff8c2b, 0.68);
    this.spawnScorchMark(x, z);
    this.spawnDebrisBurst(x, 1.1, z, 8);
    this.addWantedHeat(65);
    this.addCombo(250, 'Vụ Nổ Liên Hoàn');
    this.alertNearbyCivilians(x, z, 48);
    this.triggerViceTok('Nổ lớn ngay giữa trung tâm TP.HCM!!', 420);

    // Fireball core + bright sparks + billowing dark smoke column
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 4 + Math.random() * 14;
      const isSmoke = i >= 14;
      const col = isSmoke ? 0x26242a : i % 3 === 0 ? 0xffe473 : 0xff6b2b;
      this.spawnParticle(
        x + (Math.random() - 0.5) * 1.2,
        isSmoke ? 1.8 + Math.random() * 1.4 : 1.0,
        z + (Math.random() - 0.5) * 1.2,
        col,
        Math.cos(a) * (isSmoke ? spd * 0.28 : spd),
        isSmoke ? 4.8 + Math.random() * 5.2 : 4 + Math.random() * 12,
        Math.sin(a) * (isSmoke ? spd * 0.28 : spd),
        isSmoke ? 1.25 + Math.random() * 0.65 : 0.52 + Math.random() * 0.4,
        isSmoke ? 1.4 + Math.random() * 0.8 : 0.9 + Math.random() * 1.0,
        isSmoke ? 3.2 : 2.3,
        !isSmoke && i % 4 === 0
      );
    }

    for (const p of this.peds) {
      if (p.alive && Math.hypot(p.x - x, p.z - z) < 11.5) this.eliminatePed(p);
    }
    if (distToPlayer < 9.5) this.applyPlayerDamage(24);

    // Panic nearby vehicles so city reacts like GTA 6!
    for (const v of this.vehicles) {
      if (v === this.playerVehicle || v.destroyed || v.isParked) continue;
      const vd = Math.hypot(v.x - x, v.z - z);
      if (vd < 32 && !v.isPolice) {
        v.speed = Math.min(26, v.speed + 9);
      }
    }

    // Staggered chain-detonation queue (fixes recursive frame-spike bug & feels cinematic!)
    for (const b of this.city.barrels) {
      if (b.alive && Math.hypot(b.x - x, b.z - z) < 8.8) {
        b.alive = false;
        b.respawnTimer = 25;
        b.mesh.visible = false;
        this.pendingExplosions.push({
          x: b.x,
          z: b.z,
          delay: 0.14 + Math.random() * 0.16,
        });
      }
    }
  }

  private eliminatePed(p: PedEntity): void {
    if (!p.alive) return;
    p.alive = false;
    p.respawnTimer = p.isEnemy ? 9999 : 22;
    p.rig.group.visible = false;
    for (let i = 0; i < 7; i++) {
      this.spawnParticle(
        p.x,
        1.1,
        p.z,
        p.isEnemy ? 0xff3b5c : 0xffaa66,
        (Math.random() - 0.5) * 6,
        2 + Math.random() * 4,
        (Math.random() - 0.5) * 6,
        0.38,
        0.65,
        0.2,
        true
      );
    }
    if (p.isCop) {
      this.savedStats.totalTakedowns += 1;
      saveStats(this.savedStats);
      this.addCombo(p.isSwat ? 420 : 280, p.isSwat ? 'Hạ Cảnh Sát Cơ Động' : 'Hạ CSGT TP.HCM');
      this.addWantedHeat(p.isSwat ? 135 : 95);
    } else if (p.isEnemy) {
      this.savedStats.totalTakedowns += 1;
      saveStats(this.savedStats);
      this.addCash(300);
      this.addCombo(350, 'Hạ Gục Mục Tiêu');
      if (this.activeMission && this.activeMission.type === 'takedown') {
        this.activeMission.progress += 1;
        this.activeMission.objective = `Hạ gục băng đảng (${this.activeMission.progress}/${this.activeMission.total})`;
        if (this.activeMission.progress >= this.activeMission.total) this.completeMission();
      }
    } else if (p.personality === 'thief') {
      // Stopping a street thief gives a hero bounty instead of Wanted stars!
      this.addCash(600, 'Thưởng Bắt Trộm!');
      this.addCombo(400, 'Hạ Gọn Tên Trộm');
      this.audio.playPickup('cash');
      this.triggerViceTok('Bắt gọn tên trộm ngay giữa phố Quận 1! +$600', 140);
      p.thiefState = 'prowl';
      p.thiefCooldown = 10;
      if (p.rig.marker) p.rig.marker.visible = false;
    } else {
      this.addWantedHeat(42);
    }
  }

  private applyPlayerDamage(amount: number): void {
    if (this.phase !== 'playing' || this.rollTimer > 0) return;
    const dmgScale = this.character === 'jason' ? 0.85 : 1.0;
    let dmg = amount * dmgScale;
    if (this.armor > 0) {
      const absorbed = Math.min(this.armor, dmg * 0.7);
      this.armor -= absorbed;
      dmg -= absorbed;
    }
    this.health = Math.max(0, this.health - dmg);
    this.cameraShake = Math.max(this.cameraShake, 0.34);
    this.damageFlash = Math.min(0.85, this.damageFlash + Math.max(0.28, dmg / 34));
    if (this.health <= 0) {
      this.phase = 'wasted';
      this.focusActive = false;
      this.audio.playExplosion(0.95);
      this.emitHud();
    }
  }

  private acquireLockTarget(): void {
    // Rockstar GTA 5 PC Free Aim: never hijack the player's crosshair with a floating yellow lock-on box!
    this.lockedTarget = null;
  }

  private resetChopperState(): void {
    this.chopperHp = this.chopperMaxHp;
    this.chopperCrashing = false;
    this.chopperCrashTimer = 0;
    this.chopperRespawnTimer = 0;
    this.chopperHitFlashTimer = 0;
    this.leftGunnerAlive = true;
    this.leftGunnerHp = 65;
    this.leftGunnerCooldown = 1.6;
    this.leftGunnerBurstLeft = 0;
    this.leftGunnerMuzzleTimer = 0;
    this.rightGunnerAlive = true;
    this.rightGunnerHp = 55;
    this.rightGunnerCooldown = 3.2;
    this.rightGunnerAimTimer = 0;
    this.rightGunnerMuzzleTimer = 0;
    if (this.chopper) {
      this.chopper.leftGunner.group.visible = true;
      this.chopper.leftGunner.muzzleFlash.visible = false;
      this.chopper.rightGunner.group.visible = true;
      this.chopper.rightGunner.muzzleFlash.visible = false;
      this.chopper.sniperLaser.visible = false;
      this.chopper.engineFire.visible = false;
      this.chopper.hullMat.emissive.setHex(0x000000);
      this.chopper.hullMat.emissiveIntensity = 0;
      this.chopper.group.rotation.z = 0;
    }
  }

  private spawnFallingGunner(origin: THREE.Vector3, isSniper: boolean): void {
    const g = new THREE.Group();
    const vestMat = new THREE.MeshStandardMaterial({ color: isSniper ? 0x3b1f2b : 0x1e293b, roughness: 0.7 });
    const helmetMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.3), vestMat);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 8, 6), helmetMat);
    head.position.y = 0.56;
    g.add(body, head);
    g.position.copy(origin);
    this.scene.add(g);
    this.fallingGunners.push({
      group: g,
      vx: (Math.random() - 0.5) * 4.5,
      vy: 2.5,
      vz: (Math.random() - 0.5) * 4.5,
      rx: (Math.random() > 0.5 ? 1 : -1) * 5.2,
      rz: (Math.random() > 0.5 ? 1 : -1) * 4.2,
      life: 4.0,
    });
  }

  private getChopperHit(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    minT: number,
    maxT: number
  ): { t: number; part: 'hull' | 'tail' | 'leftGunner' | 'rightGunner'; isCrit: boolean } | null {
    if (!this.chopper || !this.chopper.group.visible || this.chopperCrashing) return null;
    this.chopper.group.updateMatrixWorld(true);

    let bestT = maxT;
    let bestPart: 'hull' | 'tail' | 'leftGunner' | 'rightGunner' | null = null;
    let isCrit = false;

    // 1. Independently shootable side gunners (checked first so you can snipe them right off the skids!)
    if (this.leftGunnerAlive && this.chopper.leftGunner.group.visible) {
      this.chopper.leftGunner.headGroup.getWorldPosition(_gunnerHeadWorld);
      const tH = this.intersectRaySphere(ox, oy, oz, dx, dy, dz, _gunnerHeadWorld.x, _gunnerHeadWorld.y, _gunnerHeadWorld.z, 0.56, bestT);
      if (tH >= minT && tH < bestT) {
        bestT = tH;
        bestPart = 'leftGunner';
        isCrit = true;
      }
      this.chopper.leftGunner.torsoGroup.getWorldPosition(_gunnerBodyWorld);
      const tB = this.intersectRaySphere(ox, oy, oz, dx, dy, dz, _gunnerBodyWorld.x, _gunnerBodyWorld.y, _gunnerBodyWorld.z, 0.96, bestT);
      if (tB >= minT && tB < bestT) {
        bestT = tB;
        bestPart = 'leftGunner';
        isCrit = false;
      }
    }
    if (this.rightGunnerAlive && this.chopper.rightGunner.group.visible) {
      this.chopper.rightGunner.headGroup.getWorldPosition(_gunnerHeadWorld);
      const tH = this.intersectRaySphere(ox, oy, oz, dx, dy, dz, _gunnerHeadWorld.x, _gunnerHeadWorld.y, _gunnerHeadWorld.z, 0.56, bestT);
      if (tH >= minT && tH < bestT) {
        bestT = tH;
        bestPart = 'rightGunner';
        isCrit = true;
      }
      this.chopper.rightGunner.torsoGroup.getWorldPosition(_gunnerBodyWorld);
      const tB = this.intersectRaySphere(ox, oy, oz, dx, dy, dz, _gunnerBodyWorld.x, _gunnerBodyWorld.y, _gunnerBodyWorld.z, 0.96, bestT);
      if (tB >= minT && tB < bestT) {
        bestT = tB;
        bestPart = 'rightGunner';
        isCrit = false;
      }
    }

    // 2. Tail Rotor critical hitbox (2.2x damage!)
    _chopperTailWorld.set(0.3, 1.12, 7.35);
    this.chopper.group.localToWorld(_chopperTailWorld);
    const tTail = this.intersectRaySphere(ox, oy, oz, dx, dy, dz, _chopperTailWorld.x, _chopperTailWorld.y, _chopperTailWorld.z, 2.35, bestT);
    if (tTail >= minT && tTail < bestT) {
      bestT = tTail;
      bestPart = 'tail';
      isCrit = true;
    }

    // 3. Seamless overlapping fuselage/nose/belly/rotor-hub/tail-boom spheres (zero blind gaps from underneath!)
    _chopperNoseWorld.set(0, -0.1, -2.15);
    this.chopper.group.localToWorld(_chopperNoseWorld);
    _chopperBodyWorld.set(0, -0.15, 0.25);
    this.chopper.group.localToWorld(_chopperBodyWorld);
    _chopperBoomWorld.set(0, 0.25, 3.6);
    this.chopper.group.localToWorld(_chopperBoomWorld);
    _chopperRearBoomWorld.set(0, 0.52, 5.8);
    this.chopper.group.localToWorld(_chopperRearBoomWorld);
    _gunnerMuzzleWorld.set(0, 1.35, -0.2);
    this.chopper.group.localToWorld(_gunnerMuzzleWorld);

    const hullSpheres: Array<[THREE.Vector3, number]> = [
      [_chopperNoseWorld, 2.25],
      [_chopperBodyWorld, 3.0],
      [_chopperBoomWorld, 2.05],
      [_chopperRearBoomWorld, 1.95],
      [_gunnerMuzzleWorld, 1.75],
    ];
    for (const [pt, rad] of hullSpheres) {
      const tHull = this.intersectRaySphere(ox, oy, oz, dx, dy, dz, pt.x, pt.y, pt.z, rad, bestT);
      if (tHull >= minT && tHull < bestT) {
        bestT = tHull;
        bestPart = 'hull';
        isCrit = false;
      }
    }

    return bestPart ? { t: bestT, part: bestPart, isCrit } : null;
  }

  private getVehicleDriverHit(
    v: VehicleEntity,
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    minT: number,
    maxT: number
  ): { t: number; isHeadshot: boolean } | null {
    if (v === this.playerVehicle || v.destroyed || !v.driverRig || v.driverAlive === false) return null;
    const distApprox = Math.hypot(v.x - ox, v.y + 1.2 - oy, v.z - oz);
    if (distApprox > maxT + 4) return null;
    v.rig.group.updateMatrixWorld(true);
    const scale = v.rig.driverSeat.scale || 0.78;
    const headR = Math.max(0.38, 0.5 * scale);
    const bodyR = Math.max(0.46, 0.62 * scale);

    if (v.driverRig.headGroup) {
      v.driverRig.headGroup.getWorldPosition(_driverHeadWorld);
      const tHead = this.intersectRaySphere(
        ox, oy, oz, dx, dy, dz,
        _driverHeadWorld.x, _driverHeadWorld.y, _driverHeadWorld.z,
        headR, maxT
      );
      if (tHead >= minT && tHead < maxT) {
        return { t: tHead, isHeadshot: true };
      }
    }
    if (v.driverRig.torsoGroup) {
      v.driverRig.torsoGroup.getWorldPosition(_driverBodyWorld);
      const tBody = this.intersectRaySphere(
        ox, oy, oz, dx, dy, dz,
        _driverBodyWorld.x, _driverBodyWorld.y + 0.06, _driverBodyWorld.z,
        bodyR, maxT
      );
      if (tBody >= minT && tBody < maxT) {
        return { t: tBody, isHeadshot: false };
      }
    }
    // 4-wheel cars: shooting front windshield or side cabin glass penetrates & strikes the driver!
    if (!isTwoWheelerType(v.type) && !isWatercraftType(v.type)) {
      const vSpec = VEHICLE_SPECS[v.type];
      const hw = vSpec.width * 0.46;
      const hl = vSpec.length * 0.34;
      const cabinMinY = v.y + Math.max(0.75, vSpec.height * 0.48);
      const cabinMaxY = v.y + Math.max(1.38, vSpec.height * 0.96);
      const tGlass = this.intersectRayAABB(
        ox, oy, oz, dx, dy, dz,
        v.x - hw, cabinMinY, v.z - hl,
        v.x + hw, cabinMaxY, v.z + hl,
        minT, maxT
      );
      if (tGlass < maxT) {
        const hitY = oy + dy * tGlass;
        return { t: tGlass, isHeadshot: hitY > cabinMinY + (cabinMaxY - cabinMinY) * 0.55 };
      }
    }
    return null;
  }

  private validateAndTrackLockTarget(_dt: number): void {
    // Pure Rockstar GTA 5 PC / GTA 6 Free-Aim hover check: exact center ray turns center dot red when over any shootable target!
    this.lockedTarget = null;
    if (this.phase !== 'playing' || this.weapon === 'unarmed') {
      this.crosshairTarget = 'none';
      return;
    }

    _rayOrigin.copy(this.camera.position);
    this.camera.getWorldDirection(_rayDir);
    const px = this.playerVehicle ? this.playerVehicle.x : this.playerX;
    const py = this.playerVehicle ? this.playerVehicle.y + 1.25 : this.playerY + 1.25;
    const pz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
    const projDist = (px - _rayOrigin.x) * _rayDir.x + (py - _rayOrigin.y) * _rayDir.y + (pz - _rayOrigin.z) * _rayDir.z;
    const minRayT = Math.max(this.playerVehicle ? 1.8 : 0.45, projDist + (this.playerVehicle ? 1.6 : 0.35));
    const maxRange = Math.max(WEAPONS[this.weapon].range + 95, 175);
    let bestT = maxRange;
    let kind: 'none' | 'enemy' | 'vehicle' | 'chopper' | 'object' = 'none';

    // Occlusion by buildings
    for (const c of this.city.colliders) {
      const t = this.intersectRayAABB(
        _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
        _rayDir.x, _rayDir.y, _rayDir.z,
        c.minX, 0, c.minZ,
        c.maxX, c.height + 0.5, c.maxZ,
        minRayT, bestT
      );
      if (t < bestT) bestT = t;
    }

    // Police helicopter & its 2 side gunners
    const chHit = this.getChopperHit(
      _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
      _rayDir.x, _rayDir.y, _rayDir.z,
      minRayT, bestT
    );
    if (chHit) {
      bestT = chHit.t;
      kind = chHit.part === 'leftGunner' || chHit.part === 'rightGunner' ? 'enemy' : 'chopper';
    }

    // Pedestrians / Cops / Enemies
    for (const p of this.peds) {
      if (!p.alive) continue;
      const baseY = p.baseY ?? 0.12;
      const tHead = this.intersectRaySphere(
        _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
        _rayDir.x, _rayDir.y, _rayDir.z,
        p.x, baseY + 1.62, p.z,
        0.30, bestT
      );
      if (tHead < bestT && tHead >= minRayT) {
        bestT = tHead;
        kind = 'enemy';
        continue;
      }
      const tBody = this.intersectRayAABB(
        _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
        _rayDir.x, _rayDir.y, _rayDir.z,
        p.x - 0.36, baseY, p.z - 0.36,
        p.x + 0.36, baseY + 1.48, p.z + 0.36,
        minRayT, bestT
      );
      if (tBody < bestT) {
        bestT = tBody;
        kind = 'enemy';
      }
    }

    // Explosive barrels
    for (const b of this.city.barrels) {
      if (!b.alive) continue;
      const t = this.intersectRayAABB(
        _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
        _rayDir.x, _rayDir.y, _rayDir.z,
        b.x - 0.56, 0.05, b.z - 0.56,
        b.x + 0.56, 1.45, b.z + 0.56,
        minRayT, bestT
      );
      if (t < bestT) {
        bestT = t;
        kind = 'object';
      }
    }

    // Vehicles & Shootable Drivers inside cabins/windshields (driver tested BEFORE car hull!)
    for (const v of this.vehicles) {
      if (v === this.playerVehicle || v.destroyed) continue;
      const drvHit = this.getVehicleDriverHit(
        v, _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
        _rayDir.x, _rayDir.y, _rayDir.z,
        minRayT, bestT
      );
      if (drvHit) {
        bestT = drvHit.t;
        kind = 'enemy';
        continue;
      }
      const vSpec = VEHICLE_SPECS[v.type];
      const hw = Math.max(vSpec.width, vSpec.length) * 0.42;
      const vh = v.type === 'bus' ? 2.6 : v.type === 'truck' || v.type === 'ambulance' ? 2.15 : isTwoWheelerType(v.type) ? 1.1 : v.type === 'suv' ? 1.65 : 1.18;
      const t = this.intersectRayAABB(
        _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
        _rayDir.x, _rayDir.y, _rayDir.z,
        v.x - hw, v.y, v.z - hw,
        v.x + hw, v.y + vh, v.z + hw,
        minRayT, bestT
      );
      if (t < bestT) {
        bestT = t;
        kind = 'vehicle';
      }
    }

    // CSGT Roadblocks
    for (const rb of this.roadblocks) {
      if (!rb.intact) continue;
      const t = this.intersectRayAABB(
        _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
        _rayDir.x, _rayDir.y, _rayDir.z,
        rb.x - 2.6, 0, rb.z - 2.6,
        rb.x + 2.6, 1.35, rb.z + 2.6,
        minRayT, bestT
      );
      if (t < bestT) {
        bestT = t;
        kind = 'object';
      }
    }

    this.crosshairTarget = kind;
  }

  private performPunch(): void {
    if (this.playerVehicle || this.fireCooldown > 0 || this.rollTimer > 0) return;
    this.fireCooldown = WEAPONS.unarmed.fireRate;
    this.punchTimer = 0.24;
    this.punchSide = this.punchSide === 1 ? -1 : 1;

    const originX = this.playerX;
    const originZ = this.playerZ;
    const aimYaw = this.isAiming ? this.cameraYaw : this.playerHeading;
    const fwdX = -Math.sin(aimYaw);
    const fwdZ = -Math.cos(aimYaw);

    let target: { x: number; y: number; z: number; kind: 'ped' | 'barrel'; ref: PedEntity | BarrelEntity } | null = null;
    let bestDist = 3.2;

    if (this.lockedTarget && this.lockedTarget.ref.alive) {
      const lr = this.lockedTarget.ref;
      const ld = Math.hypot(lr.x - originX, lr.z - originZ);
      if (ld <= 3.9) {
        target = {
          x: lr.x,
          y: this.lockedTarget.kind === 'ped' ? 1.25 : 0.7,
          z: lr.z,
          kind: this.lockedTarget.kind,
          ref: lr,
        };
      }
    }

    if (!target) {
      for (const p of this.peds) {
        if (!p.alive) continue;
        const dx = p.x - originX;
        const dz = p.z - originZ;
        const d = Math.hypot(dx, dz);
        if (d < bestDist) {
          const dot = d > 0.1 ? (dx * fwdX + dz * fwdZ) / d : 1;
          if (dot > 0.08) {
            bestDist = d;
            target = { x: p.x, y: 1.25, z: p.z, kind: 'ped', ref: p };
          }
        }
      }
      for (const b of this.city.barrels) {
        if (!b.alive) continue;
        const dx = b.x - originX;
        const dz = b.z - originZ;
        const d = Math.hypot(dx, dz);
        if (d < bestDist) {
          const dot = d > 0.1 ? (dx * fwdX + dz * fwdZ) / d : 1;
          if (dot > 0.15) {
            bestDist = d;
            target = { x: b.x, y: 0.7, z: b.z, kind: 'barrel', ref: b };
          }
        }
      }
    }

    if (target) {
      this.audio.playPunch(true);
      this.hitmarkerTimer = 0.16;
      this.alertNearbyCivilians(target.x, target.z, 18);
      if (this.settings.cameraShake) {
        this.cameraShake = Math.max(this.cameraShake, 0.12);
      }
      const dx = target.x - originX;
      const dz = target.z - originZ;
      const d = Math.max(0.1, Math.hypot(dx, dz));
      this.playerHeading = Math.atan2(-dx, -dz);

      for (let i = 0; i < 4; i++) {
        this.spawnParticle(
          target.x,
          target.y,
          target.z,
          0xffd27d,
          (dx / d) * 4 + (Math.random() - 0.5) * 3,
          1.2 + Math.random() * 2,
          (dz / d) * 4 + (Math.random() - 0.5) * 3,
          0.24,
          0.5,
          0.2,
          true
        );
      }

      if (target.kind === 'ped') {
        const ped = target.ref as PedEntity;
        ped.x += (dx / d) * 0.75;
        ped.z += (dz / d) * 0.75;
        ped.hp -= WEAPONS.unarmed.damage;
        if (ped.hp <= 0) {
          this.eliminatePed(ped);
        } else if (!ped.isEnemy && this.wantedStars === 0) {
          this.addWantedHeat(22);
        }
      } else {
        const barrel = target.ref as BarrelEntity;
        barrel.alive = false;
        barrel.respawnTimer = 25;
        barrel.mesh.visible = false;
        this.triggerExplosion(barrel.x, barrel.z);
      }
    } else {
      this.audio.playPunch(false);
    }
  }

  /** Fast analytic ray-vs-AABB intersection (returns hit distance t >= minT or Infinity). */
  private intersectRayAABB(
    ox: number, oy: number, oz: number,
    dx: number, dy: number, dz: number,
    minX: number, minY: number, minZ: number,
    maxX: number, maxY: number, maxZ: number,
    minT: number, maxT: number
  ): number {
    let tmin = minT;
    let tmax = maxT;
    if (Math.abs(dx) < 1e-6) {
      if (ox < minX || ox > maxX) return Infinity;
    } else {
      const inv = 1 / dx;
      let t1 = (minX - ox) * inv;
      let t2 = (maxX - ox) * inv;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return Infinity;
    }
    if (Math.abs(dy) < 1e-6) {
      if (oy < minY || oy > maxY) return Infinity;
    } else {
      const inv = 1 / dy;
      let t1 = (minY - oy) * inv;
      let t2 = (maxY - oy) * inv;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return Infinity;
    }
    if (Math.abs(dz) < 1e-6) {
      if (oz < minZ || oz > maxZ) return Infinity;
    } else {
      const inv = 1 / dz;
      let t1 = (minZ - oz) * inv;
      let t2 = (maxZ - oz) * inv;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return Infinity;
    }
    return tmin >= minT && tmin <= maxT ? tmin : Infinity;
  }

  /** Fast analytic ray-vs-sphere intersection for headshot precision. */
  private intersectRaySphere(
    ox: number, oy: number, oz: number,
    dx: number, dy: number, dz: number,
    cx: number, cy: number, cz: number,
    r: number, maxT: number
  ): number {
    const lx = ox - cx;
    const ly = oy - cy;
    const lz = oz - cz;
    const b = lx * dx + ly * dy + lz * dz;
    const c = lx * lx + ly * ly + lz * lz - r * r;
    const disc = b * b - c;
    if (disc < 0) return Infinity;
    const t = -b - Math.sqrt(disc);
    return t > 0.4 && t < maxT ? t : Infinity;
  }

  /** Fast vertical cylinder raycast for poles, traffic lights, street lamps & tree trunks. */
  private intersectRayCylinderY(
    ox: number, oy: number, oz: number,
    dx: number, dy: number, dz: number,
    cx: number, cz: number, r: number, maxH: number,
    minT: number, maxT: number
  ): number {
    const a = dx * dx + dz * dz;
    if (a < 1e-6) return Infinity;
    const lx = ox - cx;
    const lz = oz - cz;
    const b = lx * dx + lz * dz;
    const c = lx * lx + lz * lz - r * r;
    const disc = b * b - a * c;
    if (disc < 0) return Infinity;
    const t = (-b - Math.sqrt(disc)) / a;
    if (t < minT || t >= maxT) return Infinity;
    const hitY = oy + dy * t;
    return hitY >= 0 && hitY <= maxH ? t : Infinity;
  }

  private fireWeapon(): void {
    if (this.isSwimming && !this.playerVehicle) return;
    if (this.weapon === 'unarmed') {
      this.performPunch();
      return;
    }
    const armedWeapon: 'pistol' | 'smg' | 'rifle' = this.weapon;
    const spec = WEAPONS[armedWeapon];
    if (this.fireCooldown > 0 || this.reloadTimer > 0) return;
    if (this.magAmmo[armedWeapon] <= 0) {
      this.startReload();
      return;
    }

    const rateScale = this.character === 'lucia' && armedWeapon === 'smg' ? 0.82 : 1.0;
    this.fireCooldown = spec.fireRate * rateScale;
    this.muzzleTimer = 0.065;
    this.magAmmo[armedWeapon] = Math.max(0, this.magAmmo[armedWeapon] - 1);
    this.audio.playGunshot(armedWeapon);
    if (Math.random() < 0.72) this.audio.playShellClink();

    // Authentic Rockstar GTA 5 PC recoil kick + horizontal drift + smooth recovery when stopping fire!
    const recoilClimb = armedWeapon === 'rifle' ? 0.017 : armedWeapon === 'smg' ? 0.009 : 0.014;
    const recoilSide = (Math.random() - 0.5) * (armedWeapon === 'smg' ? 0.008 : 0.0045);
    const aimScale = this.isAiming ? (this.isCrouching ? 0.52 : 0.68) : 1.1;
    const kickP = recoilClimb * aimScale;
    const kickY = recoilSide * aimScale;
    const minPitch = this.playerVehicle ? -0.58 : -1.15;
    this.targetCameraPitch = THREE.MathUtils.clamp(this.targetCameraPitch - kickP, minPitch, 1.12);
    this.targetCameraYaw += kickY;
    this.recoilReturnPitch = Math.min(0.14, this.recoilReturnPitch + kickP);
    this.recoilReturnYaw = THREE.MathUtils.clamp(this.recoilReturnYaw + kickY, -0.05, 0.05);
    this.recoilKickArm = Math.min(0.28, this.recoilKickArm + (armedWeapon === 'rifle' ? 0.14 : 0.095));
    const prevBloom = this.reticleBloom;
    this.reticleBloom = Math.min(1.0, this.reticleBloom + (armedWeapon === 'smg' ? 0.2 : armedWeapon === 'rifle' ? 0.26 : 0.22));

    if (this.settings.cameraShake) {
      const shakeBase = armedWeapon === 'rifle' ? 0.13 : armedWeapon === 'smg' ? 0.068 : 0.095;
      this.cameraShake = Math.max(this.cameraShake, this.isAiming ? shakeBase * 0.54 : shakeBase);
    }

    // Orient player body directly toward camera yaw when firing so gun always faces target
    if (!this.playerVehicle) {
      this.playerHeading = this.cameraYaw;
      this.playerRig.group.rotation.y = this.playerHeading;
      this.playerRig.rightArm.rotation.x = Math.PI / 2 - this.cameraPitch + this.recoilKickArm;
      this.playerRig.group.updateMatrixWorld(true);
    }

    // Exact 3D center crosshair ray from camera (first ADS shot is razor-sharp like GTA 5 PC!)
    _rayOrigin.copy(this.camera.position);
    this.camera.getWorldDirection(_rayDir);
    const firstShotAccurate = this.isAiming && prevBloom < 0.08;
    const spreadRad = firstShotAccurate
      ? 0.0012
      : spec.spread * (this.isAiming ? 0.26 : 0.9) * (0.45 + prevBloom * 0.95);
    if (spreadRad > 0.0005) {
      const rightX = Math.cos(this.cameraYaw);
      const rightZ = -Math.sin(this.cameraYaw);
      const sH = (Math.random() - 0.5) * spreadRad;
      const sV = (Math.random() - 0.5) * spreadRad;
      _rayDir.x += rightX * sH;
      _rayDir.y += sV;
      _rayDir.z += rightZ * sH;
      _rayDir.normalize();
    }

    // Start ray just past the player body along the camera ray so steep sky-look booms still hit close targets!
    const px = this.playerVehicle ? this.playerVehicle.x : this.playerX;
    const py = this.playerVehicle ? this.playerVehicle.y + 1.25 : this.playerY + 1.25;
    const pz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
    const projDist = (px - _rayOrigin.x) * _rayDir.x + (py - _rayOrigin.y) * _rayDir.y + (pz - _rayOrigin.z) * _rayDir.z;
    const minRayT = Math.max(this.playerVehicle ? 1.8 : 0.45, projDist + (this.playerVehicle ? 1.6 : 0.35));
    const maxRange = Math.max(spec.range + 95, 175);
    let bestT = maxRange;
    let hitKind:
      | 'none'
      | 'ped'
      | 'driver'
      | 'barrel'
      | 'vehicle'
      | 'chopper'
      | 'chopperGunner'
      | 'roadblock'
      | 'building'
      | 'ground'
      | 'water' = 'none';
    let hitHeadshot = false;
    let hitChopperPart: 'hull' | 'tail' | 'leftGunner' | 'rightGunner' = 'hull';
    let hitPed: PedEntity | null = null;
    let hitBarrel: BarrelEntity | null = null;
    let hitVehicle: VehicleEntity | null = null;
    let hitDriverVehicle: VehicleEntity | null = null;
    let hitRoadblock: (typeof this.roadblocks)[number] | null = null;

    // 1. Buildings & Walk-in shop walls (bullets impact walls with concrete dust!)
    for (const c of this.city.colliders) {
      const t = this.intersectRayAABB(
        _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
        _rayDir.x, _rayDir.y, _rayDir.z,
        c.minX, 0, c.minZ,
        c.maxX, c.height + 0.5, c.maxZ,
        minRayT, bestT
      );
      if (t < bestT) {
        bestT = t;
        hitKind = 'building';
      }
    }

    // 1a. Solid poles, traffic lights, street lamps & tree trunks
    for (const p of this.city.propColliders) {
      const t = this.intersectRayCylinderY(
        _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
        _rayDir.x, _rayDir.y, _rayDir.z,
        p.x, p.z, p.radius, p.height,
        minRayT, bestT
      );
      if (t < bestT) {
        bestT = t;
        hitKind = 'building';
      }
    }

    // 1b. Police Helicopter & 2 independently shootable side gunners (MG left + Sniper right!)
    const chHit = this.getChopperHit(
      _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
      _rayDir.x, _rayDir.y, _rayDir.z,
      minRayT, bestT
    );
    if (chHit) {
      bestT = chHit.t;
      hitChopperPart = chHit.part;
      hitKind = chHit.part === 'leftGunner' || chHit.part === 'rightGunner' ? 'chopperGunner' : 'chopper';
      hitHeadshot = chHit.isCrit;
    }

    // 2. Pedestrians / Cops / Enemies (true Head Sphere + Body AABB for Headshots!)
    for (const p of this.peds) {
      if (!p.alive) continue;
      const baseY = p.baseY ?? 0.12;
      // Headshot sphere
      const tHead = this.intersectRaySphere(
        _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
        _rayDir.x, _rayDir.y, _rayDir.z,
        p.x, baseY + 1.62, p.z,
        0.30, bestT
      );
      if (tHead < bestT && tHead >= minRayT) {
        bestT = tHead;
        hitKind = 'ped';
        hitHeadshot = true;
        hitPed = p;
        continue;
      }
      // Torso & legs box
      const tBody = this.intersectRayAABB(
        _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
        _rayDir.x, _rayDir.y, _rayDir.z,
        p.x - 0.36, baseY, p.z - 0.36,
        p.x + 0.36, baseY + 1.48, p.z + 0.36,
        minRayT, bestT
      );
      if (tBody < bestT) {
        bestT = tBody;
        hitKind = 'ped';
        hitHeadshot = false;
        hitPed = p;
      }
    }

    // 3. Explosive Barrels
    for (const b of this.city.barrels) {
      if (!b.alive) continue;
      const t = this.intersectRayAABB(
        _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
        _rayDir.x, _rayDir.y, _rayDir.z,
        b.x - 0.56, 0.05, b.z - 0.56,
        b.x + 0.56, 1.45, b.z + 0.56,
        minRayT, bestT
      );
      if (t < bestT) {
        bestT = t;
        hitKind = 'barrel';
        hitHeadshot = false;
        hitBarrel = b;
      }
    }

    // 4. All Vehicles & Shootable Drivers (GTA 6 windshield/open-top driver shooting BEFORE car hull!)
    for (const v of this.vehicles) {
      if (v === this.playerVehicle || v.destroyed) continue;
      const drvHit = this.getVehicleDriverHit(
        v, _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
        _rayDir.x, _rayDir.y, _rayDir.z,
        minRayT, bestT
      );
      if (drvHit) {
        bestT = drvHit.t;
        hitKind = 'driver';
        hitHeadshot = drvHit.isHeadshot;
        hitDriverVehicle = v;
        continue;
      }
      const vSpec = VEHICLE_SPECS[v.type];
      const hw = Math.max(vSpec.width, vSpec.length) * 0.42;
      const vh = v.type === 'bus' ? 2.6 : v.type === 'truck' || v.type === 'ambulance' ? 2.15 : isTwoWheelerType(v.type) ? 1.1 : v.type === 'suv' ? 1.65 : 1.18;
      const t = this.intersectRayAABB(
        _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
        _rayDir.x, _rayDir.y, _rayDir.z,
        v.x - hw, v.y, v.z - hw,
        v.x + hw, v.y + vh, v.z + hw,
        minRayT, bestT
      );
      if (t < bestT) {
        bestT = t;
        hitKind = 'vehicle';
        hitHeadshot = false;
        hitVehicle = v;
      }
    }

    // 5. CSGT Roadblock Barricades
    for (const rb of this.roadblocks) {
      if (!rb.intact) continue;
      const t = this.intersectRayAABB(
        _rayOrigin.x, _rayOrigin.y, _rayOrigin.z,
        _rayDir.x, _rayDir.y, _rayDir.z,
        rb.x - 2.6, 0, rb.z - 2.6,
        rb.x + 2.6, 1.35, rb.z + 2.6,
        minRayT, bestT
      );
      if (t < bestT) {
        bestT = t;
        hitKind = 'roadblock';
        hitHeadshot = false;
        hitRoadblock = rb;
      }
    }

    // 6. Ground / Road / Saigon River surface intersection (only when aiming downward)
    if (_rayDir.y < -0.005) {
      const groundY = 0.08;
      const tG = (groundY - _rayOrigin.y) / _rayDir.y;
      if (tG >= minRayT && tG < bestT) {
        const gx = _rayOrigin.x + _rayDir.x * tG;
        const gz = _rayOrigin.z + _rayDir.z * tG;
        if (this.city.isWater(gx, gz) && !this.city.isOnBridge(gx, gz)) {
          const waterY = -0.35;
          const tW = (waterY - _rayOrigin.y) / _rayDir.y;
          if (tW >= minRayT && tW < bestT) {
            bestT = tW;
            hitKind = 'water';
            hitHeadshot = false;
          }
        } else {
          bestT = tG;
          hitKind = 'ground';
          hitHeadshot = false;
        }
      }
    }

    // Final exact 3D hit point along the center crosshair ray
    _vec3B.set(
      _rayOrigin.x + _rayDir.x * bestT,
      _rayOrigin.y + _rayDir.y * bestT,
      _rayOrigin.z + _rayDir.z * bestT
    );

    // Muzzle-to-Target Parallax: tracer ALWAYS exits the real 3D gun barrel tip!
    if (!this.playerVehicle && this.playerRig.muzzleFlash) {
      this.playerRig.muzzleFlash.getWorldPosition(_muzzlePos);
    } else {
      const ox = this.playerVehicle ? this.playerVehicle.x : this.playerX;
      const oy = this.playerVehicle ? this.playerVehicle.y : this.playerY;
      const oz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
      _muzzlePos.set(ox, oy + (this.playerVehicle ? 1.45 : 1.38), oz);
    }
    this.spawnTracer(_muzzlePos, _vec3B, hitKind === 'ped' && hitHeadshot ? 0xffd23f : 0xffe48a);

    // Tiny brass shell casing spark ejecting to the right of the receiver
    if (!this.playerVehicle) {
      const rX = Math.cos(this.cameraYaw);
      const rZ = -Math.sin(this.cameraYaw);
      this.spawnParticle(
        _muzzlePos.x + rX * 0.14,
        _muzzlePos.y + 0.05,
        _muzzlePos.z + rZ * 0.14,
        0xffd26d,
        rX * (1.8 + Math.random()),
        1.6 + Math.random() * 0.8,
        rZ * (1.8 + Math.random()),
        0.22,
        0.34,
        0,
        true
      );
    }

    // Apply impact effects & damage based on what the 3D ray hit!
    if (hitKind === 'ped' && hitPed) {
      const dmg = hitHeadshot ? spec.damage * 2.4 : spec.damage;
      this.hitmarkerTimer = hitHeadshot ? 0.24 : 0.14;
      if (hitHeadshot) this.headshotTimer = 0.24;
      this.audio.playHitmarker();
      this.spawnParticle(
        _vec3B.x, _vec3B.y, _vec3B.z,
        hitHeadshot ? 0xffd23f : 0xff4d6d,
        -_rayDir.x * 2, 1.5, -_rayDir.z * 2,
        hitHeadshot ? 0.3 : 0.2,
        hitHeadshot ? 0.85 : 0.55,
        1.6,
        true
      );
      if (hitHeadshot) {
        this.spawnParticle(_vec3B.x, _vec3B.y + 0.15, _vec3B.z, 0xff3b5c, 0, 2.5, 0, 0.28, 0.72, 1.8, true);
      }
      hitPed.hp -= dmg;
      if (hitPed.hp <= 0) {
        this.killConfirmTimer = 0.24;
        this.hitmarkerTimer = 0.24;
        this.eliminatePed(hitPed);
        if (hitHeadshot && (hitPed.isEnemy || hitPed.isCop || hitPed.personality === 'thief')) {
          this.addCombo(200, 'Bắn Trúng Đầu!');
        }
      } else if (!hitPed.isEnemy && this.wantedStars === 0) {
        this.addWantedHeat(22);
      }
    } else if (hitKind === 'driver' && hitDriverVehicle && hitDriverVehicle.driverRig) {
      const dmg = hitHeadshot ? spec.damage * 2.6 : spec.damage;
      this.hitmarkerTimer = hitHeadshot ? 0.24 : 0.14;
      if (hitHeadshot) this.headshotTimer = 0.24;
      this.audio.playHitmarker();
      this.spawnParticle(
        _vec3B.x, _vec3B.y, _vec3B.z,
        hitHeadshot ? 0xffd23f : 0xff4d6d,
        -_rayDir.x * 2.2, 1.8, -_rayDir.z * 2.2,
        hitHeadshot ? 0.3 : 0.2,
        hitHeadshot ? 0.85 : 0.55,
        1.5,
        true
      );
      // Shattered front/side glass decal + flying glass shards on 4-wheel vehicles!
      if (!isTwoWheelerType(hitDriverVehicle.type) && !isWatercraftType(hitDriverVehicle.type)) {
        if (!hitDriverVehicle.glassBroken) {
          hitDriverVehicle.glassBroken = true;
          const vSpec = VEHICLE_SPECS[hitDriverVehicle.type];
          const crack = new THREE.Mesh(
            new THREE.PlaneGeometry(vSpec.width * 0.68, Math.max(0.45, vSpec.height * 0.34)),
            new THREE.MeshBasicMaterial({
              color: 0xcbeeff,
              transparent: true,
              opacity: 0.42,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          crack.position.set(0, Math.max(1.0, vSpec.height * 0.68), -vSpec.length * 0.16);
          crack.rotation.x = -0.45;
          hitDriverVehicle.rig.bodyTilt.add(crack);
          hitDriverVehicle.crackOverlay = crack;
        }
        for (let i = 0; i < 8; i++) {
          this.spawnParticle(
            _vec3B.x + (Math.random() - 0.5) * 0.4,
            _vec3B.y + 0.06,
            _vec3B.z + (Math.random() - 0.5) * 0.4,
            0xe0f2fe,
            -_rayDir.x * 2.6 + (Math.random() - 0.5) * 3.8,
            1.4 + Math.random() * 2.2,
            -_rayDir.z * 2.6 + (Math.random() - 0.5) * 3.8,
            0.16,
            0.52,
            0.9,
            true
          );
        }
      }
      const curHp = (hitDriverVehicle.driverHp ?? 40) - dmg;
      hitDriverVehicle.driverHp = curHp;
      if (curHp <= 0) {
        hitDriverVehicle.driverAlive = false;
        hitDriverVehicle.driverSlumped = true;
        hitDriverVehicle.driverDeadSwerve = (Math.random() > 0.5 ? 1 : -1) * (0.48 + Math.random() * 0.35);
        // Slump dead driver dramatically onto steering wheel & slam brake lights on (GTA 6!)
        const dr = hitDriverVehicle.driverRig;
        hitDriverVehicle.rig.brakeLightsMat.emissiveIntensity = 4.6;
        if (isTwoWheelerType(hitDriverVehicle.type)) {
          this.spawnFallingGunner(_vec3B, false);
          dr.group.visible = false;
        } else {
          if (dr.torsoGroup) dr.torsoGroup.rotation.set(1.12, 0, hitDriverVehicle.driverDeadSwerve * 0.72);
          if (dr.headGroup) dr.headGroup.rotation.set(0.75, 0, hitDriverVehicle.driverDeadSwerve * 0.55);
          dr.leftArm.rotation.set(-0.35, 0, 0.55);
          dr.rightArm.rotation.set(-0.35, 0, -0.55);
        }
        if (!hitDriverVehicle.isParked) {
          this.audio.playHorn();
        }
        this.killConfirmTimer = 0.28;
        this.hitmarkerTimer = 0.28;
        const role = hitDriverVehicle.driverRole ?? 'civilian';
        if (role === 'cop' || role === 'swat') {
          this.addCash(role === 'swat' ? 350 : 200, hitHeadshot ? 'Bắn Trúng Đầu CSGT!' : 'Hạ Lái Xe CSGT!');
          this.addCombo(hitHeadshot ? 300 : 180, hitHeadshot ? 'Headshot Tài Xế!' : 'Hạ Tài Xế!');
          this.addWantedHeat(48);
        } else if (role === 'guard') {
          this.addCash(300, 'Hạ Tài Xế Xe Tiền!');
          this.addWantedHeat(45);
        } else {
          this.addCombo(hitHeadshot ? 200 : 100, hitHeadshot ? 'Bắn Trúng Đầu Tài Xế!' : 'Bắn Hạ Tài Xế!');
          this.addWantedHeat(28);
        }
      } else {
        this.addWantedHeat(hitDriverVehicle.isPolice ? 32 : 18);
      }
    } else if (hitKind === 'chopperGunner' && this.chopper) {
      const isLeft = hitChopperPart === 'leftGunner';
      const dmg = hitHeadshot ? spec.damage * 2.5 : spec.damage;
      this.hitmarkerTimer = hitHeadshot ? 0.24 : 0.14;
      if (hitHeadshot) this.headshotTimer = 0.24;
      this.audio.playHitmarker();
      this.spawnParticle(
        _vec3B.x, _vec3B.y, _vec3B.z,
        hitHeadshot ? 0xffd23f : 0xff4d6d,
        -_rayDir.x * 2.6, 1.8, -_rayDir.z * 2.6,
        0.28,
        hitHeadshot ? 0.9 : 0.62,
        1.6,
        true
      );
      if (isLeft) {
        this.leftGunnerHp -= dmg;
        if (this.leftGunnerHp <= 0 && this.leftGunnerAlive) {
          this.leftGunnerAlive = false;
          this.chopper.leftGunner.group.visible = false;
          this.chopper.leftGunner.muzzleFlash.visible = false;
          this.spawnFallingGunner(_vec3B, false);
          this.killConfirmTimer = 0.3;
          this.hitmarkerTimer = 0.3;
          this.addCash(450, hitHeadshot ? 'Headshot Xạ Thủ MG!' : 'Hạ Xạ Thủ Súng Máy!');
          this.addCombo(380, 'Hạ Lính Trực Thăng!');
        }
      } else {
        this.rightGunnerHp -= dmg;
        if (this.rightGunnerHp <= 0 && this.rightGunnerAlive) {
          this.rightGunnerAlive = false;
          this.rightGunnerAimTimer = 0;
          this.chopper.rightGunner.group.visible = false;
          this.chopper.rightGunner.muzzleFlash.visible = false;
          this.chopper.sniperLaser.visible = false;
          this.spawnFallingGunner(_vec3B, true);
          this.killConfirmTimer = 0.3;
          this.hitmarkerTimer = 0.3;
          this.addCash(500, hitHeadshot ? 'Headshot Lính Bắn Tỉa!' : 'Hạ Lính Bắn Tỉa!');
          this.addCombo(420, 'Hạ Lính Bắn Tỉa!');
        }
      }
    } else if (hitKind === 'chopper' && this.chopper) {
      const isTail = hitChopperPart === 'tail';
      const dmg = isTail ? spec.damage * 2.2 : spec.damage;
      this.chopperHp -= dmg;
      this.chopperHitFlashTimer = 0.09;
      this.hitmarkerTimer = isTail ? 0.22 : 0.14;
      if (isTail) this.headshotTimer = 0.22;
      this.audio.playHitmarker();
      for (let i = 0; i < (isTail ? 6 : 4); i++) {
        this.spawnParticle(
          _vec3B.x, _vec3B.y, _vec3B.z,
          isTail ? 0xffd23f : 0xffae42,
          -_rayDir.x * 3.5 + (Math.random() - 0.5) * 4,
          (Math.random() - 0.5) * 3.5,
          -_rayDir.z * 3.5 + (Math.random() - 0.5) * 4,
          0.3,
          isTail ? 0.95 : 0.68,
          1.6,
          true
        );
      }
      if (this.chopperHp <= 0 && !this.chopperCrashing) {
        this.chopperHp = 0;
        this.chopperCrashing = true;
        this.chopperCrashTimer = 1.65;
        this.chopper.sniperLaser.visible = false;
        this.chopper.leftGunner.muzzleFlash.visible = false;
        this.chopper.rightGunner.muzzleFlash.visible = false;
        if (this.leftGunnerAlive) {
          this.leftGunnerAlive = false;
          this.chopper.leftGunner.group.getWorldPosition(_gunnerHeadWorld);
          this.chopper.leftGunner.group.visible = false;
          this.spawnFallingGunner(_gunnerHeadWorld, false);
        }
        if (this.rightGunnerAlive) {
          this.rightGunnerAlive = false;
          this.chopper.rightGunner.group.getWorldPosition(_gunnerHeadWorld);
          this.chopper.rightGunner.group.visible = false;
          this.spawnFallingGunner(_gunnerHeadWorld, true);
        }
        this.killConfirmTimer = 0.42;
        this.hitmarkerTimer = 0.42;
        this.addCash(1500, 'Bắn Hạ Trực Thăng!');
        this.addCombo(900, 'Hạ Trực Thăng CSGT!');
        this.triggerViceTok('Trực thăng cảnh sát vừa bị bắn rơi giữa bầu trời Sài Gòn!', 420);
        this.cameraShake = Math.max(this.cameraShake, 0.38);
      }
    } else if (hitKind === 'barrel' && hitBarrel) {
      hitBarrel.alive = false;
      hitBarrel.respawnTimer = 25;
      hitBarrel.mesh.visible = false;
      this.hitmarkerTimer = 0.22;
      this.killConfirmTimer = 0.22;
      this.audio.playHitmarker();
      this.triggerExplosion(hitBarrel.x, hitBarrel.z);
    } else if (hitKind === 'vehicle' && hitVehicle) {
      this.hitmarkerTimer = 0.12;
      this.audio.playHitmarker();
      for (let i = 0; i < 3; i++) {
        this.spawnParticle(
          _vec3B.x, _vec3B.y, _vec3B.z,
          0xffd27d,
          -_rayDir.x * 3 + (Math.random() - 0.5) * 3,
          1.4 + Math.random() * 2,
          -_rayDir.z * 3 + (Math.random() - 0.5) * 3,
          0.22,
          0.5,
          1.2,
          true
        );
      }
      hitVehicle.health -= spec.damage * (hitVehicle.isCashTruck ? 0.9 : 0.75);
      if (hitVehicle.health <= 0) {
        this.killConfirmTimer = 0.28;
        this.hitmarkerTimer = 0.28;
        if (hitVehicle.isCashTruck) {
          this.lootCashTruck(hitVehicle);
        } else {
          hitVehicle.destroyed = true;
          hitVehicle.speed = 0;
          hitVehicle.rig.paintMat.color.setHex(0x1f2024);
          this.triggerExplosion(hitVehicle.x, hitVehicle.z);
        }
      } else if (hitVehicle.isPolice) {
        this.addWantedHeat(28);
      }
    } else if (hitKind === 'roadblock' && hitRoadblock) {
      this.smashRoadblock(hitRoadblock, true);
      this.hitmarkerTimer = 0.14;
      this.audio.playHitmarker();
    } else if (hitKind === 'building' || hitKind === 'ground') {
      // Concrete dust puff + tiny ricochet spark
      this.spawnParticle(
        _vec3B.x, _vec3B.y, _vec3B.z,
        0xd6d3d1,
        -_rayDir.x * 1.4, 1.1 + Math.random(), -_rayDir.z * 1.4,
        0.32,
        0.55,
        1.5
      );
      this.spawnParticle(
        _vec3B.x, _vec3B.y, _vec3B.z,
        0xffe48a,
        -_rayDir.x * 2.5 + (Math.random() - 0.5) * 2,
        1.5,
        -_rayDir.z * 2.5 + (Math.random() - 0.5) * 2,
        0.16,
        0.34,
        0.5,
        true
      );
    } else if (hitKind === 'water') {
      this.spawnParticle(_vec3B.x, _vec3B.y + 0.15, _vec3B.z, 0xdffaff, 0, 2.2, 0, 0.38, 0.65, 1.7);
    }

    const alertX = this.playerVehicle ? this.playerVehicle.x : this.playerX;
    const alertZ = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
    this.alertNearbyCivilians(alertX, alertZ, 30);
    if (this.wantedStars === 0) this.addWantedHeat(14);
    if (this.magAmmo[armedWeapon] <= 0) {
      this.startReload();
    }
  }

  private lootCashTruck(v: VehicleEntity): void {
    if (v.destroyed) return;
    v.destroyed = true;
    v.rig.group.visible = false;
    this.cashTruckRespawnTimer = 45;
    this.triggerExplosion(v.x, v.z);
    this.addCash(1800, 'Cướp Xe Tiền Bọc Thép!');
    this.addCombo(600, 'Phi Vụ Xe Tiền');
    this.triggerViceTok('Cặp đôi vừa đánh úp xe tiền bọc thép!', 1100);
  }

  private updatePlayerOnFoot(dt: number): void {
    const kb = this.settings.keybinds;
    this.rollCooldown = Math.max(0, this.rollCooldown - dt);

    // 3-phase GTA 6 tactical combat roll (Q): launch crouch -> diagonal shoulder tuck -> kneel/ADS recovery
    if (this.rollTimer > 0) {
      this.rollTimer = Math.max(0, this.rollTimer - dt);
      const dur = Math.max(0.1, this.rollDuration);
      const p = 1 - this.rollTimer / dur; // 0..1 progress
      const rollSpeed =
        p < 0.16
          ? THREE.MathUtils.lerp(11.5, 14.8, p / 0.16)
          : p < 0.72
            ? THREE.MathUtils.lerp(14.8, 7.6, (p - 0.16) / 0.56)
            : THREE.MathUtils.lerp(7.6, 2.2, (p - 0.72) / 0.28);
      const targetX = this.playerX + this.rollDirX * rollSpeed * dt;
      const targetZ = this.playerZ + this.rollDirZ * rollSpeed * dt;
      const steps = Math.max(1, Math.min(4, Math.ceil(Math.hypot(targetX - this.playerX, targetZ - this.playerZ) / 0.35)));
      let rx = this.playerX;
      let rz = this.playerZ;
      for (let st = 1; st <= steps; st++) {
        const t = st / steps;
        const sx = this.playerX + (targetX - this.playerX) * t;
        const sz = this.playerZ + (targetZ - this.playerZ) * t;
        const res = this.resolveBuildingCollision(sx, sz, 0.56, true, this.playerY);
        rx = res.x;
        rz = res.z;
        if (res.hit) break;
      }
      const vsVeh = this.resolveActorVsVehicles(rx, rz, this.playerY, 0.56);
      const finalRoll = this.resolveBuildingCollision(vsVeh.x, vsVeh.z, 0.56, true, this.playerY);
      this.playerX = finalRoll.x;
      this.playerZ = finalRoll.z;
      this.playerHeading = Math.atan2(-this.rollDirX, -this.rollDirZ);

      const rollArc = Math.sin(Math.min(1, p / 0.85) * Math.PI);
      let bodyPitch = 0;
      let bodyRoll = 0;
      let dropY = 0;
      let torsoX = 0;
      let torsoZ = 0;
      if (p < 0.16) {
        const lp = p / 0.16;
        dropY = -0.18 * lp;
        bodyPitch = lp * 0.65;
        bodyRoll = lp * 0.28;
        torsoX = lp * 0.55;
        this.playerRig.leftArm.rotation.set(-1.35 * lp, 0, 0.42 * lp);
        this.playerRig.rightArm.rotation.set(-1.15 * lp, 0, -0.48 * lp);
        this.playerRig.leftLeg.rotation.set(-0.75 * lp, 0, 0);
        this.playerRig.rightLeg.rotation.set(-0.45 * lp, 0, 0);
      } else if (p < 0.72) {
        const tp = (p - 0.16) / 0.56;
        const smooth = tp * tp * (3 - 2 * tp);
        bodyPitch = THREE.MathUtils.lerp(0.65, Math.PI * 2 - 0.42, smooth);
        bodyRoll = Math.sin(tp * Math.PI) * 0.36; // diagonal shoulder-first tuck, never a flat plank!
        dropY = 0.08 + rollArc * 0.28;
        torsoX = 0.55 * (1 - Math.abs(tp - 0.5) * 1.1);
        torsoZ = Math.sin(tp * Math.PI) * 0.22;
        this.playerRig.leftArm.rotation.set(-1.9, 0, 0.62);
        this.playerRig.rightArm.rotation.set(-1.85, 0, -0.62);
        this.playerRig.leftLeg.rotation.set(-1.35, 0, -0.08);
        this.playerRig.rightLeg.rotation.set(-1.18, 0, 0.08);
      } else {
        const rp = (p - 0.72) / 0.28;
        const rs = rp * rp * (3 - 2 * rp);
        bodyPitch = THREE.MathUtils.lerp(-0.42, 0, rs);
        bodyRoll = THREE.MathUtils.lerp(0.08, 0, rs);
        dropY = -0.14 * (1 - rs);
        torsoX = THREE.MathUtils.lerp(0.32, 0, rs);
        if (this.weapon !== 'unarmed' && this.isAiming) {
          const aimArmX = Math.PI / 2 - this.cameraPitch + this.recoilKickArm;
          this.playerRig.rightArm.rotation.set(THREE.MathUtils.lerp(-1.4, aimArmX, rs), 0, THREE.MathUtils.lerp(-0.4, -0.06, rs));
          this.playerRig.leftArm.rotation.set(THREE.MathUtils.lerp(-1.4, aimArmX + 0.04, rs), 0, THREE.MathUtils.lerp(0.4, 0.34, rs));
        } else {
          this.playerRig.leftArm.rotation.set(THREE.MathUtils.lerp(-1.2, 0, rs), 0, THREE.MathUtils.lerp(0.35, 0, rs));
          this.playerRig.rightArm.rotation.set(THREE.MathUtils.lerp(-1.2, 0, rs), 0, THREE.MathUtils.lerp(-0.35, 0, rs));
        }
        this.playerRig.leftLeg.rotation.set(THREE.MathUtils.lerp(-0.85, 0, rs), 0, 0);
        this.playerRig.rightLeg.rotation.set(THREE.MathUtils.lerp(0.38, 0, rs), 0, 0);
      }

      this.playerRig.group.position.set(this.playerX, this.playerY + dropY + 0.14, this.playerZ);
      this.playerRig.group.rotation.order = 'YXZ';
      this.playerRig.group.rotation.set(bodyPitch, this.playerHeading, bodyRoll);
      if (this.playerRig.torsoGroup) {
        this.playerRig.torsoGroup.rotation.set(torsoX, 0, torsoZ);
      }
      if (this.rollTimer <= 0) {
        this.playerRig.group.rotation.set(0, this.playerHeading, 0);
        if (this.playerRig.torsoGroup) this.playerRig.torsoGroup.rotation.set(0, 0, 0);
        this.spawnParticle(this.playerX, this.playerY + 0.12, this.playerZ, 0xd8dce8, 0, 0.85, 0, 0.28, 0.6, 1.0);
      }
      if (this.playerRig.muzzleFlash) this.playerRig.muzzleFlash.visible = false;
      return;
    }

    const moveFwd =
      (this.keys.has(kb.forward) || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has(kb.backward) || this.keys.has('ArrowDown') ? 1 : 0) -
      this.touchInput.moveY;
    const moveSide =
      (this.keys.has(kb.right) || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has(kb.left) || this.keys.has('ArrowLeft') ? 1 : 0) +
      this.touchInput.moveX;

    const len = Math.hypot(moveFwd, moveSide);
    const shiftHeld = this.keys.has(kb.sprint) || this.keys.has('ShiftRight') || this.touchInput.sprint;
    const wantsSprint =
      !this.isAiming &&
      !this.isCrouching &&
      (this.settings.sprintMode === 'toggle' ? this.sprintToggled && len > 0.05 : shiftHeld);
    const sprinting = wantsSprint && len > 0.05 && this.stamina > 3;
    if (sprinting) {
      this.stamina = Math.max(0, this.stamina - dt * 22);
    } else {
      this.stamina = Math.min(100, this.stamina + dt * (len > 0.05 ? 11 : 22));
    }
    if (this.isAiming) this.sprintToggled = false;
    const charSpeedMult = this.character === 'lucia' ? 1.1 : 1.0;
    const baseSpeed = this.isCrouching ? 4.8 : this.isAiming ? 5.6 : sprinting ? 14 : 8.4;
    const speed = baseSpeed * charSpeedMult;

    if (len > 0.05) {
      const nf = moveFwd / Math.max(1, len);
      const ns = moveSide / Math.max(1, len);
      const camFwdX = -Math.sin(this.cameraYaw);
      const camFwdZ = -Math.cos(this.cameraYaw);
      const camRightX = Math.cos(this.cameraYaw);
      const camRightZ = -Math.sin(this.cameraYaw);
      const vx = camFwdX * nf + camRightX * ns;
      const vz = camFwdZ * nf + camRightZ * ns;

      const targetHeading = this.isAiming ? this.cameraYaw : Math.atan2(-vx, -vz);
      this.playerHeading += normalizeAngle(targetHeading - this.playerHeading) * Math.min(1, dt * 14);
      const targetX = this.playerX + vx * speed * dt;
      this.barDancing = false;
      const targetZ = this.playerZ + vz * speed * dt;
      const walkSteps = Math.max(1, Math.min(5, Math.ceil(Math.hypot(targetX - this.playerX, targetZ - this.playerZ) / 0.25)));
      let wx = this.playerX;
      let wz = this.playerZ;
      for (let st = 1; st <= walkSteps; st++) {
        const t = st / walkSteps;
        const stepX = this.playerX + (targetX - this.playerX) * t;
        const stepZ = this.playerZ + (targetZ - this.playerZ) * t;
        const next = this.resolveBuildingCollision(stepX, stepZ, 0.56, true, this.playerY);
        wx = next.x;
        wz = next.z;
        if (next.hit) break;
      }
      const vsVeh = this.resolveActorVsVehicles(wx, wz, this.playerY, 0.56);
      const finalPos = this.resolveBuildingCollision(vsVeh.x, vsVeh.z, 0.56, true, this.playerY);
      this.playerX = finalPos.x;
      this.playerZ = finalPos.z;

      this.playerWalkPhase += dt * (sprinting ? 13 : this.isCrouching ? 5.5 : 8.5);
      const swing = Math.sin(this.playerWalkPhase) * (sprinting ? 0.72 : this.isCrouching ? 0.28 : 0.48);
      this.playerRig.leftLeg.rotation.x = swing;
      this.playerRig.rightLeg.rotation.x = -swing;
      const aimingGun = this.weapon !== 'unarmed' && (this.isAiming || this.muzzleTimer > 0);
      if (aimingGun) {
        // True GTA 5 two-handed pitch-tracking aim pose (raises up to sky, dips down to street!)
        const aimArmX = Math.PI / 2 - this.cameraPitch + this.recoilKickArm;
        this.playerRig.rightArm.rotation.x = aimArmX;
        this.playerRig.rightArm.rotation.z = -0.06;
        this.playerRig.leftArm.rotation.x = aimArmX + 0.04;
        this.playerRig.leftArm.rotation.z = 0.34;
        if (this.playerRig.headGroup) {
          this.playerRig.headGroup.rotation.x = -this.cameraPitch * 0.55;
        }
      } else {
        this.playerRig.leftArm.rotation.x = -swing * 0.8;
        this.playerRig.leftArm.rotation.z = THREE.MathUtils.damp(this.playerRig.leftArm.rotation.z, 0, 12, dt);
        this.playerRig.rightArm.rotation.x = swing * 0.8;
        this.playerRig.rightArm.rotation.z = THREE.MathUtils.damp(this.playerRig.rightArm.rotation.z, 0, 12, dt);
        if (this.playerRig.headGroup) {
          this.playerRig.headGroup.rotation.x = THREE.MathUtils.damp(this.playerRig.headGroup.rotation.x, 0, 12, dt);
        }
      }
    } else {
      if (this.isAiming) {
        this.playerHeading += normalizeAngle(this.cameraYaw - this.playerHeading) * Math.min(1, dt * 18);
      }
      this.playerRig.leftLeg.rotation.x = THREE.MathUtils.damp(this.playerRig.leftLeg.rotation.x, 0, 12, dt);
      this.playerRig.rightLeg.rotation.x = THREE.MathUtils.damp(this.playerRig.rightLeg.rotation.x, 0, 12, dt);

      const aimingGun = this.weapon !== 'unarmed' && (this.isAiming || this.muzzleTimer > 0);
      if (aimingGun) {
        const aimArmX = Math.PI / 2 - this.cameraPitch + this.recoilKickArm;
        this.playerRig.rightArm.rotation.x = THREE.MathUtils.damp(this.playerRig.rightArm.rotation.x, aimArmX, 24, dt);
        this.playerRig.rightArm.rotation.z = THREE.MathUtils.damp(this.playerRig.rightArm.rotation.z, -0.06, 18, dt);
        this.playerRig.leftArm.rotation.x = THREE.MathUtils.damp(this.playerRig.leftArm.rotation.x, aimArmX + 0.04, 24, dt);
        this.playerRig.leftArm.rotation.z = THREE.MathUtils.damp(this.playerRig.leftArm.rotation.z, 0.34, 18, dt);
        if (this.playerRig.headGroup) {
          this.playerRig.headGroup.rotation.x = THREE.MathUtils.damp(this.playerRig.headGroup.rotation.x, -this.cameraPitch * 0.55, 18, dt);
        }
      } else if (this.barDancing) {
        const beat = this.elapsed * 7.8;
        this.playerRig.leftArm.rotation.x = -1.25 + Math.sin(beat) * 0.55;
        this.playerRig.leftArm.rotation.z = 0.45 + Math.cos(beat * 0.5) * 0.25;
        this.playerRig.rightArm.rotation.x = -1.25 - Math.sin(beat) * 0.55;
        this.playerRig.rightArm.rotation.z = -0.45 - Math.cos(beat * 0.5) * 0.25;
        this.playerRig.leftLeg.rotation.x = Math.sin(beat) * 0.22;
        this.playerRig.rightLeg.rotation.x = -Math.sin(beat) * 0.22;
        this.playerRig.group.rotation.z = Math.sin(beat * 0.5) * 0.08;
        this.playerRig.group.position.y = this.playerY + Math.abs(Math.sin(beat)) * 0.08;
      } else {
        this.playerRig.leftArm.rotation.x = THREE.MathUtils.damp(
          this.playerRig.leftArm.rotation.x,
          this.weapon === 'unarmed' && this.isAiming ? 0.92 : 0,
          12,
          dt
        );
        this.playerRig.leftArm.rotation.z = THREE.MathUtils.damp(this.playerRig.leftArm.rotation.z, 0, 12, dt);
        this.playerRig.rightArm.rotation.x = THREE.MathUtils.damp(
          this.playerRig.rightArm.rotation.x,
          this.weapon === 'unarmed' && this.isAiming ? 1.05 : 0,
          14,
          dt
        );
        this.playerRig.rightArm.rotation.z = THREE.MathUtils.damp(this.playerRig.rightArm.rotation.z, 0, 12, dt);
        if (this.playerRig.headGroup) {
          this.playerRig.headGroup.rotation.x = THREE.MathUtils.damp(this.playerRig.headGroup.rotation.x, 0, 12, dt);
        }
      }
    }

    // Even while standing still, moving vehicles cannot drive straight through the player
    if (len <= 0.05) {
      const vsVeh = this.resolveActorVsVehicles(this.playerX, this.playerZ, this.playerY, 0.55);
      if (vsVeh.x !== this.playerX || vsVeh.z !== this.playerZ) {
        const finalPos = this.resolveBuildingCollision(vsVeh.x, vsVeh.z, 0.56, true, this.playerY);
        this.playerX = finalPos.x;
        this.playerZ = finalPos.z;
      }
    }

    if (this.punchTimer > 0) {
      const p = Math.sin((1 - this.punchTimer / 0.24) * Math.PI);
      if (this.punchSide === 1) {
        this.playerRig.rightArm.rotation.x = THREE.MathUtils.lerp(0.65, 1.85, p);
        this.playerRig.leftArm.rotation.x = 0.82;
      } else {
        this.playerRig.leftArm.rotation.x = THREE.MathUtils.lerp(0.65, 1.85, p);
        this.playerRig.rightArm.rotation.x = 0.82;
      }
    }

    const ground = this.city.getGroundHeight(this.playerX, this.playerZ, this.playerY);
    const waterY = this.city.getWaterSurfaceY(this.playerX, this.playerZ, this.elapsed);
    const onBridgeWalk = this.city.isOnBridge(this.playerX, this.playerZ) && this.playerY >= -0.25 && !this.isSwimming;
    const waterDepth = !onBridgeWalk && this.city.isWater(this.playerX, this.playerZ) ? waterY - ground.y : 0;

    if (waterDepth > 0.65 || (this.isSwimming && waterDepth > 0.36)) {
      // Realistic 4-state GTA 6 Swimming (entry plunge -> freestyle/sprint -> breaststroke tread -> smooth climb-out)
      if (!this.isSwimming) {
        this.isSwimming = true;
        this.isCrouching = false;
        this.isAiming = false;
        this.lockedTarget = null;
        this.swimEntryTimer = Math.min(0.65, 0.25 + Math.abs(this.playerVy) * 0.04);
        this.swimSpeedCur = Math.abs(this.playerVy) > 3 ? 5.5 : 2.5;
        this.playerVy = 0;
        this.playerOnGround = false;
        this.showToast('Đang bơi trên sông Sài Gòn', 'Shift Bơi nhanh · Tiến về Bến Bạch Đằng hoặc bấm F lên cano', 'info');
        for (let i = 0; i < 8; i++) {
          this.spawnParticle(
            this.playerX + (Math.random() - 0.5) * 1.1,
            waterY + 0.14,
            this.playerZ + (Math.random() - 0.5) * 1.1,
            0xe0faff,
            (Math.random() - 0.5) * 2.8,
            1.2 + Math.random() * 1.9,
            (Math.random() - 0.5) * 2.8,
            0.52,
            0.55,
            1.6
          );
        }
      }

      if (this.swimEntryTimer > 0) {
        this.swimEntryTimer = Math.max(0, this.swimEntryTimer - dt);
      }

      const swimmingMove = len > 0.05;
      const targetSwimSpd = swimmingMove ? (sprinting ? 10.6 : 6.4) : 0;
      this.swimSpeedCur = THREE.MathUtils.damp(this.swimSpeedCur, targetSwimSpd, swimmingMove ? 5.5 : 3.8, dt);
      let torsoRoll = 0;
      let headYaw = 0;
      let headPitch = 0;
      let bobY = Math.sin(this.elapsed * 2.6) * 0.06;

      if (swimmingMove) {
        const nf = moveFwd / Math.max(1, len);
        const ns = moveSide / Math.max(1, len);
        const camFwdX = -Math.sin(this.cameraYaw);
        const camFwdZ = -Math.cos(this.cameraYaw);
        const camRightX = Math.cos(this.cameraYaw);
        const camRightZ = -Math.sin(this.cameraYaw);
        const vx = camFwdX * nf + camRightX * ns;
        const vz = camFwdZ * nf + camRightZ * ns;
        const targetHeading = Math.atan2(-vx, -vz);
        this.playerHeading += normalizeAngle(targetHeading - this.playerHeading) * Math.min(1, dt * 8.5);
        const next = this.resolveBuildingCollision(
          this.playerX + vx * this.swimSpeedCur * dt,
          this.playerZ + vz * this.swimSpeedCur * dt,
          0.55,
          true,
          waterY
        );
        this.playerX = next.x;
        this.playerZ = next.z;

        // Authentic freestyle stroke: alternating high-elbow pull/recovery, torso counter-roll, side breath turn & flutter kick
        this.swimPhase += dt * (sprinting ? 10.2 : 6.6);
        const sL = Math.sin(this.swimPhase);
        const cL = Math.cos(this.swimPhase);
        const sR = Math.sin(this.swimPhase + Math.PI);
        const cR = Math.cos(this.swimPhase + Math.PI);
        this.playerRig.leftArm.rotation.x = -1.55 + sL * 1.15;
        this.playerRig.leftArm.rotation.z = 0.25 + Math.max(0, cL) * 0.65;
        this.playerRig.rightArm.rotation.x = -1.55 + sR * 1.15;
        this.playerRig.rightArm.rotation.z = -0.25 - Math.max(0, cR) * 0.65;
        const kick = Math.sin(this.swimPhase * (sprinting ? 2.4 : 2.0)) * (sprinting ? 0.56 : 0.38);
        this.playerRig.leftLeg.rotation.x = kick;
        this.playerRig.rightLeg.rotation.x = -kick;
        torsoRoll = sL * 0.28; // shoulder rolls smoothly with each stroke
        // Periodic head turn to inhale every full stroke cycle
        const breath = Math.max(0, Math.sin(this.swimPhase * 0.5));
        headYaw = breath * 0.55;
        headPitch = -0.24 - breath * 0.16;
        bobY += Math.abs(sL) * 0.06;

        this.splashCooldown -= dt;
        if (this.splashCooldown <= 0) {
          this.splashCooldown = sprinting ? 0.08 : 0.15;
          this.spawnParticle(
            this.playerX + (Math.random() - 0.5) * 0.85,
            waterY + 0.08,
            this.playerZ + (Math.random() - 0.5) * 0.85,
            0xdffaff,
            -vx * 1.2 + (Math.random() - 0.5) * 1.2,
            0.5 + Math.random() * 0.65,
            -vz * 1.2 + (Math.random() - 0.5) * 1.2,
            0.52,
            sprinting ? 0.58 : 0.44,
            1.7
          );
        }
      } else {
        // Upright breaststroke sculling & frog-kick treading water
        this.swimPhase += dt * 3.1;
        const scull = Math.sin(this.swimPhase);
        const frog = Math.cos(this.swimPhase * 1.35);
        this.playerRig.leftArm.rotation.x = -0.68 + frog * 0.22;
        this.playerRig.leftArm.rotation.z = 0.52 + scull * 0.42;
        this.playerRig.rightArm.rotation.x = -0.68 + frog * 0.22;
        this.playerRig.rightArm.rotation.z = -0.52 - scull * 0.42;
        this.playerRig.leftLeg.rotation.x = 0.22 + frog * 0.28;
        this.playerRig.leftLeg.rotation.z = Math.max(0, scull) * 0.22;
        this.playerRig.rightLeg.rotation.x = 0.22 + frog * 0.28;
        this.playerRig.rightLeg.rotation.z = -Math.max(0, scull) * 0.22;
        torsoRoll = scull * 0.06;
        headPitch = -0.14;
      }

      const climbLift = waterDepth < 0.85 ? (0.85 - waterDepth) * 0.65 : 0;
      const entryDip = this.swimEntryTimer > 0 ? -Math.sin((this.swimEntryTimer / 0.65) * Math.PI) * 0.45 : 0;
      const targetSwimPitch = swimmingMove ? (sprinting ? -1.24 : -1.08) : -0.16;
      const targetSwimY = (swimmingMove ? waterY - 0.16 : waterY - 0.56) + bobY + entryDip + climbLift;
      this.playerY = THREE.MathUtils.damp(this.playerY, targetSwimY, 7.5, dt);
      this.playerRig.group.scale.y = THREE.MathUtils.damp(this.playerRig.group.scale.y, 1.0, 10, dt);
      this.playerRig.group.rotation.order = 'YXZ';
      this.playerRig.group.rotation.x = THREE.MathUtils.damp(this.playerRig.group.rotation.x, targetSwimPitch, 6.5, dt);
      this.playerRig.group.rotation.z = THREE.MathUtils.damp(this.playerRig.group.rotation.z, torsoRoll * 0.35, 7, dt);
      this.playerRig.group.rotation.y = this.playerHeading;
      if (this.playerRig.torsoGroup) {
        this.playerRig.torsoGroup.rotation.z = THREE.MathUtils.damp(this.playerRig.torsoGroup.rotation.z, torsoRoll, 8, dt);
        this.playerRig.torsoGroup.rotation.x = THREE.MathUtils.damp(this.playerRig.torsoGroup.rotation.x, 0, 8, dt);
      }
      if (this.playerRig.headGroup) {
        this.playerRig.headGroup.rotation.y = THREE.MathUtils.damp(this.playerRig.headGroup.rotation.y, headYaw, 9, dt);
        this.playerRig.headGroup.rotation.x = THREE.MathUtils.damp(this.playerRig.headGroup.rotation.x, headPitch, 9, dt);
      }
      this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
      if (this.playerRig.shadowMesh) this.playerRig.shadowMesh.visible = false;
      if (this.playerRig.muzzleFlash) this.playerRig.muzzleFlash.visible = false;
      if (this.playerRig.weaponMesh) this.playerRig.weaponMesh.visible = false;
      return;
    }

    // Back on dry land / pier / sandbar island!
    if (this.isSwimming) {
      this.isSwimming = false;
      this.swimEntryTimer = 0;
      this.playerRig.group.rotation.z = 0;
      if (this.playerRig.torsoGroup) this.playerRig.torsoGroup.rotation.z = 0;
      if (this.playerRig.headGroup) this.playerRig.headGroup.rotation.y = 0;
      this.playerRig.leftLeg.rotation.z = 0;
      this.playerRig.rightLeg.rotation.z = 0;
      if (this.playerRig.shadowMesh) this.playerRig.shadowMesh.visible = true;
    }

    if ((this.keys.has(kb.jump) || this.touchInput.action) && this.playerOnGround) {
      if (this.isCrouching) {
        this.isCrouching = false;
      } else {
        this.playerVy = 8.6;
        this.playerOnGround = false;
      }
    }
    this.playerVy -= 22 * dt;
    this.playerY += this.playerVy * dt;
    if (this.playerY <= ground.y) {
      this.playerY = ground.y;
      this.playerVy = 0;
      this.playerOnGround = true;
    }

    const targetScaleY = this.isCrouching ? 0.72 : 1.0;
    this.playerRig.group.scale.y = THREE.MathUtils.damp(this.playerRig.group.scale.y, targetScaleY, 14, dt);
    this.playerRig.group.rotation.x = THREE.MathUtils.damp(this.playerRig.group.rotation.x, 0, 14, dt);
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.group.rotation.y = this.playerHeading;
    if (this.playerRig.muzzleFlash) {
      this.playerRig.muzzleFlash.visible = this.weapon !== 'unarmed' && this.muzzleTimer > 0;
    }
    if (this.playerRig.weaponMesh) {
      this.playerRig.weaponMesh.visible = this.weapon !== 'unarmed';
    }
  }

  private updatePlayerVehicle(dt: number): { isDrifting: boolean; nitroActive: boolean } {
    const v = this.playerVehicle!;
    const spec = VEHICLE_SPECS[v.type];
    const isBike = isTwoWheelerType(v.type);
    const isBoat = isWatercraftType(v.type);
    const isJetski = v.type === 'jetski';
    const kb = this.settings.keybinds;

    const throttle =
      (this.keys.has(kb.forward) || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has(kb.backward) || this.keys.has('ArrowDown') ? 1 : 0) -
      this.touchInput.moveY;
    const steerInput =
      (this.keys.has(kb.left) || this.keys.has('ArrowLeft') ? 1 : 0) -
      (this.keys.has(kb.right) || this.keys.has('ArrowRight') ? 1 : 0) -
      this.touchInput.moveX;
    const handbrake = this.keys.has(kb.jump) || this.touchInput.brake;
    const nitroPressed =
      (this.keys.has(kb.sprint) || this.keys.has('ShiftRight') || this.touchInput.nitro) &&
      this.nitro > 4 &&
      throttle > 0 &&
      !this.waterFlooded;

    // GTA 6 Slipstream (drafting close behind traffic charges Nitro & boosts speed!)
    this.slipstreaming = false;
    if (!isBoat && v.speed > 18) {
      const fX = -Math.sin(v.heading);
      const fZ = -Math.cos(v.heading);
      for (const other of this.vehicles) {
        if (other === v || other.destroyed) continue;
        const dx = other.x - v.x;
        const dz = other.z - v.z;
        const ahead = dx * fX + dz * fZ;
        if (ahead > 5 && ahead < 24) {
          const lat = Math.abs(dx * -fZ + dz * fX);
          if (lat < 2.6) {
            this.slipstreaming = true;
            break;
          }
        }
      }
    }

    const nitroDrain = 30 * Math.pow(0.82, this.upgrades.nitroLevel);
    const nitroRegen = 10 * (1 + this.upgrades.nitroLevel * 0.12) * (this.slipstreaming ? 2.4 : 1.0);
    if (nitroPressed) this.nitro = Math.max(0, this.nitro - dt * nitroDrain);
    else this.nitro = Math.min(100, this.nitro + dt * nitroRegen);

    // GTA 6 Exhaust Backfire pop when lifting off throttle at high speed!
    this.backfireCooldown = Math.max(0, this.backfireCooldown - dt);
    if (
      !isBoat &&
      this.prevThrottle > 0.5 &&
      throttle <= 0 &&
      v.speed > 26 &&
      this.backfireCooldown <= 0 &&
      (v.type === 'supercar' || v.type === 'jdm' || v.type === 'muscle' || isTwoWheelerType(v.type) || v.type === 'convertible')
    ) {
      this.backfireCooldown = 0.75;
      const exX = v.x + Math.sin(v.heading) * (spec.length * 0.52);
      const exZ = v.z + Math.cos(v.heading) * (spec.length * 0.52);
      this.spawnParticle(
        exX,
        v.y + 0.42,
        exZ,
        0xff8a24,
        Math.sin(v.heading) * 3.2,
        0.5,
        Math.cos(v.heading) * 3.2,
        0.16,
        0.55,
        0,
        true
      );
      this.cameraShake = Math.max(this.cameraShake, 0.045);
    }
    this.prevThrottle = throttle;

    const engineSpeedMult = 1 + this.upgrades.engineLevel * 0.08;
    const engineAccelMult = 1 + this.upgrades.engineLevel * 0.12;
    const maxSpd = spec.maxSpeed * engineSpeedMult * (nitroPressed ? 1.32 : this.slipstreaming ? 1.12 : 1.0);
    if (this.waterFlooded) {
      v.speed *= Math.exp(-3.4 * dt);
    } else if (throttle > 0) {
      v.speed += spec.accel * engineAccelMult * (nitroPressed ? 1.85 : this.slipstreaming ? 1.25 : 1) * dt;
    } else if (throttle < 0) {
      v.speed -= (v.speed > 2 ? spec.brake : spec.accel * 0.65) * dt;
    } else {
      v.speed *= Math.exp(-(isBoat ? 1.05 : 1.55) * dt);
    }

    if (handbrake) v.speed *= Math.exp(-(isBoat ? 2.1 : 2.8) * dt);
    v.speed = THREE.MathUtils.clamp(v.speed, isBoat ? -12 : -16, maxSpd);

    const speedFactor = THREE.MathUtils.clamp(Math.abs(v.speed) / (isBoat ? 10 : 14), 0, 1);
    const reverseSign = v.speed >= -0.2 ? 1 : -1;
    const isDrifting = !isBoat && handbrake && Math.abs(v.speed) > 9 && Math.abs(steerInput) > 0.1;
    const turnBonus = this.character === 'jason' ? 1.08 : 1.0;

    v.steerAngle = THREE.MathUtils.damp(v.steerAngle, steerInput * 0.45, 11, dt);
    v.heading +=
      steerInput *
      spec.turnRate *
      turnBonus *
      (isDrifting ? 1.48 : 1.0) *
      (isBoat ? Math.max(0.32, speedFactor) : speedFactor) *
      reverseSign *
      dt;

    if (isBoat) {
      v.lateralVel = THREE.MathUtils.damp(v.lateralVel, -steerInput * v.speed * 0.22, 3.6, dt);
    } else if (isDrifting) {
      v.lateralVel = THREE.MathUtils.damp(v.lateralVel, -steerInput * v.speed * 0.34, 4.5, dt);
      this.nitro = Math.min(100, this.nitro + dt * 14);
      this.driftScoreAccum += Math.abs(v.speed) * dt * 2.5;
      if (this.driftScoreAccum >= 80) {
        this.addCombo(Math.round(this.driftScoreAccum));
        if (this.comboMultiplier >= 3 && Math.random() < 0.35) {
          this.triggerViceTok('Drift cháy lốp trên đại lộ Nguyễn Huệ!', 220);
        }
        this.driftScoreAccum = 0;
      }
      if (v.onGround) {
        const rearX = v.x + Math.sin(v.heading) * (spec.length * 0.36);
        const rearZ = v.z + Math.cos(v.heading) * (spec.length * 0.36);
        if (Math.random() < 0.85) {
          if (isBike) {
            this.spawnSkidMark(rearX, rearZ, v.heading);
          } else {
            const ox = Math.cos(v.heading) * (spec.width * 0.36);
            const oz = -Math.sin(v.heading) * (spec.width * 0.36);
            this.spawnSkidMark(rearX - ox, rearZ - oz, v.heading);
            this.spawnSkidMark(rearX + ox, rearZ + oz, v.heading);
          }
        }
        if (Math.random() < 0.72) {
          this.spawnParticle(
            rearX + (Math.random() - 0.5) * 1.2,
            0.35,
            rearZ + (Math.random() - 0.5) * 1.2,
            0xe4e8f0,
            (Math.random() - 0.5) * 1.6,
            1.2 + Math.random() * 1.2,
            (Math.random() - 0.5) * 1.6,
            0.55,
            0.85,
            1.8
          );
        }
      }
    } else {
      v.lateralVel = THREE.MathUtils.damp(v.lateralVel, 0, 8.5, dt);
      this.driftScoreAccum = 0;
    }

    const fwdX = -Math.sin(v.heading);
    const fwdZ = -Math.cos(v.heading);
    const rightX = Math.cos(v.heading);
    const rightZ = -Math.sin(v.heading);

    const nextX = v.x + (fwdX * v.speed + rightX * v.lateralVel) * dt;
    const nextZ = v.z + (fwdZ * v.speed + rightZ * v.lateralVel) * dt;

    if (isBoat) {
      // Prevent speedboats/jet skis from driving deep onto dry beach or city streets
      const nextWater = this.city.isWater(nextX, nextZ);
      const nextGround = this.city.getGroundHeight(nextX, nextZ).y;
      const nextWaterY = this.city.getWaterSurfaceY(nextX, nextZ, this.elapsed);
      if (nextWater || nextGround < nextWaterY + 0.18) {
        const boatRes = this.resolveVehicleWorldCollision(nextX, nextZ, v.heading, spec, true, nextWaterY);
        if (boatRes.hit && Math.abs(v.speed) > 6) {
          this.audio.playCrash(Math.abs(v.speed) / 45);
          this.cameraShake = Math.max(this.cameraShake, Math.min(0.32, Math.abs(v.speed) / 95));
          v.speed *= -0.25;
        }
        v.x = THREE.MathUtils.clamp(boatRes.x, -420, 480);
        v.z = THREE.MathUtils.clamp(boatRes.z, -320, CAN_GIO_END_Z + 180);
      } else {
        v.speed *= 0.25;
        v.lateralVel = 0;
      }

      const waterY = this.city.getWaterSurfaceY(v.x, v.z, this.elapsed);
      const wavePitch = Math.sin(v.x * 0.068 + this.elapsed * 1.45 + 0.6) * 0.055;
      const waveRoll = Math.cos(-v.z * 0.055 + this.elapsed * 1.15) * 0.065;
      v.y = THREE.MathUtils.damp(v.y, waterY + (isJetski ? 0.02 : -0.14), 10, dt);
      v.onGround = true;
      v.airTime = 0;

      // Whitewater stern wake foam & spray
      if (Math.abs(v.speed) > 4) {
        const sternX = v.x - fwdX * (spec.length * 0.52);
        const sternZ = v.z - fwdZ * (spec.length * 0.52);
        if (Math.random() < (nitroPressed ? 0.95 : 0.72)) {
          const spread = isJetski ? 0.45 : 1.15;
          this.spawnParticle(
            sternX + (Math.random() - 0.5) * spread,
            waterY + 0.14,
            sternZ + (Math.random() - 0.5) * spread,
            0xe0fbff,
            -fwdX * 1.5 + (Math.random() - 0.5) * 2.4,
            0.7 + Math.random() * 1.1,
            -fwdZ * 1.5 + (Math.random() - 0.5) * 2.4,
            0.55,
            isJetski ? 0.65 : 0.95,
            2.1
          );
        }
      }

      const bowLift = Math.max(-0.04, (v.speed / spec.maxSpeed) * (isJetski ? 0.13 : 0.09));
      v.rig.bodyTilt.rotation.x = THREE.MathUtils.damp(v.rig.bodyTilt.rotation.x, bowLift + wavePitch, 7, dt);
      v.rig.bodyTilt.rotation.z = THREE.MathUtils.damp(
        v.rig.bodyTilt.rotation.z,
        steerInput * speedFactor * (isJetski ? 0.34 : 0.15) + waveRoll,
        7,
        dt
      );
      for (const fl of v.rig.nitroFlames) {
        fl.visible = Math.abs(v.speed) > 10 || nitroPressed;
        if (fl.visible) {
          fl.scale.set(
            nitroPressed ? 1.25 : 0.75,
            nitroPressed ? 1.25 : 0.75,
            nitroPressed ? 1.45 + Math.random() * 0.5 : 0.65 + Math.random() * 0.35
          );
        }
      }
    } else {
      // Swept sub-stepping with last-safe rollback + tangential wall sliding eliminates high-speed tunneling!
      const moveDist = Math.hypot(nextX - v.x, nextZ - v.z);
      const steps = Math.max(1, Math.min(10, Math.ceil(moveDist / 0.55)));
      let lastSafeX = v.x;
      let lastSafeZ = v.z;
      let hitAny = false;
      let hitBarrel: BarrelEntity | undefined;
      for (let st = 1; st <= steps; st++) {
        const t = st / steps;
        const stepX = v.x + (nextX - v.x) * t;
        const stepZ = v.z + (nextZ - v.z) * t;
        const stepRes = this.resolveVehicleWorldCollision(stepX, stepZ, v.heading, spec, true, v.y);
        if (stepRes.hit) {
          hitAny = true;
          if (stepRes.hitBarrel && !hitBarrel) hitBarrel = stepRes.hitBarrel;
          // Try smooth tangential sliding along the unobstructed axis from lastSafe
          const slideX = this.resolveVehicleWorldCollision(stepX, lastSafeZ, v.heading, spec, true, v.y);
          const slideZ = this.resolveVehicleWorldCollision(lastSafeX, stepZ, v.heading, spec, true, v.y);
          if (!slideX.hit) {
            lastSafeX = slideX.x;
          } else if (!slideZ.hit) {
            lastSafeZ = slideZ.z;
          } else {
            lastSafeX = stepRes.x;
            lastSafeZ = stepRes.z;
          }
          break;
        }
        lastSafeX = stepRes.x;
        lastSafeZ = stepRes.z;
      }
      if (hitBarrel && hitBarrel.alive && Math.abs(v.speed) > 12) {
        hitBarrel.alive = false;
        hitBarrel.respawnTimer = 25;
        hitBarrel.mesh.visible = false;
        this.triggerExplosion(hitBarrel.x, hitBarrel.z);
      }
      if (hitAny && Math.abs(v.speed) > 8) {
        this.audio.playCrash(Math.abs(v.speed) / 40);
        this.cameraShake = Math.max(this.cameraShake, Math.min(0.45, Math.abs(v.speed) / 90));
        const armorDmgMult = Math.pow(0.82, this.upgrades.armorLevel);
        v.health = Math.max(15, v.health - Math.abs(v.speed) * 0.38 * armorDmgMult);
        v.speed *= -0.25;
        this.spawnParticle(lastSafeX, Math.max(1.0, v.y + 0.9), lastSafeZ, 0xffd27d, 0, 3, 0, 0.25, 0.6, 1.4, true);
      }
      v.x = lastSafeX;
      v.z = lastSafeZ;

      const ground = this.city.getGroundHeight(v.x, v.z);
      const waterY = this.city.getWaterSurfaceY(v.x, v.z, this.elapsed);
      const onBridgeDrive = this.city.isOnBridge(v.x, v.z) && v.y >= -0.25;
      const inDeepSea = !onBridgeDrive && this.city.isWater(v.x, v.z) && waterY - ground.y > 0.85;

      if (inDeepSea) {
        this.waterFlooded = true;
        if (!this.floodedToastShown) {
          this.floodedToastShown = true;
          this.showToast('Xe bị ngập nước!', 'Bấm F để thoát khỏi xe và bơi', 'warn');
        }
        v.y = THREE.MathUtils.damp(v.y, Math.max(ground.y, waterY - 1.1), 3.0, dt);
        if (Math.random() < 0.4) {
          this.spawnParticle(
            v.x + (Math.random() - 0.5) * 1.8,
            waterY + 0.15,
            v.z + (Math.random() - 0.5) * 1.8,
            0xdffaff,
            0,
            1.4,
            0,
            0.55,
            0.7,
            1.3
          );
        }
      } else if (ground.onRamp && Math.abs(v.speed) > 12 && v.y <= ground.y + 0.5) {
        v.y = ground.y;
        v.vy = Math.abs(v.speed) * ground.slopeBoost * 1.15;
        v.onGround = false;
      } else {
        v.vy -= 21 * dt;
        v.y += v.vy * dt;
        if (v.y <= ground.y) {
          if (!v.onGround && v.airTime > 0.5) {
            const bonus = Math.round(v.airTime * 650);
            this.savedStats.totalStunts += 1;
            saveStats(this.savedStats);
            this.addCombo(bonus, `Nhảy Mạo Hiểm (${v.airTime.toFixed(1)}s)`);
            this.audio.playPickup('cash');
            this.cameraShake = Math.max(this.cameraShake, 0.28);
          }
          v.y = ground.y;
          v.vy = 0;
          v.onGround = true;
          v.airTime = 0;
        } else {
          v.airTime += dt;
        }
      }

      // Authentic lean for bikes vs body roll for cars!
      const targetPitch = v.onGround ? -throttle * (isBike ? 0.08 : 0.045) : THREE.MathUtils.clamp(-v.vy * 0.025, -0.35, 0.35);
      const targetRoll = isBike
        ? steerInput * speedFactor * 0.42
        : -steerInput * speedFactor * (isDrifting ? 0.14 : 0.085);
      v.rig.bodyTilt.rotation.x = THREE.MathUtils.damp(v.rig.bodyTilt.rotation.x, targetPitch, 9, dt);
      v.rig.bodyTilt.rotation.z = THREE.MathUtils.damp(v.rig.bodyTilt.rotation.z, targetRoll, 9, dt);
      v.rig.brakeLightsMat.emissiveIntensity = throttle < 0 || handbrake ? 3.5 : 0.7;
      for (const fl of v.rig.nitroFlames) {
        fl.visible = nitroPressed;
        if (nitroPressed) fl.scale.setScalar(0.85 + Math.random() * 0.45);
      }
    }

    this.playerX = v.x;
    this.playerY = v.y;
    this.playerZ = v.z;
    this.playerHeading = v.heading;

    if (!this.rightMouseDrag && this.elapsed - this.lastMouseMoveTime > 1.5) {
      this.targetCameraYaw += normalizeAngle(v.heading - this.targetCameraYaw) * Math.min(1, dt * 3.8);
    }

    return { isDrifting, nitroActive: nitroPressed };
  }

  private updateVehiclesAI(dt: number): number {
    let maxPoliceProx = 0;
    const px = this.playerVehicle ? this.playerVehicle.x : this.playerX;
    const pz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
    let copsTouchingPlayer = false;
    // Reuse pre-allocated array (zero GC churn per frame!)
    const copList = this.copListScratch;
    copList.length = 0;
    const playerInVehicleNow = Boolean(this.playerVehicle);
    const playerJustExitedCar = this.prevPlayerWasInVehicle && !playerInVehicleNow;
    this.prevPlayerWasInVehicle = playerInVehicleNow;

    if (this.wantedStars > 0) {
      this.lastSeenTimer += dt;
      this.policeBoatCheckTimer += dt;
      if (this.policeBoatCheckTimer >= 2.2) {
        this.policeBoatCheckTimer = 0;
        this.ensurePoliceCount();
      }
      for (const c of this.vehicles) {
        if (c.isPolice && !isWatercraftType(c.type) && !c.destroyed && c !== this.playerVehicle) {
          copList.push(c);
          if (playerJustExitedCar && Math.hypot(c.x - px, c.z - pz) < 28) {
            c.deployCooldown = Math.min(c.deployCooldown ?? 0, 0.25);
          }
        }
      }
    } else {
      this.lastSeenTimer = 0;
      this.lastSeenVehicleId = null;
    }

    for (const v of this.vehicles) {
      const isPlayerCar = v === this.playerVehicle;
      v.nearMissCooldown = Math.max(0, v.nearMissCooldown - dt);

      const nearPlayerRig = isPlayerCar || (Math.abs(v.x - px) < 110 && Math.abs(v.z - pz) < 110);
      if (nearPlayerRig) {
        const wheelRot = (v.speed / 0.38) * dt;
        for (const w of v.rig.wheels) w.rotation.x -= wheelRot;
        for (const p of v.rig.frontSteerPivots) p.rotation.y = v.steerAngle;
        if (v.rig.steeringWheel) v.rig.steeringWheel.rotation.z = -v.steerAngle * 2.2;

        // Subtle steering feedback animation for visible LIVE driver, or LOCK slumped pose when shot!
        if (v.driverSlumped && v.driverRig && !isTwoWheelerType(v.type)) {
          const dr = v.driverRig;
          const sw = v.driverDeadSwerve ?? 0.5;
          if (dr.torsoGroup) dr.torsoGroup.rotation.set(1.12, 0, sw * 0.72);
          if (dr.headGroup) dr.headGroup.rotation.set(0.75, 0, sw * 0.55);
          dr.leftArm.rotation.set(-0.35, 0, 0.55);
          dr.rightArm.rotation.set(-0.35, 0, -0.55);
        } else {
          const activeDriver = isPlayerCar ? this.playerRig : v.driverAlive !== false ? v.driverRig : undefined;
          if (activeDriver) {
            activeDriver.leftArm.rotation.z = (isTwoWheelerType(v.type) ? 0.14 : 0.18) - v.steerAngle * 0.45;
            activeDriver.rightArm.rotation.z = (isTwoWheelerType(v.type) ? -0.14 : -0.18) - v.steerAngle * 0.45;
            if (activeDriver.headGroup) {
              activeDriver.headGroup.rotation.y = THREE.MathUtils.clamp(v.steerAngle * 0.55, -0.35, 0.35);
            }
          }
        }
      }

      // Spring-damped hinged car doors (smooth wide swing open, punchy slam shut!)
      if (Math.abs(v.speed) > 4.2 && this.vehicleAnim?.vehicle !== v) {
        if ((v.leftDoorTarget ?? 0) > 0.05) {
          v.leftDoorTarget = 0;
          if (isPlayerCar) this.audio.playDoorSlam();
        }
        if ((v.rightDoorTarget ?? 0) > 0.05) {
          v.rightDoorTarget = 0;
        }
      }
      const lTarget = v.leftDoorTarget ?? 0;
      const rTarget = v.rightDoorTarget ?? 0;
      const lDamp = lTarget > (v.leftDoorAngle ?? 0) ? 8.5 : 15;
      const rDamp = rTarget > (v.rightDoorAngle ?? 0) ? 8.5 : 15;
      v.leftDoorAngle = THREE.MathUtils.damp(v.leftDoorAngle ?? 0, lTarget, lDamp, dt);
      v.rightDoorAngle = THREE.MathUtils.damp(v.rightDoorAngle ?? 0, rTarget, rDamp, dt);
      if (v.rig.frontLeftDoor) v.rig.frontLeftDoor.rotation.y = -v.leftDoorAngle;
      if (v.rig.frontRightDoor) v.rig.frontRightDoor.rotation.y = v.rightDoorAngle;

      // Airboat caged fan propeller spin & twin vertical steering rudders
      if (v.rig.spinningPropeller) {
        const spinRate = v.destroyed ? 0 : 9.5 + Math.abs(v.speed) * 1.45;
        v.rig.spinningPropeller.rotation.z += dt * spinRate;
      }
      if (v.rig.rudders && v.rig.rudders.length > 0) {
        for (const r of v.rig.rudders) {
          r.rotation.y = v.steerAngle * 0.72;
        }
      }

      if ((v.isPolice || v.rig.isAmbulance || v.hasSiren) && v.rig.policeLightRed && v.rig.policeLightBlue) {
        const pKind = v.priorityKind;
        v.lightPhase += dt * (pKind === 'hearse' ? 3.2 : v.hasSiren || v.rig.isAmbulance ? 10.5 : this.wantedStars > 0 ? 12 : 4);
        const flash = Math.sin(v.lightPhase) > 0;
        if (pKind === 'rescue') {
          v.rig.policeLightRed.color.setHex(flash ? 0xffaa00 : 0x382504);
          v.rig.policeLightBlue.color.setHex(flash ? 0x382504 : 0xffe066);
        } else if (pKind === 'military') {
          v.rig.policeLightRed.color.setHex(flash ? 0xff2233 : 0x330811);
          v.rig.policeLightBlue.color.setHex(flash ? 0x332200 : 0xffbb00);
        } else if (pKind === 'hearse') {
          v.rig.policeLightRed.color.setHex(flash ? 0xf59e0b : 0x2a1d06);
          v.rig.policeLightBlue.color.setHex(flash ? 0xf59e0b : 0x2a1d06);
        } else {
          v.rig.policeLightRed.color.setHex(flash ? 0xff1133 : 0x330811);
          v.rig.policeLightBlue.color.setHex(flash ? 0x0a1c38 : 0x22aaff);
        }
      }

      // Damaged vehicle hood smoke -> black smoke -> engine fire warning (skip far off-screen vehicles)
      if (
        !v.destroyed &&
        v.health < v.maxHealth * 0.48 &&
        Math.abs(v.x - px) < 90 &&
        Math.abs(v.z - pz) < 90 &&
        Math.random() < (v.health < v.maxHealth * 0.25 ? 0.55 : 0.24)
      ) {
        const fwdX = -Math.sin(v.heading);
        const fwdZ = -Math.cos(v.heading);
        const severe = v.health < v.maxHealth * 0.25;
        this.spawnParticle(
          v.x + fwdX * 1.45 + (Math.random() - 0.5) * 0.45,
          v.y + 1.15,
          v.z + fwdZ * 1.45 + (Math.random() - 0.5) * 0.45,
          severe && Math.random() < 0.45 ? 0xff7b24 : severe ? 0x26262e : 0x9aa4b2,
          (Math.random() - 0.5) * 0.9,
          2.1 + Math.random() * 1.6,
          (Math.random() - 0.5) * 0.9,
          0.65,
          0.42,
          1.45
        );
      }

      if (!isPlayerCar && !v.destroyed) {
        // Keep hijacked / parked / player-owned vehicles completely stopped (never resume highway or ferry AI!)
        if (v.aiHijackHold || v.isParked || v.playerOwned) {
          v.speed = THREE.MathUtils.damp(v.speed, 0, 10, dt);
          v.steerAngle = THREE.MathUtils.damp(v.steerAngle, 0, 6, dt);
          v.rig.group.position.set(v.x, v.y, v.z);
          v.rig.group.rotation.y = v.heading;
          continue;
        }
        if (v.ferryLocked || v.ferryRole) {
          v.rig.group.position.set(v.x, v.y, v.z);
          v.rig.group.rotation.y = v.heading;
          continue;
        }
        if (v.highwayRoute) {
          const skipVisual = Math.abs(v.z - pz) > 190;
          this.updateHighwayVehicle(v, dt, skipVisual);
          if (!skipVisual) {
            v.rig.group.position.set(v.x, v.y, v.z);
            v.rig.group.rotation.y = v.heading;
          }
          continue;
        }
        const isBoat = isWatercraftType(v.type);
        if (isBoat) {
          // Ocean Buoyancy & AI Cruising / VCPD Coast Guard Sea Pursuit
          const waterY = this.city.getWaterSurfaceY(v.x, v.z, this.elapsed);
          v.y = THREE.MathUtils.damp(v.y, waterY + (v.type === 'jetski' ? 0.02 : -0.14), 8, dt);
          const wavePitch = Math.sin(v.x * 0.068 + this.elapsed * 1.45 + 0.6) * 0.05;
          const waveRoll = Math.cos(-v.z * 0.055 + this.elapsed * 1.15) * 0.06;

          if (v.isParked || v.aiHijackHold) {
            v.speed = THREE.MathUtils.damp(v.speed, 0, 8, dt);
            v.rig.bodyTilt.rotation.x = wavePitch;
            v.rig.bodyTilt.rotation.z = waveRoll;
          } else if (v.isPolice && this.wantedStars > 0 && (this.city.isWater(px, pz) || px > 160)) {
            const tier = WANTED_TIERS[this.wantedStars];
            const directDist = Math.hypot(px - v.x, pz - v.z);
            const prox = THREE.MathUtils.clamp(1 - directDist / tier.sightRange, 0, 1);
            if (prox > maxPoliceProx) {
              maxPoliceProx = prox;
              this.lastKnownPlayerX = px;
              this.lastKnownPlayerZ = pz;
              this.lastSeenTimer = 0;
            }
            if (directDist < 6.5 && (!this.playerVehicle || Math.abs(this.playerVehicle.speed) < 3.5)) {
              copsTouchingPlayer = true;
            }
            // Boat intercept heading aimed ahead of moving swimmers/boats
            const goalX = Math.max(174, this.city.isWater(px, pz) ? px : 178);
            const targetH = Math.atan2(-(goalX - v.x), -(pz - v.z));
            const diff = normalizeAngle(targetH - v.heading);
            v.heading = normalizeAngle(v.heading + THREE.MathUtils.clamp(diff, -2.0 * dt, 2.0 * dt));
            const chaseSpd = directDist > 15 ? 21 + this.wantedStars * 2.5 : directDist > 8 ? 11 : 4;
            v.speed = THREE.MathUtils.damp(v.speed, chaseSpd, 2.8, dt);
            const nx = v.x - Math.sin(v.heading) * v.speed * dt;
            const nz = v.z - Math.cos(v.heading) * v.speed * dt;
            if (this.city.isWater(nx, nz)) {
              v.x = nx;
              v.z = nz;
            } else {
              v.heading = normalizeAngle(v.heading + 1.8 * dt);
            }
            // Patrol boat tactical deck gunfire at ★2+ when suspect is in water
            if (this.wantedStars >= 2 && directDist < 42 && this.phase === 'playing') {
              v.deployCooldown = (v.deployCooldown ?? 1.2) - dt;
              if (v.deployCooldown <= 0) {
                v.deployCooldown = Math.max(0.65, 1.5 - this.wantedStars * 0.15);
                this.audio.playGunshot('pistol');
                _vec3.set(v.x, v.y + 1.6, v.z);
                _vec3B.set(px + (Math.random() - 0.5) * 1.8, this.playerY + 0.8, pz + (Math.random() - 0.5) * 1.8);
                this.spawnTracer(_vec3, _vec3B, 0xff5a6e);
                if (this.rollTimer <= 0 && Math.random() < 0.34) {
                  this.applyPlayerDamage(5);
                }
              }
            }
            v.rig.bodyTilt.rotation.x = 0.075 + wavePitch;
            v.rig.bodyTilt.rotation.z = THREE.MathUtils.clamp(diff * 0.45, -0.2, 0.2) + waveRoll;
          } else if (v.seaWaypoints && v.seaWaypoints.length > 0) {
            const idx = v.seaWpIdx ?? 0;
            const [wx, wz] = v.seaWaypoints[idx];
            const dw = Math.hypot(wx - v.x, wz - v.z);
            if (dw < 12) {
              v.seaWpIdx = (idx + 1) % v.seaWaypoints.length;
            }
            const targetH = Math.atan2(-(wx - v.x), -(wz - v.z));
            const diff = normalizeAngle(targetH - v.heading);
            v.heading = normalizeAngle(v.heading + THREE.MathUtils.clamp(diff, -1.4 * dt, 1.4 * dt));
            v.speed = THREE.MathUtils.damp(v.speed, v.aiSpeed, 2.0, dt);
            v.x -= Math.sin(v.heading) * v.speed * dt;
            v.z -= Math.cos(v.heading) * v.speed * dt;
            v.rig.bodyTilt.rotation.x = 0.05 + wavePitch;
            v.rig.bodyTilt.rotation.z = THREE.MathUtils.clamp(diff * 0.45, -0.22, 0.22) + waveRoll;
          }
          if (!v.isParked && Math.abs(v.speed) > 8 && Math.random() < 0.35) {
            const sLen = VEHICLE_SPECS[v.type].length * 0.5;
            this.spawnParticle(
              v.x + Math.sin(v.heading) * sLen,
              waterY + 0.12,
              v.z + Math.cos(v.heading) * sLen,
              0xdffaff,
              0,
              0.5,
              0,
              0.42,
              0.7,
              1.6
            );
          }
          v.rig.group.position.set(v.x, v.y, v.z);
          v.rig.group.rotation.y = v.heading;
          continue;
        }

        if (v.driverAlive === false && v.driverRig) {
          // Driver shot dead inside cabin -> vehicle swerves gently and coasts to a stop (GTA 6!)
          v.speed = THREE.MathUtils.damp(v.speed, 0, 2.6, dt);
          if (Math.abs(v.speed) > 0.6) {
            const sw = v.driverDeadSwerve ?? 0;
            v.heading = normalizeAngle(v.heading + sw * dt * Math.min(1, Math.abs(v.speed) / 8));
            v.steerAngle = THREE.MathUtils.damp(v.steerAngle, sw * 0.7, 5, dt);
            const next = this.resolveVehicleWorldCollision(
              v.x - Math.sin(v.heading) * v.speed * dt,
              v.z - Math.cos(v.heading) * v.speed * dt,
              v.heading,
              VEHICLE_SPECS[v.type],
              true,
              v.y
            );
            if (next.hit) v.speed *= 0.25;
            v.x = next.x;
            v.z = next.z;
          } else {
            v.steerAngle = THREE.MathUtils.damp(v.steerAngle, 0, 5, dt);
          }
        } else if (v.isParked || v.aiHijackHold) {
          v.speed = THREE.MathUtils.damp(v.speed, 0, 8, dt);
          v.steerAngle = THREE.MathUtils.damp(v.steerAngle, 0, 6, dt);
        } else if (v.isPolice && this.wantedStars > 0) {
          const tier = WANTED_TIERS[this.wantedStars];
          const copIdx = Math.max(0, copList.indexOf(v));
          const playerSpd = this.playerVehicle ? Math.abs(this.playerVehicle.speed) : 0;

          const directDist = Math.hypot(px - v.x, pz - v.z);
          // Vehicle-swap stealth awareness: cops spot you slightly closer if you changed car while out of sight
          const changedCarOutOfSight =
            this.lastSeenTimer > 2.2 &&
            (this.playerVehicle?.id ?? null) !== this.lastSeenVehicleId;
          const effSight = tier.sightRange * (changedCarOutOfSight ? 0.68 : 1.0);
          const prox = THREE.MathUtils.clamp(1 - directDist / effSight, 0, 1);
          if (prox > 0.14) {
            this.lastKnownPlayerX = px;
            this.lastKnownPlayerZ = pz;
            this.lastSeenTimer = 0;
            this.lastSeenVehicleId = this.playerVehicle?.id ?? null;
          }
          if (prox > maxPoliceProx) maxPoliceProx = prox;
          if (directDist < 5.6 && playerSpd < 3.0) copsTouchingPlayer = true;

          // Target either live player position (in sight) or last-known search point (out of sight!)
          const focusX = this.lastSeenTimer < 2.0 ? px : this.lastKnownPlayerX;
          const focusZ = this.lastSeenTimer < 2.0 ? pz : this.lastKnownPlayerZ;

          // Squad tactical roles (GTA 6): intercept ahead, pincer flanks, PIT nudge, agile police bike
          const role =
            v.isPoliceBike
              ? 'bike'
              : v.policeRole ?? (copIdx === 0 ? 'intercept' : copIdx % 2 === 1 ? 'flank_l' : 'flank_r');
          const flankAngle =
            role === 'intercept'
              ? 0.0
              : role === 'flank_l'
                ? -1.15
                : role === 'flank_r'
                  ? 1.15
                  : role === 'bike'
                    ? (copIdx % 2 === 0 ? -0.6 : 0.6)
                    : Math.PI;
          const baseHeading = this.playerVehicle ? this.playerVehicle.heading : this.playerHeading;
          const desiredDist = role === 'bike' ? 6.5 : playerSpd < 5 ? 10.5 : role === 'intercept' ? 12.0 : 14.0;
          const leadScale = role === 'intercept' ? 0.65 : role === 'bike' ? 0.35 : 0.42;
          const leadX = this.playerVehicle && this.lastSeenTimer < 2.0 ? -Math.sin(baseHeading) * Math.min(12, playerSpd * leadScale) : 0;
          const leadZ = this.playerVehicle && this.lastSeenTimer < 2.0 ? -Math.cos(baseHeading) * Math.min(12, playerSpd * leadScale) : 0;
          const tx = Math.min(160, focusX + leadX + Math.sin(baseHeading + flankAngle) * desiredDist);
          const tz = focusZ + leadZ + Math.cos(baseHeading + flankAngle) * desiredDist;
          const distToSlot = Math.hypot(tx - v.x, tz - v.z);

          // Separation repulsion between police units so cruisers & bikes form clean pincers
          let sepX = 0;
          let sepZ = 0;
          for (const other of copList) {
            if (other === v) continue;
            const ox = v.x - other.x;
            const oz = v.z - other.z;
            const od = Math.hypot(ox, oz);
            const minGap = v.isPoliceBike || other.isPoliceBike ? 4.4 : 6.8;
            if (od > 0.05 && od < minGap) {
              const push = (minGap - od) / minGap;
              sepX += (ox / od) * push * 5.2;
              sepZ += (oz / od) * push * 5.2;
            }
          }

          // Dismount immediately whenever the suspect leaves their car nearby or slows down to fight!
          const shouldDismount =
            this.phase === 'playing' &&
            directDist < (playerInVehicleNow ? 12.5 : 19.5) &&
            (playerSpd < 5.2 || !playerInVehicleNow);

          if (shouldDismount && directDist < 13.5 && playerSpd < 5.0) {
            v.speed = THREE.MathUtils.damp(v.speed, 0, 6.2, dt);
            v.steerAngle = THREE.MathUtils.damp(v.steerAngle, 0.28 * (copIdx % 2 === 0 ? 1 : -1), 5, dt);
            const copSep = this.resolveBuildingCollision(v.x + sepX * dt * 0.4, v.z + sepZ * dt * 0.4, v.isPoliceBike ? 0.72 : 1.65, false, v.y);
            v.x = copSep.x;
            v.z = copSep.z;
            v.deployCooldown = Math.max(0, (v.deployCooldown ?? 0) - dt);
            if (v.deployCooldown <= 0) {
              this.deployFootOfficer(v);
            }
          } else {
            const steerX = tx + sepX - v.x;
            const steerZ = tz + sepZ - v.z;
            const targetHeading = Math.atan2(-steerX, -steerZ);
            const diff = normalizeAngle(targetHeading - v.heading);
            const maxTurn = v.isPoliceBike ? 3.2 : 2.4;
            v.heading = normalizeAngle(v.heading + THREE.MathUtils.clamp(diff, -maxTurn * dt, maxTurn * dt));
            v.steerAngle = THREE.MathUtils.damp(
              v.steerAngle,
              THREE.MathUtils.clamp(diff * 1.35, -0.46, 0.46),
              8,
              dt
            );
            const baseChase = v.isPoliceBike ? 23.5 : v.isSwat ? 18.0 : 19.2;
            const chaseSpeed = baseChase + this.wantedStars * 2.8;
            const targetSpd = distToSlot > 5.5 ? chaseSpeed : Math.max(playerSpd * 0.94, 7);
            v.speed = THREE.MathUtils.damp(v.speed, targetSpd, v.isPoliceBike ? 4.2 : 3.2, dt);

            const next = this.resolveBuildingCollision(
              v.x - Math.sin(v.heading) * v.speed * dt,
              v.z - Math.cos(v.heading) * v.speed * dt,
              v.isPoliceBike ? 0.72 : 1.65,
              false,
              v.y
            );
            if (next.hit) {
              v.aiStuckTimer = (v.aiStuckTimer ?? 0) + dt;
              const slideDir = copIdx % 2 === 0 ? 1 : -1;
              v.heading = normalizeAngle(v.heading + slideDir * (v.aiStuckTimer > 0.5 ? 2.6 : 1.45) * dt);
              v.speed *= v.aiStuckTimer > 0.5 ? -0.38 : 0.5;
            } else {
              v.aiStuckTimer = 0;
            }
            v.x = next.x;
            v.z = next.z;

            if (shouldDismount) {
              v.deployCooldown = Math.max(0, (v.deployCooldown ?? 0) - dt);
              if (v.deployCooldown <= 0) {
                this.deployFootOfficer(v);
              }
            }
          }
        } else {
          // Natural City-Wide 5x5 Road-Grid Navigation (no straight-line dead-end U-turns!)
          const gridMax = ROAD_COORDS.length - 1;
          let tx = ROAD_COORDS[v.aiNextIx];
          let tz = ROAD_COORDS[v.aiNextIz];
          const segDx = Math.sign(v.aiNextIx - v.aiPrevIx);
          const segDz = Math.sign(v.aiNextIz - v.aiPrevIz);

          // Destination right-hand lane waypoint inside the target intersection
          const laneOffX = segDz < 0 ? 3.4 : segDz > 0 ? -3.4 : 0;
          const laneOffZ = segDx > 0 ? 3.4 : segDx < 0 ? -3.4 : 0;
          const goalX = tx + laneOffX;
          const goalZ = tz + laneOffZ;
          const distToNode = Math.hypot(goalX - v.x, goalZ - v.z);

          // Choose next street seamlessly as car enters intersection (never reversing back!)
          if (distToNode < 8.5) {
            const dirs: Array<[number, number]> = [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ];
            const candidates: Array<{ nx: number; nz: number; isStraight: boolean }> = [];
            for (const [dx, dz] of dirs) {
              const nx = v.aiNextIx + dx;
              const nz = v.aiNextIz + dz;
              if (nx < 0 || nx > gridMax || nz < 0 || nz > gridMax) continue;
              if (nx === v.aiPrevIx && nz === v.aiPrevIz) continue; // Avoid 180° reversal!
              candidates.push({ nx, nz, isStraight: dx === segDx && dz === segDz });
            }
            if (candidates.length > 0) {
              const straight = candidates.filter((c) => c.isStraight);
              const turns = candidates.filter((c) => !c.isStraight);
              const pickPool =
                straight.length > 0 && turns.length > 0
                  ? Math.random() < 0.44
                    ? straight
                    : turns
                  : candidates;
              const chosen = pickPool[Math.floor(Math.random() * pickPool.length)];
              const newDx = Math.sign(chosen.nx - v.aiNextIx);
              const newDz = Math.sign(chosen.nz - v.aiNextIz);
              v.aiPrevIx = v.aiNextIx;
              v.aiPrevIz = v.aiNextIz;
              v.aiNextIx = chosen.nx;
              v.aiNextIz = chosen.nz;
              v.aiLaneAxis = newDx !== 0 ? 'x' : 'z';
              v.aiDir = (newDx !== 0 ? newDx : newDz) as 1 | -1;
              tx = ROAD_COORDS[v.aiNextIx];
              tz = ROAD_COORDS[v.aiNextIz];
            }
          }

          // Recompute smoothed right-hand lane goal after potential intersection turn
          const curDx = Math.sign(v.aiNextIx - v.aiPrevIx);
          const curDz = Math.sign(v.aiNextIz - v.aiPrevIz);
          const steerGoalX = ROAD_COORDS[v.aiNextIx] + (curDz < 0 ? 3.4 : curDz > 0 ? -3.4 : 0);
          const steerGoalZ = ROAD_COORDS[v.aiNextIz] + (curDx > 0 ? 3.4 : curDx < 0 ? -3.4 : 0);
          const desiredHeading = Math.atan2(-(steerGoalX - v.x), -(steerGoalZ - v.z));
          const headingDiff = normalizeAngle(desiredHeading - v.heading);

          // Speed control: occasional random curbside pull-over pause for realistic living city!
          let targetSpd = Math.abs(headingDiff) > 0.45 ? v.aiSpeed * 0.58 : v.aiSpeed;
          if (!v.isPolice && !v.isCashTruck) {
            if (v.civState === 'parked_wait') {
              v.civStopTimer = (v.civStopTimer ?? 0) - dt;
              targetSpd = 0;
              if (v.civStopTimer <= 0) {
                v.civState = 'driving';
                v.leftDoorTarget = 0;
              }
            } else if (Math.abs(headingDiff) < 0.2 && Math.random() < dt * 0.012) {
              v.civState = 'parked_wait';
              v.civStopTimer = 4.5 + Math.random() * 5.0;
              targetSpd = 0;
              if (hasCarDoors(v.type) && Math.random() < 0.45) {
                v.leftDoorTarget = 1.1;
              }
            }
          }

          // Respect cycling red/yellow intersection traffic lights before crossing stop line
          const cosH = Math.cos(v.heading);
          const sinH = Math.sin(v.heading);
          const movingZ = Math.abs(cosH) > 0.72;
          const movingX = Math.abs(sinH) > 0.72;
          for (const tl of this.city.trafficLights) {
            if (movingZ && Math.abs(v.x - tl.x) < 7.2) {
              const dirZ = cosH > 0 ? -1 : 1;
              const distAhead = (tl.z - v.z) * dirZ;
              if (distAhead > 8.2 && distAhead < 19.5 && tl.state !== 'ns_green') {
                targetSpd = 0;
                break;
              }
            } else if (movingX && Math.abs(v.z - tl.z) < 7.2) {
              const dirX = sinH > 0 ? -1 : 1;
              const distAhead = (tl.x - v.x) * dirX;
              if (distAhead > 8.2 && distAhead < 19.5 && tl.state !== 'ew_green') {
                targetSpd = 0;
                break;
              }
            }
          }

          // Smooth car-following bumper spacing & polite yield when player stands near on foot so carjacking is crisp
          if (targetSpd > 0) {
            const fwdX = -sinH;
            const fwdZ = -cosH;
            if (!this.playerVehicle && this.phase === 'playing') {
              const pdx = this.playerX - v.x;
              const pdz = this.playerZ - v.z;
              const pFwd = pdx * fwdX + pdz * fwdZ;
              const pSide = Math.abs(pdx * -fwdZ + pdz * fwdX);
              if (pFwd > 0.2 && pFwd < 9.5 && pSide < 3.4) {
                targetSpd = pFwd < 4.5 ? 0 : Math.min(targetSpd, 3.8);
              }
            }
            for (const other of this.vehicles) {
              if (other === v || other.destroyed) continue;
              const odx = other.x - v.x;
              const odz = other.z - v.z;
              // Civilian traffic politely slows/yields when an active priority siren vehicle approaches!
              if (!v.hasSiren && !v.isPolice && other.hasSiren) {
                const sDist = Math.hypot(odx, odz);
                if (sDist < 19) {
                  targetSpd = Math.min(targetSpd, 2.2);
                }
              }
              const fwdDist = odx * fwdX + odz * fwdZ;
              if (fwdDist > 0.5 && fwdDist < 11.5) {
                const sideDist = Math.abs(odx * -fwdZ + odz * fwdX);
                if (sideDist < 2.6) {
                  targetSpd = fwdDist < 7.4 ? 0 : Math.min(targetSpd, Math.max(0, other.speed * 0.85));
                  break;
                }
              }
            }
          }

          // Anti-deadlock recovery if a traffic car is stuck off a red light
          const waitingAtLight = targetSpd === 0;
          if (!waitingAtLight && Math.abs(v.speed) < 0.8) {
            v.aiStuckTimer = (v.aiStuckTimer ?? 0) + dt;
            if (v.aiStuckTimer > 3.2) {
              v.aiStuckTimer = 0;
              v.heading = normalizeAngle(v.heading + 0.35);
              targetSpd = v.aiSpeed * 0.65;
            }
          } else {
            v.aiStuckTimer = 0;
          }

          v.speed = THREE.MathUtils.damp(v.speed, targetSpd, targetSpd === 0 ? 6.5 : 3.2, dt);
          const turnRate = v.speed > 1.5 ? 2.45 : 0;
          v.heading = normalizeAngle(v.heading + THREE.MathUtils.clamp(headingDiff, -turnRate * dt, turnRate * dt));
          v.steerAngle = THREE.MathUtils.damp(
            v.steerAngle,
            THREE.MathUtils.clamp(headingDiff * 1.35, -0.46, 0.46),
            8,
            dt
          );

          const nextX = v.x - Math.sin(v.heading) * v.speed * dt;
          const nextZ = v.z - Math.cos(v.heading) * v.speed * dt;
          const resolved = this.resolveVehicleWorldCollision(
            nextX,
            nextZ,
            v.heading,
            VEHICLE_SPECS[v.type],
            true,
            v.y
          );
          if (resolved.hit) {
            v.heading = normalizeAngle(v.heading + 1.05 * dt);
            v.speed *= 0.52;
          }
          v.x = resolved.x;
          v.z = resolved.z;
        }

        v.rig.group.position.set(v.x, v.y, v.z);
        v.rig.group.rotation.y = v.heading;
      } else if (isPlayerCar) {
        v.rig.group.position.set(v.x, v.y, v.z);
        v.rig.group.rotation.y = v.heading;
      }

      // Near-miss high-speed bonus & collisions!
      if (!isPlayerCar && this.playerVehicle && !v.destroyed && Math.abs(v.y - this.playerVehicle.y) < 2.5) {
        const dx = this.playerVehicle.x - v.x;
        const dz = this.playerVehicle.z - v.z;
        const dist = Math.hypot(dx, dz);
        const minDist =
          (VEHICLE_SPECS[v.type].width + VEHICLE_SPECS[this.playerVehicle.type].width) * 0.55 +
          (isTwoWheelerType(v.type) || isTwoWheelerType(this.playerVehicle.type) ? 0.5 : 0.7);

        if (
          dist > minDist &&
          dist < 5.6 &&
          Math.abs(this.playerVehicle.speed) > 26 &&
          v.nearMissCooldown <= 0 &&
          this.phase === 'playing'
        ) {
          v.nearMissCooldown = 2.4;
          this.audio.playNearMiss();
          this.addCombo(180, 'Sát Nút!');
        } else if (dist < minDist && dist > 0.01) {
          const push = (minDist - dist) * 0.55;
          const nx = dx / dist;
          const nz = dz / dist;
          const pClamp = this.resolveVehicleWorldCollision(
            this.playerVehicle.x + nx * push,
            this.playerVehicle.z + nz * push,
            this.playerVehicle.heading,
            VEHICLE_SPECS[this.playerVehicle.type],
            true,
            this.playerVehicle.y
          );
          const vClamp = this.resolveVehicleWorldCollision(
            v.x - nx * push,
            v.z - nz * push,
            v.heading,
            VEHICLE_SPECS[v.type],
            true,
            v.y
          );
          this.playerVehicle.x = pClamp.x;
          this.playerVehicle.z = pClamp.z;
          v.x = vClamp.x;
          v.z = vClamp.z;
          const relSpd = Math.abs(this.playerVehicle.speed - v.speed);
          if (relSpd > 8) {
            this.audio.playCrash(relSpd / 35);
            this.cameraShake = Math.max(this.cameraShake, Math.min(0.4, relSpd / 80));
            const armorDmgMult = Math.pow(0.82, this.upgrades.armorLevel);
            this.playerVehicle.health = Math.max(15, this.playerVehicle.health - relSpd * 0.35 * armorDmgMult);
            this.spawnParticle((v.x + this.playerVehicle.x) / 2, 1.0, (v.z + this.playerVehicle.z) / 2, 0xffd27d, 0, 2.5, 0, 0.22, 0.6, 1.2, true);
            this.playerVehicle.speed *= 0.68;
            if (v.isPolice) this.addWantedHeat(40);
            if (v.isCashTruck) {
              v.health -= relSpd * 1.4;
              this.showToast('Xe Tiền Bọc Thép!', `Độ bền còn ${Math.max(0, Math.round((v.health / v.maxHealth) * 100))}%`, 'cash');
              if (v.health <= 0) this.lootCashTruck(v);
            }
          }
        }
      }
    }

    // AI-vs-AI vehicle separation so traffic & police never clip through each other (near player only)
    for (let i = 0; i < this.vehicles.length; i++) {
      const a = this.vehicles[i];
      if (a.destroyed || a === this.playerVehicle || isWatercraftType(a.type) || a.ferryLocked || a.ferryRole) continue;
      if (Math.abs(a.x - px) > 125 || Math.abs(a.z - pz) > 125) continue;
      for (let j = i + 1; j < this.vehicles.length; j++) {
        const b = this.vehicles[j];
        if (b.destroyed || b === this.playerVehicle || isWatercraftType(b.type) || b.ferryLocked || b.ferryRole) continue;
        if (Math.abs(a.y - b.y) > 2.5) continue;
        const dx = a.x - b.x;
        const dz = a.z - b.z;
        if (Math.abs(dx) > 8 || Math.abs(dz) > 8) continue;
        const minD = (VEHICLE_SPECS[a.type].width + VEHICLE_SPECS[b.type].width) * 0.56 + 0.85;
        const dSq = dx * dx + dz * dz;
        if (dSq < minD * minD && dSq > 0.0001) {
          const d = Math.sqrt(dSq);
          const push = (minD - d) * 0.5;
          const nx = dx / d;
          const nz = dz / d;
          const ra = this.resolveVehicleWorldCollision(a.x + nx * push, a.z + nz * push, a.heading, VEHICLE_SPECS[a.type], false, a.y);
          const rb = this.resolveVehicleWorldCollision(b.x - nx * push, b.z - nz * push, b.heading, VEHICLE_SPECS[b.type], false, b.y);
          // Keep highway vehicles on asphalt lanes so they are never shoved onto grass
          a.x = a.highwayRoute ? THREE.MathUtils.clamp(ra.x, -6.2, 6.2) : ra.x;
          a.z = ra.z;
          b.x = b.highwayRoute ? THREE.MathUtils.clamp(rb.x, -6.2, 6.2) : rb.x;
          b.z = rb.z;
          a.rig.group.position.set(a.x, a.y, a.z);
          b.rig.group.position.set(b.x, b.y, b.z);
          a.speed *= 0.82;
          b.speed *= 0.82;
        }
      }
    }

    if (this.cashTruckRespawnTimer > 0) {
      this.cashTruckRespawnTimer -= dt;
      if (this.cashTruckRespawnTimer <= 0) {
        const ct = this.spawnVehicle('truck', -70 - 3.4, -110, Math.PI, 0xfbbf24, false);
        ct.isCashTruck = true;
        ct.maxHealth = 180;
        ct.health = 180;
        ct.aiSpeed = 11;
        this.assignInitialGridRoute(ct, 1, 0, 0, 1);
        this.assignNpcDriver(ct, { shirt: 0x1e293b, pants: 0x0f172a, isGuard: true });
        this.showToast('Sự kiện Sài Gòn: Xe Tiền Bọc Thép!', 'Xem chấm vàng trên bản đồ nhỏ để cướp', 'mission');
        this.triggerViceTok('Xe tiền bọc thép vừa xuất hiện tại Bắc Quận 1!', 150);
      }
    }

    // Update falling dead helicopter gunners / ejected riders
    for (let i = this.fallingGunners.length - 1; i >= 0; i--) {
      const fg = this.fallingGunners[i];
      fg.life -= dt;
      fg.vy -= 22 * dt;
      fg.group.position.x += fg.vx * dt;
      fg.group.position.y += fg.vy * dt;
      fg.group.position.z += fg.vz * dt;
      fg.group.rotation.x += fg.rx * dt;
      fg.group.rotation.z += fg.rz * dt;
      if (fg.group.position.y <= 0.35 || fg.life <= 0) {
        if (fg.group.position.y <= 0.35) {
          this.spawnParticle(fg.group.position.x, 0.5, fg.group.position.z, 0xcbd5e1, 0, 2.2, 0, 0.45, 1.1, 2.2);
        }
        this.scene.remove(fg.group);
        this.fallingGunners.splice(i, 1);
      }
    }

    // Update VCPD Tactical Helicopter Air Support at Wanted 4-5 stars (2 armed gunners + fully shootable!)
    if (this.chopper) {
      if (this.chopperRespawnTimer > 0) {
        this.chopperRespawnTimer = Math.max(0, this.chopperRespawnTimer - dt);
        this.chopper.group.visible = false;
        this.chopper.sniperLaser.visible = false;
        if (this.chopperRespawnTimer === 0) {
          this.resetChopperState();
        }
      } else if (this.chopperCrashing) {
        this.chopper.group.visible = true;
        this.chopper.sniperLaser.visible = false;
        this.chopperCrashTimer -= dt;
        this.chopper.group.position.y -= 13.5 * dt;
        this.chopper.group.rotation.y += dt * 9.5;
        this.chopper.group.rotation.x = THREE.MathUtils.lerp(this.chopper.group.rotation.x, 0.55, dt * 3);
        this.chopper.group.rotation.z += dt * 2.4;
        this.chopper.mainRotor.rotation.y += dt * 8;
        this.chopper.tailRotor.rotation.x += dt * 6;
        if (Math.random() < 0.85) {
          const cp = this.chopper.group.position;
          this.spawnParticle(
            cp.x + (Math.random() - 0.5) * 2.5,
            cp.y + (Math.random() - 0.5) * 1.2,
            cp.z + (Math.random() - 0.5) * 2.5,
            Math.random() < 0.5 ? 0xff7b24 : 0x26262e,
            (Math.random() - 0.5) * 3,
            2 + Math.random() * 2,
            (Math.random() - 0.5) * 3,
            0.55,
            1.45,
            2.4
          );
        }
        if (this.chopperCrashTimer <= 0 || this.chopper.group.position.y <= 1.2) {
          const cp = this.chopper.group.position;
          this.audio.playExplosion();
          this.cameraShake = Math.max(this.cameraShake, 0.6);
          this.triggerExplosion(cp.x, cp.z);
          for (let i = 0; i < 18; i++) {
            this.spawnParticle(
              cp.x + (Math.random() - 0.5) * 4.5,
              Math.max(1.5, cp.y) + (Math.random() - 0.5) * 3,
              cp.z + (Math.random() - 0.5) * 4.5,
              i % 2 === 0 ? 0xff9224 : 0x1e1e26,
              (Math.random() - 0.5) * 14,
              4 + Math.random() * 9,
              (Math.random() - 0.5) * 14,
              0.8,
              2.5,
              3.8,
              i % 2 === 0
            );
          }
          this.chopperCrashing = false;
          this.chopper.group.visible = false;
          this.chopper.group.rotation.z = 0;
          this.chopperRespawnTimer = 16;
        }
      } else {
        const tier = WANTED_TIERS[this.wantedStars];
        const useAir = this.wantedStars > 0 && tier.useChopper && this.phase === 'playing';
        this.chopper.group.visible = useAir;
        if (!useAir) {
          this.chopper.sniperLaser.visible = false;
          this.chopper.leftGunner.muzzleFlash.visible = false;
          this.chopper.rightGunner.muzzleFlash.visible = false;
        } else {
          // Orbit lower & closer with alternating broadside sway so BOTH armed gunners are clearly visible!
          this.chopperAngle += dt * (this.wantedStars >= 5 ? 0.4 : 0.3);
          const orbitR = this.wantedStars >= 5 ? 19.5 : 23.5;
          const hx = px + Math.cos(this.chopperAngle) * orbitR;
          const hz = pz + Math.sin(this.chopperAngle) * orbitR;
          this.chopper.group.position.set(hx, 16.5 + Math.sin(this.elapsed * 1.4) * 1.0, hz);
          const toPlayerYaw = Math.atan2(-(px - hx), -(pz - hz));
          this.chopper.group.rotation.y = toPlayerYaw + Math.sin(this.elapsed * 0.55) * 0.9;
          this.chopper.group.rotation.x = 0.08;
          this.chopper.group.rotation.z = Math.sin(this.elapsed * 0.55) * 0.14;
          this.chopper.mainRotor.rotation.y += dt * 22;
          this.chopper.tailRotor.rotation.x += dt * 26;
          this.chopper.group.updateMatrixWorld(true);
          const flash = Math.sin(this.elapsed * 12) > 0;
          this.chopper.redStrobe.color.setHex(flash ? 0xff1133 : 0x330811);
          this.chopper.blueStrobe.color.setHex(flash ? 0x0a1c38 : 0x22aaff);

          // Instant orange-white hit flash on fuselage when hit
          if (this.chopperHitFlashTimer > 0) {
            this.chopperHitFlashTimer = Math.max(0, this.chopperHitFlashTimer - dt);
            this.chopper.hullMat.emissive.setHex(0xff8c2a);
            this.chopper.hullMat.emissiveIntensity = 1.4;
          } else {
            this.chopper.hullMat.emissive.setHex(0x000000);
            this.chopper.hullMat.emissiveIntensity = 0;
          }

          // Engine fire mesh grows visibly below 55% HP
          const hpRatio = this.chopperHp / this.chopperMaxHp;
          if (hpRatio < 0.55) {
            this.chopper.engineFire.visible = true;
            const fScale = (0.75 + (0.55 - hpRatio) * 1.8) * (0.85 + Math.sin(this.elapsed * 28) * 0.22);
            this.chopper.engineFire.scale.setScalar(fScale);
          } else {
            this.chopper.engineFire.visible = false;
          }

          const py = this.playerVehicle ? this.playerVehicle.y + 1.2 : this.playerY + 1.25;
          // Left Gunner: Machine Gun rapid tracer bursts
          if (this.leftGunnerMuzzleTimer > 0) {
            this.leftGunnerMuzzleTimer -= dt;
            if (this.leftGunnerMuzzleTimer <= 0) this.chopper.leftGunner.muzzleFlash.visible = false;
          }
          if (this.leftGunnerAlive) {
            this.chopper.leftGunner.group.visible = true;
            this.chopper.leftGunner.group.lookAt(px, py, pz);
            this.chopper.leftGunner.group.updateMatrixWorld(true);
            this.leftGunnerCooldown -= dt;
            if (this.leftGunnerCooldown <= 0) {
              if (this.leftGunnerBurstLeft <= 0) {
                this.leftGunnerBurstLeft = this.wantedStars >= 5 ? 4 : 3;
              }
              this.leftGunnerBurstLeft -= 1;
              this.leftGunnerCooldown = this.leftGunnerBurstLeft > 0 ? 0.16 : 2.35;
              this.chopper.leftGunner.muzzleAnchor.getWorldPosition(_gunnerMuzzleWorld);
              _vec3B.set(px + (Math.random() - 0.5) * 2.4, py + (Math.random() - 0.5) * 1.1, pz + (Math.random() - 0.5) * 2.4);
              this.spawnTracer(_gunnerMuzzleWorld, _vec3B, 0xffd24a);
              this.chopper.leftGunner.muzzleFlash.visible = true;
              this.leftGunnerMuzzleTimer = 0.06;
              this.audio.playGunshot('smg');
              if (Math.random() < (this.playerVehicle ? 0.24 : 0.34)) {
                this.applyPlayerDamage(4);
              }
            }
          }

          // Right Gunner: Tactical Sniper with vivid red laser sight telegraph!
          if (this.rightGunnerMuzzleTimer > 0) {
            this.rightGunnerMuzzleTimer -= dt;
            if (this.rightGunnerMuzzleTimer <= 0) this.chopper.rightGunner.muzzleFlash.visible = false;
          }
          if (this.rightGunnerAlive) {
            this.chopper.rightGunner.group.visible = true;
            this.chopper.rightGunner.group.lookAt(px, py, pz);
            this.chopper.rightGunner.group.updateMatrixWorld(true);
            if (this.rightGunnerAimTimer > 0) {
              this.rightGunnerAimTimer -= dt;
              this.chopper.rightGunner.muzzleAnchor.getWorldPosition(_gunnerMuzzleWorld);
              _vec3B.set(px, py, pz);
              const distLaser = _gunnerMuzzleWorld.distanceTo(_vec3B);
              this.chopper.sniperLaser.visible = true;
              this.chopper.sniperLaser.position.copy(_gunnerMuzzleWorld);
              this.chopper.sniperLaser.lookAt(_vec3B);
              const urgent = this.rightGunnerAimTimer < 0.35;
              const pulse = urgent ? 1.55 + Math.sin(this.elapsed * 40) * 0.65 : 1.0;
              this.chopper.sniperLaser.scale.set(pulse, pulse, distLaser);
              this.chopper.sniperLaserMat.opacity = urgent ? 0.94 : 0.62;
              if (this.rightGunnerAimTimer <= 0) {
                this.chopper.sniperLaser.visible = false;
                this.spawnTracer(_gunnerMuzzleWorld, _vec3B, 0xff2d55);
                this.chopper.rightGunner.muzzleFlash.visible = true;
                this.rightGunnerMuzzleTimer = 0.09;
                this.audio.playGunshot('rifle');
                this.rightGunnerCooldown = this.wantedStars >= 5 ? 3.5 : 4.6;
                const playerFast = this.rollTimer > 0 || (this.playerVehicle && Math.abs(this.playerVehicle.speed) > 16);
                if (!playerFast && Math.random() < 0.62) {
                  this.applyPlayerDamage(14);
                  this.cameraShake = Math.max(this.cameraShake, 0.25);
                }
              }
            } else {
              this.chopper.sniperLaser.visible = false;
              this.rightGunnerCooldown -= dt;
              if (this.rightGunnerCooldown <= 0) {
                this.rightGunnerAimTimer = 1.15;
              }
            }
          } else {
            this.chopper.sniperLaser.visible = false;
          }

          // Trailing dark smoke & embers when helicopter is damaged (< 55% HP)
          if (hpRatio < 0.55 && Math.random() < 0.65) {
            this.spawnParticle(
              hx + (Math.random() - 0.5) * 1.6,
              this.chopper.group.position.y + 0.6,
              hz + (Math.random() - 0.5) * 1.6,
              hpRatio < 0.3 && Math.random() < 0.45 ? 0xff7b24 : 0x2e2e36,
              (Math.random() - 0.5) * 1.2,
              2.2,
              (Math.random() - 0.5) * 1.2,
              0.68,
              1.35,
              2.3
            );
          }
          maxPoliceProx = Math.max(maxPoliceProx, 0.5);
        }
      }
    }

    if (this.wantedStars > 0 && this.phase === 'playing') {
      const tier = WANTED_TIERS[this.wantedStars];
      // Foot officers also detect player within sightRange & trigger arrest if cornered!
      for (const p of this.peds) {
        if (!p.alive || !p.isCop) continue;
        const od = Math.hypot(p.x - px, p.z - pz);
        const oProx = THREE.MathUtils.clamp(1 - od / tier.sightRange, 0, 1);
        if (oProx > maxPoliceProx) maxPoliceProx = oProx;
        if (od < 5.0 && (!this.playerVehicle || Math.abs(this.playerVehicle.speed) < 3.0)) {
          copsTouchingPlayer = true;
        }
      }

      if (maxPoliceProx < 0.14) {
        this.wantedCooling = true;
        this.wantedEscapeTimer += dt;
        const needed = tier.escapeSeconds;
        if (this.wantedEscapeTimer >= needed) {
          const bonus = this.wantedStars * 500;
          this.wantedStars = 0;
          this.wantedScore = 0;
          this.wantedCooling = false;
          this.wantedEscapeTimer = 0;
          this.bustedProgress = 0;
          this.clearLawUnits();
          this.addCash(bonus, 'Thoát Khỏi Truy Nã!');
          this.audio.playPickup('cash');
          this.triggerViceTok('Cắt đuôi toàn bộ lực lượng CSGT thành công!', 160);
        }
      } else {
        this.wantedCooling = false;
        this.wantedEscapeTimer = Math.max(0, this.wantedEscapeTimer - dt * 1.6);
      }

      const playerSpd = this.playerVehicle ? Math.abs(this.playerVehicle.speed) : 0;
      if (copsTouchingPlayer && playerSpd < 4.0 && !this.playerVehicle) {
        this.bustedProgress += dt * (this.wantedStars >= 3 ? 0.42 : 0.3);
        if (this.bustedProgress >= 1) {
          this.phase = 'busted';
          this.emitHud();
        }
      } else if (copsTouchingPlayer && playerSpd < 1.8) {
        this.bustedProgress += dt * 0.24;
        if (this.bustedProgress >= 1) {
          this.phase = 'busted';
          this.emitHud();
        }
      } else {
        this.bustedProgress = Math.max(0, this.bustedProgress - dt * 0.65);
      }
    } else {
      this.bustedProgress = 0;
      this.wantedCooling = false;
    }

    return maxPoliceProx;
  }

  private updateTrafficLights(): void {
    // 16s realistic cycle: 6s NS green, 2s NS yellow, 6s EW green, 2s EW yellow
    for (const tl of this.city.trafficLights) {
      const t = (this.elapsed + tl.phaseOffset) % 16;
      const state: 'ns_green' | 'ns_yellow' | 'ew_green' | 'ew_yellow' =
        t < 6 ? 'ns_green' : t < 8 ? 'ns_yellow' : t < 14 ? 'ew_green' : 'ew_yellow';
      if (tl.state === state) continue;
      tl.state = state;

      const applyGroup = (
        lights: typeof tl.nsLights,
        lamp: 'green' | 'yellow' | 'red'
      ) => {
        for (const rig of lights) {
          rig.greenMat.color.setHex(lamp === 'green' ? 0x33f088 : 0x0a2d1b);
          rig.greenMat.emissiveIntensity = lamp === 'green' ? 1.55 : 0.04;
          rig.yellowMat.color.setHex(lamp === 'yellow' ? 0xffcc33 : 0x33280a);
          rig.yellowMat.emissiveIntensity = lamp === 'yellow' ? 1.55 : 0.04;
          rig.redMat.color.setHex(lamp === 'red' ? 0xff3b4a : 0x331015);
          rig.redMat.emissiveIntensity = lamp === 'red' ? 1.55 : 0.04;
          // Pedestrians walk safely when the cars on this face are stopped at RED!
          const pedWalk = lamp === 'red';
          rig.pedGoMat.color.setHex(pedWalk ? 0x34f599 : 0x102820);
          rig.pedStopMat.color.setHex(pedWalk ? 0x2b1012 : 0xff3b4a);
        }
      };

      if (state === 'ns_green') {
        applyGroup(tl.nsLights, 'green');
        applyGroup(tl.ewLights, 'red');
      } else if (state === 'ns_yellow') {
        applyGroup(tl.nsLights, 'yellow');
        applyGroup(tl.ewLights, 'red');
      } else if (state === 'ew_green') {
        applyGroup(tl.nsLights, 'red');
        applyGroup(tl.ewLights, 'green');
      } else {
        applyGroup(tl.nsLights, 'red');
        applyGroup(tl.ewLights, 'yellow');
      }
    }
  }

  private updatePeds(dt: number): void {
    const px = this.playerVehicle ? this.playerVehicle.x : this.playerX;
    const pz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
    const playerSpd = this.playerVehicle ? Math.abs(this.playerVehicle.speed) : 0;

    for (const p of this.peds) {
      if (!p.alive) {
        if (!p.isEnemy) {
          p.respawnTimer -= dt;
          if (p.respawnTimer <= 0) {
            p.alive = true;
            p.hp = p.personality === 'gym' ? 60 : p.personality === 'thief' ? 45 : 40;
            p.rig.group.visible = true;
          }
        }
        continue;
      }

      const dpx = p.x - px;
      const dpz = p.z - pz;
      const distSq = dpx * dpx + dpz * dpz;

      // Lightweight distance LOD: skip collision & limb animation for faraway ambient citizens (> 72m)
      if (!p.isEnemy && !p.isCop && p.personality !== 'thief' && distSq > 72 * 72) {
        continue;
      }

      if (this.playerVehicle && distSq < 6.25 && Math.abs(this.playerVehicle.y - (p.baseY ?? 0.12)) < 2.5) {
        const pedDist = Math.sqrt(distSq);
        if (playerSpd > 8 && pedDist < 2.4) {
          this.eliminatePed(p);
          this.audio.playCrash(0.4);
          this.cameraShake = Math.max(this.cameraShake, 0.16);
          continue;
        } else if (pedDist < 1.9 && pedDist > 0.01) {
          const push = (1.9 - pedDist) * 0.85;
          const nudged = this.resolveBuildingCollision(
            p.x + (dpx / pedDist) * push,
            p.z + (dpz / pedDist) * push,
            0.45,
            true,
            p.baseY ?? 0.14
          );
          p.x = nudged.x;
          p.z = nudged.z;
        }
      } else if (!this.playerVehicle && distSq < 0.82 * 0.82) {
        // Gentle shoulder separation so on-foot player doesn't walk straight through NPCs
        const pedDist = Math.sqrt(distSq);
        if (pedDist > 0.01) {
          const push = (0.82 - pedDist) * 0.5;
          const nudged = this.resolveBuildingCollision(
            p.x + (dpx / pedDist) * push,
            p.z + (dpz / pedDist) * push,
            0.45,
            true,
            p.baseY ?? 0.14
          );
          p.x = nudged.x;
          p.z = nudged.z;
        }
      }

      // Reset pose offsets cleanly before personality animation
      let yOffset = p.baseY ?? 0.12;
      let leftArmX = 0;
      let leftArmZ = 0;
      let rightArmX = 0;
      let rightArmZ = 0;
      let leftLegX = 0;
      let leftLegZ = 0;
      let rightLegX = 0;
      let rightLegZ = 0;
      let torsoPitch = 0;
      let torsoRoll = 0;
      let headPitch = 0;
      let headYaw = 0;

      if (p.isEnemy || p.isCop) {
        const dx = px - p.x;
        const dz = pz - p.z;
        const d = Math.hypot(dx, dz);
        p.heading = Math.atan2(-dx, -dz);

        // Tactical spacing & perimeter strafing for VCPD Officers / SWAT
        const idealDist = p.isCop ? (this.wantedStars <= 1 ? 4.8 : p.isSwat ? 13.0 : 10.5) : 14.0;
        let moveX = 0;
        let moveZ = 0;
        if (d > idealDist + 2.0 && d < 72) {
          moveX += (dx / d) * p.speed;
          moveZ += (dz / d) * p.speed;
          p.walkPhase += dt * 7.4;
        } else if (p.isCop && d < idealDist - 2.2 && d > 0.2) {
          moveX -= (dx / d) * p.speed * 0.7;
          moveZ -= (dz / d) * p.speed * 0.7;
          p.walkPhase += dt * 5.2;
        } else if (p.isCop && this.wantedStars >= 2) {
          // Subtle lateral tactical strafe while aiming
          const strafeDir = p.id % 2 === 0 ? 1 : -1;
          moveX += (-dz / Math.max(1, d)) * strafeDir * 1.3;
          moveZ += (dx / Math.max(1, d)) * strafeDir * 1.3;
          p.walkPhase += dt * 3.8;
        }

        if (moveX !== 0 || moveZ !== 0) {
          const next = this.resolveBuildingCollision(p.x + moveX * dt, p.z + moveZ * dt, 0.45, true, p.baseY ?? 0.14);
          p.x = next.x;
          p.z = next.z;
        }

        // At ★1 cops warn & close in to arrest; at ★2-5 cops/SWAT fire disciplined bursts with dodge respect!
        const lethalAllowed = !p.isCop || this.wantedStars >= 2;
        if (p.muzzleTimer && p.muzzleTimer > 0) {
          p.muzzleTimer -= dt;
          if (p.muzzleTimer <= 0 && p.rig.muzzleFlash) {
            p.rig.muzzleFlash.visible = false;
          }
        }
        p.shootCooldown -= dt;
        const playerRolling = this.rollTimer > 0.08 && this.rollTimer < this.rollDuration - 0.08;
        if (lethalAllowed && d < 48 && p.shootCooldown <= 0 && this.phase === 'playing') {
          p.shootCooldown = p.isSwat ? 0.36 + Math.random() * 0.22 : 0.72 + Math.random() * 0.48;
          this.audio.playGunshot(p.isSwat ? 'smg' : 'pistol');
          _vec3.set(p.x, 1.35, p.z);
          _vec3B.set(px + (Math.random() - 0.5) * 1.4, this.playerY + 1.1, pz + (Math.random() - 0.5) * 1.4);
          this.spawnTracer(_vec3, _vec3B, p.isSwat ? 0x67e8f9 : 0xff5a6e);
          if (p.rig.muzzleFlash) {
            p.rig.muzzleFlash.visible = true;
            p.muzzleTimer = 0.06;
          }
          const baseHit = p.isSwat ? 0.42 : p.isCop ? 0.32 : 0.38;
          if (!playerRolling && Math.random() < baseHit) {
            this.applyPlayerDamage(p.isSwat ? 9 : p.isCop ? 6 : 7);
          }
        }

        if (p.rig.marker) {
          p.rig.marker.position.y = 2.55 + Math.sin(this.elapsed * 5 + p.id) * 0.2;
          p.rig.marker.rotation.y += dt * 2.5;
        }
        const swing = moveX !== 0 || moveZ !== 0 ? Math.sin(p.walkPhase) * 0.42 : 0;
        leftLegX = swing;
        rightLegX = -swing;
        if (p.isCop && lethalAllowed && d < 48) {
          // Professional two-handed weapon aim stance
          rightArmX = -1.48;
          rightArmZ = 0.08;
          leftArmX = -1.38;
          leftArmZ = -0.32;
        } else {
          leftArmX = -swing * 0.65;
          rightArmX = swing * 0.65;
        }
      } else if (p.panicTimer && p.panicTimer > 0) {
        p.panicTimer -= dt;
        const isSwimmer = p.personality === 'swimmer';
        const moveSpd = isSwimmer ? 3.8 : Math.max(4.8, p.speed * 2.1);
        const fx = isSwimmer ? 168 - p.x : p.x - px;
        const fz = isSwimmer ? p.z - pz : p.z - pz;
        const fd = Math.max(0.1, Math.hypot(fx, fz));
        p.heading = Math.atan2(-fx, -fz);
        if (isSwimmer) {
          p.x = Math.max(170, p.x + (fx / fd) * moveSpd * dt);
          p.z = THREE.MathUtils.clamp(p.z + (fz / fd) * moveSpd * dt, -88, 88);
          const waterY = this.city.getWaterSurfaceY(p.x, p.z, this.elapsed);
          yOffset = waterY - 0.12;
          p.walkPhase += dt * 9.5;
          const sL = Math.sin(p.walkPhase);
          leftArmX = -1.55 + sL * 1.15;
          rightArmX = -1.55 - sL * 1.15;
          leftLegX = Math.sin(p.walkPhase * 2) * 0.45;
          rightLegX = -Math.sin(p.walkPhase * 2) * 0.45;
          p.rig.group.rotation.order = 'YXZ';
          p.rig.group.rotation.x = THREE.MathUtils.damp(p.rig.group.rotation.x, -1.16, 7, dt);
        } else {
          const next = this.resolveBuildingCollision(
            p.x + (fx / fd) * moveSpd * dt,
            p.z + (fz / fd) * moveSpd * dt,
            0.5,
            true,
            p.baseY ?? 0.14
          );
          p.x = next.x;
          p.z = next.z;
          p.walkPhase += dt * 12;
          const s = Math.sin(p.walkPhase) * 0.65;
          leftLegX = s;
          rightLegX = -s;
          leftArmX = -s * 0.9;
          rightArmX = s * 0.9;
          leftArmZ = -0.35;
          rightArmZ = 0.35;
          torsoPitch = 0.16;
        }
      } else {
        // Distinct Personality AI & Animations
        switch (p.personality) {
          case 'phone': {
            // Stand or slowly pace while holding glowing phone to right ear
            p.stateTimer = (p.stateTimer ?? 0) + dt;
            if (Math.sin(p.stateTimer * 0.6 + p.id) > 0.35) {
              const stepX = -Math.sin(p.heading) * 0.65 * dt;
              const stepZ = -Math.cos(p.heading) * 0.65 * dt;
              const next = this.resolveBuildingCollision(p.x + stepX, p.z + stepZ, 0.45, true, p.baseY ?? 0.14);
              if (next.hit) p.heading += Math.PI;
              else {
                p.x = next.x;
                p.z = next.z;
                p.walkPhase += dt * 3.5;
              }
            }
            rightArmX = -1.72;
            rightArmZ = -0.36;
            leftArmX = -0.22 + Math.sin(this.elapsed * 3.6 + p.id) * 0.25;
            leftArmZ = -0.18;
            headPitch = -0.08 + Math.sin(this.elapsed * 2.8 + p.id) * 0.08;
            headYaw = Math.sin(this.elapsed * 1.4 + p.id) * 0.22;
            const s = Math.sin(p.walkPhase) * 0.18;
            leftLegX = s;
            rightLegX = -s;
            break;
          }

          case 'crosser': {
            // Respect intersection traffic light before stepping onto zebra crosswalk!
            const tl =
              p.crossIntersectionIdx !== undefined
                ? this.city.trafficLights[p.crossIntersectionIdx]
                : undefined;
            if (tl && p.crossAxis && p.crossSide !== undefined && p.crossDir !== undefined) {
              const targetAlong = p.crossDir * 9.3;
              const curAlong = p.crossAxis === 'x' ? p.x - tl.x : p.z - tl.z;
              const fixedCoord = p.crossAxis === 'x' ? tl.z + p.crossSide * 8.5 : tl.x + p.crossSide * 8.5;
              // Safe to cross when the perpendicular road traffic has GREEN (this lane has RED!)
              const safeToWalk = p.crossAxis === 'x' ? tl.state === 'ew_green' : tl.state === 'ns_green';

              if (p.crossState === 'waiting') {
                // Face across the street & gently glance left/right waiting for green walk signal
                p.heading =
                  p.crossAxis === 'x' ? (p.crossDir > 0 ? -Math.PI / 2 : Math.PI / 2) : p.crossDir > 0 ? Math.PI : 0;
                headYaw = Math.sin(this.elapsed * 1.7 + p.id) * 0.42;
                if (safeToWalk) p.crossState = 'crossing';
              } else {
                const move = p.crossDir * p.speed * 1.18 * dt;
                if (p.crossAxis === 'x') {
                  p.x += move;
                  p.z = THREE.MathUtils.damp(p.z, fixedCoord, 4, dt);
                  p.heading = p.crossDir > 0 ? -Math.PI / 2 : Math.PI / 2;
                } else {
                  p.z += move;
                  p.x = THREE.MathUtils.damp(p.x, fixedCoord, 4, dt);
                  p.heading = p.crossDir > 0 ? Math.PI : 0;
                }
                p.walkPhase += dt * 7.2;
                const s = Math.sin(p.walkPhase) * 0.44;
                leftLegX = s;
                rightLegX = -s;
                leftArmX = -s * 0.65;
                rightArmX = s * 0.65;

                const reached = (p.crossDir > 0 && curAlong >= targetAlong) || (p.crossDir < 0 && curAlong <= targetAlong);
                if (reached) {
                  p.crossDir = (p.crossDir * -1) as -1 | 1;
                  p.crossState = 'waiting';
                }
              }
            }
            break;
          }

          case 'gym': {
            // Muscle Beach workout routines: jumping jacks, dumbbell curls, overhead press
            p.walkPhase += dt * 4.4;
            const cyc = Math.sin(p.walkPhase);
            if (p.gymExercise === 'jacks') {
              const t = Math.abs(cyc);
              yOffset += t * 0.24;
              leftArmZ = -0.25 - t * 2.35;
              rightArmZ = 0.25 + t * 2.35;
              leftLegZ = -t * 0.36;
              rightLegZ = t * 0.36;
            } else if (p.gymExercise === 'press') {
              const up = cyc * 0.5 + 0.5;
              leftArmX = -1.6 - up * 1.15;
              rightArmX = -1.6 - up * 1.15;
              leftArmZ = -0.28;
              rightArmZ = 0.28;
              torsoPitch = -0.05 * up;
            } else {
              // Alternating bicep curls with dumbbells!
              const curlL = Math.max(0, Math.sin(p.walkPhase));
              const curlR = Math.max(0, Math.sin(p.walkPhase + Math.PI));
              leftArmX = -0.2 - curlL * 1.55;
              rightArmX = -0.2 - curlR * 1.55;
              torsoRoll = Math.sin(p.walkPhase) * 0.04;
            }
            break;
          }

          case 'jogger': {
            // Brisk athletic running along boardwalk/sidewalk route
            const pts = p.jogPoints;
            if (pts && pts.length > 0) {
              const target = pts[p.jogIdx ?? 0];
              const dx = target.x - p.x;
              const dz = target.z - p.z;
              const d = Math.hypot(dx, dz);
              if (d < 2.0) {
                p.jogIdx = ((p.jogIdx ?? 0) + 1) % pts.length;
              } else {
                p.heading = Math.atan2(-dx, -dz);
                const next = this.resolveBuildingCollision(
                  p.x + (dx / d) * p.speed * dt,
                  p.z + (dz / d) * p.speed * dt,
                  0.45,
                  true,
                  p.baseY ?? 0.14
                );
                if (!next.hit) {
                  p.x = next.x;
                  p.z = next.z;
                } else {
                  p.jogIdx = ((p.jogIdx ?? 0) + 1) % pts.length;
                }
              }
            }
            p.walkPhase += dt * 11.2;
            const s = Math.sin(p.walkPhase) * 0.68;
            leftLegX = s;
            rightLegX = -s;
            leftArmX = -0.75 - s * 0.72;
            rightArmX = -0.75 + s * 0.72;
            torsoPitch = 0.14;
            yOffset += Math.abs(Math.sin(p.walkPhase)) * 0.09;
            break;
          }

          case 'thief': {
            p.thiefCooldown = Math.max(0, (p.thiefCooldown ?? 0) - dt);
            if (p.thiefState === 'flee') {
              // Sprint away from player clutching stolen duffel bag!
              const fx = p.x - px;
              const fz = p.z - pz;
              const fd = Math.max(0.1, Math.hypot(fx, fz));
              p.heading = Math.atan2(-fx, -fz);
              const next = this.resolveBuildingCollision(
                p.x + (fx / fd) * 6.2 * dt,
                p.z + (fz / fd) * 6.2 * dt,
                0.5,
                true,
                p.baseY ?? 0.14
              );
              p.x = THREE.MathUtils.clamp(next.x, -165, 165);
              p.z = THREE.MathUtils.clamp(next.z, -155, 155);
              p.walkPhase += dt * 12.5;
              const s = Math.sin(p.walkPhase) * 0.7;
              leftLegX = s;
              rightLegX = -s;
              leftArmX = -0.5 - s * 0.65;
              rightArmX = -0.5 + s * 0.65;
              torsoPitch = 0.24;
              if (p.rig.marker) {
                p.rig.marker.visible = true;
                p.rig.marker.position.y = 2.48 + Math.sin(this.elapsed * 8 + p.id) * 0.16;
                p.rig.marker.rotation.y += dt * 3.5;
              }
              if (p.thiefCooldown <= 0 || fd > 68) {
                p.thiefState = 'prowl';
                p.thiefCooldown = 9;
                if (p.rig.marker) p.rig.marker.visible = false;
              }
            } else {
              // Sneaky prowling around sidewalks looking for targets
              const dx = p.patrolTargetX - p.x;
              const dz = p.patrolTargetZ - p.z;
              const d = Math.hypot(dx, dz);
              if (d < 2.0) {
                p.patrolTargetX = THREE.MathUtils.clamp(p.x + (Math.random() - 0.5) * 42, -145, 155);
                p.patrolTargetZ = THREE.MathUtils.clamp(p.z + (Math.random() - 0.5) * 42, -125, 125);
              } else {
                p.heading = Math.atan2(-dx, -dz);
                const next = this.resolveBuildingCollision(
                  p.x + (dx / d) * p.speed * dt,
                  p.z + (dz / d) * p.speed * dt,
                  0.5,
                  true,
                  p.baseY ?? 0.14
                );
                if (next.hit) {
                  p.patrolTargetX = p.x + (Math.random() - 0.5) * 28;
                  p.patrolTargetZ = p.z + (Math.random() - 0.5) * 28;
                } else {
                  p.x = next.x;
                  p.z = next.z;
                }
              }
              p.walkPhase += dt * 5.2;
              const s = Math.sin(p.walkPhase) * 0.34;
              leftLegX = s;
              rightLegX = -s;
              leftArmX = -0.32 - s * 0.3;
              rightArmX = -0.32 + s * 0.3;
              torsoPitch = 0.14;
              headYaw = Math.sin(this.elapsed * 2.2 + p.id) * 0.5;

              // Opportunistic theft check (player on foot or nearby civilian)!
              if (this.phase === 'playing' && p.thiefCooldown <= 0) {
                const distToPlayer = Math.hypot(p.x - px, p.z - pz);
                if (!this.playerVehicle && distToPlayer < 2.7 && this.cash >= 100) {
                  const stolen = Math.min(120, this.cash);
                  this.cash -= stolen;
                  p.thiefState = 'flee';
                  p.thiefCooldown = 14;
                  this.audio.playWantedUp();
                  this.showToast(`Bị Móc Túi -$${stolen}!`, 'Đuổi theo hạ tên trộm để lấy lại +$600!', 'warn');
                  this.emitHud();
                } else if (distToPlayer < 45) {
                  const victim = this.peds.find(
                    (o) =>
                      o.alive &&
                      o.id !== p.id &&
                      !o.isEnemy &&
                      o.personality !== 'thief' &&
                      Math.hypot(o.x - p.x, o.z - p.z) < 4.5
                  );
                  if (victim) {
                    victim.panicTimer = 4.0;
                    p.thiefState = 'flee';
                    p.thiefCooldown = 14;
                    this.spawnParticle(p.x, 1.4, p.z, 0xfbbf24, 0, 2.5, 0, 0.25, 0.55, 0.22, true);
                    if (distToPlayer < 38) {
                      this.showToast('Có Kẻ Ăn Trộm!', 'Đuổi theo đánh/bắn hạ để nhận thưởng $600', 'warn');
                    }
                  }
                }
              }
            }
            break;
          }

          case 'dancer': {
            // Groovy street dancing with headphones
            p.walkPhase += dt * 5.8;
            const beat = Math.sin(p.walkPhase);
            const halfBeat = Math.sin(p.walkPhase * 0.5);
            yOffset += Math.abs(beat) * 0.1;
            torsoRoll = halfBeat * 0.14;
            headPitch = Math.abs(beat) * 0.14;
            headYaw = halfBeat * 0.28;
            leftArmX = -0.8 + beat * 0.9;
            rightArmX = -0.8 - beat * 0.9;
            leftArmZ = -0.35 - Math.abs(halfBeat) * 0.65;
            rightArmZ = 0.35 + Math.abs(halfBeat) * 0.65;
            leftLegX = halfBeat * 0.22;
            rightLegX = -halfBeat * 0.22;
            break;
          }

          case 'selfie': {
            // Hold glowing smartphone straight out taking ViceTok selfies!
            p.selfieFlashTimer = (p.selfieFlashTimer ?? 3) - dt;
            if (p.selfieFlashTimer <= 0) {
              p.selfieFlashTimer = 3.5 + Math.random() * 2.5;
              // Tiny camera flash spark!
              this.spawnParticle(
                p.x - Math.sin(p.heading) * 0.65,
                1.55,
                p.z - Math.cos(p.heading) * 0.65,
                0xffffff,
                0,
                0.2,
                0,
                0.28,
                0.18,
                0.18,
                true
              );
            }
            rightArmX = -1.42;
            rightArmZ = 0.14;
            leftArmX = -0.35;
            leftArmZ = -0.45 - Math.sin(this.elapsed * 2 + p.id) * 0.15;
            headYaw = Math.sin(this.elapsed * 0.8 + p.id) * 0.25;
            headPitch = -0.06;
            torsoRoll = Math.sin(this.elapsed * 0.9 + p.id) * 0.06;
            break;
          }

          case 'business': {
            // Brisk purposeful walk holding briefcase, occasionally checking watch
            const dx = p.patrolTargetX - p.x;
            const dz = p.patrolTargetZ - p.z;
            const d = Math.hypot(dx, dz);
            if (d < 2) {
              p.patrolTargetX = THREE.MathUtils.clamp(p.x + (Math.random() - 0.5) * 48, -145, 148);
              p.patrolTargetZ = THREE.MathUtils.clamp(p.z + (Math.random() - 0.5) * 48, -135, 135);
            } else {
              p.heading = Math.atan2(-dx, -dz);
              const next = this.resolveBuildingCollision(
                p.x + (dx / d) * p.speed * dt,
                p.z + (dz / d) * p.speed * dt,
                0.5,
                true,
                p.baseY ?? 0.14
              );
              if (next.hit) {
                p.patrolTargetX = p.x + (Math.random() - 0.5) * 30;
                p.patrolTargetZ = p.z + (Math.random() - 0.5) * 30;
              } else {
                p.x = next.x;
                p.z = next.z;
              }
            }
            p.walkPhase += dt * 7.0;
            const s = Math.sin(p.walkPhase) * 0.45;
            leftLegX = s;
            rightLegX = -s;
            leftArmX = -0.15; // Steady briefcase arm
            rightArmX = s * 0.6;
            break;
          }

          case 'chatter': {
            // Expressive hand gestures & head nodding while talking face-to-face
            p.walkPhase += dt * 3.1;
            const g = Math.sin(p.walkPhase + p.id);
            leftArmX = -0.55 + g * 0.35;
            rightArmX = -0.65 - g * 0.4;
            leftArmZ = -0.16;
            rightArmZ = 0.16;
            headPitch = Math.sin(p.walkPhase * 1.4) * 0.12;
            headYaw = Math.cos(p.walkPhase * 0.7) * 0.18;
            break;
          }

          case 'beach_chill': {
            // Relaxed shoulder stretch overlooking the Saigon River waves
            p.walkPhase += dt * 1.5;
            const st = Math.sin(p.walkPhase) * 0.5 + 0.5;
            leftArmZ = -0.2 - st * 0.4;
            rightArmZ = 0.2 + st * 0.4;
            headYaw = Math.sin(this.elapsed * 0.5 + p.id) * 0.45;
            break;
          }

          case 'street_vendor': {
            // Friendly sidewalk vendor fanning / welcoming customers near cart
            p.walkPhase += dt * 2.2;
            rightArmX = -0.65 + Math.sin(p.walkPhase) * 0.28;
            leftArmX = -0.3;
            headYaw = Math.sin(p.walkPhase * 0.5) * 0.28;
            break;
          }

          case 'cafe_sitter': {
            // Relaxed Saigon sidewalk café patron enjoying iced coffee
            p.walkPhase += dt * 1.6;
            const sip = Math.max(0, Math.sin(p.walkPhase * 0.7 + p.id));
            rightArmX = -0.45 - sip * 0.65;
            leftArmX = -0.22;
            leftLegX = -0.65;
            rightLegX = -0.65;
            yOffset = (p.baseY ?? 0.12) - 0.16;
            headYaw = Math.sin(p.walkPhase * 0.45) * 0.24;
            break;
          }

          case 'swimmer': {
            // Safe-zone river swimmers in Saigon River: freestyle cruise & relaxed treading water
            p.rig.group.rotation.order = 'YXZ';
            if (p.rig.shadowMesh) p.rig.shadowMesh.visible = false;
            const waterY = this.city.getWaterSurfaceY(p.x, p.z, this.elapsed);
            p.stateTimer = (p.stateTimer ?? 0) + dt;
            const treadCycle = Math.sin(p.stateTimer * 0.4 + p.id * 1.7) > 0.55;
            p.walkPhase += dt * (treadCycle ? 2.8 : 5.6);
            if (treadCycle) {
              const scull = Math.sin(p.walkPhase);
              leftArmX = -0.65;
              leftArmZ = 0.48 + scull * 0.35;
              rightArmX = -0.65;
              rightArmZ = -0.48 - scull * 0.35;
              leftLegX = Math.cos(p.walkPhase) * 0.25;
              rightLegX = -Math.cos(p.walkPhase) * 0.25;
              yOffset = waterY - 0.52 + Math.sin(this.elapsed * 2.4 + p.id) * 0.05;
              p.rig.group.rotation.x = THREE.MathUtils.damp(p.rig.group.rotation.x, -0.15, 6, dt);
            } else {
              const dx = p.patrolTargetX - p.x;
              const dz = p.patrolTargetZ - p.z;
              const d = Math.hypot(dx, dz);
              if (d < 2.5 || p.x < 172 || p.x > 194) {
                p.patrolTargetX = 174 + Math.random() * 18;
                p.patrolTargetZ = THREE.MathUtils.clamp(p.z + (Math.random() > 0.5 ? 24 : -24), -82, 82);
              } else {
                p.heading = Math.atan2(-dx, -dz);
                p.x += (dx / d) * p.speed * dt;
                p.z += (dz / d) * p.speed * dt;
              }
              const sL = Math.sin(p.walkPhase);
              const sR = Math.sin(p.walkPhase + Math.PI);
              leftArmX = -1.5 + sL * 1.05;
              leftArmZ = 0.28 + Math.max(0, Math.cos(p.walkPhase)) * 0.5;
              rightArmX = -1.5 + sR * 1.05;
              rightArmZ = -0.28 - Math.max(0, Math.cos(p.walkPhase + Math.PI)) * 0.5;
              leftLegX = Math.sin(p.walkPhase * 1.9) * 0.36;
              rightLegX = -Math.sin(p.walkPhase * 1.9) * 0.36;
              torsoRoll = sL * 0.24;
              headYaw = Math.max(0, Math.sin(p.walkPhase * 0.5)) * 0.45;
              yOffset = waterY - 0.14 + Math.abs(sL) * 0.05;
              p.rig.group.rotation.x = THREE.MathUtils.damp(p.rig.group.rotation.x, -1.04, 6, dt);
            }
            if (Math.random() < dt * 2.2) {
              this.spawnParticle(
                p.x + (Math.random() - 0.5) * 0.6,
                waterY + 0.06,
                p.z + (Math.random() - 0.5) * 0.6,
                0xdffaff,
                0,
                0.35,
                0,
                0.45,
                0.38,
                1.2
              );
            }
            break;
          }

          default: {
            // 'walker': casual sidewalk stroll
            const dx = p.patrolTargetX - p.x;
            const dz = p.patrolTargetZ - p.z;
            const d = Math.hypot(dx, dz);
            if (d < 2) {
              p.patrolTargetX = THREE.MathUtils.clamp(p.x + (Math.random() - 0.5) * 44, -150, 156);
              p.patrolTargetZ = THREE.MathUtils.clamp(p.z + (Math.random() - 0.5) * 44, -140, 140);
            } else {
              p.heading = Math.atan2(-dx, -dz);
              const next = this.resolveBuildingCollision(
                p.x + (dx / d) * p.speed * dt,
                p.z + (dz / d) * p.speed * dt,
                0.5,
                true,
                p.baseY ?? 0.14
              );
              if (next.hit) {
                p.patrolTargetX = p.x + (Math.random() - 0.5) * 30;
                p.patrolTargetZ = p.z + (Math.random() - 0.5) * 30;
              } else {
                p.x = next.x;
                p.z = next.z;
              }
            }
            p.walkPhase += dt * 5.8;
            const swing = Math.sin(p.walkPhase) * 0.42;
            leftLegX = swing;
            rightLegX = -swing;
            leftArmX = -swing * 0.65;
            rightArmX = swing * 0.65;
            break;
          }
        }
      }

      p.rig.leftLeg.rotation.set(leftLegX, 0, leftLegZ);
      p.rig.rightLeg.rotation.set(rightLegX, 0, rightLegZ);
      p.rig.leftArm.rotation.set(leftArmX, 0, leftArmZ);
      p.rig.rightArm.rotation.set(rightArmX, 0, rightArmZ);
      if (p.rig.torsoGroup) {
        p.rig.torsoGroup.rotation.set(torsoPitch, 0, torsoRoll);
      }
      if (p.rig.headGroup) {
        p.rig.headGroup.rotation.set(headPitch, headYaw, 0);
      }
      p.rig.group.position.set(p.x, yOffset, p.z);
      p.rig.group.rotation.y = p.heading;
    }
  }

  private updatePartnerAI(dt: number): void {
    if (this.vehicleAnim?.mode === 'exit') return;
    if (this.playerVehicle) {
      this.partnerX = this.playerVehicle.x;
      this.partnerZ = this.playerVehicle.z;
      return;
    }
    this.partnerRig.group.visible = true;
    const followX = this.playerX + Math.cos(this.playerHeading) * 2.1;
    const followZ = this.playerZ - Math.sin(this.playerHeading) * 2.1;
    const dx = followX - this.partnerX;
    const dz = followZ - this.partnerZ;
    const dist = Math.hypot(dx, dz);

    if (dist > 28) {
      const safe = this.resolveBuildingCollision(followX, followZ, 0.5, true, this.playerY);
      this.partnerX = safe.x;
      this.partnerZ = safe.z;
    } else if (dist > 0.9) {
      const spd = dist > 7 ? 12.2 : 6.4;
      const next = this.resolveBuildingCollision(
        this.partnerX + (dx / dist) * spd * dt,
        this.partnerZ + (dz / dist) * spd * dt,
        0.5,
        true,
        this.playerY
      );
      const vsVeh = this.resolveActorVsVehicles(next.x, next.z, this.playerY, 0.5);
      const finalPos = this.resolveBuildingCollision(vsVeh.x, vsVeh.z, 0.5, true, this.playerY);
      this.partnerX = finalPos.x;
      this.partnerZ = finalPos.z;
      this.partnerHeading = Math.atan2(-dx, -dz);
      this.partnerWalkPhase += dt * (dist > 7 ? 11 : 7.5);
      const swing = Math.sin(this.partnerWalkPhase) * 0.45;
      this.partnerRig.leftLeg.rotation.x = swing;
      this.partnerRig.rightLeg.rotation.x = -swing;
      this.partnerRig.leftArm.rotation.x = -swing * 0.6;
      this.partnerRig.rightArm.rotation.x = this.isAiming ? 1.4 : swing * 0.6;
    } else {
      this.partnerHeading += normalizeAngle(this.playerHeading - this.partnerHeading) * Math.min(1, dt * 8);
      this.partnerRig.leftLeg.rotation.x = THREE.MathUtils.damp(this.partnerRig.leftLeg.rotation.x, 0, 10, dt);
      this.partnerRig.rightLeg.rotation.x = THREE.MathUtils.damp(this.partnerRig.rightLeg.rotation.x, 0, 10, dt);
      this.partnerRig.leftArm.rotation.x = THREE.MathUtils.damp(this.partnerRig.leftArm.rotation.x, 0, 10, dt);
      this.partnerRig.rightArm.rotation.x = THREE.MathUtils.damp(
        this.partnerRig.rightArm.rotation.x,
        this.isAiming ? 1.4 : 0,
        10,
        dt
      );
    }

    // Even while standing still next to the player, vehicles cannot clip through partner
    if (dist <= 0.9) {
      const vsVeh = this.resolveActorVsVehicles(this.partnerX, this.partnerZ, this.playerY, 0.5);
      if (vsVeh.x !== this.partnerX || vsVeh.z !== this.partnerZ) {
        const safe = this.resolveBuildingCollision(vsVeh.x, vsVeh.z, 0.5, true, this.playerY);
        this.partnerX = safe.x;
        this.partnerZ = safe.z;
      }
    }

    // Companion covering fire at nearby enemies
    this.partnerShootCooldown = Math.max(0, this.partnerShootCooldown - dt);
    if (this.phase === 'playing' && this.partnerShootCooldown <= 0) {
      let target: PedEntity | null = null;
      let bestD = 30;
      for (const p of this.peds) {
        if (!p.alive || !p.isEnemy) continue;
        const ed = Math.hypot(p.x - this.partnerX, p.z - this.partnerZ);
        if (ed < bestD) {
          bestD = ed;
          target = p;
        }
      }
      if (target) {
        this.partnerShootCooldown = 0.85;
        this.partnerHeading = Math.atan2(-(target.x - this.partnerX), -(target.z - this.partnerZ));
        this.partnerRig.rightArm.rotation.x = 1.45;
        this.audio.playGunshot('pistol');
        _vec3.set(this.partnerX, 1.32, this.partnerZ);
        _vec3B.set(target.x, 1.2, target.z);
        this.spawnTracer(_vec3, _vec3B, 0x38e8ff);
        target.hp -= 18;
        if (target.hp <= 0) this.eliminatePed(target);
      }
    }

    const partnerWaterY = this.city.getWaterSurfaceY(this.partnerX, this.partnerZ, this.elapsed);
    const partnerGround = this.city.getGroundHeight(this.partnerX, this.partnerZ);
    const partnerOnBridge = this.city.isOnBridge(this.partnerX, this.partnerZ) && !this.isSwimming;
    const partnerSwimming = !partnerOnBridge && this.city.isWater(this.partnerX, this.partnerZ) && partnerWaterY - partnerGround.y > 0.65;
    if (partnerSwimming) {
      this.partnerRig.group.rotation.x = THREE.MathUtils.damp(this.partnerRig.group.rotation.x, dist > 0.9 ? -1.2 : -0.18, 7, dt);
      this.partnerRig.group.position.set(this.partnerX, partnerWaterY - (dist > 0.9 ? 0.14 : 0.62), this.partnerZ);
      this.partnerRig.leftArm.rotation.x = -1.45 + Math.sin(this.elapsed * 8) * 1.0;
      this.partnerRig.rightArm.rotation.x = -1.45 - Math.sin(this.elapsed * 8) * 1.0;
      if (this.partnerRig.shadowMesh) this.partnerRig.shadowMesh.visible = false;
    } else {
      this.partnerRig.group.rotation.x = THREE.MathUtils.damp(this.partnerRig.group.rotation.x, 0, 10, dt);
      this.partnerRig.group.scale.y = THREE.MathUtils.damp(
        this.partnerRig.group.scale.y,
        this.isCrouching ? 0.72 : 1.0,
        12,
        dt
      );
      this.partnerRig.group.position.set(this.partnerX, partnerGround.y, this.partnerZ);
      if (this.partnerRig.shadowMesh) this.partnerRig.shadowMesh.visible = true;
    }
    this.partnerRig.group.rotation.y = this.partnerHeading;
  }

  private updateLivingWorldProps(dt: number): void {
    // Gentle tropical breeze swaying nearby palm tree crowns (< 115m)
    const ppx = this.playerVehicle ? this.playerVehicle.x : this.playerX;
    const ppz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
    for (const p of this.city.palmCrowns) {
      let cached = this.worldPosCache.get(p.crown);
      if (!cached) {
        p.crown.getWorldPosition(_vec3);
        cached = [_vec3.x, _vec3.z];
        this.worldPosCache.set(p.crown, cached);
      }
      if ((cached[0] - ppx) * (cached[0] - ppx) + (cached[1] - ppz) * (cached[1] - ppz) > 115 * 115) continue;
      p.crown.rotation.z = Math.sin(this.elapsed * 1.15 + p.phase) * 0.055;
      p.crown.rotation.x = Math.cos(this.elapsed * 0.85 + p.phase) * 0.035;
    }
    // Bobbing ocean yachts off Vice Beach riding the real wave surface
    for (const y of this.city.yachts) {
      const wy = this.city.getWaterSurfaceY(y.mesh.position.x, y.mesh.position.z, this.elapsed);
      y.mesh.position.y = wy - 0.18;
      y.mesh.rotation.z = Math.sin(this.elapsed * 1.1 + y.phase) * 0.04;
      y.mesh.rotation.x = Math.cos(this.elapsed * 0.9 + y.phase) * 0.03;
    }
    // Bobbing red/cyan marine channel buoys
    for (const b of this.city.buoys) {
      b.mesh.position.y = this.city.getWaterSurfaceY(b.baseX, b.baseZ, this.elapsed) - 0.05;
      b.mesh.rotation.z = Math.sin(this.elapsed * 1.6 + b.phase) * 0.14;
      b.mesh.rotation.x = Math.cos(this.elapsed * 1.3 + b.phase) * 0.1;
    }
    // Rotating coastal lighthouse beacon on Vice Keys Island
    if (this.city.lighthouseBeam) {
      this.city.lighthouseBeam.rotation.y += dt * 0.65;
    }
    // Circling neon blimp high over Downtown Vice City
    const blimpAngle = this.elapsed * 0.075;
    const bx = Math.cos(blimpAngle) * 140;
    const bz = Math.sin(blimpAngle) * 120;
    this.city.blimp.position.set(bx, 90 + Math.sin(this.elapsed * 0.5) * 3, bz);
    this.city.blimp.rotation.y = -blimpAngle;
    // Rotate Vice Customs garage ring smoothly
    this.city.garageRing.rotation.z += dt * 0.6;
    // Realistic wind ripple animation for nearby Vietnamese flags (throttled to ~30 Hz & < 135m to cut GPU buffer uploads!)
    if (this.frameCounter % 2 === 0) {
      const fpx = this.playerVehicle ? this.playerVehicle.x : this.playerX;
      const fpz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
      for (const f of this.city.flags) {
        let cached = this.worldPosCache.get(f.mesh);
        if (!cached) {
          f.mesh.getWorldPosition(_vec3);
          cached = [_vec3.x, _vec3.z];
          this.worldPosCache.set(f.mesh, cached);
        }
        if ((cached[0] - fpx) * (cached[0] - fpx) + (cached[1] - fpz) * (cached[1] - fpz) > 135 * 135) continue;
        const posAttr = f.mesh.geometry.attributes.position as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        const base = f.basePositions;
        for (let i = 0; i < posAttr.count; i++) {
          const bx = base[i * 3];
          const by = base[i * 3 + 1];
          const u = Math.max(0, bx / Math.max(0.01, f.width));
          arr[i * 3 + 2] =
            Math.sin(u * 4.2 - this.elapsed * 5.2 + f.phase + by * 0.65) * 0.28 * u;
        }
        posAttr.needsUpdate = true;
      }
    }
    // Animate gentle river foam along Bến Bạch Đằng seawall
    this.city.shoreFoam.position.x = this.city.riverBounds.westX + 2.2 + Math.sin(this.elapsed * 1.15) * 0.6;
    (this.city.shoreFoam.material as THREE.MeshBasicMaterial).opacity =
      0.26 + (Math.sin(this.elapsed * 1.15 + 0.6) * 0.5 + 0.5) * 0.24;
    // Animate separate Showroom turntables & Nightclub BAR lasers/tiles when player is nearby (distance culled!)
    const vpx = this.playerVehicle ? this.playerVehicle.x : this.playerX;
    const vpz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
    if (Math.hypot(vpx - 35, vpz - 105) < 75) {
      this.city.showroomRing.rotation.z += dt * 0.55;
      for (const tt of this.city.showroomTurntables) {
        tt.rotation.y += dt * 0.35;
      }
    }
    if (Math.hypot(vpx - -35, vpz - -105) < 72) {
      const tilePalette = [0xff2d85, 0x38bdf8, 0xa855f7, 0xfbbf24, 0x4ade80];
      const beatIdx = Math.floor(this.elapsed * 3.8);
      for (let i = 0; i < this.city.barDanceTiles.length; i++) {
        this.city.barDanceTiles[i].color.setHex(tilePalette[(i + beatIdx) % tilePalette.length]);
      }
      for (let i = 0; i < this.city.barLasers.length; i++) {
        const cone = this.city.barLasers[i];
        cone.rotation.z = Math.sin(this.elapsed * (1.8 + i * 0.35) + i) * 0.55;
        cone.rotation.x = Math.cos(this.elapsed * (1.5 + i * 0.28) + i * 1.4) * 0.45;
      }
    }
    // Advance full 18s Car Wash & 16s Tuning Cinematics with 2 animated staff NPCs
    if (this.activeCinematic) {
      const cin = this.activeCinematic;
      cin.elapsed += dt;
      const v = cin.vehicle;
      const p = cin.elapsed;
      if (cin.kind === 'wash') {
        const isRinse1 = p < 6;
        const isFoam = p >= 6 && p < 12;
        this.city.garageWashNozzleMat.color.setHex(
          isFoam ? 0xffffff : Math.sin(this.elapsed * 20) > 0 ? 0xe0f2fe : 0x38bdf8
        );
        // 2 wash staff walking along left/right sides scrubbing/spraying/drying
        for (let i = 0; i < this.washStaffRigs.length; i++) {
          const s = this.washStaffRigs[i];
          const side = i === 0 ? -1 : 1;
          const sweepZ = Math.sin(p * 1.45 + i * Math.PI) * 2.1;
          s.rig.group.position.set(v.x + side * 2.25, 0.2, v.z + sweepZ);
          s.rig.group.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
          s.rig.rightArm.rotation.x = -0.85 + Math.sin(p * 10 + i) * 0.35;
          s.rig.leftArm.rotation.x = isRinse1 || isFoam ? -0.4 : -0.75 + Math.cos(p * 9 + i) * 0.3;
        }
        // Water jets (Step 1), thick billowing white snow foam (Step 2), final sparkle rinse (Step 3)
        const count = isFoam ? 2 : 1;
        for (let k = 0; k < count; k++) {
          this.spawnParticle(
            v.x + (Math.random() - 0.5) * 2.8,
            v.y + (isFoam ? 1.55 + Math.random() * 1.5 : 0.9 + Math.random() * 1.4),
            v.z + (Math.random() - 0.5) * 4.2,
            isFoam ? 0xf8fafc : isRinse1 ? 0x7dd3fc : 0xe0f2fe,
            (Math.random() - 0.5) * (isFoam ? 1.2 : 2.6),
            isFoam ? 0.65 + Math.random() * 0.8 : 1.4 + Math.random() * 1.6,
            (Math.random() - 0.5) * (isFoam ? 1.2 : 2.6),
            isFoam ? 0.62 : 0.36,
            isFoam ? 0.95 : 0.55,
            isFoam ? 0.9 : 0.65
          );
        }
        // Gradually restore gloss across the 18s trailer
        const cleanFrac = Math.min(1, p / cin.duration);
        v.dirtLevel = Math.round((1 - cleanFrac) * (v.dirtLevel ?? 0));
        v.rig.paintMat.roughness = THREE.MathUtils.lerp(0.55, 0.06, cleanFrac);
        v.rig.paintMat.metalness = THREE.MathUtils.lerp(0.35, 0.72, cleanFrac);
      } else {
        // 16s Tuning Cinematic: mechanics approach, lower 3D Engine/Nitro/Armor kit with welding sparks!
        for (let i = 0; i < this.mechStaffRigs.length; i++) {
          const s = this.mechStaffRigs[i];
          const side = i === 0 ? -1 : 1;
          const workZ = v.z + (cin.tunePart === 'nitro' ? 1.6 : cin.tunePart === 'engine' ? -1.4 : 0);
          s.rig.group.position.set(v.x + side * 2.15, 0.2, workZ);
          s.rig.group.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
          s.rig.rightArm.rotation.x = p >= 5 && p < 11 ? -0.95 + Math.sin(p * 14 + i) * 0.35 : -0.3;
          s.rig.leftArm.rotation.x = -0.35;
        }
        if (cin.propGroup) {
          const zOff = cin.tunePart === 'nitro' ? 1.5 : cin.tunePart === 'engine' ? -1.5 : 0;
          const dropT = THREE.MathUtils.clamp((p - 4.0) / 3.8, 0, 1);
          const targetY = THREE.MathUtils.lerp(v.y + 3.2, v.y + 1.05, dropT);
          cin.propGroup.position.set(v.x, targetY, v.z + zOff);
          cin.propGroup.visible = p < 12.2;
        }
        if (p >= 5.5 && p < 11.2 && Math.random() < 0.7) {
          this.spawnParticle(
            v.x + (Math.random() - 0.5) * 1.4,
            v.y + 1.0 + Math.random() * 0.6,
            v.z + (cin.tunePart === 'nitro' ? 1.5 : -1.5) + (Math.random() - 0.5) * 0.8,
            0xfde047,
            (Math.random() - 0.5) * 4.2,
            2.2 + Math.random() * 2.4,
            (Math.random() - 0.5) * 4.2,
            0.12,
            0.35,
            0.8,
            true
          );
        }
        if (p >= 12.5 && p < 15.2 && Math.random() < 0.85) {
          // Blue-white nitro exhaust purge burst during final reveal!
          this.spawnParticle(
            v.x + (Math.random() - 0.5) * 0.9,
            v.y + 0.45,
            v.z + 2.6,
            0x38bdf8,
            (Math.random() - 0.5) * 1.1,
            0.4,
            3.5 + Math.random() * 2.5,
            0.3,
            0.38,
            0.8,
            true
          );
        }
      }
      if (cin.elapsed >= cin.duration) {
        this.finishVenueCinematic(false);
      }
    }
    // Drift tropical clouds slowly across Saigon skyline
    for (const c of this.city.clouds) {
      if (!c.mesh.visible) continue;
      c.mesh.position.x += c.speed * dt;
      if (c.mesh.position.x > 460) c.mesh.position.x = -340;
    }
  }

  private spawnConvoyUnit(
    type: VehicleType,
    x: number,
    z: number,
    dx: number,
    dz: number,
    ix: number,
    iz: number,
    opts: {
      color?: number;
      speed: number;
      isPolice?: boolean;
      eventGroup: VehicleEntity['eventGroup'];
      priorityKind?: VehicleEntity['priorityKind'];
      hasSiren?: boolean;
      life?: number;
    }
  ): VehicleEntity {
    const laneOffX = dz < 0 ? 3.4 : dz > 0 ? -3.4 : 0;
    const laneOffZ = dx > 0 ? 3.4 : dx < 0 ? -3.4 : 0;
    const heading = Math.atan2(-dx, -dz);
    const v = this.spawnVehicle(
      type,
      x + laneOffX,
      z + laneOffZ,
      heading,
      opts.color ?? VEHICLE_SPECS[type].defaultColor,
      Boolean(opts.isPolice)
    );
    v.aiSpeed = opts.speed;
    v.aiPrevIx = ix;
    v.aiPrevIz = iz;
    v.aiNextIx = THREE.MathUtils.clamp(ix + dx, 0, ROAD_COORDS.length - 1);
    v.aiNextIz = THREE.MathUtils.clamp(iz + dz, 0, ROAD_COORDS.length - 1);
    v.aiLaneAxis = dx !== 0 ? 'x' : 'z';
    v.aiDir = (dx !== 0 ? dx : dz) as 1 | -1;
    v.eventGroup = opts.eventGroup;
    v.priorityKind = opts.priorityKind;
    v.hasSiren = opts.hasSiren;
    v.eventLife = opts.life ?? 52;
    this.assignNpcDriver(v, opts.isPolice ? { shirt: 0x1c3a6e, pants: 0x0f1f3d } : undefined);
    return v;
  }

  private canSpawnVehicleAt(x: number, z: number, minDist = 6.0): boolean {
    for (const v of this.vehicles) {
      if (v.destroyed) continue;
      if (Math.hypot(v.x - x, v.z - z) < minDist) return false;
    }
    return true;
  }

  private spawnExpansionTrafficAndQueues(
    addPed: (
      personality: PedPersonality,
      x: number,
      z: number,
      opts?: { baseY?: number; heading?: number; shirt?: number; pants?: number; speed?: number }
    ) => void
  ): void {
    // Heavy container trucks patrolling Huỳnh Tấn Phát asphalt ONLY (Vietnam right-hand traffic: South +Z = -4.5, North -Z = +4.5)
    const contColors = [0xb91c1c, 0x1d4ed8, 0x0f766e, 0xd97706];
    const truckDefs: Array<{ z: number; laneX: number; dir: 1 | -1; color: number }> = [
      { z: 222, laneX: -5.2, dir: 1, color: contColors[0] },
      { z: 264, laneX: 5.2, dir: -1, color: contColors[1] },
    ];
    for (const td of truckDefs) {
      if (!this.canSpawnVehicleAt(td.laneX, td.z, 12)) continue;
      const v = this.spawnVehicle('truck', td.laneX, td.z, td.dir === 1 ? Math.PI : 0, 0xf1f5f9, false);
      // Composite steel chassis + colored shipping container trailer behind cab
      const trailer = new THREE.Group();
      const chassis = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 0.35, 7.6),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7, metalness: 0.5 })
      );
      chassis.position.set(0, 0.65, 5.2);
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(2.48, 2.55, 7.2),
        new THREE.MeshStandardMaterial({ color: td.color, roughness: 0.58, metalness: 0.32 })
      );
      box.position.set(0, 2.1, 5.3);
      trailer.add(chassis, box);
      v.rig.group.add(trailer);
      v.highwayRoute = { minZ: Q7_START_Z + 12, maxZ: Q7_END_Z - 14, laneX: td.laneX, dir: td.dir, cruiseSpeed: 10.5 };
      this.assignNpcDriver(v, { shirt: 0x0f766e, pants: 0x1e293b });
    }

    // Scenic Cần Giờ traffic cruising Đường Rừng Sác (Vietnam right-hand traffic)
    const cgCars: Array<[VehicleType, number, number, 1 | -1, number]> = [
      ['convertible', -3.8, CAN_GIO_START_Z + 55, 1, 0x0284c7],
      ['scooter', -4.8, CAN_GIO_START_Z + 150, 1, 0xef4444],
      ['muscle', 3.8, BEACH_304_PLAZA_Z - 48, -1, 0xf59e0b],
      ['bike', 4.8, CAN_GIO_START_Z + 115, -1, 0x10b981],
    ];
    for (const [ct, lx, cz, dir, col] of cgCars) {
      if (!this.canSpawnVehicleAt(lx, cz, 9)) continue;
      const cv = this.spawnVehicle(ct, lx, cz, dir === 1 ? Math.PI : 0, col, false);
      cv.highwayRoute = { minZ: CAN_GIO_START_Z + 10, maxZ: BEACH_304_PLAZA_Z - 16, laneX: lx, dir, cruiseSpeed: ct === 'scooter' ? 11.5 : 14 };
      this.assignNpcDriver(cv);
    }

    // Waiting pedestrians at both ferry terminals & Cần Giờ landmarks
    for (const wz of [FERRY_NHABE_WAIT_MIN_Z + 6, FERRY_NHABE_WAIT_MIN_Z + 14, FERRY_NHABE_WAIT_MIN_Z + 22, FERRY_NHABE_WAIT_MIN_Z + 28]) {
      addPed('chatter', -16.8, wz, { baseY: 0.08, heading: Math.PI / 2, speed: 0.08 });
    }
    for (const wz of [FERRY_BK_WAIT_MIN_Z + 8, FERRY_BK_WAIT_MIN_Z + 18, FERRY_BK_WAIT_MIN_Z + 26]) {
      addPed('chatter', -16.8, wz, { baseY: 0.08, heading: Math.PI / 2, speed: 0.08 });
    }
    addPed('phone', MEMORIAL_POS.x - 5, MEMORIAL_POS.z + 5, { baseY: 0.14, heading: 0.6, speed: 0.6 });
    addPed('chatter', MEMORIAL_POS.x + 2, MEMORIAL_POS.z + 8, { baseY: 0.14, heading: 2.3, speed: 0.4 });
    addPed('chatter', BEACH_304_POS.x - 26, BEACH_304_SEAWALL_Z - 10, { baseY: 0.08, heading: 3.1, speed: 0.5 });
    addPed('selfie', BEACH_304_POS.x + 12, BEACH_304_SEAWALL_Z - 3, { baseY: 0.14, heading: 3.14, speed: 0.2 });

    // Spawn initial NPC motorbike + car queues on BOTH ferry terminals
    this.populateFerryQueue('nhabe');
    this.populateFerryQueue('binhkhanh');
  }

  private populateFerryQueue(dock: 'nhabe' | 'binhkhanh'): void {
    const isNorth = dock === 'nhabe';
    const dockZ = isNorth ? FERRY_NHABE_BOOTH_Z : FERRY_BK_BOOTH_Z;
    const pz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
    // Do not spawn extra ferry vehicles while playing far away in District 1 or near global cap
    if (this.phase === 'playing' && Math.abs(pz - dockZ) > 260) return;
    if (this.vehicles.length >= 75) return;

    const existing = this.vehicles.filter(
      (v) =>
        !v.destroyed &&
        v !== this.playerVehicle &&
        (v.ferryDock === dock && (v.ferryRole === 'queued_bike' || v.ferryRole === 'queued_car') || v.ferryRole === 'on_ferry')
    );
    if (existing.length >= 5) return;

    const head = isNorth ? Math.PI : 0;
    const bikeTypes: VehicleType[] = ['scooter', 'bike', 'sportbike'];
    const bikeColors = [0xe11d48, 0x0ea5e9, 0x10b981, 0xf97316, 0x8b5cf6, 0xfacc15, 0xf8fafc, 0x14b8a6];
    const carPool: VehicleType[] = ['suv', 'taxi', 'convertible', 'muscle', 'supercar', 'suv', 'taxi', 'truck'];
    const carColors = [0xf59e0b, 0x1e40af, 0xe2e8f0, 0xdc2626, 0x059669, 0x0f172a, 0x0284c7, 0x7c3aed, 0x64748b];
    const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
    let totalQueued = existing.length;
    for (let i = 0; i < 3 && totalQueued < 5; i++) {
      const bz = isNorth ? FERRY_NHABE_WAIT_MAX_Z - 4 - i * 7.2 : FERRY_BK_WAIT_MIN_Z + 4 + i * 7.2;
      if (!this.canSpawnVehicleAt(LANE_BIKE_X, bz, 4.8)) continue;
      const bv = this.spawnVehicle(pick(bikeTypes), LANE_BIKE_X, bz, head, pick(bikeColors), false);
      bv.ferryRole = 'queued_bike';
      bv.ferryDock = dock;
      bv.speed = 0;
      this.assignNpcDriver(bv);
      totalQueued++;
    }
    for (let i = 0; i < 2 && totalQueued < 5; i++) {
      const carZ = isNorth ? FERRY_NHABE_WAIT_MAX_Z - 7 - i * 10.5 : FERRY_BK_WAIT_MIN_Z + 7 + i * 10.5;
      if (!this.canSpawnVehicleAt(LANE_CAR_X, carZ, 7.8)) continue;
      const ct = pick(carPool);
      const col = ct === 'taxi' ? 0xfacc15 : pick(carColors);
      const cv = this.spawnVehicle(ct, LANE_CAR_X, carZ, head, col, false);
      cv.ferryRole = 'queued_car';
      cv.ferryDock = dock;
      cv.speed = 0;
      this.assignNpcDriver(cv);
      totalQueued++;
    }
  }

  private countVehiclesOnFerry(): number {
    let count = 0;
    for (const v of this.vehicles) {
      if (v.destroyed) continue;
      if (v.ferryRole === 'on_ferry' && v !== this.playerVehicle) count++;
    }
    if (this.playerVehicle && this.isPlayerOnFerry()) count++;
    return Math.min(FERRY_CAPACITY, count);
  }

  public teleportToFerry(): void {
    const isCar = Boolean(this.playerVehicle && !isTwoWheelerType(this.playerVehicle.type) && !isWatercraftType(this.playerVehicle.type));
    const tx = isCar ? LANE_CAR_X : LANE_BIKE_X;
    const tz = FERRY_NHABE_BOOTH_Z - 14;
    const ty = this.city.getGroundHeight(tx, tz).y;
    const heading = Math.PI; // facing South (+Z) straight toward booth & ferry
    if (this.playerVehicle && !isWatercraftType(this.playerVehicle.type)) {
      this.playerVehicle.x = tx;
      this.playerVehicle.y = ty;
      this.playerVehicle.z = tz;
      this.playerVehicle.heading = heading;
      this.playerVehicle.speed = 0;
      this.playerVehicle.rig.group.position.set(tx, ty, tz);
      this.playerVehicle.rig.group.rotation.y = heading;
    } else {
      if (this.playerVehicle && isWatercraftType(this.playerVehicle.type)) {
        this.playerVehicle = null;
      }
      this.playerX = tx;
      this.playerY = ty;
      this.playerZ = tz;
      this.playerHeading = heading;
      this.playerRig.group.position.set(tx, ty, tz);
      this.playerRig.group.rotation.y = heading;
    }
    this.partnerX = tx - 2.0;
    this.partnerZ = tz - 1.5;
    this.partnerRig.group.position.set(this.partnerX, ty, this.partnerZ);
    this.ferryPlayerLocked = false;
    this.cameraYaw = Math.PI; // look South toward ferry terminal
    this.phoneOpen = false;
    this.showToast(
      'Đã đến Bến Phà Nhà Bè',
      'Làn trái Xe máy (8.000đ) · Làn phải Ô tô (25.000đ) · [E] Mua vé',
      'info'
    );
    this.emitHud();
  }

  private updateHighwayVehicle(v: VehicleEntity, dt: number, skipGround = false): void {
    const r = v.highwayRoute!;
    v.speed = THREE.MathUtils.damp(v.speed, r.cruiseSpeed, 2.5, dt);
    v.z += r.dir * v.speed * dt;
    v.x = THREE.MathUtils.damp(v.x, r.laneX, 4.0, dt);
    v.heading = r.dir === 1 ? Math.PI : 0;
    if (!skipGround) {
      v.y = this.city.getGroundHeight(v.x, v.z).y;
    }
    if (v.z >= r.maxZ) {
      const nextLaneX = Math.abs(r.laneX);
      const blocked = this.vehicles.some(
        (o) => o !== v && !o.destroyed && Math.abs(o.x - nextLaneX) < 3.2 && Math.abs(o.z - (r.maxZ - 1)) < 11
      );
      if (blocked) {
        v.z = r.maxZ;
        v.speed = 0;
        return;
      }
      r.dir = -1;
      r.laneX = nextLaneX; // North (-Z) right-hand lane = East (+X)
      v.z = r.maxZ - 1;
      v.x = r.laneX;
      v.heading = 0;
    } else if (v.z <= r.minZ) {
      const nextLaneX = -Math.abs(r.laneX);
      const blocked = this.vehicles.some(
        (o) => o !== v && !o.destroyed && Math.abs(o.x - nextLaneX) < 3.2 && Math.abs(o.z - (r.minZ + 1)) < 11
      );
      if (blocked) {
        v.z = r.minZ;
        v.speed = 0;
        return;
      }
      r.dir = 1;
      r.laneX = nextLaneX; // South (+Z) right-hand lane = West (-X)
      v.z = r.minZ + 1;
      v.x = r.laneX;
      v.heading = Math.PI;
    }
  }

  private getPlayerVehicleKindForFerry(): 'foot' | 'bike' | 'car' {
    if (!this.playerVehicle) return 'foot';
    return isTwoWheelerType(this.playerVehicle.type) ? 'bike' : 'car';
  }

  private isPlayerOnFerry(): boolean {
    const px = this.playerVehicle ? this.playerVehicle.x : this.playerX;
    const pz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
    const fz = this.city.expansion.ferry.z;
    return Math.abs(px) <= FERRY_DECK_WIDTH / 2 - 0.3 && Math.abs(pz - fz) <= FERRY_DECK_LENGTH / 2 + 0.2;
  }

  private getActiveBoothCheck(): {
    term: FerryTerminalRefs;
    lane: 'bike' | 'car';
    wrongLane: boolean;
    vehicleKind: 'foot' | 'bike' | 'car';
    priceVnd: string;
    priceUsd: number;
    paid: boolean;
  } | null {
    const px = this.playerVehicle ? this.playerVehicle.x : this.playerX;
    const pz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
    const terms: FerryTerminalRefs[] = [this.city.expansion.terminals.nhabe, this.city.expansion.terminals.binhkhanh];
    for (const term of terms) {
      if (pz >= term.triggerMinZ && pz <= term.triggerMaxZ && Math.abs(px) <= 18) {
        const lane: 'bike' | 'car' = px < 0 ? 'bike' : 'car';
        const vehicleKind = this.getPlayerVehicleKindForFerry();
        const isCar = vehicleKind === 'car';
        const wrongLane = (isCar && lane === 'bike') || (!isCar && lane === 'car');
        const paid = lane === 'bike' ? term.bikeTicketPaid : term.carTicketPaid;
        return {
          term,
          lane,
          wrongLane,
          vehicleKind,
          priceVnd: isCar ? '25.000đ' : '8.000đ',
          priceUsd: isCar ? 25 : 8,
          paid,
        };
      }
    }
    return null;
  }

  public tryBuyFerryTicket(): boolean {
    const check = this.getActiveBoothCheck();
    if (!check || check.paid) return false;
    if (this.cash < check.priceUsd) {
      this.showToast(`Cần ${check.priceVnd} ($${check.priceUsd})`, 'Không đủ tiền mua vé phà Bình Khánh', 'warn');
      return true;
    }
    this.cash -= check.priceUsd;
    if (check.lane === 'bike') {
      check.term.bikeTicketPaid = true;
      check.term.bikeBarrierTimer = 5.5;
    } else {
      check.term.carTicketPaid = true;
      check.term.carBarrierTimer = 5.5;
    }
    this.audio.playTicketBeep();
    this.audio.playBarrierMotor();
    const laneNote = check.wrongLane ? 'Lưu ý: lần sau vui lòng qua đúng làn xe!' : 'Barie mở trong 5 giây — mời xuống bãi chờ!';
    this.showToast(`Đã mua vé phà (${check.priceVnd})`, laneNote, 'cash');
    this.emitHud();
    return true;
  }

  public triggerFerryEarlyDepart(): void {
    if (this.ferryPhase !== 'boarding') return;
    this.ferryTimer = 0.2;
    this.audio.playFerryHorn();
    this.showToast('Hụ còi rời bến!', 'Đóng cổng sắt, nâng miệng phà vượt sông Soài Rạp', 'info');
    this.emitHud();
  }

  public skipFerryCrossing(): void {
    if (this.ferryPhase !== 'crossing') return;
    const ferry = this.city.expansion.ferry;
    const destZ = this.ferryTargetDock === 'nhabe' ? FERRY_Z_NHABE : FERRY_Z_BINHKHANH;
    const deltaZ = destZ - ferry.z;
    ferry.z = destZ;
    ferry.group.position.z = destZ;
    this.ferryPrevZ = destZ;
    this.applyFerryDeltaToLocked(deltaZ);
    this.ferryCrossingElapsed = this.ferryCrossingDuration;
    this.ferryPhase = 'unloading';
    this.ferryDock = this.ferryTargetDock;
    this.ferryTargetDock = this.ferryDock === 'nhabe' ? 'binhkhanh' : 'nhabe';
    this.ferryTimer = 5.0;
    this.ferryPlayerLocked = false;
    this.audio.playFerryHorn();
    this.releaseFerryNpcsToShore(this.ferryDock);
    this.showToast(
      `Đã cập bến ${this.ferryDock === 'nhabe' ? 'Nhà Bè' : 'Bình Khánh'}!`,
      this.ferryDock === 'nhabe' ? 'Đường Huỳnh Tấn Phát ở phía trước' : 'Đường Rừng Sác · Cần Giờ ở phía trước',
      'info'
    );
    this.emitHud();
  }

  private applyFerryDeltaToLocked(deltaZ: number): void {
    if (Math.abs(deltaZ) < 0.0001) return;
    const ferryZ = this.city.expansion.ferry.z;
    const prevFerryZ = ferryZ - deltaZ;
    // Rigid deck parenting: move player (on-foot or vehicle) by exact ferry displacement
    if (this.ferryPlayerLocked || this.isPlayerOnFerry()) {
      if (this.playerVehicle) {
        this.playerVehicle.z += deltaZ;
        this.playerVehicle.y = FERRY_DECK_Y;
        this.playerVehicle.rig.group.position.set(this.playerVehicle.x, this.playerVehicle.y, this.playerVehicle.z);
      } else {
        this.playerZ += deltaZ;
        if (this.playerY < FERRY_DECK_Y) this.playerY = FERRY_DECK_Y;
        this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
      }
      // Keep camera & partner seamlessly attached to the moving ferry deck
      this.partnerZ += deltaZ;
      this.partnerRig.group.position.y = FERRY_DECK_Y;
    }
    for (const v of this.vehicles) {
      if (v.destroyed || v === this.playerVehicle) continue;
      const restingOnDeck =
        Math.abs(v.x) <= FERRY_DECK_WIDTH / 2 - 0.1 &&
        Math.abs(v.z - prevFerryZ) <= FERRY_DECK_LENGTH / 2 + 0.9 &&
        v.y >= FERRY_DECK_Y - 0.7;
      if (v.ferryLocked || restingOnDeck) {
        v.ferryLocked = true;
        v.z += deltaZ;
        v.x = THREE.MathUtils.clamp(v.x, -FERRY_DECK_WIDTH / 2 + 1.8, FERRY_DECK_WIDTH / 2 - 1.8);
        v.z = THREE.MathUtils.clamp(v.z, ferryZ - FERRY_DECK_LENGTH / 2 + 2.4, ferryZ + FERRY_DECK_LENGTH / 2 - 2.4);
        v.y = FERRY_DECK_Y;
        v.rig.group.position.set(v.x, v.y, v.z);
      }
    }
  }

  private releaseFerryNpcsToShore(dock: 'nhabe' | 'binhkhanh'): void {
    for (const v of this.vehicles) {
      // Never auto-drive player-owned or parked vehicles off the ferry!
      if (v.ferryRole === 'on_ferry' && v !== this.playerVehicle && !v.playerOwned && !v.isParked) {
        v.ferryLocked = false;
        v.ferryRole = 'exiting';
        v.ferryDock = dock;
        v.ferryExitTargetZ = dock === 'nhabe' ? FERRY_EXIT_NHABE_Z : FERRY_EXIT_BK_Z;
      }
    }
  }

  private updateFerryAndExpansion(dt: number): void {
    const exp = this.city.expansion;
    const ferry = exp.ferry;
    const terms: FerryTerminalRefs[] = [exp.terminals.nhabe, exp.terminals.binhkhanh];

    // 1. Update ticket booth barriers & wrong-lane reminders
    const px = this.playerVehicle ? this.playerVehicle.x : this.playerX;
    const pz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
    for (const term of terms) {
      if (term.warnCooldown > 0) term.warnCooldown -= dt;
      if (term.bikeBarrierTimer > 0) {
        term.bikeBarrierTimer = Math.max(0, term.bikeBarrierTimer - dt);
        if (term.bikeBarrierTimer <= 0) {
          term.bikeTicketPaid = false;
          this.audio.playBarrierMotor();
        }
      }
      if (term.carBarrierTimer > 0) {
        term.carBarrierTimer = Math.max(0, term.carBarrierTimer - dt);
        if (term.carBarrierTimer <= 0) {
          term.carTicketPaid = false;
          this.audio.playBarrierMotor();
        }
      }
      const bikeTarget = term.bikeBarrierTimer > 0 ? 1.38 : 0;
      const carTarget = term.carBarrierTimer > 0 ? 1.38 : 0;
      term.bikeGateAngle = THREE.MathUtils.damp(term.bikeGateAngle, bikeTarget, 6.5, dt);
      term.carGateAngle = THREE.MathUtils.damp(term.carGateAngle, carTarget, 6.5, dt);
      term.bikeBarrierPivot.rotation.z = term.bikeGateAngle;
      term.carBarrierPivot.rotation.z = -term.carGateAngle;

      // Physical barrier collision gently stops unpaid players crossing the booth line
      const dirToWater = term.id === 'nhabe' ? 1 : -1;
      const barrierLineZ = term.boothZ + dirToWater * 2.0;
      if (Math.abs(pz - barrierLineZ) < 1.35 && Math.abs(px) < 15.5) {
        const laneBike = px < 0;
        const paid = laneBike ? term.bikeTicketPaid : term.carTicketPaid;
        if (!paid && this.ferryPhase !== 'crossing') {
          if (term.id === 'nhabe' && pz > barrierLineZ - 0.9) {
            if (this.playerVehicle) {
              this.playerVehicle.z = barrierLineZ - 1.1;
              this.playerVehicle.speed = Math.min(this.playerVehicle.speed, 0);
            } else this.playerZ = barrierLineZ - 1.1;
          } else if (term.id === 'binhkhanh' && pz < barrierLineZ + 0.9) {
            if (this.playerVehicle) {
              this.playerVehicle.z = barrierLineZ + 1.1;
              this.playerVehicle.speed = Math.min(this.playerVehicle.speed, 0);
            } else this.playerZ = barrierLineZ + 1.1;
          }
          if (term.warnCooldown <= 0) {
            term.warnCooldown = 4.5;
            this.showToast('Chưa mua vé phà!', 'Nhấn [E] mua vé tại buồng bán vé để mở barie', 'warn');
          }
        }
      }
    }

    // 2. Ferry 5-State Machine
    const curTerm = exp.terminals[this.ferryDock];
    const oppTerm = exp.terminals[this.ferryTargetDock];
    this.ferryRampClankCooldown = Math.max(0, this.ferryRampClankCooldown - dt);

    // Metallic clank SFX when player drives/walks across loading ramps
    const onRampNow =
      Math.abs(px) <= 10.5 &&
      (Math.abs(pz - RIVER_SR_NORTH_Z) < 3.6 || Math.abs(pz - RIVER_SR_SOUTH_Z) < 3.6);
    if (onRampNow && !this.ferryWasOnRamp && this.ferryRampClankCooldown <= 0) {
      this.audio.playRampClank();
      this.ferryRampClankCooldown = 1.4;
    }
    this.ferryWasOnRamp = onRampNow;

    if (this.ferryPhase === 'unloading') {
      this.ferryTimer -= dt;
      curTerm.shoreGateOpen = THREE.MathUtils.damp(curTerm.shoreGateOpen, 1, 5, dt);
      oppTerm.shoreGateOpen = THREE.MathUtils.damp(oppTerm.shoreGateOpen, 0, 5, dt);
      ferry.northFlapAngle = THREE.MathUtils.damp(ferry.northFlapAngle, this.ferryDock === 'nhabe' ? 0 : 1.0, 5, dt);
      ferry.southFlapAngle = THREE.MathUtils.damp(ferry.southFlapAngle, this.ferryDock === 'binhkhanh' ? 0 : 1.0, 5, dt);
      ferry.bowGateOpen = THREE.MathUtils.damp(ferry.bowGateOpen, 1.0, 6, dt);
      ferry.wakeMat.opacity = THREE.MathUtils.damp(ferry.wakeMat.opacity, 0, 4, dt);
      if (this.ferryTimer <= 0) {
        this.ferryPhase = 'boarding';
        this.ferryTimer = 15;
        this.ferryWaitCycleTimer = 28;
        this.ferryNpcSpawnTimer = 1.8;
        this.populateFerryQueue(this.ferryDock);
      }
    } else if (this.ferryPhase === 'boarding') {
      curTerm.shoreGateOpen = THREE.MathUtils.damp(curTerm.shoreGateOpen, 1, 5, dt);
      oppTerm.shoreGateOpen = THREE.MathUtils.damp(oppTerm.shoreGateOpen, 0, 5, dt);
      ferry.northFlapAngle = THREE.MathUtils.damp(ferry.northFlapAngle, this.ferryDock === 'nhabe' ? 0 : 1.0, 5, dt);
      ferry.southFlapAngle = THREE.MathUtils.damp(ferry.southFlapAngle, this.ferryDock === 'binhkhanh' ? 0 : 1.0, 5, dt);
      ferry.bowGateOpen = THREE.MathUtils.damp(ferry.bowGateOpen, 1.0, 6, dt);
      ferry.wakeMat.opacity = THREE.MathUtils.damp(ferry.wakeMat.opacity, 0, 4, dt);

      const playerAboard = this.isPlayerOnFerry();
      const aboardCount = this.countVehiclesOnFerry();

      if (playerAboard) {
        this.ferryPlayerLocked = true;
        this.ferryTimer -= dt; // 15s countdown while player is aboard
        if (this.ferryTimer <= 0 || aboardCount >= FERRY_CAPACITY) {
          this.ferryPhase = 'closing';
          this.ferryTimer = 1.6;
          this.audio.playFerryHorn();
        }
      } else {
        this.ferryPlayerLocked = false;
        this.ferryTimer = Math.max(0, this.ferryTimer - dt);
        this.ferryWaitCycleTimer -= dt;
        if (aboardCount >= FERRY_CAPACITY || this.ferryWaitCycleTimer <= 0) {
          this.ferryPhase = 'closing';
          this.ferryTimer = 1.6;
          this.audio.playFerryHorn();
        }
      }
    } else if (this.ferryPhase === 'closing') {
      this.ferryTimer -= dt;
      curTerm.shoreGateOpen = THREE.MathUtils.damp(curTerm.shoreGateOpen, 0, 6, dt);
      ferry.northFlapAngle = THREE.MathUtils.damp(ferry.northFlapAngle, 1.0, 5, dt);
      ferry.southFlapAngle = THREE.MathUtils.damp(ferry.southFlapAngle, 1.0, 5, dt);
      ferry.bowGateOpen = THREE.MathUtils.damp(ferry.bowGateOpen, 0.0, 7, dt);
      if (this.ferryTimer <= 0) {
        this.ferryPhase = 'crossing';
        this.ferryCrossingElapsed = 0;
        this.ferryTargetDock = this.ferryDock === 'nhabe' ? 'binhkhanh' : 'nhabe';
      }
    } else if (this.ferryPhase === 'crossing') {
      this.ferryCrossingElapsed += dt;
      const t = THREE.MathUtils.clamp(this.ferryCrossingElapsed / this.ferryCrossingDuration, 0, 1);
      // Smooth ease-in-out crossing deceleration on arrival
      const smoothT = t * t * (3 - 2 * t);
      const startZ = this.ferryDock === 'nhabe' ? FERRY_Z_NHABE : FERRY_Z_BINHKHANH;
      const endZ = this.ferryTargetDock === 'nhabe' ? FERRY_Z_NHABE : FERRY_Z_BINHKHANH;
      const nextZ = THREE.MathUtils.lerp(startZ, endZ, smoothT);
      const deltaZ = nextZ - this.ferryPrevZ;
      ferry.z = nextZ;
      this.ferryPrevZ = nextZ;
      ferry.group.position.z = nextZ;
      // Gentle river roll bob
      ferry.group.position.y = Math.sin(this.elapsed * 1.9) * 0.08;
      ferry.group.rotation.z = Math.sin(this.elapsed * 1.35) * 0.012;
      // White stern wake foam
      const goingSouth = endZ > startZ;
      ferry.wakeMesh.position.z = goingSouth ? -FERRY_DECK_LENGTH / 2 - 12 : FERRY_DECK_LENGTH / 2 + 12;
      ferry.wakeMat.opacity = 0.42 + Math.sin(this.elapsed * 5) * 0.08;

      this.applyFerryDeltaToLocked(deltaZ);

      // Keep locked player inside ferry railings while crossing (allows walking around deck with [F]!)
      if (this.ferryPlayerLocked && !this.playerVehicle) {
        this.playerX = THREE.MathUtils.clamp(this.playerX, -FERRY_DECK_WIDTH / 2 + 1.4, FERRY_DECK_WIDTH / 2 - 1.4);
        this.playerZ = THREE.MathUtils.clamp(this.playerZ, ferry.z - FERRY_DECK_LENGTH / 2 + 1.8, ferry.z + FERRY_DECK_LENGTH / 2 - 1.8);
      } else if (this.ferryPlayerLocked && this.playerVehicle) {
        this.playerVehicle.x = THREE.MathUtils.clamp(this.playerVehicle.x, -FERRY_DECK_WIDTH / 2 + 2.0, FERRY_DECK_WIDTH / 2 - 2.0);
        this.playerVehicle.z = THREE.MathUtils.clamp(this.playerVehicle.z, ferry.z - FERRY_DECK_LENGTH / 2 + 3.0, ferry.z + FERRY_DECK_LENGTH / 2 - 3.0);
      }

      // Diesel engine chug ("bịch bịch") & exhaust smoke puffs while player is near/on ferry
      if (this.ferryPlayerLocked || Math.abs(pz - ferry.z) < 90) {
        this.ferryChugTimer += dt;
        if (this.ferryChugTimer >= 0.48) {
          this.ferryChugTimer = 0;
          this.audio.playDieselChug();
        }
        this.ferrySmokeTimer += dt;
        if (this.ferrySmokeTimer >= 0.22) {
          this.ferrySmokeTimer = 0;
          this.spawnParticle(
            ferry.group.position.x + ferry.exhaustPosLocal.x,
            ferry.exhaustPosLocal.y,
            ferry.z + ferry.exhaustPosLocal.z,
            0x475569,
            (Math.random() - 0.5) * 0.6,
            2.4 + Math.random() * 0.8,
            (Math.random() - 0.5) * 0.6,
            0.9,
            0.55,
            1.6
          );
        }
      }

      if (t >= 1) {
        ferry.group.position.y = 0;
        ferry.group.rotation.z = 0;
        this.ferryDock = this.ferryTargetDock;
        this.ferryTargetDock = this.ferryDock === 'nhabe' ? 'binhkhanh' : 'nhabe';
        this.ferryPhase = 'unloading';
        this.ferryTimer = 5.5;
        this.ferryPlayerLocked = false;
        this.audio.playFerryHorn();
        this.releaseFerryNpcsToShore(this.ferryDock);
        if (Math.abs(pz - ferry.z) < 40) {
          this.showToast(
            `Đã cập bến ${this.ferryDock === 'nhabe' ? 'Nhà Bè' : 'Bình Khánh'}`,
            'Cổng sắt đã mở — mời lái xe lên bờ tiếp tục hành trình!',
            'info'
          );
        }
      }
    }

    // Apply flap, red-white slatted bow gates & shore gate animations smoothly
    ferry.northFlapPivot.rotation.x = ferry.northFlapAngle * 0.92;
    ferry.southFlapPivot.rotation.x = -ferry.southFlapAngle * 0.92;
    const gateRaiseY = FERRY_DECK_Y + ferry.bowGateOpen * 3.6;
    const northGateOpen = this.ferryDock === 'nhabe' && (this.ferryPhase === 'boarding' || this.ferryPhase === 'unloading');
    const southGateOpen = this.ferryDock === 'binhkhanh' && (this.ferryPhase === 'boarding' || this.ferryPhase === 'unloading');
    ferry.northBowGate.position.y = northGateOpen ? gateRaiseY : FERRY_DECK_Y;
    ferry.southBowGate.position.y = southGateOpen ? gateRaiseY : FERRY_DECK_Y;
    ferry.northBowGate.visible = !northGateOpen || ferry.bowGateOpen < 0.98;
    ferry.southBowGate.visible = !southGateOpen || ferry.bowGateOpen < 0.98;
    for (const term of terms) {
      const sign = term.id === 'nhabe' ? -1 : 1;
      term.shoreGateLeft.rotation.y = sign * term.shoreGateOpen * 1.45;
      term.shoreGateRight.rotation.y = -sign * term.shoreGateOpen * 1.45;
    }
    // Gentle river wave bob on moored vessels, passing ferries/boats/canoes & 20 ferry passengers
    if (pz > 220 && pz < 620) {
      for (const mf of exp.mooredFerries) {
        mf.group.position.y = mf.baseY + Math.sin(this.elapsed * 1.35 + mf.phase) * 0.14;
        mf.group.rotation.z = Math.cos(this.elapsed * 1.0 + mf.phase) * 0.015;
      }
      for (const rv of exp.riverVessels) {
        let nx = rv.group.position.x + rv.dir * rv.speed * dt;
        if (nx >= rv.maxX) {
          nx = rv.maxX;
          rv.dir = -1;
        } else if (nx <= rv.minX) {
          nx = rv.minX;
          rv.dir = 1;
        }
        rv.group.position.x = nx;
        rv.group.position.y = Math.sin(this.elapsed * (rv.kind === 'canoe' ? 3.2 : 1.4) + rv.phase) * rv.bobAmp;
        rv.group.rotation.y = rv.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        rv.group.rotation.z = Math.cos(this.elapsed * (rv.kind === 'canoe' ? 2.4 : 1.05) + rv.phase) * rv.rollAmp;
        if (rv.wakeMat) {
          rv.wakeMat.opacity =
            (rv.kind === 'canoe' ? 0.5 : rv.kind === 'ferry' ? 0.34 : 0.3) +
            Math.sin(this.elapsed * 4.5 + rv.phase) * 0.07;
        }
      }
      for (const fp of ferry.passengers) {
        const t = this.elapsed * 2.1 + fp.phase;
        if (fp.mode === 'walk') {
          let zNext = fp.rig.group.position.z + fp.dir * fp.speed * dt;
          if (zNext >= fp.maxZ) {
            zNext = fp.maxZ;
            fp.dir = -1;
          } else if (zNext <= fp.minZ) {
            zNext = fp.minZ;
            fp.dir = 1;
          }
          fp.rig.group.position.z = zNext;
          fp.rig.group.rotation.y = fp.dir === 1 ? Math.PI : 0;
          const sw = Math.sin(t * 2.2) * 0.42;
          fp.rig.leftLeg.rotation.x = sw;
          fp.rig.rightLeg.rotation.x = -sw;
          fp.rig.leftArm.rotation.x = -sw * 0.65;
          fp.rig.rightArm.rotation.x = sw * 0.65;
        } else if (fp.mode === 'sit') {
          // Seated sightseers casually turning heads watching passing ferries & canoes
          if (fp.rig.headGroup) {
            fp.rig.headGroup.rotation.y = Math.sin(t * 0.48) * 0.52;
          }
          if (fp.rig.torsoGroup) {
            fp.rig.torsoGroup.rotation.x = Math.sin(t * 0.6) * 0.035;
          }
        } else {
          // Sightseeing passengers gently looking across river & shifting weight
          if (fp.rig.headGroup) {
            fp.rig.headGroup.rotation.y = Math.sin(t * 0.55) * 0.42;
          }
          fp.rig.leftArm.rotation.x = -0.18 + Math.sin(t * 0.7) * 0.08;
          fp.rig.rightArm.rotation.x = -0.14 - Math.sin(t * 0.6) * 0.08;
          fp.rig.group.rotation.y = fp.baseHeading + Math.sin(t * 0.35) * 0.12;
        }
      }
    }

    // 3. Drive queued NPC vehicles onto the ferry during 'boarding' (up to 6 total!) & drive exiting NPCs onto roads!
    let bikesOnBoard = 0;
    let carsOnBoard = 0;
    for (const v of this.vehicles) {
      if (v.ferryRole === 'on_ferry' && v !== this.playerVehicle) {
        if (isTwoWheelerType(v.type)) bikesOnBoard++;
        else carsOnBoard++;
      }
    }
    const maxTotal = FERRY_CAPACITY - (this.playerVehicle && this.isPlayerOnFerry() ? 1 : 0);

    const toRemove: VehicleEntity[] = [];
    let q7HighwayCount = 0;
    let cgHighwayCount = 0;
    for (const hv of this.vehicles) {
      if (!hv.destroyed && hv.highwayRoute) {
        if (hv.highwayRoute.maxZ < 350) q7HighwayCount++;
        else cgHighwayCount++;
      }
    }

    for (const v of this.vehicles) {
      if (v === this.playerVehicle || !v.ferryRole) continue;
      if (v.ferryRole === 'queued_bike' || v.ferryRole === 'queued_car') {
        if (this.ferryPhase === 'boarding' && v.ferryDock === this.ferryDock) {
          const isBike = v.ferryRole === 'queued_bike';
          const curTotal = bikesOnBoard + carsOnBoard;
          if (curTotal < maxTotal && ((isBike && bikesOnBoard < 4) || (!isBike && carsOnBoard < 2))) {
            const bikeSide = bikesOnBoard % 2 === 0 ? -7.4 : 7.4;
            const bikeRow = Math.floor(bikesOnBoard / 2);
            const targetX = isBike ? bikeSide : 0.0;
            const slotOffsetZ = isBike ? -7 + bikeRow * 12 : -7 + carsOnBoard * 14;
            const targetZ = ferry.z + (this.ferryDock === 'nhabe' ? slotOffsetZ : -slotOffsetZ);
            const dx = targetX - v.x;
            const dz = targetZ - v.z;
            const dist = Math.hypot(dx, dz);
            if (dist < 1.3) {
              v.ferryRole = 'on_ferry';
              v.ferryLocked = true;
              v.speed = 0;
              if (isBike) bikesOnBoard++;
              else carsOnBoard++;
            } else {
              const spd = 7.0 * dt;
              v.x += (dx / dist) * spd;
              v.z += (dz / dist) * spd;
              v.heading = Math.atan2(-dx, -dz);
              v.y = this.city.getGroundHeight(v.x, v.z).y;
            }
          }
        }
      } else if (v.ferryRole === 'exiting') {
        const dir = v.ferryDock === 'nhabe' ? -1 : 1;
        v.speed = 8.5;
        v.z += dir * v.speed * dt;
        // Right-hand lane on exit: North (-Z) = +X, South (+Z) = -X
        const desiredX = isTwoWheelerType(v.type) ? (dir === -1 ? 4.8 : -4.8) : dir === -1 ? 4.5 : -3.8;
        v.x = THREE.MathUtils.damp(v.x, desiredX, 3.0, dt);
        v.heading = dir === 1 ? Math.PI : 0;
        v.y = this.city.getGroundHeight(v.x, v.z).y;
        const done = dir === -1 ? v.z <= (v.ferryExitTargetZ ?? FERRY_EXIT_NHABE_Z) : v.z >= (v.ferryExitTargetZ ?? FERRY_EXIT_BK_Z);
        if (done) {
          // Cap highway traffic per road to prevent unbounded vehicle leaks and traffic jams
          if ((dir === -1 && q7HighwayCount >= 4) || (dir === 1 && cgHighwayCount >= 4)) {
            toRemove.push(v);
            continue;
          }
          if (dir === -1) q7HighwayCount++;
          else cgHighwayCount++;
          v.ferryRole = undefined;
          v.ferryDock = undefined;
          v.ferryLocked = false;
          v.highwayRoute =
            dir === -1
              ? { minZ: Q7_START_Z + 12, maxZ: Q7_END_Z - 14, laneX: 4.5, dir: -1, cruiseSpeed: isTwoWheelerType(v.type) ? 12 : 13.5 }
              : { minZ: CAN_GIO_START_Z + 10, maxZ: BEACH_304_PLAZA_Z - 16, laneX: -3.8, dir: 1, cruiseSpeed: isTwoWheelerType(v.type) ? 11.5 : 14 };
        }
      }
    }

    if (toRemove.length > 0) {
      for (const rv of toRemove) {
        rv.rig.group.parent?.remove(rv.rig.group);
        if (rv.driverRig) rv.driverRig.group.parent?.remove(rv.driverRig.group);
        const idx = this.vehicles.indexOf(rv);
        if (idx !== -1) this.vehicles.splice(idx, 1);
      }
    }

    // 4. Update Monkey NPCs at Đảo Khỉ (only when player is near Cần Giờ!)
    if (pz > CAN_GIO_START_Z - 20) {
      for (const mk of exp.monkeys) {
        mk.stateTimer -= dt;
        const distPlayer = Math.hypot(px - mk.x, pz - mk.z);
        if (distPlayer < 8.5 && mk.state !== 'flee') {
          mk.state = 'flee';
          mk.stateTimer = 1.8;
          mk.heading = Math.atan2(mk.x - px, mk.z - pz);
        } else if (mk.stateTimer <= 0) {
          const r = Math.random();
          if (r < 0.35) {
            mk.state = 'idle';
            mk.stateTimer = 1.2 + Math.random() * 2.5;
          } else if (r < 0.7) {
            mk.state = 'wander';
            mk.stateTimer = 2.0 + Math.random() * 2.8;
            const toHome = Math.atan2(mk.homeX - mk.x, mk.homeZ - mk.z);
            mk.heading = Math.hypot(mk.x - mk.homeX, mk.z - mk.homeZ) > 16 ? toHome : Math.random() * Math.PI * 2;
          } else {
            mk.state = 'hop';
            mk.stateTimer = 1.1 + Math.random() * 1.4;
            mk.heading = Math.random() * Math.PI * 2;
          }
        }
        const moveSpd = mk.state === 'flee' ? 6.2 : mk.state === 'hop' ? 3.8 : mk.state === 'wander' ? mk.speed : 0;
        if (moveSpd > 0) {
          mk.x += Math.sin(mk.heading) * moveSpd * dt;
          mk.z += Math.cos(mk.heading) * moveSpd * dt;
          mk.phase += dt * (mk.state === 'idle' ? 3 : 11);
          const hopY = mk.state === 'hop' || mk.state === 'flee' ? Math.abs(Math.sin(mk.phase * 0.6)) * 0.55 : Math.abs(Math.sin(mk.phase)) * 0.1;
          mk.group.position.set(mk.x, 0.08 + hopY, mk.z);
          mk.group.rotation.y = mk.heading;
          for (let li = 0; li < mk.limbs.length; li++) {
            mk.limbs[li].rotation.x = Math.sin(mk.phase + (li % 2) * Math.PI) * 0.65;
          }
        } else {
          mk.phase += dt * 3.5;
          mk.group.position.y = 0.08 + Math.abs(Math.sin(mk.phase)) * 0.03;
          mk.tail.rotation.z = Math.sin(mk.phase * 0.8) * 0.22;
        }
      }
    }

    // 5. Charcoal grill smoke rising from seafood stalls at Biển 30/4
    if (pz > BEACH_304_PLAZA_Z - 76) {
      this.grillSmokeTimer += dt;
      if (this.grillSmokeTimer >= 0.45) {
        this.grillSmokeTimer = 0;
        const spot = exp.grillSmokeSpots[Math.floor(Math.random() * exp.grillSmokeSpots.length)];
        this.spawnParticle(spot.x, spot.y, spot.z, 0xe2e8f0, (Math.random() - 0.5) * 0.25, 1.4, (Math.random() - 0.5) * 0.25, 0.45, 0.35, 1.5);
      }
    }
  }

  private getFerryHudState(): import('./types').FerryHudState | null {
    const pz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
    if (pz < FERRY_NHABE_BOOTH_Z - 35 || pz > FERRY_BK_BOOTH_Z + 45) return null;
    const onFerry = this.isPlayerOnFerry();
    const booth = this.getActiveBoothCheck();
    const vehicleKind = this.getPlayerVehicleKindForFerry();
    const vehiclesAboard = this.countVehiclesOnFerry();
    const countdown = Math.max(0, Math.ceil(this.ferryTimer));
    let prompt: string | null = null;
    if (booth && !booth.paid) {
      prompt = booth.wrongLane
        ? `Vui lòng qua đúng làn xe! · [E] Mua vé ${booth.priceVnd} ($${booth.priceUsd})`
        : `[E] Mua vé ${vehicleKind === 'car' ? 'Ô tô' : 'Xe máy'} · ${booth.priceVnd} ($${booth.priceUsd})`;
    } else if (onFerry && this.ferryPhase === 'boarding') {
      prompt = `[H] hoặc [Space] Khởi hành ngay (${countdown}s)`;
    } else if (onFerry && this.ferryPhase === 'crossing') {
      prompt = `[Space] Bỏ qua chuyến đi (${Math.ceil(Math.max(0, this.ferryCrossingDuration - this.ferryCrossingElapsed))}s)`;
    }
    return {
      phase: this.ferryPhase,
      currentDock: this.ferryDock,
      targetDock: this.ferryTargetDock,
      onFerry,
      nearBooth: booth ? booth.term.id : 'none',
      lane: booth ? booth.lane : 'none',
      wrongLane: booth ? booth.wrongLane : false,
      vehicleKind,
      ticketPaid: booth ? booth.paid : false,
      ticketPriceVnd: vehicleKind === 'car' ? '25.000đ' : '8.000đ',
      ticketPriceUsd: vehicleKind === 'car' ? 25 : 8,
      countdown,
      vehiclesAboard,
      capacity: FERRY_CAPACITY,
      crossingProgress: this.ferryPhase === 'crossing' ? THREE.MathUtils.clamp(this.ferryCrossingElapsed / this.ferryCrossingDuration, 0, 1) : 0,
      crossingTimeLeft: Math.max(0, Math.ceil(this.ferryCrossingDuration - this.ferryCrossingElapsed)),
      ferryWaitNextSec: Math.max(0, Math.ceil(this.ferryWaitCycleTimer)),
      prompt,
    };
  }

  private updateRandomWorldEvents(dt: number): void {
    // 24-minute continuous game clock (1 real second = 1 game minute)
    if (this.phase === 'playing') {
      this.gameMinute += dt;
      if (this.gameMinute >= 1440) {
        this.gameMinute -= 1440;
        this.gameDay += 1;
      }
      const h = Math.floor(this.gameMinute / 60);
      const desiredBucket: TimeOfDay = h >= 6 && h < 17 ? 'day' : h >= 17 && h < 19 ? 'sunset' : 'night';
      if (desiredBucket !== this.lastAutoTimeBucket) {
        this.lastAutoTimeBucket = desiredBucket;
        this.applyTimeOfDay(desiredBucket);
      }
      // Dirt slowly accumulates on driven land vehicles
      if (this.playerVehicle && !isWatercraftType(this.playerVehicle.type) && Math.abs(this.playerVehicle.speed) > 4 && !this.activeCinematic) {
        const gain = this.weather === 'rain' ? 0.65 : 0.38;
        this.playerVehicle.dirtLevel = Math.min(100, (this.playerVehicle.dirtLevel ?? 0) + dt * gain);
      }
    }
    // Showroom 30-second test drive timer
    if (this.testDriveState) {
      this.testDriveState.timeLeft -= dt;
      if (this.testDriveState.timeLeft <= 0) {
        this.endTestDrive(true);
      }
    }
    // Nguyen Hue Pedestrian Street Event Director (advance alert -> live -> quiet gap)
    if (this.nhEventCooldown > 0) this.nhEventCooldown = Math.max(0, this.nhEventCooldown - dt);
    this.nhEventTimer -= dt;
    if (this.nhEventKind === 'none') {
      if (this.nhEventTimer <= 0) {
        const kinds: NguyenHueEventKind[] = ['dating', 'concert', 'holiday'];
        const chosen = kinds[Math.floor(Math.random() * kinds.length)];
        this.nhEventKind = chosen;
        this.nhEventPhase = 'announcing';
        this.nhEventTimer = 10;
        const name = chosen === 'dating' ? 'Ghép Đôi Hẹn Hò' : chosen === 'concert' ? 'Đêm Nhạc Đường Phố' : 'Phố Lễ Hội Sài Gòn';
        this.showToast(`Sắp diễn ra: ${name}`, 'Tại Phố đi bộ Nguyễn Huệ sau 10 giây!', 'info');
        this.pushPhoneMessage('Phố Đi Bộ Nguyễn Huệ', `Sắp diễn ra sự kiện "${name}" sau 10 giây. Mời bạn ghé chơi!`, 'event');
      }
    } else if (this.nhEventPhase === 'announcing') {
      if (this.nhEventTimer <= 0) {
        this.nhEventPhase = 'active';
        this.nhEventTimer = 55;
        this.spawnNguyenHueEventScene(this.nhEventKind);
        const name = this.nhEventKind === 'dating' ? 'Ghép Đôi Hẹn Hò' : this.nhEventKind === 'concert' ? 'Đêm Nhạc Đường Phố' : 'Phố Lễ Hội Sài Gòn';
        this.showToast(`Đang diễn ra: ${name}`, 'Ghé Phố đi bộ Nguyễn Huệ nhấn E để tương tác', 'mission');
        this.pushPhoneMessage('Phố Đi Bộ Nguyễn Huệ', `Sự kiện "${name}" đang mở cửa!`, 'event');
      }
    } else {
      // Animate singer / crowd / festival NPCs lightly
      for (let i = 0; i < this.nhEventNpcs.length; i++) {
        const n = this.nhEventNpcs[i];
        if (n.isSinger) {
          n.rig.group.position.y = 0.72 + Math.abs(Math.sin(this.elapsed * 4.2)) * 0.08;
          n.rig.rightArm.rotation.x = -1.1 + Math.sin(this.elapsed * 3.5) * 0.25;
        } else {
          n.rig.leftArm.rotation.x = Math.sin(this.elapsed * 3.2 + i) * 0.28;
          n.rig.rightArm.rotation.x = Math.cos(this.elapsed * 2.8 + i) * 0.24;
        }
      }
      if (this.nhEventTimer <= 0) {
        this.clearNguyenHueEventNpcs();
        this.nhEventKind = 'none';
        this.nhEventTimer = 38 + Math.random() * 28;
      }
    }
    // Sync Flashlight cone to player forward look direction
    if (this.flashlightOn) {
      const fx = this.playerVehicle ? this.playerVehicle.x : this.playerX;
      const fy = this.playerVehicle ? this.playerVehicle.y + 1.55 : this.playerY + 1.38;
      const fz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
      const fwdX = -Math.sin(this.cameraYaw);
      const fwdZ = -Math.cos(this.cameraYaw);
      this.flashlightLight.position.set(fx, fy, fz);
      this.flashlightTarget.position.set(fx + fwdX * 16, fy - 1.2, fz + fwdZ * 16);
    }
    // Decay bar buzz smoothly
    if (this.barDrunkLevel > 0) {
      this.barDrunkLevel = Math.max(0, this.barDrunkLevel - dt * 0.015);
    }
    // Auto-save every 45 seconds during active play
    if (this.phase === 'playing') {
      this.autoSaveTimer += dt;
      if (this.autoSaveTimer >= 45) {
        this.autoSaveTimer = 0;
        this.saveGame(false);
      }
    }
    // Clean up expired event vehicles when far from player
    const px = this.playerVehicle ? this.playerVehicle.x : this.playerX;
    const pz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      if (!v.eventLife || v === this.playerVehicle || v.destroyed) continue;
      v.eventLife -= dt;
      if (v.eventLife <= 0 && Math.hypot(v.x - px, v.z - pz) > 75) {
        v.rig.group.removeFromParent();
        if (v.driverRig) v.driverRig.group.removeFromParent();
        this.vehicles.splice(i, 1);
      }
    }
    if (this.activeEventTimer > 0) {
      this.activeEventTimer -= dt;
      if (this.activeEventTimer <= 0) {
        this.activeEventLabel = null;
      }
    }

    // Nightclub spontaneous ambiance event when near the Bar at dusk/night
    if (this.timeOfDay !== 'day' && Math.hypot(px - -35, pz - -105) < 42) {
      this.barEventTimer -= dt;
      if (this.barEventTimer <= 0) {
        this.barEventTimer = 36 + Math.random() * 24;
        this.showToast('Đêm hội Sài Gòn Nightclub!', 'DJ tăng nhịp & khách VIP vừa ghé quán BAR', 'info');
      }
    }

    // Natural Random Street Event Director (max 1 active convoy/race at a time for 60 FPS!)
    this.eventSpawnTimer -= dt;
    if (this.eventSpawnTimer > 0) return;
    this.eventSpawnTimer = 42 + Math.random() * 34;

    const activeCount = this.vehicles.filter(
      (v) => v.eventGroup === 'priority' || v.eventGroup === 'touring' || v.eventGroup === 'racer' || v.eventGroup === 'funeral'
    ).length;
    if (activeCount >= 5) return;

    const isNight = this.timeOfDay === 'night';
    const roll = Math.random();
    // Pick a clean arterial road away from the center block
    const startIx = roll < 0.5 ? 0 : 4;
    const startIz = roll < 0.5 ? 2 : 0;
    const dx = roll < 0.5 ? 1 : 0;
    const dz = roll < 0.5 ? 0 : 1;
    const baseX = ROAD_COORDS[startIx];
    const baseZ = ROAD_COORDS[startIz];

    if (isNight && roll < 0.28) {
      // Night Street Racers + possible police patrol response
      const rColors = [0xff2d85, 0x22d3ee, 0xfacc15];
      const rTypes: VehicleType[] = ['jdm', 'supercar', 'sportbike'];
      for (let i = 0; i < 3; i++) {
        this.spawnConvoyUnit(rTypes[i], baseX - dx * i * 9, baseZ - dz * i * 9, dx, dz, startIx, startIz, {
          color: rColors[i],
          speed: 25 + i * 1.4,
          eventGroup: 'racer',
          life: 48,
        });
      }
      if (Math.random() < 0.65) {
        this.spawnConvoyUnit('police', baseX - dx * 32, baseZ - dz * 32, dx, dz, startIx, startIz, {
          speed: 26,
          isPolice: true,
          eventGroup: 'racer',
          hasSiren: true,
          life: 48,
        });
        this.activeEventLabel = 'Đêm Đua Xe · Công An Tuần Tra';
      } else {
        this.activeEventLabel = 'Nhóm Tụ Tập Đua Xe Ban Đêm';
      }
      this.activeEventTimer = 22;
    } else if (roll < 0.48) {
      // Touring Motorbike Convoy (Đoàn mô-tô đi phượt)
      const colors = [0xff6b2b, 0x0ea5e9, 0x22c55e, 0xfacc15];
      for (let i = 0; i < 4; i++) {
        this.spawnConvoyUnit(
          i % 2 === 0 ? 'sportbike' : 'bike',
          baseX - dx * i * 6.5,
          baseZ - dz * i * 6.5,
          dx,
          dz,
          startIx,
          startIz,
          { color: colors[i], speed: 17.5, eventGroup: 'touring', life: 54 }
        );
      }
      this.activeEventLabel = 'Đoàn Mô-Tô Đi Phượt';
      this.activeEventTimer = 20;
    } else if (roll < 0.60) {
      // Hỏa: Xe chữa cháy 114
      this.spawnConvoyUnit('firetruck', baseX, baseZ, dx, dz, startIx, startIz, {
        speed: 17.5,
        eventGroup: 'priority',
        priorityKind: 'fire',
        hasSiren: true,
        life: 52,
      });
      this.activeEventLabel = 'Xe Ưu Tiên: Chữa Cháy 114';
      this.activeEventTimer = 18;
    } else if (roll < 0.72) {
      // Công: Đoàn xe Quân sự / Kiểm sát có CSGT dẫn đường
      this.spawnConvoyUnit('police', baseX, baseZ, dx, dz, startIx, startIz, {
        speed: 16.5,
        isPolice: true,
        eventGroup: 'priority',
        priorityKind: 'military',
        hasSiren: true,
        life: 56,
      });
      this.spawnConvoyUnit('military', baseX - dx * 11, baseZ - dz * 11, dx, dz, startIx, startIz, {
        speed: 16.5,
        eventGroup: 'priority',
        priorityKind: 'military',
        hasSiren: true,
        life: 56,
      });
      this.spawnConvoyUnit('military', baseX - dx * 22, baseZ - dz * 22, dx, dz, startIx, startIz, {
        speed: 16.5,
        eventGroup: 'priority',
        priorityKind: 'military',
        hasSiren: true,
        life: 56,
      });
      this.activeEventLabel = 'Đoàn Xe Quân Sự · CSGT Dẫn Đường';
      this.activeEventTimer = 22;
    } else if (roll < 0.82) {
      // Thương: Xe cứu thương 115
      this.spawnConvoyUnit('ambulance', baseX, baseZ, dx, dz, startIx, startIz, {
        speed: 18,
        eventGroup: 'priority',
        priorityKind: 'ambulance',
        hasSiren: true,
        life: 50,
      });
      this.activeEventLabel = 'Xe Ưu Tiên: Cấp Cứu 115';
      this.activeEventTimer = 16;
    } else if (roll < 0.91) {
      // Cứu nạn / Hộ đê
      this.spawnConvoyUnit('rescue', baseX, baseZ, dx, dz, startIx, startIz, {
        speed: 15.5,
        eventGroup: 'priority',
        priorityKind: 'rescue',
        hasSiren: true,
        life: 52,
      });
      this.activeEventLabel = 'Xe Cứu Nạn · Hộ Đê Khẩn Cấp';
      this.activeEventTimer = 18;
    } else {
      // Đoàn xe tang nghi lễ (slow, dignified convoy with hazard lights)
      this.spawnConvoyUnit('hearse', baseX, baseZ, dx, dz, startIx, startIz, {
        speed: 7.5,
        eventGroup: 'funeral',
        priorityKind: 'hearse',
        hasSiren: false,
        life: 62,
      });
      this.spawnConvoyUnit('suv', baseX - dx * 9.5, baseZ - dz * 9.5, dx, dz, startIx, startIz, {
        color: 0x161820,
        speed: 7.5,
        eventGroup: 'funeral',
        life: 62,
      });
      this.activeEventLabel = 'Đoàn Xe Tang Nghi Lễ';
      this.activeEventTimer = 22;
    }
  }

  private updatePickupsAndMission(dt: number): void {
    const px = this.playerVehicle ? this.playerVehicle.x : this.playerX;
    const pz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;

    for (const pk of this.pickups) {
      if (!pk.alive) {
        pk.respawnTimer -= dt;
        if (pk.respawnTimer <= 0) {
          pk.alive = true;
          pk.mesh.visible = true;
        }
        continue;
      }
      pk.mesh.rotation.y += dt * 2.2;
      pk.mesh.position.y = Math.sin(this.elapsed * 3.2 + pk.x) * 0.2;
      if (Math.hypot(px - pk.x, pz - pk.z) < (this.playerVehicle ? 3.8 : 2.1)) {
        pk.alive = false;
        pk.respawnTimer = 28;
        pk.mesh.visible = false;
        if (pk.kind === 'cash') {
          this.addCash(pk.value, 'Nhặt Vali Tiền Mặt');
          this.audio.playPickup('cash');
        } else if (pk.kind === 'health') {
          this.health = Math.min(100, this.health + pk.value);
          this.showToast(`+${pk.value} Máu`, 'Hồi phục sức khỏe', 'info');
          this.audio.playPickup('heal');
        } else {
          this.armor = Math.min(100, this.armor + pk.value);
          this.showToast(`+${pk.value} Giáp`, 'Tăng khả năng chống đạn', 'info');
          this.audio.playPickup('heal');
        }
      }
    }

    for (const b of this.city.beaconMeshes) {
      b.group.visible = !this.activeMission;
      const s = 1 + Math.sin(this.elapsed * 3.5) * 0.08;
      b.ring.scale.set(s, s, 1);
    }

    for (const br of this.city.barrels) {
      if (!br.alive) {
        br.respawnTimer -= dt;
        if (br.respawnTimer <= 0) {
          br.alive = true;
          br.mesh.visible = true;
        }
      }
    }

    if (this.activeMission && this.phase === 'playing') {
      this.activeMission.timeLeft -= dt;
      if (this.activeMission.type === 'delivery') {
        if (Math.hypot(px - this.activeMission.targetX, pz - this.activeMission.targetZ) < 7.5) {
          if (this.activeMission.stage === 0) {
            this.activeMission.stage = 1;
            this.activeMission.progress = 1;
            this.activeMission.targetX = 140;
            this.activeMission.targetZ = -18;
            this.activeMission.objective = 'Giao kiện hàng về Quận 1';
            this.setMissionMarker(this.activeMission.targetX, this.activeMission.targetZ, 0x22ff99);
            this.addWantedHeat(90);
            this.audio.playPickup('cash');
            this.showToast('Đã Lấy Kiện Hàng!', 'Mang về Quận 1 ngay — cảnh sát đang đuổi!', 'mission');
          } else {
            this.completeMission();
            return;
          }
        }
      } else if (this.activeMission.type === 'escape') {
        this.activeMission.progress = Math.floor(40 - this.activeMission.timeLeft);
        if (this.activeMission.timeLeft <= 0) {
          this.completeMission();
          return;
        }
      }

      if (this.activeMission && this.activeMission.type !== 'escape' && this.activeMission.timeLeft <= 0) {
        this.showToast('Hết Giờ!', 'Nhiệm vụ thất bại — thử lại tại điểm đánh dấu', 'warn');
        this.activeMission = null;
        this.missionMarkerMesh.visible = false;
        this.clearMissionEnemies();
      }
    }

    // Store Robbery Spots (GTA 6 Hold-Ups)
    for (const s of this.city.stores) {
      if (s.cooldown > 0) s.cooldown = Math.max(0, s.cooldown - dt);
      const ready = s.cooldown <= 0;
      s.ring.visible = ready;
      if (ready) {
        const pulse = 1 + Math.sin(this.elapsed * 4.2 + s.x) * 0.1;
        s.ring.scale.set(pulse, pulse, 1);
      }
    }
    if (this.activeRobbery) {
      const rob = this.activeRobbery;
      if (this.playerVehicle || Math.hypot(this.playerX - rob.store.x, this.playerZ - rob.store.z) > 9.0) {
        this.showToast('Hủy Cướp Tiệm', 'Bạn đã rời khỏi khu vực quá sớm', 'info');
        this.activeRobbery = null;
      } else {
        rob.elapsed += dt;
        if (rob.elapsed >= rob.duration) {
          const st = rob.store;
          st.cooldown = 60;
          this.activeRobbery = null;
          this.savedStats.robberiesCompleted += 1;
          saveStats(this.savedStats);
          this.audio.playPickup('mission');
          this.addCash(st.reward, `Cướp thành công ${st.name}`);
          this.addWantedHeat(85);
          this.addCombo(500, 'Phi Vụ Cửa Hàng');
          this.alertNearbyCivilians(st.x, st.z, 34);
          this.triggerViceTok(`Nóng: ${st.name} vừa bị cướp trắng trợn!`, 680);
        }
      }
    }
  }

  private updateEffects(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        pt.mesh.visible = false;
        this.particlePool.push(pt.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      pt.vy -= 5.5 * dt;
      pt.mesh.scale.addScalar(pt.scaleRate * dt);
      (pt.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - pt.life / pt.maxLife);
    }

    for (let i = this.skidMarks.length - 1; i >= 0; i--) {
      const sk = this.skidMarks[i];
      sk.life -= dt;
      if (sk.life <= 0) {
        this.scene.remove(sk.mesh);
        this.skidMarks.splice(i, 1);
      }
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life += dt;
      if (sw.life >= sw.maxLife) {
        sw.mesh.visible = false;
        this.shockwavePool.push(sw.mesh);
        this.shockwaves.splice(i, 1);
        continue;
      }
      const t = sw.life / sw.maxLife;
      sw.mesh.scale.setScalar(1 + t * 9.5);
      (sw.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - t);
    }

    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const tr = this.tracers[i];
      tr.life -= dt;
      if (tr.life <= 0) {
        tr.line.visible = false;
        this.tracerPool.push(tr.line);
        this.tracers.splice(i, 1);
      }
    }

    // Staggered chain explosions queue (smooth frame pacing!)
    for (let i = this.pendingExplosions.length - 1; i >= 0; i--) {
      const pe = this.pendingExplosions[i];
      pe.delay -= dt;
      if (pe.delay <= 0) {
        this.pendingExplosions.splice(i, 1);
        this.triggerExplosion(pe.x, pe.z);
      }
    }

    // Dynamic explosion / lightning flash light fade
    if (this.flashLightTimer > 0) {
      this.flashLightTimer -= dt;
      if (this.flashLightTimer <= 0) {
        this.flashLight.intensity = 0;
      } else {
        this.flashLight.intensity *= Math.pow(0.08, dt);
      }
    }

    // Bouncing spinning metallic debris chunks
    for (let i = this.debrisList.length - 1; i >= 0; i--) {
      const db = this.debrisList[i];
      db.life -= dt;
      if (db.life <= 0) {
        db.mesh.visible = false;
        this.debrisPool.push(db.mesh);
        this.debrisList.splice(i, 1);
        continue;
      }
      db.vy -= 21 * dt;
      db.mesh.position.x += db.vx * dt;
      db.mesh.position.y += db.vy * dt;
      db.mesh.position.z += db.vz * dt;
      if (db.mesh.position.y < 0.14) {
        db.mesh.position.y = 0.14;
        db.vy = -db.vy * 0.36;
        db.vx *= 0.65;
        db.vz *= 0.65;
        db.rx *= 0.6;
        db.ry *= 0.6;
        db.rz *= 0.6;
      }
      db.mesh.rotation.x += db.rx * dt;
      db.mesh.rotation.y += db.ry * dt;
      db.mesh.rotation.z += db.rz * dt;
    }

    // Fade & recycle scorch decals
    for (let i = this.scorchMarks.length - 1; i >= 0; i--) {
      const sm = this.scorchMarks[i];
      sm.life -= dt;
      if (sm.life <= 0) {
        this.scene.remove(sm.mesh);
        this.scorchMarks.splice(i, 1);
      }
    }
  }

  private updateCamera(dt: number, nitroActive: boolean): void {
    if (this.phase === 'title') {
      this.titleOrbitAngle += dt * 0.085;
      const cx = 195 + Math.cos(this.titleOrbitAngle) * 86;
      const cz = -45 + Math.sin(this.titleOrbitAngle) * 92;
      this.camera.position.set(cx, 44 + Math.sin(this.elapsed * 0.28) * 5, cz);
      this.camera.lookAt(210, 18, 0);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 56, 4, dt);
      this.camera.updateProjectionMatrix();
      return;
    }

    // Multi-angle cinematic camera for 18s Car Wash & 16s Tuning Installation Trailers
    if (this.activeCinematic) {
      const cin = this.activeCinematic;
      const v = cin.vehicle;
      const p = cin.elapsed;
      let camAngle = p * 0.42;
      let radius = 7.4;
      let height = 2.4;
      let targetY = v.y + 1.05;
      if (cin.kind === 'wash') {
        if (p < 6) {
          camAngle = 0.55 + p * 0.25;
          radius = 6.8;
          height = 1.9;
        } else if (p < 12) {
          camAngle = -1.2 + (p - 6) * 0.45;
          radius = 6.2;
          height = 3.2;
        } else {
          camAngle = 1.6 + (p - 12) * 0.36;
          radius = 7.2;
          height = 2.15;
        }
      } else {
        if (p < 5) {
          camAngle = 0.7 + p * 0.2;
          radius = 6.9;
          height = 2.3;
        } else if (p < 11) {
          // Dramatic close-up of engine/nitro/armor dropping in with sparks
          camAngle = cin.tunePart === 'nitro' ? 2.6 + (p - 5) * 0.14 : -0.5 + (p - 5) * 0.16;
          radius = 4.6;
          height = 2.2;
          targetY = v.y + 1.25;
        } else {
          camAngle = 2.2 + (p - 11) * 0.4;
          radius = 7.5;
          height = 2.25;
        }
      }
      const desiredX = v.x + Math.sin(camAngle) * radius;
      const desiredZ = v.z + Math.cos(camAngle) * radius;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, desiredX, 4.5, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, v.y + height, 4.5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, desiredZ, 4.5, dt);
      this.camera.lookAt(v.x, targetY, v.z);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 48, 4, dt);
      this.camera.updateProjectionMatrix();
      return;
    }

    const inCar = !!this.playerVehicle;
    const px = inCar ? this.playerVehicle!.x : this.playerX;
    const py = inCar ? this.playerVehicle!.y : this.playerY;
    const pz = inCar ? this.playerVehicle!.z : this.playerZ;

    if (inCar && this.cameraMode === 'hood' && !this.vehicleAnim) {
      const v = this.playerVehicle!;
      const fwdX = -Math.sin(v.heading);
      const fwdZ = -Math.cos(v.heading);
      this.camera.position.set(px + fwdX * 0.4, py + (isTwoWheelerType(v.type) ? 1.55 : v.type === 'yacht' ? 4.2 : v.type === 'ambulance' || v.type === 'suv' ? 2.15 : 1.75), pz + fwdZ * 0.4);
      _lookAtPos.set(px + fwdX * 26, py + 1.35, pz + fwdZ * 26);
      this.camera.lookAt(_lookAtPos);
    } else {
      const aimingFoot = !inCar && this.isAiming;
      const inBoat = inCar && isWatercraftType(this.playerVehicle!.type);
      // Distance-based interior culling (68m) + smooth lower camera inside open-door Saigon shops!
      let activeInteriorCeiling = 0;
      for (const iz of this.city.interiors) {
        const dSq = (px - iz.centerX) * (px - iz.centerX) + (pz - iz.centerZ) * (pz - iz.centerZ);
        const vis = dSq < 68 * 68;
        if (iz.furnitureGroup.visible !== vis) iz.furnitureGroup.visible = vis;
        if (!inCar && px >= iz.minX && px <= iz.maxX && pz >= iz.minZ && pz <= iz.maxZ) {
          activeInteriorCeiling = iz.ceilingY;
        }
      }

      // Cinematic GTA 6 doorway camera orbit while opening door, carjacking, entering & exiting!
      const anim = this.vehicleAnim;
      let targetPivotX = px;
      let targetPivotY = py + (inCar ? 1.5 : this.isCrouching ? 1.12 : aimingFoot ? 1.66 : 1.58);
      let targetPivotZ = pz;
      let animTargetDist: number | null = null;
      if (anim) {
        const av = anim.vehicle;
        const outX = -Math.cos(av.heading);
        const outZ = Math.sin(av.heading);
        // Frame the left driver doorway, hollow interior, player, AND falling driver in one clean 3/4 side shot!
        targetPivotX = av.x + outX * 1.05;
        targetPivotY = av.y + (anim.isBoat ? 1.65 : 1.18);
        targetPivotZ = av.z + outZ * 1.05;
        const desiredYaw = normalizeAngle(av.heading - Math.PI * 0.34);
        const yawDiff = normalizeAngle(desiredYaw - this.targetCameraYaw);
        this.targetCameraYaw = normalizeAngle(this.targetCameraYaw + yawDiff * Math.min(1, dt * 6.5));
        this.targetCameraPitch = THREE.MathUtils.damp(this.targetCameraPitch, 0.24, 6, dt);
        animTargetDist = anim.hasDoors
          ? anim.phase === 'pulling_driver'
            ? 6.1
            : anim.phase === 'opening_door'
              ? 5.6
              : anim.phase === 'entering' || anim.phase === 'closing_door'
                ? 5.7
                : anim.phase === 'approaching'
                  ? 6.3
                  : 5.9
          : 6.4;
      }

      // Smooth GTA 5 spherical 360° camera look (negative pitch looks straight UP into sky!)
      const yawDamp = anim ? 10 : this.pointerLocked ? 30 : 24;
      const yawStep = normalizeAngle(this.targetCameraYaw - this.cameraYaw);
      this.cameraYaw = normalizeAngle(this.cameraYaw + yawStep * (1 - Math.exp(-yawDamp * dt)));
      this.cameraPitch = THREE.MathUtils.damp(this.cameraPitch, this.targetCameraPitch, yawDamp, dt);

      if (!this.camPivotInit) {
        this.camPivotX = targetPivotX;
        this.camPivotY = targetPivotY;
        this.camPivotZ = targetPivotZ;
        this.camPivotInit = true;
      } else {
        const pivotSpeed = anim ? 9 : inCar ? 14 : aimingFoot ? 22 : 16;
        this.camPivotX = THREE.MathUtils.damp(this.camPivotX, targetPivotX, pivotSpeed, dt);
        this.camPivotY = THREE.MathUtils.damp(this.camPivotY, targetPivotY, pivotSpeed, dt);
        this.camPivotZ = THREE.MathUtils.damp(this.camPivotZ, targetPivotZ, pivotSpeed, dt);
      }

      const curVehType = this.playerVehicle?.type;
      const targetDist =
        animTargetDist !== null
          ? animTargetDist
          : curVehType === 'yacht'
            ? this.cameraMode === 'far' ? 25.5 : 19.2
            : curVehType === 'bus'
              ? this.cameraMode === 'far' ? 18.0 : 13.8
              : curVehType === 'fishing_boat' || curVehType === 'ambulance'
                ? this.cameraMode === 'far' ? 16.5 : 12.2
                : inBoat
                  ? this.cameraMode === 'far' ? 18.2 : 13.0
                  : inCar
                    ? this.cameraMode === 'far' ? 14.5 : 10.2
                    : activeInteriorCeiling > 0
                      ? aimingFoot ? 2.6 : 3.6
                      : aimingFoot
                        ? 3.1
                        : this.isSwimming
                          ? 7.8
                          : 6.2;
      const targetShoulder = aimingFoot ? 0.92 : 0;
      this.camDist = THREE.MathUtils.damp(this.camDist, targetDist, anim ? 7.5 : aimingFoot ? 12 : 8, dt);
      this.camShoulderOffset = THREE.MathUtils.damp(this.camShoulderOffset, targetShoulder, 12, dt);

      const sinYaw = Math.sin(this.cameraYaw);
      const cosYaw = Math.cos(this.cameraYaw);
      const sinP = Math.sin(this.cameraPitch);
      const cosP = Math.cos(this.cameraPitch);
      const rightX = cosYaw;
      const rightZ = -sinYaw;

      let camX = this.camPivotX + sinYaw * cosP * this.camDist + rightX * this.camShoulderOffset;
      let camY = this.camPivotY + sinP * this.camDist;
      let camZ = this.camPivotZ + cosYaw * cosP * this.camDist + rightZ * this.camShoulderOffset;

      // Ground / water clearance when looking UP into the sky: smoothly shorten boom so camera stays above pavement while tilting all the way up!
      const minCamGroundY = inBoat
        ? this.city.getWaterSurfaceY(camX, camZ, this.elapsed) + 0.58
        : this.city.getGroundHeight(camX, camZ).y + 0.44;
      if (camY < minCamGroundY) {
        const denom = Math.min(-0.001, sinP * this.camDist);
        const t = THREE.MathUtils.clamp((minCamGroundY - this.camPivotY) / denom, 0.24, 1.0);
        camX = this.camPivotX + sinYaw * cosP * this.camDist * t + rightX * this.camShoulderOffset;
        camY = minCamGroundY;
        camZ = this.camPivotZ + cosYaw * cosP * this.camDist * t + rightZ * this.camShoulderOffset;
      }

      if (activeInteriorCeiling > 0 && camY > activeInteriorCeiling - 0.6) {
        camY = activeInteriorCeiling - 0.6;
      }

      _camTargetPos.set(camX, camY, camZ);
      if (!inBoat && activeInteriorCeiling === 0 && this.isInsideBuilding(_camTargetPos.x, _camTargetPos.z, 0.45, true)) {
        for (let step = 0.8; step >= 0.25; step -= 0.16) {
          const tx = this.camPivotX + sinYaw * cosP * this.camDist * step + rightX * this.camShoulderOffset;
          const tz = this.camPivotZ + cosYaw * cosP * this.camDist * step + rightZ * this.camShoulderOffset;
          if (!this.isInsideBuilding(tx, tz, 0.45, true)) {
            _camTargetPos.x = tx;
            _camTargetPos.z = tz;
            _camTargetPos.y = Math.max(minCamGroundY, this.camPivotY + sinP * this.camDist * step);
            break;
          }
        }
      }
      this.camera.position.copy(_camTargetPos);

      if (this.cameraShake > 0.005) {
        if (this.settings.cameraShake) {
          this.camera.position.x += (Math.random() - 0.5) * this.cameraShake * 1.4;
          this.camera.position.y += (Math.random() - 0.5) * this.cameraShake * 1.1;
        }
        this.cameraShake = THREE.MathUtils.damp(this.cameraShake, 0, 10, dt);
      }

      // True spherical look-ahead along exact camera view vector (sky-to-ground unobstructed!)
      const lookFwdX = -sinYaw * cosP;
      const lookFwdY = -sinP;
      const lookFwdZ = -cosYaw * cosP;
      _lookAtPos.set(
        this.camera.position.x + lookFwdX * 60,
        this.camera.position.y + lookFwdY * 60,
        this.camera.position.z + lookFwdZ * 60
      );
      this.camera.lookAt(_lookAtPos);
      if (this.barDrunkLevel > 0.02) {
        const s = this.barDrunkLevel;
        this.camera.rotation.z += Math.sin(this.elapsed * 1.9) * 0.045 * s;
      }
    }

    const baseFov = this.settings.fov;
    const spd = inCar ? Math.abs(this.playerVehicle!.speed) : 0;
    const focusZoom = this.focusActive ? -6 : 0;
    const aimZoom = !inCar && this.isAiming ? -16 : 0;
    this.explosionFovKick = THREE.MathUtils.damp(this.explosionFovKick, 0, 7.5, dt);
    const targetFov =
      (inCar ? baseFov + THREE.MathUtils.clamp(spd * 0.34, 0, 16) + (nitroActive ? 10 : this.slipstreaming ? 4 : 0) : baseFov - 2) +
      focusZoom +
      aimZoom +
      this.explosionFovKick;
    const nextFov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
    if (Math.abs(nextFov - this.camera.fov) > 0.08) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }

    // Subtle GTA 6 high-speed cornering roll/bank for tactile driving immersion
    const targetRoll = inCar ? -this.playerVehicle!.steerAngle * THREE.MathUtils.clamp(spd / 45, 0, 1) * 0.055 : 0;
    this.camRoll = THREE.MathUtils.damp(this.camRoll, targetRoll, 9, dt);
    if (Math.abs(this.camRoll) > 0.0005) this.camera.rotation.z += this.camRoll;

    // Coarse 12m shadow frustum snap cuts full-city shadow redraws in half while driving fast!
    const snapStep = 12.0;
    const snapX = Math.round(px / snapStep) * snapStep;
    const snapZ = Math.round(pz / snapStep) * snapStep;
    this.shadowMoved = snapX !== this.prevShadowSnapX || snapZ !== this.prevShadowSnapZ;
    this.prevShadowSnapX = snapX;
    this.prevShadowSnapZ = snapZ;
    this.sunLight.target.position.set(snapX, 0, snapZ);
    const offset = this.timeOfDay === 'day' ? [88, 128, -56] : this.timeOfDay === 'sunset' ? [108, 56, -82] : [-82, 118, 64];
    this.sunLight.position.set(snapX + offset[0], offset[1], snapZ + offset[2]);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const realDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    // Smooth 60 FPS bloom guard without mid-play framebuffer setSize() hitches!
    this.frameCounter += 1;
    if (!this.isSoftwareGl && this.phase === 'playing') {
      this.fpsAccum += realDt;
      this.fpsFrames += 1;
      if (this.fpsAccum >= 1.0) {
        const avgFps = this.fpsFrames / this.fpsAccum;
        this.fpsAccum = 0;
        this.fpsFrames = 0;
        if (avgFps < 46) {
          this.lowFpsStreak += 1;
          this.highFpsStreak = 0;
          if (!this.autoDisableBloom && this.settings.bloomEnabled && this.lowFpsStreak >= 1) {
            this.autoDisableBloom = true;
            this.lowFpsStreak = 0;
          }
        } else if (avgFps > 57 && this.autoDisableBloom && this.settings.bloomEnabled) {
          this.highFpsStreak += 1;
          this.lowFpsStreak = 0;
          if (this.highFpsStreak >= 4) {
            this.autoDisableBloom = false;
            this.highFpsStreak = 0;
          }
        }
      }
    }

    // Focus Mode (C) slow-mo time scale!
    if (this.phase === 'playing') {
      if (this.focusActive) {
        this.focus -= realDt * 24;
        if (this.focus <= 0) {
          this.focus = 0;
          this.focusActive = false;
        }
      } else {
        this.focus = Math.min(100, this.focus + realDt * 12);
      }
    }
    const hitstopScale = this.hitstopTimer > 0 ? 0.14 : 1.0;
    if (this.hitstopTimer > 0) this.hitstopTimer = Math.max(0, this.hitstopTimer - realDt);
    this.damageFlash = THREE.MathUtils.damp(this.damageFlash, 0, 4.5, realDt);
    const timeScale =
      (this.phase === 'playing'
        ? this.weaponWheelOpen
          ? 0.25
          : this.focusActive
            ? 0.45
            : 1.0
        : 1.0) * hitstopScale;
    const dt = realDt * timeScale;
    this.elapsed += dt;

    this.city.oceanUniforms.uTime.value = this.elapsed;
    this.updateLivingWorldProps(dt);

    let isDrifting = false;
    let nitroActive = false;
    let policeProx = 0;

    if (this.phase === 'playing' && !this.garageOpen && !this.washOpen && !this.showroomOpen && !this.barOpen) {
      this.fireCooldown = Math.max(0, this.fireCooldown - realDt);
      this.muzzleTimer = Math.max(0, this.muzzleTimer - realDt);
      this.hitmarkerTimer = Math.max(0, this.hitmarkerTimer - realDt);
      this.headshotTimer = Math.max(0, this.headshotTimer - realDt);
      this.killConfirmTimer = Math.max(0, this.killConfirmTimer - realDt);
      this.recoilKickArm = THREE.MathUtils.damp(this.recoilKickArm, 0, 14, realDt);
      this.reticleBloom = THREE.MathUtils.damp(this.reticleBloom, 0, 5.5, realDt);
      // Smooth Rockstar GTA 5 PC recoil recovery when not firing
      if (this.fireCooldown <= 0.02 && (this.recoilReturnPitch > 0.0005 || Math.abs(this.recoilReturnYaw) > 0.0005)) {
        const recP = this.recoilReturnPitch * Math.min(1, realDt * 9);
        const recY = this.recoilReturnYaw * Math.min(1, realDt * 9);
        this.targetCameraPitch = THREE.MathUtils.clamp(this.targetCameraPitch + recP, this.playerVehicle ? -0.58 : -1.15, 1.12);
        this.targetCameraYaw -= recY;
        this.recoilReturnPitch -= recP;
        this.recoilReturnYaw -= recY;
      }
      this.punchTimer = Math.max(0, this.punchTimer - realDt);
      this.npcInteractCooldown = Math.max(0, this.npcInteractCooldown - realDt);

      if (this.reloadTimer > 0) {
        this.reloadTimer -= realDt;
        if (this.reloadTimer <= 0) {
          this.reloadTimer = 0;
          this.magAmmo[this.weapon] = WEAPONS[this.weapon].magSize;
          this.emitHud();
        }
      }

      // Combo decay & payout
      if (this.comboTimer > 0) {
        this.comboTimer -= realDt;
        if (this.comboTimer <= 0 && this.comboPoints > 0) {
          const payout = Math.round(this.comboPoints * this.comboMultiplier * 0.65);
          this.addCash(payout, `Thưởng Combo x${this.comboMultiplier}`);
          this.comboPoints = 0;
          this.comboMultiplier = 1;
        }
      }

      // Always update exact center-ray hover detection so dot snaps red/white smoothly!
      this.validateAndTrackLockTarget(realDt);

      if (!this.weaponWheelOpen && (this.pointerDown || this.keys.has('KeyJ') || this.touchInput.fire)) {
        this.fireWeapon();
      }

      if (this.activeCinematic) {
        // Freeze manual vehicle/on-foot input during Wash/Tuning trailers
      } else if (this.vehicleAnim) {
        this.updateVehicleAnim(dt);
      } else if (this.playerVehicle) {
        const res = this.updatePlayerVehicle(dt);
        isDrifting = res.isDrifting;
        nitroActive = res.nitroActive;
      } else {
        this.updatePlayerOnFoot(dt);
      }
      this.updateEjectedDrivers(dt);

      const closestNpc = this.npcInteractCooldown <= 0 ? this.findClosestSocialNpc() : null;
      this.nearbyNpcPrompt = closestNpc
        ? {
            name: closestNpc.trait
              ? `${PED_PERSONALITY_LABELS[closestNpc.personality]} · ${PED_TRAIT_LABELS[closestNpc.trait]}`
              : PED_PERSONALITY_LABELS[closestNpc.personality],
            isThief: closestNpc.personality === 'thief',
            greetLabel: 'Chào hỏi',
            intimidateLabel: closestNpc.personality === 'thief' ? 'Hô đứng lại' : 'Hăm dọa',
          }
        : null;

      this.updateTrafficLights();
      this.updatePartnerAI(dt);
      policeProx = this.updateVehiclesAI(dt);
      this.updateRoadblocks(dt);
      this.updatePeds(dt);
      this.updatePickupsAndMission(dt);
      this.updateRandomWorldEvents(dt);
      this.updateFerryAndExpansion(dt);

      this.landmarkCheckTimer += realDt;
      if (this.landmarkCheckTimer >= 0.25) {
        this.landmarkCheckTimer = 0;
        this.checkLandmarks();
      }
    } else if (this.phase === 'title') {
      this.updateTrafficLights();
      this.updateVehiclesAI(dt * 0.85);
      this.updatePeds(dt * 0.7);
    }

    this.updateEffects(dt);
    this.updateCamera(realDt, nitroActive);
    this.updateAtmosphere(realDt);

    const spdNorm = this.playerVehicle
      ? Math.abs(this.playerVehicle.speed) / VEHICLE_SPECS[this.playerVehicle.type].maxSpeed
      : 0;
    this.audio.updateContinuous(
      !!this.playerVehicle,
      spdNorm,
      isDrifting,
      nitroActive,
      policeProx,
      dt,
      this.phase !== 'playing',
      this.playerVehicle ? isTwoWheelerType(this.playerVehicle.type) : false,
      this.focusActive || this.weaponWheelOpen,
      this.playerVehicle?.type === 'airboat'
    );

    if (this.toast) {
      this.toastTimer -= realDt;
      if (this.toastTimer <= 0) {
        this.toast = null;
        this.emitHud();
      }
    }

    if (this.viceTok) {
      this.viceTokTimer -= realDt;
      if (this.viceTokTimer <= 0) {
        this.viceTok = null;
        this.emitHud();
      }
    }

    this.hudTimer += realDt;
    const hudInterval = this.isAiming || this.crosshairTarget !== 'none' ? 0.06 : 0.22;
    if (this.hudTimer >= hudInterval) {
      this.hudTimer = 0;
      this.emitHud();
    }

    // Update shadows only on coarse frustum snap or at 2.5 Hz so high-speed driving stays silky smooth!
    if (
      !this.isSoftwareGl &&
      this.settings.shadowsEnabled &&
      (this.shadowMoved || this.frameCounter % 24 === 0)
    ) {
      this.renderer.shadowMap.needsUpdate = true;
    }

    if (this.composer && !this.isSoftwareGl && this.settings.bloomEnabled && !this.autoDisableBloom) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  public getMinimapFrame(): MinimapFrame {
    const entities: MinimapEntity[] = [
      { x: this.city.garagePos.x, z: this.city.garagePos.z, type: 'garage', color: '#4ade80' },
      { x: this.city.garageWashPos.x, z: this.city.garageWashPos.z, type: 'wash', color: '#38bdf8' },
      { x: this.city.showroomPos.x, z: this.city.showroomPos.z, type: 'showroom', color: '#fbbf24' },
      { x: this.city.barPos.x, z: this.city.barPos.z, type: 'bar', color: '#ff2d85' },
    ];
    if (this.nhEventKind !== 'none') {
      entities.push({ x: this.city.nhEvents.center.x, z: this.city.nhEvents.center.z, type: 'nh_event', color: '#ff4f9a' });
    }
    for (const rb of this.roadblocks) {
      if (rb.intact) {
        entities.push({ x: rb.x, z: rb.z, type: 'roadblock', color: '#f97316', heading: rb.rotY });
      }
    }
    for (const v of this.vehicles) {
      if (v === this.playerVehicle || v.destroyed) continue;
      entities.push({
        x: v.x,
        z: v.z,
        type: v.eventGroup === 'priority' || v.eventGroup === 'funeral'
          ? 'priority'
          : v.eventGroup === 'racer'
          ? 'racer'
          : v.eventGroup === 'touring'
          ? 'biker'
          : v.isPolice
          ? 'police'
          : isWatercraftType(v.type)
          ? 'boat'
          : v.isCashTruck
          ? 'cash_truck'
          : 'civilian',
        heading: v.heading,
      });
    }
    if (!this.playerVehicle) {
      entities.push({
        x: this.partnerX,
        z: this.partnerZ,
        type: 'partner',
        color: this.character === 'lucia' ? '#199fb5' : '#ff4f7a',
      });
    }
    for (const st of this.city.stores) {
      if (st.cooldown <= 0) {
        entities.push({ x: st.x, z: st.z, type: 'store', color: '#ffc83d' });
      }
    }
    for (const p of this.peds) {
      if (!p.alive) continue;
      entities.push({
        x: p.x,
        z: p.z,
        type: p.isEnemy ? 'target' : p.personality === 'thief' ? 'thief' : 'ped',
      });
    }
    for (const pk of this.pickups) {
      if (!pk.alive) continue;
      entities.push({
        x: pk.x,
        z: pk.z,
        type: pk.kind === 'cash' ? 'pickup_cash' : pk.kind === 'health' ? 'pickup_health' : 'pickup_armor',
      });
    }
    if (!this.activeMission) {
      for (const b of this.city.beaconMeshes) {
        entities.push({
          x: b.info.x,
          z: b.info.z,
          type: 'beacon',
          color: `#${b.info.color.toString(16).padStart(6, '0')}`,
        });
      }
      } else if (this.activeMission.type !== 'escape') {
        entities.push({
          x: this.activeMission.targetX,
          z: this.activeMission.targetZ,
          type: 'mission_target',
          color: '#f7c948',
        });
      }

    // Southern Expansion minimap landmarks & live moving Ferry icon
    entities.push(
      { x: 0, z: (FERRY_NHABE_WAIT_MIN_Z + FERRY_NHABE_WAIT_MAX_Z) / 2, type: 'ferry_terminal', color: '#38bdf8' },
      { x: 0, z: (FERRY_BK_WAIT_MIN_Z + FERRY_BK_WAIT_MAX_Z) / 2, type: 'ferry_terminal', color: '#38bdf8' },
      { x: 0, z: this.city.expansion.ferry.z, type: 'ferry', color: '#facc15' },
      { x: MONKEY_ISLAND_POS.x, z: MONKEY_ISLAND_POS.z, type: 'monkey_island', color: '#a16207' },
      { x: MEMORIAL_POS.x, z: MEMORIAL_POS.z, type: 'memorial', color: '#ef4444' },
      { x: BEACH_304_POS.x, z: BEACH_304_POS.z, type: 'beach_304', color: '#06b6d4' }
    );

    return {
      playerX: this.playerVehicle ? this.playerVehicle.x : this.playerX,
      playerZ: this.playerVehicle ? this.playerVehicle.z : this.playerZ,
      playerHeading: this.playerVehicle ? this.playerVehicle.heading : this.playerHeading,
      cameraYaw: this.cameraYaw,
      wantedStars: this.wantedStars,
      entities,
      worldHalfSize: this.city.worldHalfSize,
      beachX: this.city.beachX,
      roadCoords: this.city.roadCoords,
      islandPos: this.city.islandPos,
      riverBounds: this.city.riverBounds,
      bridgeZs: this.city.bridgeZs,
      landmark81: this.city.landmark81,
    };
  }

  private emitHud(): void {
    const nearbyCar = !this.playerVehicle ? this.getNearestEnterableVehicle(9.2) : null;
    const px = this.playerVehicle ? this.playerVehicle.x : this.playerX;
    const pz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
    let activeMissionState: ActiveMissionState | null = null;
    if (this.activeMission) {
      activeMissionState = {
        type: this.activeMission.type,
        title: this.activeMission.title,
        objective: this.activeMission.objective,
        timeLeft: Math.max(0, this.activeMission.timeLeft),
        progress: this.activeMission.progress,
        total: this.activeMission.total,
        targetDist: Math.round(Math.hypot(px - this.activeMission.targetX, pz - this.activeMission.targetZ)),
        reward: this.activeMission.reward,
      };
    }

    const lockedTargetHud: LockedTargetHud | null = null;

    const nearStore = this.getNearbyStore();
    const nearbyStoreHud: NearbyStoreHud | null = nearStore
      ? {
          name: nearStore.name,
          reward: nearStore.reward,
          ready: nearStore.cooldown <= 0,
          cooldown: Math.ceil(nearStore.cooldown),
        }
      : null;
    const activeRobberyHud: StoreRobberyHud | null = this.activeRobbery
      ? {
          name: this.activeRobbery.store.name,
          progress: THREE.MathUtils.clamp(this.activeRobbery.elapsed / this.activeRobbery.duration, 0, 1),
          reward: this.activeRobbery.store.reward,
        }
      : null;
    const cashTruck = this.vehicles.find((v) => v.isCashTruck && !v.destroyed);
    const cashTruckDist = cashTruck ? Math.round(Math.hypot(px - cashTruck.x, pz - cashTruck.z)) : null;

    const tier = WANTED_TIERS[this.wantedStars] ?? WANTED_TIERS[0];
    const neededCooldown = Math.max(1, tier.escapeSeconds);
    this.onHudUpdate({
      phase: this.phase,
      timeOfDay: this.timeOfDay,
      weather: this.weather,
      character: this.character,
      cameraMode: this.cameraMode,
      health: Math.round(this.health),
      armor: Math.round(this.armor),
      stamina: Math.round(this.stamina),
      focus: Math.round(this.focus),
      focusActive: this.focusActive,
      cash: Math.round(this.cash),
      followers: this.savedStats.followers,
      wantedStars: this.wantedStars,
      wantedTierLabel: tier.label,
      wantedCooling: this.wantedCooling,
      wantedCooldownProgress: this.wantedCooling
        ? THREE.MathUtils.clamp(this.wantedEscapeTimer / neededCooldown, 0, 1)
        : 0,
      inVehicle: !!this.playerVehicle,
      inWatercraft: this.playerVehicle ? isWatercraftType(this.playerVehicle.type) : false,
      isSwimming: this.isSwimming,
      waterFlooded: this.waterFlooded,
      vehicleName: this.playerVehicle ? VEHICLE_SPECS[this.playerVehicle.type].name : '',
      vehicleHealth: this.playerVehicle
        ? Math.round((this.playerVehicle.health / this.playerVehicle.maxHealth) * 100)
        : 100,
      speedKmh: this.playerVehicle ? Math.round(Math.abs(this.playerVehicle.speed) * 3.8) : 0,
      nitro: Math.round(this.nitro),
      isDrifting: this.playerVehicle
        ? (this.keys.has('Space') || this.touchInput.brake) && Math.abs(this.playerVehicle.speed) > 9
        : false,
      slipstreaming: this.slipstreaming,
      airborneTime: this.playerVehicle ? this.playerVehicle.airTime : 0,
      comboPoints: Math.round(this.comboPoints),
      comboMultiplier: this.comboMultiplier,
      comboTimer: this.comboTimer,
      canEnterVehicle: !!nearbyCar,
      nearbyVehicleName: nearbyCar ? VEHICLE_SPECS[nearbyCar.type].name : '',
      nearbyVehicleHasDriver: Boolean(nearbyCar && nearbyCar.driverRig && nearbyCar.driverAlive !== false),
      nearGarage: this.isNearGarage() && !!this.playerVehicle,
      nearWashBay: this.isNearWashBay() && !!this.playerVehicle,
      nearShowroom: this.isNearShowroom(),
      nearBar: this.isNearBarCounter() || this.isNearBarDanceFloor(),
      barZone: this.isNearBarCounter() ? 'counter' : this.isNearBarDanceFloor() ? 'dance' : 'none',
      washActive: Boolean(this.activeCinematic && this.activeCinematic.kind === 'wash'),
      vehicleDirt: this.playerVehicle ? Math.round(this.playerVehicle.dirtLevel ?? 0) : 0,
      activeEventLabel: this.activeEventLabel,
      nguyenHueEvent: this.getNguyenHueEventInfo(),
      nearbyStore: nearbyStoreHud,
      activeRobbery: activeRobberyHud,
      nearbyMission: this.getNearbyBeacon(),
      activeMission: activeMissionState,
      weapon: this.weapon,
      weaponWheelOpen: this.weaponWheelOpen,
      ammo: this.ammo,
      magAmmo: this.magAmmo[this.weapon],
      magSize: WEAPONS[this.weapon].magSize,
      isReloading: this.reloadTimer > 0,
      isAiming: this.isAiming && !this.playerVehicle,
      isPunching: this.punchTimer > 0,
      isCrouching: this.isCrouching && !this.playerVehicle,
      headlightsOn: this.headlightsOn,
      pointerLocked: this.pointerLocked,
      hitmarkerActive: this.hitmarkerTimer > 0,
      headshotActive: this.headshotTimer > 0,
      killConfirmActive: this.killConfirmTimer > 0,
      damageFlash: Number(this.damageFlash.toFixed(2)),
      crosshairTarget: this.crosshairTarget,
      chopperHud:
        this.chopper && this.chopper.group.visible && !this.chopperCrashing && this.chopperRespawnTimer <= 0
          ? {
              hp: Math.max(0, Math.round(this.chopperHp)),
              maxHp: this.chopperMaxHp,
              leftGunnerAlive: this.leftGunnerAlive,
              rightGunnerAlive: this.rightGunnerAlive,
              sniperLocking: this.rightGunnerAlive && this.rightGunnerAimTimer > 0,
            }
          : null,
      reticleBloom: Number(this.reticleBloom.toFixed(2)),
      lockedTarget: lockedTargetHud,
      cashTruckDist,
      viceTok: this.viceTok,
      radioStation: this.radioStation,
      muted: this.audio.isMuted(),
      toast: this.toast,
      savedStats: { ...this.savedStats },
      districtName:
        (!this.playerVehicle
          ? this.city.interiors.find((iz) => px >= iz.minX && px <= iz.maxX && pz >= iz.minZ && pz <= iz.maxZ)?.name
          : undefined) ?? this.city.getDistrictName(px, pz),
      bustedProgress: this.bustedProgress,
      garageOpen: this.garageOpen,
      washOpen: this.washOpen,
      showroomOpen: this.showroomOpen,
      barOpen: this.barOpen,
      barDancing: this.barDancing,
      barDrunkLevel: this.barDrunkLevel,
      phoneOpen: this.phoneOpen,
      phoneMessages: [...this.phoneMessages],
      cameraModeActive: this.cameraModeActive,
      flashlightOn: this.flashlightOn,
      gameDay: this.gameDay,
      gameMinute: Math.floor(this.gameMinute),
      gameTimeLabel: this.formatGameClock().label,
      gamePeriodLabel: this.formatGameClock().period,
      cinematic: this.getCinematicHud(),
      testDrive: this.testDriveState
        ? {
            vehicleName: VEHICLE_SPECS[this.testDriveState.vehicle.type].name,
            timeLeft: this.testDriveState.timeLeft,
            total: this.testDriveState.total,
          }
        : null,
      ferry: this.getFerryHudState(),
      ownedVehicles: [...this.ownedVehicles],
      hasSave: this.hasSave,
      saveSummary: this.saveSummary,
      upgrades: { ...this.upgrades },
      discoveredCount: this.discoveredLandmarks.size,
      totalLandmarks: SAIGON_LANDMARKS.length,
      nearbyNpcPrompt: this.nearbyNpcPrompt,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('mouseup', this.handleMouseUp);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    canvas.removeEventListener('mousedown', this.handleMouseDown);
    canvas.removeEventListener('pointerleave', this.handlePointerLeave);
    canvas.removeEventListener('contextmenu', this.handleContextMenu);
    canvas.removeEventListener('wheel', this.handleWheel);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    if (document.pointerLockElement === canvas) document.exitPointerLock?.();
    this.sharedSkidMat.dispose();
    this.sharedScorchGeo.dispose();
    this.sharedScorchMat.dispose();
    this.sharedDebrisGeo.dispose();
    this.sharedDebrisMat.dispose();
    for (const m of this.particlePool) {
      (m.material as THREE.Material).dispose();
    }
    this.particlePool.length = 0;
    for (const ln of this.tracerPool) {
      ln.geometry.dispose();
      (ln.material as THREE.Material).dispose();
    }
    this.tracerPool.length = 0;
    this.rainLines.geometry.dispose();
    (this.rainLines.material as THREE.Material).dispose();
    this.dustMotes.geometry.dispose();
    (this.dustMotes.material as THREE.Material).dispose();
    (this.sunHalo.material as THREE.SpriteMaterial).map?.dispose();
    this.sunHalo.material.dispose();
    this.currentEnvRT?.dispose();
    this.pmremGenerator.dispose();
    this.composer?.dispose();
    this.textures.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) this.container.removeChild(canvas);
  }
}
