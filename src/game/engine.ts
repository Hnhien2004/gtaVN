import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ViceAudioEngine } from './audio';
import { BarrelEntity, buildViceCity, BuiltCity, ROAD_COORDS, StoreSpot } from './city';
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
import { createProceduralTextures, createSkyGradientTexture, ProceduralTexturePack } from './textures';
import {
  ActiveMissionState,
  CameraMode,
  CharacterId,
  CHARACTERS,
  GamePhase,
  HudSnapshot,
  HudToast,
  isWatercraftType,
  LockedTargetHud,
  MinimapEntity,
  MinimapFrame,
  MissionBeaconInfo,
  MissionType,
  NearbyStoreHud,
  PED_PERSONALITY_LABELS,
  PED_TRAIT_LABELS,
  PedPersonality,
  PedTrait,
  RADIO_STATIONS,
  RadioStationId,
  SAIGON_LANDMARKS,
  SavedStats,
  StoreRobberyHud,
  TimeOfDay,
  TouchInputState,
  VEHICLE_SPECS,
  VehicleType,
  VehicleUpgrades,
  ViceTokEvent,
  WANTED_TIERS,
  WeaponId,
  WEAPONS,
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
  aiNextIx: number;
  aiNextIz: number;
  aiPrevIx: number;
  aiPrevIz: number;
  aiStuckTimer?: number;
  seaWaypoints?: Array<[number, number]>;
  seaWpIdx?: number;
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
const GARAGE_COLORS = [0xff3b5c, 0x19c2b8, 0xf5b324, 0x9b5de5, 0x00e5ff, 0x22c55e, 0xf4f4f8];

const _vec3 = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _camTargetPos = new THREE.Vector3();
const _lookAtPos = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _muzzlePos = new THREE.Vector3();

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
  private pmremGenerator: THREE.PMREMGenerator;
  private currentEnvRT: THREE.WebGLRenderTarget | null = null;

  // Game State
  private phase: GamePhase = 'title';
  private timeOfDay: TimeOfDay = 'day';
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
  private punchTimer = 0;
  private punchSide: 1 | -1 = 1;
  private lockedTarget: { kind: 'ped' | 'barrel'; ref: PedEntity | BarrelEntity } | null = null;
  private isAiming = false;
  private isCrouching = false;
  private isSwimming = false;
  private swimPhase = 0;
  private waterFlooded = false;
  private floodedToastShown = false;
  private splashCooldown = 0;
  private sprintToggled = false;
  private rollTimer = 0;
  private rollCooldown = 0;
  private rollDirX = 0;
  private rollDirZ = 0;
  private headlightsOn = true;
  private settings: GameSettings = loadSettings();
  private radioStation: RadioStationId = this.settings.defaultRadio;
  private savedStats: SavedStats = loadStats();
  private garageOpen = false;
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
    this.renderer.toneMappingExposure = 0.92;
    const initialDpr = this.isSoftwareGl
      ? 1
      : Math.max(0.5, Math.min(window.devicePixelRatio, 1.35) * this.settings.renderScale);
    this.renderer.setPixelRatio(initialDpr);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.settings.shadowsEnabled;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.setSize(width, height);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.5, 1200);

    // GPU-only selective UnrealBloom post-processing (high threshold so matte surfaces never wash out!)
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.floor(width / 2), Math.floor(height / 2)),
        0.2,
        0.36,
        1.38
      );
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    }

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.pmremGenerator.compileEquirectangularShader();

    this.hemiLight = new THREE.HemisphereLight(0xff9e92, 0x2f223f, 0.38);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffb26b, 1.6);
    this.sunLight.position.set(165, 62, -105);
    this.sunLight.castShadow = !this.isSoftwareGl && this.settings.shadowsEnabled;
    const shadowSize = 1024;
    this.sunLight.shadow.mapSize.width = shadowSize;
    this.sunLight.shadow.mapSize.height = shadowSize;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 360;
    const d = 72;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.035;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.fillLight = new THREE.DirectionalLight(0x5ec6ff, 0.28);
    this.fillLight.position.set(-120, 60, 90);
    this.scene.add(this.fillLight);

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
      new THREE.CircleGeometry(48, 32),
      new THREE.MeshBasicMaterial({ color: 0xffd07d, fog: false })
    );
    this.sunDisc.position.set(420, 58, -160);
    this.sunDisc.lookAt(0, 20, 0);
    this.scene.add(this.sunDisc);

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
        if (this.garageOpen) {
          if (e.code === 'Escape' || e.code === 'KeyP') {
            this.closeGarage();
          }
          return;
        }
        const kb = this.settings.keybinds;
        if (!e.repeat) {
          if (e.code === kb.sprint && this.settings.sprintMode === 'toggle' && !this.playerVehicle) {
            this.sprintToggled = !this.sprintToggled;
          }
          if (e.code === kb.enterVehicle) this.toggleVehicle();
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
          if (e.code === 'KeyM') this.toggleMute();

          if (this.playerVehicle) {
            // Vehicle context controls (GTA 6 standard)
            if (e.code === kb.radio) this.cycleRadio();
            if (e.code === kb.horn) this.audio.playHorn();
            if (e.code === kb.headlights) this.toggleHeadlights();
            if (e.code === kb.interact && this.isNearGarage()) this.useGarage();
          } else {
            // On-foot context controls (GTA 6 standard)
            if (e.code === kb.headlights && this.nearbyNpcPrompt) {
              this.interactWithNpc('greet');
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
        if (e.code === 'KeyP' || e.code === 'Escape') {
          if (this.weaponWheelOpen) {
            this.weaponWheelOpen = false;
            this.emitHud();
          } else {
            this.togglePause();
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
        // Request pointer lock cleanly on left-click only when not already holding ADS right-click
        if (
          this.settings.mouseMode === 'pointer_lock' &&
          !this.pointerLocked &&
          !this.rightMouseDrag &&
          !this.isAiming
        ) {
          try {
            const maybePromise = this.renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
            maybePromise?.catch?.(() => {
              // Fallback smoothly to free 360° hover mouse look when pointer lock is unavailable
            });
          } catch {
            // Ignore pointer lock restriction errors
          }
        }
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
      } else if (this.settings.mouseMode === 'pointer_lock') {
        if (e.movementX !== 0 || e.movementY !== 0) {
          dx = THREE.MathUtils.clamp(e.movementX, -160, 160);
          dy = THREE.MathUtils.clamp(e.movementY, -160, 160);
          applyLook = true;
        } else if (this.lastHoverPointerValid) {
          dx = THREE.MathUtils.clamp(e.clientX - this.lastPointerX, -160, 160);
          dy = THREE.MathUtils.clamp(e.clientY - this.lastPointerY, -160, 160);
          applyLook = true;
        }
        this.lastHoverPointerValid = true;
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
        const minPitch = this.playerVehicle ? -0.54 : -0.88; // Negative = look UP into sky!
        const maxPitch = this.playerVehicle ? 1.02 : 1.12;  // Positive = look DOWN at street!
        this.targetCameraYaw -= dx * yawScale * sens;
        this.targetCameraPitch = THREE.MathUtils.clamp(
          this.targetCameraPitch + dy * pitchScale * sens * invY,
          minPitch,
          maxPitch
        );
        this.lastMouseMoveTime = this.elapsed;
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
      this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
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

    this.lastTime = performance.now();
    this.emitHud();
    this.tick();
  }

  private populateWorld(): void {
    // Parked Hero Supercar, Bike, Convertible, Muscle & Truck (empty until player hops in)
    const heroSpots: Array<[VehicleType, number, number, number, number]> = [
      ['supercar', 143.5, 38, 0, 0xff3b5c],
      ['bike', 146.5, 33.5, 0.25, 0xff6b2b],
      ['convertible', 136.5, 16, Math.PI, 0x19c2b8],
      ['muscle', 74, -4, 0, 0x263869],
      ['truck', -66.5, 62, 0, 0xf5b324],
    ];
    for (const [t, hx, hz, hh, hc] of heroSpots) {
      const hv = this.spawnVehicle(t, hx, hz, hh, hc, false);
      hv.isParked = true;
    }

    // Roaming GTA 6 Armored Cash Truck (Gold Securicor Event)
    const cashTruck = this.spawnVehicle('truck', 70 - 3.4, 28, Math.PI, 0xfbbf24, false);
    cashTruck.isCashTruck = true;
    cashTruck.maxHealth = 180;
    cashTruck.health = 180;
    cashTruck.aiSpeed = 11;
    this.assignInitialGridRoute(cashTruck, 3, 2, 0, 1);
    this.assignNpcDriver(cashTruck, { shirt: 0x1e293b, pants: 0x0f172a, isGuard: true });

    // Living Saigon Traffic (Heavy motorbikes ~40%, green/yellow taxis, Saigon buses, cars)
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
      { type: 'bike', ix: 4, iz: 2, dx: 0, dz: -1, offset: 22 },
      { type: 'bike', ix: 4, iz: 1, dx: 0, dz: 1, offset: 26 },
      { type: 'bus', ix: 4, iz: 3, dx: 0, dz: -1, offset: 32, color: 0x168a4b },
      { type: 'convertible', ix: 4, iz: 0, dx: -1, dz: 0, offset: 30, isTaxi: true, color: 0x159c52 },
      { type: 'bike', ix: 3, iz: 2, dx: 0, dz: -1, offset: 38 },
      { type: 'muscle', ix: 3, iz: 1, dx: -1, dz: 0, offset: 28, isTaxi: true, color: 0xf4b91a },
      { type: 'bike', ix: 3, iz: 3, dx: 1, dz: 0, offset: 30 },
      { type: 'convertible', ix: 2, iz: 2, dx: 1, dz: 0, offset: 25, isTaxi: true, color: 0x159c52 },
      { type: 'bus', ix: 2, iz: 1, dx: 0, dz: 1, offset: 34, color: 0x168a4b },
      { type: 'bike', ix: 2, iz: 3, dx: 0, dz: -1, offset: 32 },
      { type: 'muscle', ix: 1, iz: 2, dx: -1, dz: 0, offset: 30 },
      { type: 'bike', ix: 1, iz: 1, dx: 0, dz: -1, offset: 26 },
      { type: 'truck', ix: 1, iz: 3, dx: 1, dz: 0, offset: 32 },
      { type: 'bike', ix: 0, iz: 2, dx: 0, dz: 1, offset: 28 },
      { type: 'convertible', ix: 0, iz: 4, dx: 1, dz: 0, offset: 32 },
      { type: 'bike', ix: 3, iz: 4, dx: 1, dz: 0, offset: 30 },
      { type: 'bike', ix: 2, iz: 0, dx: 1, dz: 0, offset: 24 },
      { type: 'supercar', ix: 3, iz: 2, dx: -1, dz: 0, offset: 42 },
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
        (ts.type === 'bike'
          ? bikeColors[i % bikeColors.length]
          : carColors[i % carColors.length]);
      const v = this.spawnVehicle(ts.type, sx, sz, heading, col, false, false, Boolean(ts.isTaxi));
      v.aiSpeed = ts.type === 'bus' ? 9.5 : ts.type === 'bike' ? 14.5 + (i % 3) * 1.5 : 11.8 + (i % 3) * 2.0;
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
      ['jetski', 197, -84.5, -Math.PI / 2, 0xff6b2b],
      ['speedboat', 198, -71.5, -Math.PI / 2, 0xf5b942],
    ];
    for (const [bt, bx, bz, bh, bc] of heroBoats) {
      const bv = this.spawnVehicle(bt, bx, bz, bh, bc, false);
      bv.isParked = true;
      bv.y = this.city.getWaterSurfaceY(bx, bz, 0);
      bv.rig.group.position.set(bx, bv.y, bz);
    }

    // Cruising Saigon River Vessels passing cleanly UNDER Cầu Ba Son!
    const aiBoat1 = this.spawnVehicle('speedboat', 214, -40, Math.PI, 0xf5b942, false);
    aiBoat1.aiSpeed = 15;
    aiBoat1.seaWaypoints = [
      [212, -145], [212, -65], [212, 35], [212, 120], [238, 120], [238, -145],
    ];
    aiBoat1.seaWpIdx = 2;
    this.assignNpcDriver(aiBoat1, { shirt: 0xf1f5f9, pants: 0x0ea5e9 });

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
      flagTex: isWatercraftType(type) ? this.textures.vietnamFlag : undefined,
    });
    const isBoat = isWatercraftType(type);
    const spawnY = isBoat ? this.city.getWaterSurfaceY(x, z, 0) : 0.04;
    rig.group.position.set(x, spawnY, z);
    rig.group.rotation.y = heading;
    this.updateVehicleLightsForTime(rig);
    this.scene.add(rig.group);
    const maxH = isSwat ? 240 : isPolice ? 135 : type === 'bike' || type === 'jetski' ? 95 : 150;
    const entity: VehicleEntity = {
      id: this.nextVehicleId++,
      type,
      rig,
      x,
      y: 0.04,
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
    const nearBase = this.timeOfDay === 'day' ? 130 : this.timeOfDay === 'sunset' ? 110 : 90;
    const farBase = this.timeOfDay === 'day' ? 490 : this.timeOfDay === 'sunset' ? 460 : 420;
    const color = this.timeOfDay === 'sunset' ? 0xbd626f : this.timeOfDay === 'day' ? 0x7cbbe8 : 0x0f0d26;
    this.scene.fog = new THREE.Fog(color, nearBase * scale, farBase * scale);
  }

  private updateViceEnvironment(mode: TimeOfDay): void {
    const envScene = new THREE.Scene();
    const tex = createSkyGradientTexture(mode);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(20, 16, 12),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide })
    );
    envScene.add(dome);
    // Add bright sun/horizon reflection panels for crisp GTA 6 glass & car clearcoat gleam!
    const panelGeo = new THREE.PlaneGeometry(14, 4);
    const panelCol = mode === 'day' ? 0xfff6dd : mode === 'sunset' ? 0xffae66 : 0xff4da6;
    const panelMat = new THREE.MeshBasicMaterial({ color: panelCol, side: THREE.DoubleSide });
    const panel = new THREE.Mesh(panelGeo, panelMat);
    panel.position.set(10, 6, -12);
    panel.lookAt(0, 0, 0);
    envScene.add(panel);

    const accentGeo = new THREE.PlaneGeometry(12, 3);
    const accentCol = mode === 'day' ? 0xd9f2ff : mode === 'sunset' ? 0xff4f88 : 0x38bdf8;
    const accentMat = new THREE.MeshBasicMaterial({ color: accentCol, side: THREE.DoubleSide });
    const accent = new THREE.Mesh(accentGeo, accentMat);
    accent.position.set(-11, 3, 10);
    accent.lookAt(0, 0, 0);
    envScene.add(accent);

    const groundColor = mode === 'day' ? 0x26485c : mode === 'sunset' ? 0x2b1a33 : 0x080716;
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshBasicMaterial({ color: groundColor })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -4;
    envScene.add(ground);

    if (this.currentEnvRT) this.currentEnvRT.dispose();
    this.currentEnvRT = this.pmremGenerator.fromScene(envScene, 0.03);
    this.scene.environment = this.currentEnvRT.texture;
    this.scene.environmentIntensity = mode === 'day' ? 0.78 : mode === 'sunset' ? 0.85 : 0.56;
    tex.dispose();
    dome.geometry.dispose();
    (dome.material as THREE.Material).dispose();
    panelGeo.dispose();
    panelMat.dispose();
    accentGeo.dispose();
    accentMat.dispose();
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
    this.rollTimer = 0.42;
    this.rollCooldown = 0.78;
    this.isCrouching = false;
    this.audio.playRoll();
    this.spawnParticle(this.playerX, this.playerY + 0.3, this.playerZ, 0xd8dce8, 0, 1.2, 0, 0.35, 0.7, 1.2);
  }

  public startGame(): void {
    this.audio.unlock();
    if (this.phase === 'title' || this.phase === 'wasted' || this.phase === 'busted') {
      if (this.phase === 'wasted' || this.phase === 'busted') {
        this.resetPlayerAfterFail();
      }
      this.lastHoverPointerValid = false;
      this.phase = 'playing';
      this.showToast(
        'Chào mừng đến Sài Gòn VI · TP.HCM',
        'Quận 1 · Phố đi bộ Nguyễn Huệ · Cầu Ba Son · Landmark 81',
        'info'
      );
      this.emitHud();
    }
  }

  public restartGame(): void {
    this.audio.unlock();
    this.resetPlayerAfterFail();
    this.lastHoverPointerValid = false;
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

  public summonVehicle(): void {
    const heroCar = this.vehicles[0];
    if (!heroCar || this.playerVehicle === heroCar) {
      this.showToast('Đang lái xe riêng', 'Nhấn F để xuống xe trước khi gọi', 'info');
      return;
    }
    const sx = this.playerX + Math.cos(this.playerHeading) * 4.5;
    const sz = this.playerZ - Math.sin(this.playerHeading) * 4.5;
    if (this.isInsideBuilding(sx, sz, 2.2)) {
      this.showToast('Không đủ chỗ gọi xe', 'Hãy ra ngoài mặt đường lớn', 'warn');
      return;
    }
    heroCar.x = sx;
    heroCar.z = sz;
    heroCar.y = 0.04;
    heroCar.heading = this.playerHeading;
    heroCar.speed = 0;
    heroCar.lateralVel = 0;
    heroCar.health = heroCar.maxHealth;
    heroCar.destroyed = false;
    this.audio.playHorn();
    this.showToast('Cheetah GT đã tới!', 'Nhấn F để lên xe ngay', 'info');
    this.emitHud();
  }

  public useGarage(): void {
    if (!this.isNearGarage()) return;
    if (!this.playerVehicle) {
      this.showToast('Cần lái xe vào xưởng', 'Độ Xe Sài Gòn để sửa chữa, sơn màu và nâng cấp', 'info');
      return;
    }
    this.playerVehicle.speed = 0;
    this.playerVehicle.lateralVel = 0;
    this.garageOpen = true;
    this.pointerDown = false;
    this.isAiming = false;
    this.weaponWheelOpen = false;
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
    this.nitro = 100;
    this.audio.playGarageSpray();
    this.spawnShockwave(this.playerVehicle.x, this.playerVehicle.z, 0x4ade80, 0.55);
    this.showToast('Sửa xe hoàn tất!', 'Độ bền 100% & Bình Nitro đã đầy', 'cash');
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
    this.showToast(`Nâng cấp ${label} Lv.${this.upgrades[key]}!`, 'Hiệu năng áp dụng ngay trên mọi xe', 'cash');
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

  private isNearGarage(): boolean {
    const px = this.playerVehicle ? this.playerVehicle.x : this.playerX;
    const pz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
    return Math.hypot(px - this.city.garagePos.x, pz - this.city.garagePos.z) < 8.5;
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
    if (this.isNearGarage() && this.playerVehicle) {
      this.useGarage();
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
      this.sunLight.color.setHex(0xffb26b);
      this.sunLight.intensity = 1.6;
      this.sunLight.position.set(165, 62, -105);
      this.hemiLight.color.setHex(0xff9e92);
      this.hemiLight.groundColor.setHex(0x2f223f);
      this.hemiLight.intensity = 0.38;
      this.fillLight.color.setHex(0x5ec6ff);
      this.fillLight.intensity = 0.28;
      this.sunDisc.visible = true;
      (this.sunDisc.material as THREE.MeshBasicMaterial).color.setHex(0xffc970);
      this.city.oceanMat.color.setHex(0x0f4d6b);
      this.city.oceanUniforms.uSunDir.value.set(0.82, 0.34, -0.45).normalize();
      this.city.oceanUniforms.uSunColor.value.setHex(0xffc970);
      this.city.oceanUniforms.uShallowColor.value.setHex(0x1f8da0);
      this.city.oceanUniforms.uDeepColor.value.setHex(0x0d3654);
      this.city.oceanUniforms.uSkyTint.value.setHex(0xff9a8b);
      this.setEmissiveLevel(0.72, 1.75, 1.8, 38);
      if (this.bloomPass) {
        this.bloomPass.threshold = 1.25;
        this.bloomPass.strength = 0.24;
        this.bloomPass.radius = 0.38;
      }
      this.renderer.toneMappingExposure = 0.98;
      for (const c of this.city.clouds) {
        c.mesh.visible = true;
        c.mesh.children.forEach((p) => {
          ((p as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setHex(0xffb39e);
          ((p as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.32;
        });
      }
    } else if (mode === 'day') {
      this.scene.background = new THREE.Color(0x4b9be0);
      this.sunLight.color.setHex(0xfff2d4);
      this.sunLight.intensity = 1.68;
      this.sunLight.position.set(130, 165, -75);
      this.hemiLight.color.setHex(0x8cc8ff);
      this.hemiLight.groundColor.setHex(0x594e3f);
      this.hemiLight.intensity = 0.48;
      this.fillLight.color.setHex(0x9fd4ff);
      this.fillLight.intensity = 0.26;
      this.sunDisc.visible = false;
      this.city.oceanMat.color.setHex(0x0a6d8a);
      this.city.oceanUniforms.uSunDir.value.set(0.55, 0.72, -0.35).normalize();
      this.city.oceanUniforms.uSunColor.value.setHex(0xfff5d6);
      this.city.oceanUniforms.uShallowColor.value.setHex(0x18b4c4);
      this.city.oceanUniforms.uDeepColor.value.setHex(0x094862);
      this.city.oceanUniforms.uSkyTint.value.setHex(0x88d0ff);
      this.setEmissiveLevel(0.04, 0.22, 0.14, 0);
      if (this.bloomPass) {
        this.bloomPass.threshold = 2.4;
        this.bloomPass.strength = 0.03;
        this.bloomPass.radius = 0.24;
      }
      this.renderer.toneMappingExposure = 0.92;
      for (const c of this.city.clouds) {
        c.mesh.visible = true;
        c.mesh.children.forEach((p) => {
          ((p as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setHex(0xeef5fc);
          ((p as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.42;
        });
      }
    } else {
      this.scene.background = new THREE.Color(0x0b0a1d);
      this.sunLight.color.setHex(0x8fa2ff);
      this.sunLight.intensity = 0.65;
      this.sunLight.position.set(-120, 140, 80);
      this.hemiLight.color.setHex(0x2d225e);
      this.hemiLight.groundColor.setHex(0x100c1f);
      this.hemiLight.intensity = 0.34;
      this.fillLight.color.setHex(0xff4da6);
      this.fillLight.intensity = 0.34;
      this.sunDisc.visible = true;
      (this.sunDisc.material as THREE.MeshBasicMaterial).color.setHex(0xc9d7f5);
      this.city.oceanMat.color.setHex(0x061b30);
      this.city.oceanUniforms.uSunDir.value.set(-0.55, 0.52, 0.45).normalize();
      this.city.oceanUniforms.uSunColor.value.setHex(0xc4d8ff);
      this.city.oceanUniforms.uShallowColor.value.setHex(0x0d3c5c);
      this.city.oceanUniforms.uDeepColor.value.setHex(0x041224);
      this.city.oceanUniforms.uSkyTint.value.setHex(0x3a2a6b);
      this.setEmissiveLevel(1.55, 2.35, 2.4, 64);
      if (this.bloomPass) {
        this.bloomPass.threshold = 1.02;
        this.bloomPass.strength = 0.38;
        this.bloomPass.radius = 0.44;
      }
      this.renderer.toneMappingExposure = 1.04;
      for (const c of this.city.clouds) c.mesh.visible = false;
    }

    this.applyFogForCurrentTime();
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
    this.isAiming = false;
    this.lockedTarget = null;
    this.punchTimer = 0;
    this.stamina = 100;
    this.weaponWheelOpen = false;
    this.garageOpen = false;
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
    const currentCops = this.vehicles.filter((v) => v.isPolice && !v.destroyed).length;
    if (currentCops < tier.maxVehicles) {
      const playerInSea = this.city.isWater(this.playerX, this.playerZ);
      if (playerInSea) {
        const boatCount = this.vehicles.filter((v) => v.isPolice && isWatercraftType(v.type) && !v.destroyed).length;
        if (boatCount < Math.min(2, tier.maxVehicles)) {
          const sx = Math.max(236, Math.min(430, this.playerX + (Math.random() > 0.5 ? 65 : -42)));
          const sz = THREE.MathUtils.clamp(this.playerZ + (Math.random() - 0.5) * 90, -240, 240);
          const pb = this.spawnVehicle(
            'patrol_boat',
            sx,
            sz,
            Math.atan2(-(this.playerX - sx), -(this.playerZ - sz)),
            0x162038,
            true
          );
          pb.aiSpeed = 20;
          this.assignNpcDriver(pb, { isCop: true });
        }
        return;
      }
      const needSwat =
        tier.useSwat &&
        !this.vehicles.some((v) => v.isPolice && v.isSwat && !v.destroyed) &&
        this.wantedStars >= 4;
      const angle = Math.random() * Math.PI * 2;
      const dist = 85 + Math.random() * 30;
      const sx = THREE.MathUtils.clamp(this.playerX + Math.cos(angle) * dist, -172, 146);
      const sz = THREE.MathUtils.clamp(this.playerZ + Math.sin(angle) * dist, -172, 172);
      if (!this.isInsideBuilding(sx, sz, 3.2)) {
        const cop = this.spawnVehicle(
          needSwat ? 'truck' : 'police',
          sx,
          sz,
          Math.atan2(-(this.playerX - sx), -(this.playerZ - sz)),
          needSwat ? 0x161a24 : 0xf4f6f9,
          true,
          needSwat
        );
        cop.aiSpeed = needSwat ? 15.5 : 16.5;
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
    if (this.chopper) this.chopper.group.visible = false;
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

  private toggleVehicle(): void {
    if (this.playerVehicle) {
      const v = this.playerVehicle;
      const isBoat = isWatercraftType(v.type);
      const exitOff = v.type === 'bike' || v.type === 'jetski' ? 1.9 : isBoat ? 3.1 : 2.6;
      const cosH = Math.cos(v.heading);
      const sinH = Math.sin(v.heading);
      // Try 4 clear exit directions (right -> left -> rear -> front) so player never gets wedged inside walls!
      const exitCandidates: Array<[number, number]> = [
        [v.x + cosH * exitOff, v.z - sinH * exitOff],
        [v.x - cosH * exitOff, v.z + sinH * exitOff],
        [v.x + sinH * (exitOff + 1.2), v.z + cosH * (exitOff + 1.2)],
        [v.x - sinH * (exitOff + 1.2), v.z - cosH * (exitOff + 1.2)],
      ];
      let chosenExit: [number, number] = [v.x, v.z];
      for (const [cx, cz] of exitCandidates) {
        if (!this.isInsideBuilding(cx, cz, 0.72)) {
          chosenExit = [cx, cz];
          break;
        }
      }
      this.playerX = chosenExit[0];
      this.playerZ = chosenExit[1];
      const waterY = this.city.getWaterSurfaceY(this.playerX, this.playerZ, this.elapsed);
      const ground = this.city.getGroundHeight(this.playerX, this.playerZ);
      const onBridgeExit = this.city.isOnBridge(this.playerX, this.playerZ) && v.y >= -0.25;
      const inDeepWater =
        !onBridgeExit && this.city.isWater(this.playerX, this.playerZ) && waterY - ground.y > 0.65;
      this.playerY = inDeepWater ? waterY - 0.35 : ground.y;
      this.isSwimming = inDeepWater;
      this.waterFlooded = false;
      this.floodedToastShown = false;
      this.playerHeading = v.heading;
      this.partnerX = this.playerX - Math.cos(v.heading) * 1.9;
      this.partnerZ = this.playerZ + Math.sin(v.heading) * 1.9;
      v.isParked = true;
      this.playerVehicle = null;
      this.dismountCharacter(
        this.playerRig,
        this.playerX,
        this.playerY,
        this.playerZ,
        this.playerHeading,
        !inDeepWater && this.weapon !== 'unarmed'
      );
      this.dismountCharacter(this.partnerRig, this.partnerX, this.playerY, this.partnerZ, this.playerHeading, false);
      this.emitHud();
    } else {
      const near = this.getNearestEnterableVehicle(6.5);
      if (near) {
        // Remove NPC driver if carjacking a moving traffic/police vehicle
        if (near.driverRig) {
          near.driverRig.group.removeFromParent();
          near.driverRig = undefined;
        }
        near.isParked = false;
        this.isSwimming = false;
        this.waterFlooded = false;
        this.floodedToastShown = false;
        this.playerVehicle = near;
        this.mountCharacterInSeat(this.playerRig, near, near.rig.driverSeat, true);
        if (near.rig.passengerSeat) {
          this.mountCharacterInSeat(this.partnerRig, near, near.rig.passengerSeat, false);
        } else {
          this.partnerRig.group.visible = false;
        }
        this.cameraYaw = near.heading;
        this.targetCameraYaw = near.heading;
        if (near.isPolice) this.addWantedHeat(65);
        else if (!isWatercraftType(near.type) && near.id > 5) this.addWantedHeat(36);
        this.showToast(
          `Đã lên ${VEHICLE_SPECS[near.type].name}`,
          isWatercraftType(near.type)
            ? 'WASD Lái thuyền · Shift Sóng Nitro · F Xuống bơi'
            : 'Space Drift · Shift Nitro · V Camera · R Radio',
          'info'
        );
        this.emitHud();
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

  private isInsideBuilding(x: number, z: number, radius: number): boolean {
    for (const c of this.city.colliders) {
      if (x + radius > c.minX && x - radius < c.maxX && z + radius > c.minZ && z - radius < c.maxZ) {
        return true;
      }
    }
    return false;
  }

  private resolveBuildingCollision(
    x: number,
    z: number,
    radius: number,
    allowOcean = true
  ): { x: number; z: number; hit: boolean } {
    let nx = x;
    let nz = z;
    let hit = false;
    for (const c of this.city.colliders) {
      if (nx + radius > c.minX && nx - radius < c.maxX && nz + radius > c.minZ && nz - radius < c.maxZ) {
        hit = true;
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
    if (allowOcean) {
      if (nx < -265) { nx = -265; hit = true; }
      if (nx > 460) { nx = 460; hit = true; }
      if (nz < -320) { nz = -320; hit = true; }
      if (nz > 320) { nz = 320; hit = true; }
    } else {
      if (nx < -194) { nx = -194; hit = true; }
      if (nx > 154) { nx = 154; hit = true; }
      if (nz < -186) { nz = -186; hit = true; }
      if (nz > 186) { nz = 186; hit = true; }
    }
    return { x: nx, z: nz, hit };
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
    if (this.particles.length > 72) return;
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
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.sharedRingGeo, mat);
    mesh.position.set(x, 0.25, z);
    this.scene.add(mesh);
    this.shockwaves.push({ mesh, life: 0, maxLife });
  }

  private spawnTracer(from: THREE.Vector3, to: THREE.Vector3, color = 0xffe48a): void {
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

  private triggerExplosion(x: number, z: number): void {
    this.audio.playExplosion();
    this.cameraShake = Math.max(this.cameraShake, 1.0);
    this.spawnShockwave(x, z, 0xff8c2b, 0.65);
    this.addWantedHeat(65);
    this.addCombo(250, 'Vụ Nổ Liên Hoàn');
    this.alertNearbyCivilians(x, z, 42);
    this.triggerViceTok('Nổ lớn ngay giữa trung tâm TP.HCM!!', 420);

    for (let i = 0; i < 24; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 4 + Math.random() * 15;
      const col = i % 3 === 0 ? 0xffe066 : i % 2 === 0 ? 0xff6b2b : 0x383238;
      this.spawnParticle(
        x,
        1.1,
        z,
        col,
        Math.cos(a) * spd,
        4 + Math.random() * 12,
        Math.sin(a) * spd,
        0.55 + Math.random() * 0.45,
        0.9 + Math.random() * 1.1,
        2.4
      );
    }

    for (const p of this.peds) {
      if (p.alive && Math.hypot(p.x - x, p.z - z) < 11) this.eliminatePed(p);
    }
    const px = this.playerVehicle ? this.playerVehicle.x : this.playerX;
    const pz = this.playerVehicle ? this.playerVehicle.z : this.playerZ;
    if (Math.hypot(px - x, pz - z) < 9.5) this.applyPlayerDamage(24);
    for (const b of this.city.barrels) {
      if (b.alive && Math.hypot(b.x - x, b.z - z) < 8.5) {
        b.alive = false;
        b.respawnTimer = 25;
        b.mesh.visible = false;
        this.triggerExplosion(b.x, b.z);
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
    this.cameraShake = Math.max(this.cameraShake, 0.32);
    if (this.health <= 0) {
      this.phase = 'wasted';
      this.focusActive = false;
      this.audio.playExplosion();
      this.emitHud();
    }
  }

  private acquireLockTarget(): void {
    if (this.playerVehicle || this.settings.aimAssist === 'off') {
      this.lockedTarget = null;
      return;
    }
    // Use exact 3D camera center crosshair ray so looking UP at the sky never snaps down to street peds!
    this.camera.getWorldDirection(_rayDir);
    _rayOrigin.copy(this.camera.position);

    const minDot = this.settings.aimAssist === 'full' ? 0.86 : 0.945;
    let bestScore = Infinity;
    let best: { kind: 'ped' | 'barrel'; ref: PedEntity | BarrelEntity } | null = null;
    const maxRange = 46;

    for (const p of this.peds) {
      if (!p.alive) continue;
      const py = (p.baseY ?? 0.12) + 1.25;
      const dx = p.x - _rayOrigin.x;
      const dy = py - _rayOrigin.y;
      const dz = p.z - _rayOrigin.z;
      const d = Math.hypot(dx, dy, dz);
      if (d > maxRange || d < 2.2) continue;
      const dot = (dx * _rayDir.x + dy * _rayDir.y + dz * _rayDir.z) / d;
      if (dot < minDot) continue;
      const score = d * (p.isEnemy || p.isCop ? 0.6 : 1.0) * (1.35 - dot);
      if (score < bestScore) {
        bestScore = score;
        best = { kind: 'ped', ref: p };
      }
    }

    for (const b of this.city.barrels) {
      if (!b.alive) continue;
      const dx = b.x - _rayOrigin.x;
      const dy = 0.7 - _rayOrigin.y;
      const dz = b.z - _rayOrigin.z;
      const d = Math.hypot(dx, dy, dz);
      if (d > maxRange || d < 2.2) continue;
      const dot = (dx * _rayDir.x + dy * _rayDir.y + dz * _rayDir.z) / d;
      if (dot < Math.max(0.92, minDot)) continue;
      const score = d * 0.85 * (1.35 - dot);
      if (score < bestScore) {
        bestScore = score;
        best = { kind: 'barrel', ref: b };
      }
    }

    this.lockedTarget = best;
  }

  private validateAndTrackLockTarget(dt: number): void {
    if (!this.isAiming || this.playerVehicle || this.settings.aimAssist === 'off') {
      this.lockedTarget = null;
      return;
    }
    this.camera.getWorldDirection(_rayDir);
    _rayOrigin.copy(this.camera.position);

    if (this.lockedTarget) {
      const ref = this.lockedTarget.ref;
      const ty = this.lockedTarget.kind === 'ped' ? ((ref as PedEntity).baseY ?? 0.12) + 1.25 : 0.7;
      const dx = ref.x - _rayOrigin.x;
      const dy = ty - _rayOrigin.y;
      const dz = ref.z - _rayOrigin.z;
      const d = Math.hypot(dx, dy, dz);
      const dot = d > 0.1 ? (dx * _rayDir.x + dy * _rayDir.y + dz * _rayDir.z) / d : 0;
      if (!ref.alive || d > 50 || dot < 0.82) {
        this.lockedTarget = null;
        this.acquireLockTarget();
      }
    } else {
      this.acquireLockTarget();
    }

    // Subtle GTA 5 Assisted Aim magnetic tracking only when player isn't actively turning mouse
    if (this.lockedTarget && this.elapsed - this.lastMouseMoveTime > 0.22) {
      const ref = this.lockedTarget.ref;
      const ty = this.lockedTarget.kind === 'ped' ? ((ref as PedEntity).baseY ?? 0.12) + 1.28 : 0.7;
      const dx = ref.x - this.camera.position.x;
      const dy = ty - this.camera.position.y;
      const dz = ref.z - this.camera.position.z;
      const horiz = Math.max(0.1, Math.hypot(dx, dz));
      const targetYaw = Math.atan2(-dx, -dz);
      const targetPitch = THREE.MathUtils.clamp(-Math.atan2(dy, horiz), -0.85, 1.05);
      const assistRate = this.settings.aimAssist === 'full' ? 7.5 : 3.2;
      this.targetCameraYaw += normalizeAngle(targetYaw - this.targetCameraYaw) * Math.min(1, dt * assistRate);
      this.targetCameraPitch += (targetPitch - this.targetCameraPitch) * Math.min(1, dt * assistRate * 0.7);
    }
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

    // Authentic GTA 5 recoil climb (negative pitch tilts view UP!) + dynamic crosshair bloom
    const recoilClimb = armedWeapon === 'rifle' ? 0.022 : armedWeapon === 'smg' ? 0.011 : 0.018;
    const aimScale = this.isAiming ? (this.isCrouching ? 0.55 : 0.72) : 1.15;
    const minPitch = this.playerVehicle ? -0.54 : -0.88;
    this.targetCameraPitch = THREE.MathUtils.clamp(
      this.targetCameraPitch - recoilClimb * aimScale,
      minPitch,
      1.12
    );
    this.recoilKickArm = Math.min(0.28, this.recoilKickArm + (armedWeapon === 'rifle' ? 0.14 : 0.095));
    this.reticleBloom = Math.min(1.0, this.reticleBloom + (armedWeapon === 'smg' ? 0.22 : armedWeapon === 'rifle' ? 0.28 : 0.25));

    if (this.settings.cameraShake) {
      const shakeBase = armedWeapon === 'rifle' ? 0.15 : armedWeapon === 'smg' ? 0.075 : 0.11;
      this.cameraShake = Math.max(this.cameraShake, this.isAiming ? shakeBase * 0.58 : shakeBase);
    }

    // Orient player body directly toward camera yaw when firing so gun always faces target
    if (!this.playerVehicle) {
      this.playerHeading = this.cameraYaw;
      this.playerRig.group.rotation.y = this.playerHeading;
      this.playerRig.rightArm.rotation.x = Math.PI / 2 - this.cameraPitch + this.recoilKickArm;
      this.playerRig.group.updateMatrixWorld(true);
    }

    // Exact 3D center crosshair ray from camera (+ realistic spread bloom)
    _rayOrigin.copy(this.camera.position);
    this.camera.getWorldDirection(_rayDir);
    const spreadRad = spec.spread * (this.isAiming ? 0.22 : 0.85) * (0.6 + this.reticleBloom * 0.9);
    if (spreadRad > 0.0005) {
      // Tangent spread perpendicular to ray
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
    const maxRange = spec.range + 40;
    let bestT = maxRange;
    let hitKind: 'none' | 'ped' | 'barrel' | 'vehicle' | 'roadblock' | 'building' | 'ground' | 'water' = 'none';
    let hitHeadshot = false;
    let hitPed: PedEntity | null = null;
    let hitBarrel: BarrelEntity | null = null;
    let hitVehicle: VehicleEntity | null = null;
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

    // 4. All Vehicles (metallic sparks, damage & explosions when destroyed!)
    for (const v of this.vehicles) {
      if (v === this.playerVehicle || v.destroyed) continue;
      const vSpec = VEHICLE_SPECS[v.type];
      const hw = Math.max(vSpec.width, vSpec.length) * 0.42;
      const vh = v.type === 'bus' ? 3.0 : v.type === 'truck' ? 2.4 : v.type === 'bike' ? 1.45 : 1.72;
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
        this.eliminatePed(hitPed);
        if (hitHeadshot && (hitPed.isEnemy || hitPed.isCop || hitPed.personality === 'thief')) {
          this.addCombo(200, 'Bắn Trúng Đầu!');
        }
      } else if (!hitPed.isEnemy && this.wantedStars === 0) {
        this.addWantedHeat(22);
      }
    } else if (hitKind === 'barrel' && hitBarrel) {
      hitBarrel.alive = false;
      hitBarrel.respawnTimer = 25;
      hitBarrel.mesh.visible = false;
      this.hitmarkerTimer = 0.18;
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

    // Tactical dodge roll burst (Q)
    if (this.rollTimer > 0) {
      this.rollTimer -= dt;
      const rollSpeed = 16.5;
      const next = this.resolveBuildingCollision(
        this.playerX + this.rollDirX * rollSpeed * dt,
        this.playerZ + this.rollDirZ * rollSpeed * dt,
        0.55
      );
      this.playerX = next.x;
      this.playerZ = next.z;
      this.playerHeading = Math.atan2(-this.rollDirX, -this.rollDirZ);
      this.playerRig.group.position.set(this.playerX, this.playerY + 0.15, this.playerZ);
      this.playerRig.group.rotation.y = this.playerHeading;
      this.playerRig.group.rotation.x = THREE.MathUtils.lerp(0, Math.PI * 2, 1 - this.rollTimer / 0.42);
      if (this.rollTimer <= 0) {
        this.playerRig.group.rotation.x = 0;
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
      const next = this.resolveBuildingCollision(this.playerX + vx * speed * dt, this.playerZ + vz * speed * dt, 0.55);
      this.playerX = next.x;
      this.playerZ = next.z;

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

    const ground = this.city.getGroundHeight(this.playerX, this.playerZ);
    const waterY = this.city.getWaterSurfaceY(this.playerX, this.playerZ, this.elapsed);
    const onBridgeWalk = this.city.isOnBridge(this.playerX, this.playerZ) && this.playerY >= -0.25 && !this.isSwimming;
    const waterDepth = !onBridgeWalk && this.city.isWater(this.playerX, this.playerZ) ? waterY - ground.y : 0;

    if (waterDepth > 0.65 || (this.isSwimming && waterDepth > 0.36)) {
      // Seamless GTA 6 Ocean Swimming!
      if (!this.isSwimming) {
        this.isSwimming = true;
        this.isCrouching = false;
        this.isAiming = false;
        this.lockedTarget = null;
        this.playerVy = 0;
        this.playerOnGround = false;
        this.showToast('Đang bơi trên sông Sài Gòn', 'Shift Bơi nhanh · Tiến về Bến Bạch Đằng hoặc bấm F lên cano', 'info');
        for (let i = 0; i < 6; i++) {
          this.spawnParticle(
            this.playerX + (Math.random() - 0.5) * 0.9,
            waterY + 0.15,
            this.playerZ + (Math.random() - 0.5) * 0.9,
            0xe0faff,
            (Math.random() - 0.5) * 2.2,
            1.4 + Math.random() * 1.4,
            (Math.random() - 0.5) * 2.2,
            0.42,
            0.55,
            1.4
          );
        }
      }

      const swimSpeed = sprinting ? 10.6 : 6.4;
      if (len > 0.05) {
        const nf = moveFwd / Math.max(1, len);
        const ns = moveSide / Math.max(1, len);
        const camFwdX = -Math.sin(this.cameraYaw);
        const camFwdZ = -Math.cos(this.cameraYaw);
        const camRightX = Math.cos(this.cameraYaw);
        const camRightZ = -Math.sin(this.cameraYaw);
        const vx = camFwdX * nf + camRightX * ns;
        const vz = camFwdZ * nf + camRightZ * ns;
        const targetHeading = Math.atan2(-vx, -vz);
        this.playerHeading += normalizeAngle(targetHeading - this.playerHeading) * Math.min(1, dt * 10);
        const next = this.resolveBuildingCollision(
          this.playerX + vx * swimSpeed * dt,
          this.playerZ + vz * swimSpeed * dt,
          0.55,
          true
        );
        this.playerX = next.x;
        this.playerZ = next.z;

        // Freestyle swim stroke + flutter kick
        this.swimPhase += dt * (sprinting ? 11.5 : 7.2);
        this.playerRig.leftArm.rotation.x = Math.sin(this.swimPhase) * 1.25 - 1.5;
        this.playerRig.rightArm.rotation.x = Math.sin(this.swimPhase + Math.PI) * 1.25 - 1.5;
        this.playerRig.leftLeg.rotation.x = Math.sin(this.swimPhase * 1.9) * 0.42;
        this.playerRig.rightLeg.rotation.x = -Math.sin(this.swimPhase * 1.9) * 0.42;

        this.splashCooldown -= dt;
        if (this.splashCooldown <= 0) {
          this.splashCooldown = sprinting ? 0.09 : 0.16;
          this.spawnParticle(
            this.playerX + (Math.random() - 0.5) * 0.7,
            waterY + 0.08,
            this.playerZ + (Math.random() - 0.5) * 0.7,
            0xdffaff,
            (Math.random() - 0.5) * 1.1,
            0.55 + Math.random() * 0.65,
            (Math.random() - 0.5) * 1.1,
            0.48,
            0.52,
            1.65
          );
        }
      } else {
        // Gentle treading water animation
        this.swimPhase += dt * 3.4;
        this.playerRig.leftArm.rotation.x = -0.75 + Math.sin(this.swimPhase) * 0.35;
        this.playerRig.rightArm.rotation.x = -0.75 - Math.sin(this.swimPhase) * 0.35;
        this.playerRig.leftLeg.rotation.x = Math.sin(this.swimPhase * 1.5) * 0.25;
        this.playerRig.rightLeg.rotation.x = -Math.sin(this.swimPhase * 1.5) * 0.25;
      }

      const targetSwimPitch = len > 0.05 ? -1.24 : -0.18;
      const targetSwimY = len > 0.05 ? waterY - 0.12 : waterY - 0.62;
      this.playerY = THREE.MathUtils.damp(this.playerY, targetSwimY, 8, dt);
      this.playerRig.group.scale.y = THREE.MathUtils.damp(this.playerRig.group.scale.y, 1.0, 10, dt);
      this.playerRig.group.rotation.x = THREE.MathUtils.damp(this.playerRig.group.rotation.x, targetSwimPitch, 7, dt);
      this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
      this.playerRig.group.rotation.y = this.playerHeading;
      if (this.playerRig.shadowMesh) this.playerRig.shadowMesh.visible = false;
      if (this.playerRig.muzzleFlash) this.playerRig.muzzleFlash.visible = false;
      if (this.playerRig.weaponMesh) this.playerRig.weaponMesh.visible = false;
      return;
    }

    // Back on dry land / pier / sandbar island!
    if (this.isSwimming) {
      this.isSwimming = false;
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
    const isBike = v.type === 'bike';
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

    const nitroDrain = 30 * Math.pow(0.82, this.upgrades.nitroLevel);
    const nitroRegen = 10 * (1 + this.upgrades.nitroLevel * 0.12);
    if (nitroPressed) this.nitro = Math.max(0, this.nitro - dt * nitroDrain);
    else this.nitro = Math.min(100, this.nitro + dt * nitroRegen);

    const engineSpeedMult = 1 + this.upgrades.engineLevel * 0.08;
    const engineAccelMult = 1 + this.upgrades.engineLevel * 0.12;
    const maxSpd = spec.maxSpeed * engineSpeedMult * (nitroPressed ? 1.32 : 1.0);
    if (this.waterFlooded) {
      v.speed *= Math.exp(-3.4 * dt);
    } else if (throttle > 0) {
      v.speed += spec.accel * engineAccelMult * (nitroPressed ? 1.85 : 1) * dt;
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
        v.x = THREE.MathUtils.clamp(nextX, -260, 455);
        v.z = THREE.MathUtils.clamp(nextZ, -315, 315);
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
      const resolved = this.resolveBuildingCollision(nextX, nextZ, spec.width * 0.62, true);
      if (resolved.hit && Math.abs(v.speed) > 8) {
        this.audio.playCrash(Math.abs(v.speed) / 40);
        this.cameraShake = Math.max(this.cameraShake, Math.min(0.45, Math.abs(v.speed) / 90));
        const armorDmgMult = Math.pow(0.82, this.upgrades.armorLevel);
        v.health = Math.max(15, v.health - Math.abs(v.speed) * 0.38 * armorDmgMult);
        v.speed *= -0.25;
        this.spawnParticle(resolved.x, 1.0, resolved.z, 0xffd27d, 0, 3, 0, 0.25, 0.6, 1.4, true);
      }
      v.x = resolved.x;
      v.z = resolved.z;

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
    // Pre-collect active police cruisers once per frame (eliminates O(N^2) allocations!)
    const copList: VehicleEntity[] = [];
    if (this.wantedStars > 0) {
      for (const c of this.vehicles) {
        if (c.isPolice && !isWatercraftType(c.type) && !c.destroyed && c !== this.playerVehicle) {
          copList.push(c);
        }
      }
    }

    for (const v of this.vehicles) {
      const isPlayerCar = v === this.playerVehicle;
      v.nearMissCooldown = Math.max(0, v.nearMissCooldown - dt);

      const wheelRot = (v.speed / 0.38) * dt;
      for (const w of v.rig.wheels) w.rotation.x -= wheelRot;
      for (const p of v.rig.frontSteerPivots) p.rotation.y = v.steerAngle;
      if (v.rig.steeringWheel) v.rig.steeringWheel.rotation.z = -v.steerAngle * 2.2;

      // Subtle steering feedback animation for visible driver
      const activeDriver = isPlayerCar ? this.playerRig : v.driverRig;
      if (activeDriver) {
        activeDriver.leftArm.rotation.z = (v.type === 'bike' ? 0.14 : 0.18) - v.steerAngle * 0.45;
        activeDriver.rightArm.rotation.z = (v.type === 'bike' ? -0.14 : -0.18) - v.steerAngle * 0.45;
        if (activeDriver.headGroup) {
          activeDriver.headGroup.rotation.y = THREE.MathUtils.clamp(v.steerAngle * 0.55, -0.35, 0.35);
        }
      }

      if (v.isPolice && v.rig.policeLightRed && v.rig.policeLightBlue) {
        v.lightPhase += dt * (this.wantedStars > 0 ? 12 : 4);
        const flash = Math.sin(v.lightPhase) > 0;
        v.rig.policeLightRed.color.setHex(flash ? 0xff1133 : 0x330811);
        v.rig.policeLightBlue.color.setHex(flash ? 0x0a1c38 : 0x22aaff);
      }

      if (!isPlayerCar && !v.destroyed) {
        const isBoat = isWatercraftType(v.type);
        if (isBoat) {
          // Ocean Buoyancy & AI Cruising / VCPD Coast Guard Sea Pursuit
          const waterY = this.city.getWaterSurfaceY(v.x, v.z, this.elapsed);
          v.y = THREE.MathUtils.damp(v.y, waterY + (v.type === 'jetski' ? 0.02 : -0.14), 8, dt);
          const wavePitch = Math.sin(v.x * 0.068 + this.elapsed * 1.45 + 0.6) * 0.05;
          const waveRoll = Math.cos(-v.z * 0.055 + this.elapsed * 1.15) * 0.06;

          if (v.isParked) {
            v.speed = THREE.MathUtils.damp(v.speed, 0, 5, dt);
            v.rig.bodyTilt.rotation.x = wavePitch;
            v.rig.bodyTilt.rotation.z = waveRoll;
          } else if (v.isPolice && this.wantedStars > 0 && this.city.isWater(px, pz)) {
            const tier = WANTED_TIERS[this.wantedStars];
            const directDist = Math.hypot(px - v.x, pz - v.z);
            const prox = THREE.MathUtils.clamp(1 - directDist / tier.sightRange, 0, 1);
            if (prox > maxPoliceProx) maxPoliceProx = prox;
            if (directDist < 6.5 && (!this.playerVehicle || Math.abs(this.playerVehicle.speed) < 3.5)) {
              copsTouchingPlayer = true;
            }
            const targetH = Math.atan2(-(px - v.x), -(pz - v.z));
            const diff = normalizeAngle(targetH - v.heading);
            v.heading = normalizeAngle(v.heading + THREE.MathUtils.clamp(diff, -1.75 * dt, 1.75 * dt));
            const chaseSpd = directDist > 16 ? 19 + this.wantedStars * 2.2 : 6;
            v.speed = THREE.MathUtils.damp(v.speed, chaseSpd, 2.5, dt);
            const nx = v.x - Math.sin(v.heading) * v.speed * dt;
            const nz = v.z - Math.cos(v.heading) * v.speed * dt;
            if (this.city.isWater(nx, nz)) {
              v.x = nx;
              v.z = nz;
            } else {
              v.heading = normalizeAngle(v.heading + 1.5 * dt);
            }
            v.rig.bodyTilt.rotation.x = 0.07 + wavePitch;
            v.rig.bodyTilt.rotation.z = THREE.MathUtils.clamp(diff * 0.4, -0.18, 0.18) + waveRoll;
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

        if (v.isParked) {
          v.speed = THREE.MathUtils.damp(v.speed, 0, 5, dt);
          v.steerAngle = THREE.MathUtils.damp(v.steerAngle, 0, 5, dt);
        } else if (v.isPolice && this.wantedStars > 0) {
          const tier = WANTED_TIERS[this.wantedStars];
          const copIdx = Math.max(0, copList.indexOf(v));
          const playerSpd = this.playerVehicle ? Math.abs(this.playerVehicle.speed) : 0;

          const directDist = Math.hypot(px - v.x, pz - v.z);
          const prox = THREE.MathUtils.clamp(1 - directDist / tier.sightRange, 0, 1);
          if (prox > maxPoliceProx) maxPoliceProx = prox;
          // Cruiser arrest check only when player is basically stopped right next to the car
          if (directDist < 5.6 && playerSpd < 3.0) copsTouchingPlayer = true;

          // Tactical flanking offset angles so cruisers surround in a clean semicircle instead of wedging nose-first!
          const flankAngles = [-0.72, 0.72, -1.65, 1.65, Math.PI];
          const flankAngle = flankAngles[copIdx % flankAngles.length];
          const baseHeading = this.playerVehicle ? this.playerVehicle.heading : this.playerHeading;
          const desiredDist = playerSpd < 5 ? 11.5 : 14.0;
          const leadX = this.playerVehicle ? -Math.sin(baseHeading) * Math.min(8, playerSpd * 0.45) : 0;
          const leadZ = this.playerVehicle ? -Math.cos(baseHeading) * Math.min(8, playerSpd * 0.45) : 0;
          const flankX = Math.min(204, px + leadX + Math.sin(baseHeading + flankAngle) * desiredDist);
          const flankZ = pz + leadZ + Math.cos(baseHeading + flankAngle) * desiredDist;

          const tx = flankX;
          const tz = flankZ;
          const distToSlot = Math.hypot(tx - v.x, tz - v.z);

          // Separation repulsion between police cruisers so they never stack or overlap!
          let sepX = 0;
          let sepZ = 0;
          for (const other of copList) {
            if (other === v) continue;
            const ox = v.x - other.x;
            const oz = v.z - other.z;
            const od = Math.hypot(ox, oz);
            if (od > 0.05 && od < 6.8) {
              const push = (6.8 - od) / 6.8;
              sepX += (ox / od) * push * 5.0;
              sepZ += (oz / od) * push * 5.0;
            }
          }

          if (directDist < 12.2 && playerSpd < 5.0) {
            // Stop cleanly in tactical angled barricade stance & deploy real foot officers!
            v.speed = THREE.MathUtils.damp(v.speed, 0, 5.8, dt);
            v.steerAngle = THREE.MathUtils.damp(v.steerAngle, 0.25 * (copIdx % 2 === 0 ? 1 : -1), 5, dt);
            v.x += sepX * dt * 0.4;
            v.z += sepZ * dt * 0.4;
            v.deployCooldown = Math.max(0, (v.deployCooldown ?? 0) - dt);
            if (v.deployCooldown <= 0 && this.phase === 'playing') {
              this.deployFootOfficer(v);
            }
          } else {
            const steerX = tx + sepX - v.x;
            const steerZ = tz + sepZ - v.z;
            const targetHeading = Math.atan2(-steerX, -steerZ);
            const diff = normalizeAngle(targetHeading - v.heading);
            v.heading = normalizeAngle(v.heading + THREE.MathUtils.clamp(diff, -2.35 * dt, 2.35 * dt));
            v.steerAngle = THREE.MathUtils.damp(
              v.steerAngle,
              THREE.MathUtils.clamp(diff * 1.3, -0.45, 0.45),
              7,
              dt
            );
            const chaseSpeed = (v.isSwat ? 17.5 : 18.5) + this.wantedStars * 2.6;
            const targetSpd = distToSlot > 6 ? chaseSpeed : Math.max(playerSpd * 0.9, 6);
            v.speed = THREE.MathUtils.damp(v.speed, targetSpd, 3.0, dt);

            const next = this.resolveBuildingCollision(
              v.x - Math.sin(v.heading) * v.speed * dt,
              v.z - Math.cos(v.heading) * v.speed * dt,
              1.65,
              false
            );
            if (next.hit) {
              v.heading = normalizeAngle(v.heading + 1.15 * dt);
              v.speed *= 0.45;
            }
            v.x = next.x;
            v.z = next.z;

            // Deploy officers when cruiser closes in during slow chase
            v.deployCooldown = Math.max(0, (v.deployCooldown ?? 0) - dt);
            if (directDist < 19 && v.deployCooldown <= 0 && playerSpd < 10 && this.phase === 'playing') {
              this.deployFootOfficer(v);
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

          // Speed control: base cruising speed, gentle slowdown on sharp corner turns
          let targetSpd = Math.abs(headingDiff) > 0.45 ? v.aiSpeed * 0.58 : v.aiSpeed;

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

          // Smooth car-following bumper spacing so traffic doesn't overlap or pile up
          if (targetSpd > 0) {
            const fwdX = -sinH;
            const fwdZ = -cosH;
            for (const other of this.vehicles) {
              if (other === v || other.destroyed) continue;
              const odx = other.x - v.x;
              const odz = other.z - v.z;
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
          const resolved = this.resolveBuildingCollision(nextX, nextZ, 1.5);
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
      if (!isPlayerCar && this.playerVehicle && !v.destroyed) {
        const dx = this.playerVehicle.x - v.x;
        const dz = this.playerVehicle.z - v.z;
        const dist = Math.hypot(dx, dz);
        const minDist = v.type === 'bike' || this.playerVehicle.type === 'bike' ? 2.5 : 3.4;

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
          this.playerVehicle.x += nx * push;
          this.playerVehicle.z += nz * push;
          v.x -= nx * push;
          v.z -= nz * push;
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

    // Update VCPD Tactical Helicopter Air Support at Wanted 4-5 stars!
    if (this.chopper) {
      const tier = WANTED_TIERS[this.wantedStars];
      const useAir = this.wantedStars > 0 && tier.useChopper && this.phase === 'playing';
      this.chopper.group.visible = useAir;
      if (useAir) {
        this.chopperAngle += dt * (this.wantedStars >= 5 ? 0.58 : 0.42);
        const orbitR = this.wantedStars >= 5 ? 16 : 22;
        const hx = px + Math.cos(this.chopperAngle) * orbitR;
        const hz = pz + Math.sin(this.chopperAngle) * orbitR;
        this.chopper.group.position.set(hx, 26 + Math.sin(this.elapsed * 1.4) * 1.2, hz);
        this.chopper.group.rotation.y = Math.atan2(-(px - hx), -(pz - hz));
        this.chopper.group.rotation.x = 0.08;
        this.chopper.mainRotor.rotation.y += dt * 22;
        this.chopper.tailRotor.rotation.x += dt * 26;
        const flash = Math.sin(this.elapsed * 12) > 0;
        this.chopper.redStrobe.color.setHex(flash ? 0xff1133 : 0x330811);
        this.chopper.blueStrobe.color.setHex(flash ? 0x0a1c38 : 0x22aaff);
        // Helicopter expands radar sight detection at high Wanted levels!
        maxPoliceProx = Math.max(maxPoliceProx, 0.5);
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

      if (this.playerVehicle && playerSpd > 8 && Math.hypot(p.x - px, p.z - pz) < 2.4) {
        this.eliminatePed(p);
        this.audio.playCrash(0.4);
        this.cameraShake = Math.max(this.cameraShake, 0.16);
        continue;
      }

      // Lightweight distance LOD: skip limb animation & pose work for faraway ambient citizens (> 72m)
      const distSq = (p.x - px) * (p.x - px) + (p.z - pz) * (p.z - pz);
      if (!p.isEnemy && !p.isCop && p.personality !== 'thief' && distSq > 72 * 72) {
        continue;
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
          const next = this.resolveBuildingCollision(p.x + moveX * dt, p.z + moveZ * dt, 0.45);
          p.x = next.x;
          p.z = next.z;
        }

        // At ★1 cops warn & close in to arrest; at ★2-5 cops/SWAT fire disciplined bursts!
        const lethalAllowed = !p.isCop || this.wantedStars >= 2;
        if (p.muzzleTimer && p.muzzleTimer > 0) {
          p.muzzleTimer -= dt;
          if (p.muzzleTimer <= 0 && p.rig.muzzleFlash) {
            p.rig.muzzleFlash.visible = false;
          }
        }
        p.shootCooldown -= dt;
        if (lethalAllowed && d < 46 && p.shootCooldown <= 0 && this.phase === 'playing') {
          p.shootCooldown = p.isSwat ? 0.52 + Math.random() * 0.28 : 1.05 + Math.random() * 0.55;
          this.audio.playGunshot(p.isSwat ? 'smg' : 'pistol');
          _vec3.set(p.x, 1.35, p.z);
          _vec3B.set(px + (Math.random() - 0.5) * 1.5, 1.2, pz + (Math.random() - 0.5) * 1.5);
          this.spawnTracer(_vec3, _vec3B, p.isSwat ? 0x67e8f9 : 0xff5a6e);
          if (p.rig.muzzleFlash) {
            p.rig.muzzleFlash.visible = true;
            p.muzzleTimer = 0.06;
          }
          const hitChance = p.isSwat ? 0.44 : p.isCop ? 0.34 : 0.4;
          if (Math.random() < hitChance) this.applyPlayerDamage(p.isSwat ? 9 : p.isCop ? 6 : 7);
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
        const moveSpd = Math.max(4.8, p.speed * 2.1);
        const fx = p.x - px;
        const fz = p.z - pz;
        const fd = Math.max(0.1, Math.hypot(fx, fz));
        p.heading = Math.atan2(-fx, -fz);
        const next = this.resolveBuildingCollision(
          p.x + (fx / fd) * moveSpd * dt,
          p.z + (fz / fd) * moveSpd * dt,
          0.5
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
      } else {
        // Distinct Personality AI & Animations
        switch (p.personality) {
          case 'phone': {
            // Stand or slowly pace while holding glowing phone to right ear
            p.stateTimer = (p.stateTimer ?? 0) + dt;
            if (Math.sin(p.stateTimer * 0.6 + p.id) > 0.35) {
              const stepX = -Math.sin(p.heading) * 0.65 * dt;
              const stepZ = -Math.cos(p.heading) * 0.65 * dt;
              const next = this.resolveBuildingCollision(p.x + stepX, p.z + stepZ, 0.45);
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
                  0.45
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
                0.5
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
                  0.5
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
                0.5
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
                0.5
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
      this.partnerX = followX;
      this.partnerZ = followZ;
    } else if (dist > 0.9) {
      const spd = dist > 7 ? 12.2 : 6.4;
      const next = this.resolveBuildingCollision(
        this.partnerX + (dx / dist) * spd * dt,
        this.partnerZ + (dz / dist) * spd * dt,
        0.5
      );
      this.partnerX = next.x;
      this.partnerZ = next.z;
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
      p.crown.getWorldPosition(_vec3);
      if ((_vec3.x - ppx) * (_vec3.x - ppx) + (_vec3.z - ppz) * (_vec3.z - ppz) > 115 * 115) continue;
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
        f.mesh.getWorldPosition(_vec3);
        if ((_vec3.x - fpx) * (_vec3.x - fpx) + (_vec3.z - fpz) * (_vec3.z - fpz) > 135 * 135) continue;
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
    // Drift tropical clouds slowly across Saigon skyline
    for (const c of this.city.clouds) {
      if (!c.mesh.visible) continue;
      c.mesh.position.x += c.speed * dt;
      if (c.mesh.position.x > 460) c.mesh.position.x = -340;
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
        if (this.particlePool.length < 76) this.particlePool.push(pt.mesh);
        else {
          this.scene.remove(pt.mesh);
          (pt.mesh.material as THREE.Material).dispose();
        }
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
        this.scene.remove(sw.mesh);
        (sw.mesh.material as THREE.Material).dispose();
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
        if (this.tracerPool.length < 28) {
          this.tracerPool.push(tr.line);
        } else {
          this.scene.remove(tr.line);
          tr.line.geometry.dispose();
          (tr.line.material as THREE.Material).dispose();
        }
        this.tracers.splice(i, 1);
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

    const inCar = !!this.playerVehicle;
    const px = inCar ? this.playerVehicle!.x : this.playerX;
    const py = inCar ? this.playerVehicle!.y : this.playerY;
    const pz = inCar ? this.playerVehicle!.z : this.playerZ;

    if (inCar && this.cameraMode === 'hood') {
      const v = this.playerVehicle!;
      const fwdX = -Math.sin(v.heading);
      const fwdZ = -Math.cos(v.heading);
      this.camera.position.set(px + fwdX * 0.4, py + (v.type === 'bike' ? 1.55 : 1.75), pz + fwdZ * 0.4);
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

      // Smooth GTA 5 spherical 360° camera look (negative pitch looks straight UP into sky!)
      const yawDamp = this.pointerLocked ? 30 : 24;
      this.cameraYaw = THREE.MathUtils.damp(this.cameraYaw, this.targetCameraYaw, yawDamp, dt);
      this.cameraPitch = THREE.MathUtils.damp(this.cameraPitch, this.targetCameraPitch, yawDamp, dt);

      const aimHeightOffset = inCar ? 1.5 : this.isCrouching ? 1.12 : aimingFoot ? 1.66 : 1.58;
      if (!this.camPivotInit) {
        this.camPivotX = px;
        this.camPivotY = py + aimHeightOffset;
        this.camPivotZ = pz;
        this.camPivotInit = true;
      } else {
        const pivotSpeed = inCar ? 14 : aimingFoot ? 22 : 16;
        this.camPivotX = THREE.MathUtils.damp(this.camPivotX, px, pivotSpeed, dt);
        this.camPivotY = THREE.MathUtils.damp(this.camPivotY, py + aimHeightOffset, pivotSpeed, dt);
        this.camPivotZ = THREE.MathUtils.damp(this.camPivotZ, pz, pivotSpeed, dt);
      }

      const targetDist = inBoat
        ? this.cameraMode === 'far' ? 18.2 : 13.0
        : inCar
        ? this.cameraMode === 'far' ? 14.5 : 10.2
        : activeInteriorCeiling > 0
        ? (aimingFoot ? 2.6 : 3.6)
        : aimingFoot
        ? 3.1
        : this.isSwimming
        ? 7.8
        : 6.2;
      const targetShoulder = aimingFoot ? 0.92 : 0;
      this.camDist = THREE.MathUtils.damp(this.camDist, targetDist, aimingFoot ? 12 : 8, dt);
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
      if (!inBoat && activeInteriorCeiling === 0 && this.isInsideBuilding(_camTargetPos.x, _camTargetPos.z, 0.45)) {
        for (let step = 0.8; step >= 0.25; step -= 0.16) {
          const tx = this.camPivotX + sinYaw * cosP * this.camDist * step + rightX * this.camShoulderOffset;
          const tz = this.camPivotZ + cosYaw * cosP * this.camDist * step + rightZ * this.camShoulderOffset;
          if (!this.isInsideBuilding(tx, tz, 0.45)) {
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
    }

    const baseFov = this.settings.fov;
    const spd = inCar ? Math.abs(this.playerVehicle!.speed) : 0;
    const focusZoom = this.focusActive ? -6 : 0;
    const aimZoom = !inCar && this.isAiming ? -16 : 0;
    const targetFov =
      (inCar ? baseFov + THREE.MathUtils.clamp(spd * 0.28, 0, 14) + (nitroActive ? 9 : 0) : baseFov - 2) +
      focusZoom +
      aimZoom;
    const nextFov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
    if (Math.abs(nextFov - this.camera.fov) > 0.02) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }

    // Texel-snapped sun shadow frustum follows player with zero shimmer!
    const shadowSpan = 144;
    const texelSize = shadowSpan / (this.sunLight.shadow.mapSize.width || 1024);
    const snapX = Math.round(px / texelSize) * texelSize;
    const snapZ = Math.round(pz / texelSize) * texelSize;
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

    // Adaptive 60 FPS render scale & bloom guard (GPU only, keeps visuals crisp when fast)
    this.frameCounter += 1;
    if (!this.isSoftwareGl && this.phase === 'playing') {
      this.fpsAccum += realDt;
      this.fpsFrames += 1;
      if (this.fpsAccum >= 1.2) {
        const avgFps = this.fpsFrames / this.fpsAccum;
        this.fpsAccum = 0;
        this.fpsFrames = 0;
        if (avgFps < 40) {
          this.lowFpsStreak += 1;
          this.highFpsStreak = 0;
          if (!this.autoDisableBloom && this.settings.bloomEnabled) {
            this.autoDisableBloom = true;
          } else if (this.lowFpsStreak >= 2 && this.autoRenderScale > 0.65) {
            this.autoRenderScale = Math.max(0.65, this.autoRenderScale - 0.14);
            const targetDpr = Math.max(0.5, Math.min(window.devicePixelRatio, 1.35) * this.settings.renderScale * this.autoRenderScale);
            this.renderer.setPixelRatio(targetDpr);
            const w = this.container.clientWidth || window.innerWidth;
            const h = Math.max(1, this.container.clientHeight || window.innerHeight);
            this.renderer.setSize(w, h);
            this.composer?.setSize(w, h);
            this.lowFpsStreak = 0;
          }
        } else if (avgFps > 56 && this.autoRenderScale < 1.0) {
          this.highFpsStreak += 1;
          this.lowFpsStreak = 0;
          if (this.highFpsStreak >= 3) {
            this.autoRenderScale = Math.min(1.0, this.autoRenderScale + 0.14);
            const targetDpr = Math.max(0.5, Math.min(window.devicePixelRatio, 1.35) * this.settings.renderScale * this.autoRenderScale);
            this.renderer.setPixelRatio(targetDpr);
            const w = this.container.clientWidth || window.innerWidth;
            const h = Math.max(1, this.container.clientHeight || window.innerHeight);
            this.renderer.setSize(w, h);
            this.composer?.setSize(w, h);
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
    const timeScale =
      this.phase === 'playing'
        ? this.weaponWheelOpen
          ? 0.25
          : this.focusActive
            ? 0.45
            : 1.0
        : 1.0;
    const dt = realDt * timeScale;
    this.elapsed += dt;

    this.city.oceanUniforms.uTime.value = this.elapsed;
    this.updateLivingWorldProps(dt);

    let isDrifting = false;
    let nitroActive = false;
    let policeProx = 0;

    if (this.phase === 'playing' && !this.garageOpen) {
      this.fireCooldown = Math.max(0, this.fireCooldown - realDt);
      this.muzzleTimer = Math.max(0, this.muzzleTimer - realDt);
      this.hitmarkerTimer = Math.max(0, this.hitmarkerTimer - realDt);
      this.headshotTimer = Math.max(0, this.headshotTimer - realDt);
      this.recoilKickArm = THREE.MathUtils.damp(this.recoilKickArm, 0, 14, realDt);
      this.reticleBloom = THREE.MathUtils.damp(this.reticleBloom, 0, 5.5, realDt);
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

      if (this.isAiming && !this.playerVehicle) {
        this.validateAndTrackLockTarget(realDt);
      } else if (this.lockedTarget) {
        this.lockedTarget = null;
      }

      if (!this.weaponWheelOpen && (this.pointerDown || this.keys.has('KeyJ') || this.touchInput.fire)) {
        this.fireWeapon();
      }

      if (this.playerVehicle) {
        const res = this.updatePlayerVehicle(dt);
        isDrifting = res.isDrifting;
        nitroActive = res.nitroActive;
      } else {
        this.updatePlayerOnFoot(dt);
      }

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
      this.playerVehicle?.type === 'bike',
      this.focusActive || this.weaponWheelOpen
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
    const hudInterval = this.lockedTarget ? 0.07 : 0.15;
    if (this.hudTimer >= hudInterval) {
      this.hudTimer = 0;
      this.emitHud();
    }

    // Only re-render shadow map when the sun frustum actually moved, or at 10 Hz for moving cars/peds!
    if (
      !this.isSoftwareGl &&
      this.settings.shadowsEnabled &&
      (this.shadowMoved || this.frameCounter % 6 === 0)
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
    ];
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
        type: v.isPolice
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
    const nearbyCar = !this.playerVehicle ? this.getNearestEnterableVehicle(6.5) : null;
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

    let lockedTargetHud: LockedTargetHud | null = null;
    if (this.phase === 'playing' && !this.playerVehicle && this.lockedTarget && this.lockedTarget.ref.alive) {
      const ref = this.lockedTarget.ref;
      const ty = this.lockedTarget.kind === 'ped' ? 1.25 : 0.7;
      this.camera.updateMatrixWorld();
      _vec3.set(ref.x, ty, ref.z).project(this.camera);
      if (_vec3.z >= -1 && _vec3.z <= 1) {
        const w = this.container.clientWidth || window.innerWidth;
        const h = this.container.clientHeight || window.innerHeight;
        const sx = (_vec3.x * 0.5 + 0.5) * w;
        const sy = (-_vec3.y * 0.5 + 0.5) * h;
        const dist = Math.round(Math.hypot(ref.x - this.playerX, ref.z - this.playerZ));
        if (sx >= -40 && sx <= w + 40 && sy >= -40 && sy <= h + 40) {
          if (this.lockedTarget.kind === 'ped') {
            const p = ref as PedEntity;
            const maxHp = p.isSwat ? 95 : p.isCop ? 58 : p.isEnemy ? 65 : p.personality === 'gym' ? 60 : p.personality === 'thief' ? 45 : 40;
            lockedTargetHud = {
              x: sx,
              y: sy,
              isEnemy: p.isEnemy || p.isCop || p.personality === 'thief',
              hpRatio: THREE.MathUtils.clamp(p.hp / maxHp, 0, 1),
              dist,
              label: p.isSwat ? 'Cảnh Sát Cơ Động' : p.isCop ? 'CSGT TP.HCM' : p.isEnemy ? 'Mục tiêu' : PED_PERSONALITY_LABELS[p.personality],
            };
          } else {
            lockedTargetHud = {
              x: sx,
              y: sy,
              isEnemy: true,
              hpRatio: 1,
              dist,
              label: 'Thùng nổ',
            };
          }
        }
      }
    }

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
      airborneTime: this.playerVehicle ? this.playerVehicle.airTime : 0,
      comboPoints: Math.round(this.comboPoints),
      comboMultiplier: this.comboMultiplier,
      comboTimer: this.comboTimer,
      canEnterVehicle: !!nearbyCar,
      nearbyVehicleName: nearbyCar ? VEHICLE_SPECS[nearbyCar.type].name : '',
      nearGarage: this.isNearGarage() && !!this.playerVehicle,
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
    for (const m of this.particlePool) {
      (m.material as THREE.Material).dispose();
    }
    this.particlePool.length = 0;
    for (const ln of this.tracerPool) {
      ln.geometry.dispose();
      (ln.material as THREE.Material).dispose();
    }
    this.tracerPool.length = 0;
    this.currentEnvRT?.dispose();
    this.pmremGenerator.dispose();
    this.composer?.dispose();
    this.textures.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) this.container.removeChild(canvas);
  }
}
