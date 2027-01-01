import { useCallback, useEffect, useRef, useState } from 'react';
import { BarModal } from './components/BarModal';
import { GameHUD } from './components/GameHUD';
import { GarageModal } from './components/GarageModal';
import { PhoneOverlay } from './components/PhoneOverlay';
import { SettingsModal } from './components/SettingsModal';
import { ShowroomModal } from './components/ShowroomModal';
import { TitleOverlay } from './components/TitleOverlay';
import { WashModal } from './components/WashModal';
import { ViceGameEngine } from './game/engine';
import { applyGraphicsPreset, GameSettings, GraphicsPreset, loadSettings, saveSettings } from './game/settings';
import { HudSnapshot, MinimapFrame, SAIGON_LANDMARKS, TimeOfDay, TouchInputState } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  timeOfDay: 'day',
  weather: 'clear',
  character: 'lucia',
  cameraMode: 'chase',
  health: 100,
  armor: 65,
  stamina: 100,
  focus: 100,
  focusActive: false,
  cash: 1500,
  followers: 1200,
  wantedStars: 0,
  wantedCooling: false,
  wantedCooldownProgress: 0,
  wantedTierLabel: '',
  inVehicle: false,
  inWatercraft: false,
  isSwimming: false,
  waterFlooded: false,
  vehicleName: '',
  vehicleHealth: 100,
  speedKmh: 0,
  nitro: 100,
  isDrifting: false,
  slipstreaming: false,
  airborneTime: 0,
  comboPoints: 0,
  comboMultiplier: 1,
  comboTimer: 0,
  canEnterVehicle: false,
  nearbyVehicleName: '',
  nearbyVehicleHasDriver: false,
  nearGarage: false,
  nearWashBay: false,
  nearShowroom: false,
  nearBar: false,
  barZone: 'none',
  washActive: false,
  vehicleDirt: 0,
  activeEventLabel: null,
  nguyenHueEvent: null,
  nearbyStore: null,
  activeRobbery: null,
  nearbyMission: null,
  activeMission: null,
  weapon: 'pistol',
  weaponWheelOpen: false,
  ammo: 999,
  magAmmo: 16,
  magSize: 16,
  isReloading: false,
  isAiming: false,
  isPunching: false,
  isCrouching: false,
  headlightsOn: true,
  pointerLocked: false,
  hitmarkerActive: false,
  lockedTarget: null,
  cashTruckDist: null,
  viceTok: null,
  radioStation: 'synthwave',
  muted: false,
  toast: null,
  savedStats: {
    bestCash: 1500,
    missionsCompleted: 0,
    totalStunts: 0,
    totalTakedowns: 0,
    followers: 1200,
    robberiesCompleted: 0,
    upgrades: { engineLevel: 0, nitroLevel: 0, armorLevel: 0 },
    discoveredLandmarks: [],
  },
  districtName: 'Phố Đi Bộ Nguyễn Huệ',
  bustedProgress: 0,
  garageOpen: false,
  washOpen: false,
  showroomOpen: false,
  barOpen: false,
  barDancing: false,
  barDrunkLevel: 0,
  phoneOpen: false,
  phoneMessages: [],
  cameraModeActive: false,
  flashlightOn: false,
  gameDay: 1,
  gameMinute: 540,
  gameTimeLabel: 'Thứ 2 · 09:00',
  gamePeriodLabel: 'Buổi Sáng',
  cinematic: null,
  testDrive: null,
  ferry: null,
  ownedVehicles: ['scooter'],
  hasSave: false,
  saveSummary: null,
  upgrades: { engineLevel: 0, nitroLevel: 0, armorLevel: 0 },
  discoveredCount: 0,
  totalLandmarks: SAIGON_LANDMARKS.length,
  nearbyNpcPrompt: null,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ViceGameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    try {
      const engine = new ViceGameEngine(container, (snapshot) => {
        setHud(snapshot);
      });
      engineRef.current = engine;
      setSettings(engine.getSettings());
      return () => {
        engine.dispose();
        engineRef.current = null;
      };
    } catch {
      setWebglError(true);
    }
  }, []);

  const getMinimapFrame = useCallback((): MinimapFrame | null => {
    return engineRef.current ? engineRef.current.getMinimapFrame() : null;
  }, []);

  const handleTimeChange = useCallback((mode: TimeOfDay) => {
    engineRef.current?.applyTimeOfDay(mode);
  }, []);

  const handleTouchChange = useCallback((partial: Partial<TouchInputState>) => {
    engineRef.current?.setTouchInput(partial);
  }, []);

  const handleApplySettings = useCallback((next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
    engineRef.current?.applySettings(next);
  }, []);

  const handleCycleGraphicsPreset = useCallback(() => {
    const order: GraphicsPreset[] = ['low', 'medium', 'high', 'ultra'];
    setSettings((prev) => {
      const nextPreset = order[(order.indexOf(prev.graphicsPreset) + 1) % order.length];
      const next = applyGraphicsPreset(prev, nextPreset);
      saveSettings(next);
      engineRef.current?.applySettings(next);
      return next;
    });
  }, []);

  const handleOpenSettings = useCallback(() => {
    if (hud.phase === 'playing') {
      engineRef.current?.togglePause();
    }
    setSettingsOpen(true);
  }, [hud.phase]);

  const handleMuteToggle = useCallback(() => {
    engineRef.current?.toggleMute();
    if (engineRef.current) {
      setSettings(engineRef.current.getSettings());
    }
  }, []);

  if (webglError) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#120d1e] p-6 text-center text-white">
        <h1 className="font-display text-4xl font-bold text-[#ff5c8a]">Sài Gòn VI</h1>
        <p className="mt-3 max-w-md text-sm text-white/75">
          Trình duyệt hiện tại không hỗ trợ WebGL 3D. Vui lòng bật tăng tốc phần cứng hoặc mở bằng Chrome/Edge/Firefox bản mới.
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0d0a14]">
      <div ref={mountRef} className="h-full w-full" />

      {hud.phase === 'title' ? (
        <TitleOverlay
          timeOfDay={hud.timeOfDay}
          savedStats={hud.savedStats}
          hasSave={hud.hasSave}
          saveSummary={hud.saveSummary}
          onContinue={() => engineRef.current?.continueGame()}
          onNewGame={() => engineRef.current?.newGame()}
          onChangeTime={handleTimeChange}
          onOpenSettings={handleOpenSettings}
        />
      ) : (
        <GameHUD
          hud={hud}
          settings={settings}
          getMinimapFrame={getMinimapFrame}
          onPauseToggle={() => engineRef.current?.togglePause()}
          onOpenSettings={handleOpenSettings}
          onMuteToggle={handleMuteToggle}
          onCycleRadio={() => engineRef.current?.cycleRadio()}
          onToggleHeadlights={() => engineRef.current?.toggleHeadlights()}
          onReload={() => engineRef.current?.startReload()}
          onTimeChange={handleTimeChange}
          onToggleWeather={() => engineRef.current?.toggleWeather()}
          onCycleGraphicsPreset={handleCycleGraphicsPreset}
          onWeaponChange={(w) => engineRef.current?.setWeapon(w)}
          onRestart={() => engineRef.current?.restartGame()}
          onVehicleToggle={() => engineRef.current?.triggerVehicleToggle()}
          onStartMission={() => engineRef.current?.triggerStartMission()}
          onOpenGarage={() => engineRef.current?.useGarage()}
          onOpenWash={() => engineRef.current?.openWashModal()}
          onOpenShowroom={() => engineRef.current?.openShowroom()}
          onOpenBar={() => engineRef.current?.openBar()}
          onToggleBarDance={() => engineRef.current?.toggleBarDance()}
          onSaveGame={() => engineRef.current?.saveGame(true)}
          onReturnLobby={() => engineRef.current?.returnToLobby()}
          onSkipCinematic={() => engineRef.current?.skipCinematic()}
          onEndTestDrive={() => engineRef.current?.endTestDrive(true)}
          onInteractNguyenHue={() => engineRef.current?.interactNguyenHueEvent()}
          onTogglePhone={() => engineRef.current?.togglePhone()}
          onBuyFerryTicket={() => engineRef.current?.tryBuyFerryTicket()}
          onFerryEarlyDepart={() => engineRef.current?.triggerFerryEarlyDepart()}
          onSkipFerry={() => engineRef.current?.skipFerryCrossing()}
          onTeleportFerry={() => engineRef.current?.teleportToFerry()}
          onTriggerChase={() => engineRef.current?.spawnQuickPoliceChase()}
          onSwitchCharacter={() => engineRef.current?.switchCharacter()}
          onCycleCamera={() => engineRef.current?.cycleCameraMode()}
          onSummonVehicle={(type) => engineRef.current?.summonVehicle(type)}
          onToggleFocus={() => engineRef.current?.toggleFocus()}
          onStartRobbery={() => engineRef.current?.triggerStoreRobbery()}
          onSetWeaponWheel={(open) => engineRef.current?.setWeaponWheelOpen(open)}
          onTouchChange={handleTouchChange}
        />
      )}

      {hud.garageOpen && (
        <GarageModal
          cash={hud.cash}
          vehicleName={hud.vehicleName}
          vehicleHealth={hud.vehicleHealth}
          wantedStars={hud.wantedStars}
          upgrades={hud.upgrades}
          onRepair={() => engineRef.current?.garageRepair()}
          onPaint={(hex) => engineRef.current?.garagePaint(hex)}
          onUpgrade={(kind) => engineRef.current?.garageUpgrade(kind)}
          onSwapPlate={() => engineRef.current?.garageSwapPlate()}
          onClose={() => engineRef.current?.closeGarage()}
        />
      )}

      {hud.washOpen && (
        <WashModal
          cash={hud.cash}
          vehicleName={hud.vehicleName}
          vehicleDirt={hud.vehicleDirt}
          washActive={hud.washActive}
          onStartWash={() => engineRef.current?.garageWash()}
          onClose={() => engineRef.current?.closeWashModal()}
        />
      )}

      {hud.showroomOpen && (
        <ShowroomModal
          cash={hud.cash}
          ownedVehicles={hud.ownedVehicles}
          onBuy={(type, price) => engineRef.current?.showroomBuy(type, price)}
          onSelect={(type) => engineRef.current?.showroomSelect(type)}
          onTestDrive={(type) => engineRef.current?.startTestDrive(type)}
          onClose={() => engineRef.current?.closeShowroom()}
        />
      )}

      {hud.barOpen && (
        <BarModal
          cash={hud.cash}
          dancing={hud.barDancing}
          drunkLevel={hud.barDrunkLevel}
          onOrderDrink={(drink) => engineRef.current?.orderBarDrink(drink)}
          onToggleDance={() => engineRef.current?.toggleBarDance()}
          onClose={() => engineRef.current?.closeBar()}
        />
      )}

      {hud.phase === 'playing' && hud.phoneOpen && (
        <PhoneOverlay
          hud={hud}
          onClose={() => engineRef.current?.closePhone()}
          onCallService={(svc) => engineRef.current?.callPhoneService(svc)}
          onBuyOrSummon={(type, price, owned) => {
            if (owned) {
              engineRef.current?.showroomSelect(type);
              engineRef.current?.closePhone();
            } else {
              engineRef.current?.showroomBuy(type, price);
            }
          }}
          onEnterCamera={() => engineRef.current?.enterPhoneCamera()}
          onCapturePhoto={() => engineRef.current?.capturePhonePhoto()}
          onExitCamera={() => engineRef.current?.exitPhoneCamera()}
          onToggleFlashlight={() => engineRef.current?.toggleFlashlight()}
          onCycleRadio={() => engineRef.current?.cycleRadio()}
          onMuteToggle={handleMuteToggle}
          onSwitchCharacter={() => engineRef.current?.switchCharacter()}
          onSaveGame={() => engineRef.current?.saveGame(true)}
          onTeleportFerry={() => engineRef.current?.teleportToFerry()}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          onChange={handleApplySettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}
