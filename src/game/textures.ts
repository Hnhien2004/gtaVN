import * as THREE from 'three';

export interface ProceduralTexturePack {
  roadStraight: THREE.CanvasTexture;
  roadBump: THREE.CanvasTexture;
  roadRoughness: THREE.CanvasTexture;
  roadIntersection: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  sidewalkBump: THREE.CanvasTexture;
  sand: THREE.CanvasTexture;
  sandBump: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  boardwalkWood: THREE.CanvasTexture;
  boardwalkBump: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  containerRed: THREE.CanvasTexture;
  containerTeal: THREE.CanvasTexture;
  containerAmber: THREE.CanvasTexture;
  neonSigns: THREE.CanvasTexture[];
  vietnamFlag: THREE.CanvasTexture;
  clockDial: THREE.CanvasTexture;
  benThanhSign: THREE.CanvasTexture;
  nguyenHueSign: THREE.CanvasTexture;
  bachDangSign: THREE.CanvasTexture;
  landmark81Sign: THREE.CanvasTexture;
  busRouteSign: THREE.CanvasTexture;
  vnShopSigns: THREE.CanvasTexture[];
  interiorWoodFloor: THREE.CanvasTexture;
  interiorTileFloor: THREE.CanvasTexture;
  facades: {
    map: THREE.CanvasTexture;
    emissiveMap: THREE.CanvasTexture;
    roughnessMap: THREE.CanvasTexture;
    bumpMap: THREE.CanvasTexture;
  }[];
  glassTower: {
    map: THREE.CanvasTexture;
    emissiveMap: THREE.CanvasTexture;
    roughnessMap: THREE.CanvasTexture;
    bumpMap: THREE.CanvasTexture;
  };
  dispose: () => void;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

function createRoadStraightCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#1b1d24';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 11000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 20 + Math.floor(Math.random() * 26);
    ctx.fillStyle = `rgb(${v},${v + 1},${v + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle worn tire grooves
  ctx.fillStyle = 'rgba(8, 9, 14, 0.36)';
  ctx.fillRect(78, 0, 54, 512);
  ctx.fillRect(158, 0, 54, 512);
  ctx.fillRect(298, 0, 54, 512);
  ctx.fillRect(378, 0, 54, 512);

  // Subtle damp asphalt puddle patches
  for (let i = 0; i < 6; i++) {
    const px = 70 + Math.random() * 370;
    const py = Math.random() * 512;
    const pr = 36 + Math.random() * 44;
    const g = ctx.createRadialGradient(px, py, 6, px, py, pr);
    g.addColorStop(0, 'rgba(10, 14, 22, 0.42)');
    g.addColorStop(1, 'rgba(10, 14, 22, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shoulder lines (warm weathered white, not harsh pure white)
  ctx.fillStyle = '#d4d0c7';
  ctx.fillRect(14, 0, 10, 512);
  ctx.fillRect(488, 0, 10, 512);

  // Double amber center lines
  ctx.fillStyle = '#d99e32';
  ctx.fillRect(244, 0, 8, 512);
  ctx.fillRect(260, 0, 8, 512);

  // Dashed lane dividers
  ctx.fillStyle = 'rgba(220, 218, 210, 0.72)';
  for (let y = 16; y < 512; y += 96) {
    ctx.fillRect(128, y, 6, 48);
    ctx.fillRect(378, y, 6, 48);
  }

  return c;
}

function createRoadBumpCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 14000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 96 + Math.floor(Math.random() * 68);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.strokeStyle = '#525252';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    let cx = 60 + i * 115;
    let cy = Math.random() * 200;
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (Math.random() - 0.5) * 32;
      cy += 42 + Math.random() * 28;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }
  return c;
}

function createRoadRoughnessCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d4d4d4';
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#848484';
  ctx.fillRect(78, 0, 54, 512);
  ctx.fillRect(158, 0, 54, 512);
  ctx.fillRect(298, 0, 54, 512);
  ctx.fillRect(378, 0, 54, 512);
  for (let i = 0; i < 8; i++) {
    const px = 60 + ((i * 89) % 390);
    const py = (i * 127) % 512;
    const pr = 42 + (i % 3) * 18;
    const g = ctx.createRadialGradient(px, py, 6, px, py, pr);
    g.addColorStop(0, '#363636');
    g.addColorStop(1, 'rgba(212,212,212,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}

function createRoadIntersectionCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#191b22';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 20 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${v},${v + 1},${v + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.fillStyle = 'rgba(222, 219, 212, 0.84)';
  for (let i = 48; i < 464; i += 44) {
    ctx.fillRect(i, 12, 24, 52);
    ctx.fillRect(i, 448, 24, 52);
    ctx.fillRect(12, i, 52, 24);
    ctx.fillRect(448, i, 52, 24);
  }

  ctx.strokeStyle = 'rgba(217, 158, 50, 0.25)';
  ctx.lineWidth = 4;
  ctx.strokeRect(176, 176, 160, 160);

  return c;
}

function createNeonSignTexture(label: string, bg: string, fg: string, border: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = fg;
  ctx.font = 'bold 58px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = fg;
  ctx.shadowBlur = 16;
  ctx.fillText(label, 256, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSidewalkCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  // Warm weathered travertine stone (controlled reflectance so it never blows out!)
  ctx.fillStyle = '#8b8279';
  ctx.fillRect(0, 0, 256, 256);
  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      const shade = Math.floor((Math.random() - 0.5) * 14);
      ctx.fillStyle = `rgb(${139 + shade},${130 + shade},${121 + shade})`;
      ctx.fillRect(tx * 64 + 2, ty * 64 + 2, 60, 60);
    }
  }
  for (let i = 0; i < 3400; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const delta = Math.floor((Math.random() - 0.5) * 22);
    ctx.fillStyle = `rgb(${135 + delta},${127 + delta},${119 + delta})`;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.strokeStyle = '#5c554e';
  ctx.lineWidth = 3;
  for (let p = 0; p <= 256; p += 64) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(256, p);
    ctx.stroke();
  }
  return c;
}

function createSidewalkBumpCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#9a9a9a';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2500; i++) {
    const v = 135 + Math.floor(Math.random() * 30);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  ctx.strokeStyle = '#2d2d2d';
  ctx.lineWidth = 4;
  for (let p = 0; p <= 256; p += 64) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(256, p);
    ctx.stroke();
  }
  return c;
}

function createSandCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  // Rich golden coastal sand — crisp contrast under bright tropical sun!
  ctx.fillStyle = '#b99058';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    ctx.fillStyle = 'rgba(138, 102, 54, 0.36)';
    ctx.fillRect(0, y, 256, 5);
    ctx.fillStyle = 'rgba(216, 182, 126, 0.22)';
    ctx.fillRect(0, y + 6, 256, 4);
  }
  for (let i = 0; i < 4800; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const bright = Math.random() > 0.5 ? 16 : -18;
    ctx.fillStyle = `rgb(${185 + bright},${144 + bright},${88 + bright})`;
    ctx.fillRect(x, y, 2, 2);
  }
  return c;
}

function createSandBumpCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = Math.floor(128 + Math.sin((y / 256) * Math.PI * 16) * 32);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, 1);
  }
  for (let i = 0; i < 3800; i++) {
    const v = 100 + Math.floor(Math.random() * 58);
    ctx.fillStyle = `rgba(${v},${v},${v},0.4)`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  return c;
}

function createGrassCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#265331';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 24; i++) {
    const px = Math.random() * 256;
    const py = Math.random() * 256;
    const r = 18 + Math.random() * 28;
    const g = ctx.createRadialGradient(px, py, 2, px, py, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(54, 110, 56, 0.36)' : 'rgba(20, 48, 28, 0.36)');
    g.addColorStop(1, 'rgba(38, 83, 49, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 5200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = Math.floor((Math.random() - 0.5) * 30);
    ctx.fillStyle = `rgb(${38 + v},${84 + v},${49 + Math.floor(v * 0.6)})`;
    ctx.fillRect(x, y, 2, 3);
  }
  return c;
}

function createBoardwalkCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#6f4e34';
  ctx.fillRect(0, 0, 256, 256);
  const plankH = 32;
  for (let y = 0; y < 256; y += plankH) {
    const shift = Math.floor((Math.random() - 0.5) * 20);
    ctx.fillStyle = `rgb(${114 + shift},${80 + Math.floor(shift * 0.8)},${52 + Math.floor(shift * 0.6)})`;
    ctx.fillRect(0, y + 2, 256, plankH - 3);
    // Subtle wood grain lines
    ctx.fillStyle = 'rgba(42, 26, 14, 0.16)';
    for (let g = 0; g < 4; g++) {
      ctx.fillRect(0, y + 6 + g * 6, 256, 1);
    }
    // Seam gap
    ctx.fillStyle = '#332013';
    ctx.fillRect(0, y, 256, 2);
    // Brass nail dots
    ctx.fillStyle = '#402c1b';
    ctx.fillRect(16, y + 8, 3, 3);
    ctx.fillRect(16, y + plankH - 10, 3, 3);
    ctx.fillRect(236, y + 8, 3, 3);
    ctx.fillRect(236, y + plankH - 10, 3, 3);
  }
  return c;
}

function createBoardwalkBumpCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#a0a0a0';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = '#242424';
    ctx.fillRect(0, y, 256, 3);
    ctx.fillStyle = 'rgba(130,130,130,0.45)';
    for (let g = 0; g < 4; g++) {
      ctx.fillRect(0, y + 6 + g * 6, 256, 1);
    }
  }
  return c;
}

function createContactShadowCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(5, 4, 10, 0.85)');
  grad.addColorStop(0.55, 'rgba(5, 4, 10, 0.42)');
  grad.addColorStop(1, 'rgba(5, 4, 10, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return c;
}

function createContainerCanvas(baseHex: string, ribHex: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 128);
  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = ribHex;
    ctx.fillRect(x, 6, 6, 116);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x + 6, 6, 4, 116);
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 122);
  return c;
}

function createArtDecoFacade(
  baseColor: string,
  trimColor: string,
  litColors: string[],
  anisotropy: number,
  seedOffset: number
): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = 256;
  diffCanvas.height = 512;
  const dCtx = diffCanvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = 256;
  emCanvas.height = 512;
  const eCtx = emCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256;
  roughCanvas.height = 512;
  const rCtx = roughCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 512;
  const bCtx = bumpCanvas.getContext('2d')!;

  dCtx.fillStyle = baseColor;
  dCtx.fillRect(0, 0, 256, 512);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 256, 512);
  // Matte stucco/concrete exterior
  rCtx.fillStyle = '#dedede';
  rCtx.fillRect(0, 0, 256, 512);
  bCtx.fillStyle = '#929292';
  bCtx.fillRect(0, 0, 256, 512);

  // Subtle architectural cornice & horizontal banding with shadow + bump depth
  for (let y = 0; y < 512; y += 64) {
    dCtx.fillStyle = trimColor;
    dCtx.fillRect(0, y, 256, 7);
    dCtx.fillStyle = 'rgba(0,0,0,0.22)';
    dCtx.fillRect(0, y + 7, 256, 3);
    rCtx.fillStyle = '#c8c8c8';
    rCtx.fillRect(0, y, 256, 7);
    bCtx.fillStyle = '#e0e0e0';
    bCtx.fillRect(0, y, 256, 7);
  }
  // Vertical Art Deco pilasters
  dCtx.fillStyle = trimColor;
  dCtx.fillRect(8, 0, 10, 512);
  dCtx.fillRect(238, 0, 10, 512);
  dCtx.fillStyle = 'rgba(0,0,0,0.12)';
  dCtx.fillRect(18, 0, 3, 512);
  dCtx.fillRect(235, 0, 3, 512);

  const cols = 4;
  const rows = 8;
  const winW = 36;
  const winH = 38;
  let rng = seedOffset * 1337 + 42;
  const rand = () => {
    rng = (rng * 16807) % 2147483647;
    return (rng - 1) / 2147483646;
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = 26 + c * 54;
      const y = 16 + r * 64;

      dCtx.fillStyle = '#141e2b';
      dCtx.fillRect(x - 3, y - 3, winW + 6, winH + 6);

      const lit = rand() < 0.44;
      if (lit) {
        const col = litColors[Math.floor(rand() * litColors.length)];
        dCtx.fillStyle = col;
        dCtx.fillRect(x, y, winW, winH);
        eCtx.fillStyle = col;
        eCtx.fillRect(x, y, winW, winH);
      } else {
        const grad = dCtx.createLinearGradient(x, y, x, y + winH);
        grad.addColorStop(0, '#2e4563');
        grad.addColorStop(1, '#121c29');
        dCtx.fillStyle = grad;
        dCtx.fillRect(x, y, winW, winH);
      }

      // Window mullion & sill + PBR glossy glass roughness & recessed bump depth
      rCtx.fillStyle = '#262626';
      rCtx.fillRect(x, y, winW, winH);
      bCtx.fillStyle = '#383838';
      bCtx.fillRect(x, y, winW, winH);

      dCtx.fillStyle = 'rgba(16,20,28,0.65)';
      dCtx.fillRect(x + winW / 2 - 1, y, 2, winH);
      dCtx.fillStyle = trimColor;
      dCtx.fillRect(x - 4, y + winH + 1, winW + 8, 4);
      eCtx.fillStyle = '#000000';
      eCtx.fillRect(x + winW / 2 - 1, y, 2, winH);
      rCtx.fillStyle = '#c4c4c4';
      rCtx.fillRect(x + winW / 2 - 1, y, 2, winH);
      rCtx.fillRect(x - 4, y + winH + 1, winW + 8, 4);
      bCtx.fillStyle = '#e8e8e8';
      bCtx.fillRect(x - 4, y + winH + 1, winW + 8, 4);
      bCtx.fillRect(x + winW / 2 - 1, y, 2, winH);
    }
  }

  return {
    map: finalizeTexture(diffCanvas, anisotropy, true),
    emissiveMap: finalizeTexture(emCanvas, anisotropy, true),
    roughnessMap: finalizeTexture(roughCanvas, anisotropy, false),
    bumpMap: finalizeTexture(bumpCanvas, anisotropy, false),
  };
}

function createGlassTowerFacade(anisotropy: number): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = 256;
  diffCanvas.height = 512;
  const dCtx = diffCanvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = 256;
  emCanvas.height = 512;
  const eCtx = emCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256;
  roughCanvas.height = 512;
  const rCtx = roughCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 512;
  const bCtx = bumpCanvas.getContext('2d')!;

  dCtx.fillStyle = '#112031';
  dCtx.fillRect(0, 0, 256, 512);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 256, 512);
  // Matte aluminum mullion grid baseline
  rCtx.fillStyle = '#9c9c9c';
  rCtx.fillRect(0, 0, 256, 512);
  bCtx.fillStyle = '#d4d4d4';
  bCtx.fillRect(0, 0, 256, 512);

  let rng = 9991;
  const rand = () => {
    rng = (rng * 16807) % 2147483647;
    return (rng - 1) / 2147483646;
  };

  for (let y = 0; y < 512; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      const lit = rand() < 0.36;
      if (lit) {
        const col = rand() > 0.35 ? '#f5c784' : '#65dcf5';
        dCtx.fillStyle = col;
        dCtx.fillRect(x + 3, y + 4, 26, 22);
        eCtx.fillStyle = col;
        eCtx.fillRect(x + 3, y + 4, 26, 22);
      } else {
        dCtx.fillStyle = rand() > 0.5 ? '#1c354f' : '#14273b';
        dCtx.fillRect(x + 3, y + 4, 26, 22);
      }
      // Glossy low-roughness curtain wall glass panes recessed inside mullions
      rCtx.fillStyle = '#1a1a1a';
      rCtx.fillRect(x + 3, y + 4, 26, 22);
      bCtx.fillStyle = '#404040';
      bCtx.fillRect(x + 3, y + 4, 26, 22);
    }
    dCtx.fillStyle = '#0a121b';
    dCtx.fillRect(0, y, 256, 4);
    rCtx.fillStyle = '#b4b4b4';
    rCtx.fillRect(0, y, 256, 4);
    bCtx.fillStyle = '#ededed';
    bCtx.fillRect(0, y, 256, 4);
  }

  return {
    map: finalizeTexture(diffCanvas, anisotropy, true),
    emissiveMap: finalizeTexture(emCanvas, anisotropy, true),
    roughnessMap: finalizeTexture(roughCanvas, anisotropy, false),
    bumpMap: finalizeTexture(bumpCanvas, anisotropy, false),
  };
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTexturePack {
  const anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());

  const roadStraight = finalizeTexture(createRoadStraightCanvas(), anisotropy, true);
  const roadBump = finalizeTexture(createRoadBumpCanvas(), anisotropy, false);
  const roadRoughness = finalizeTexture(createRoadRoughnessCanvas(), anisotropy, false);
  const roadIntersection = finalizeTexture(createRoadIntersectionCanvas(), anisotropy, true);
  const sidewalk = finalizeTexture(createSidewalkCanvas(), anisotropy, true, 8, 8);
  const sidewalkBump = finalizeTexture(createSidewalkBumpCanvas(), anisotropy, false, 8, 8);
  const sand = finalizeTexture(createSandCanvas(), anisotropy, true, 16, 48);
  const sandBump = finalizeTexture(createSandBumpCanvas(), anisotropy, false, 16, 48);
  const grass = finalizeTexture(createGrassCanvas(), anisotropy, true, 24, 24);
  const boardwalkWood = finalizeTexture(createBoardwalkCanvas(), anisotropy, true, 2, 42);
  const boardwalkBump = finalizeTexture(createBoardwalkBumpCanvas(), anisotropy, false, 2, 42);
  const contactShadow = finalizeTexture(createContactShadowCanvas(), 1, true);
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  const containerRed = finalizeTexture(createContainerCanvas('#94302a', '#6e201c'), anisotropy, true);
  const containerTeal = finalizeTexture(createContainerCanvas('#196664', '#104745'), anisotropy, true);
  const containerAmber = finalizeTexture(createContainerCanvas('#ad7721', '#825714'), anisotropy, true);

  const neonSigns = [
    createNeonSignTexture('PHỞ SÀI GÒN', '#240f14', '#ffd166', '#ff4f6a'),
    createNeonSignTexture('CÀ PHÊ SỮA ĐÁ', '#0d2224', '#4ade80', '#26e8ff'),
    createNeonSignTexture('BÁNH MÌ SÀI GÒN', '#26140c', '#ffcc4d', '#ff8c42'),
    createNeonSignTexture('ĐỘ XE SÀI GÒN', '#101f18', '#4ade80', '#22c55e'),
  ];

  // Authentic crisp 3:2 Vietnamese National Flag (Cờ Đỏ Sao Vàng — #DA251D & #FFCD00)
  const flagCanvas = document.createElement('canvas');
  flagCanvas.width = 600;
  flagCanvas.height = 400;
  const fctx = flagCanvas.getContext('2d')!;
  fctx.fillStyle = '#da251d';
  fctx.fillRect(0, 0, 600, 400);
  // Subtle woven silk fabric lighting sheen
  const fGrad = fctx.createLinearGradient(0, 0, 600, 400);
  fGrad.addColorStop(0, 'rgba(255,255,255,0.08)');
  fGrad.addColorStop(0.5, 'rgba(0,0,0,0.03)');
  fGrad.addColorStop(1, 'rgba(0,0,0,0.09)');
  fctx.fillStyle = fGrad;
  fctx.fillRect(0, 0, 600, 400);
  // Mathematically exact centered 5-point gold star (outer radius = 0.30 * H)
  const cxF = 300;
  const cyF = 200;
  const outerR = 122;
  const innerR = outerR * (Math.sin(Math.PI / 10) / Math.sin((3 * Math.PI) / 10));
  fctx.fillStyle = '#ffcd00';
  fctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? outerR : innerR;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cxF + Math.cos(ang) * rad;
    const py = cyF + Math.sin(ang) * rad;
    if (i === 0) fctx.moveTo(px, py);
    else fctx.lineTo(px, py);
  }
  fctx.closePath();
  fctx.fill();
  const vietnamFlag = new THREE.CanvasTexture(flagCanvas);
  vietnamFlag.colorSpace = THREE.SRGBColorSpace;
  vietnamFlag.anisotropy = anisotropy;
  vietnamFlag.wrapS = THREE.ClampToEdgeWrapping;
  vietnamFlag.wrapT = THREE.ClampToEdgeWrapping;
  vietnamFlag.needsUpdate = true;

  // Classic Ben Thanh Market Clock Dial
  const cdCanvas = document.createElement('canvas');
  cdCanvas.width = 256;
  cdCanvas.height = 256;
  const cd = cdCanvas.getContext('2d')!;
  cd.fillStyle = '#f5ecd2';
  cd.fillRect(0, 0, 256, 256);
  cd.strokeStyle = '#33281b';
  cd.lineWidth = 10;
  cd.beginPath();
  cd.arc(128, 128, 108, 0, Math.PI * 2);
  cd.stroke();
  cd.fillStyle = '#221a12';
  for (let h = 0; h < 12; h++) {
    const a = (h / 12) * Math.PI * 2 - Math.PI / 2;
    cd.beginPath();
    cd.arc(128 + Math.cos(a) * 86, 128 + Math.sin(a) * 86, h % 3 === 0 ? 8 : 4.5, 0, Math.PI * 2);
    cd.fill();
  }
  cd.strokeStyle = '#1b140d';
  cd.lineWidth = 10;
  cd.lineCap = 'round';
  cd.beginPath();
  cd.moveTo(128, 128);
  cd.lineTo(128, 66);
  cd.stroke();
  cd.lineWidth = 7;
  cd.beginPath();
  cd.moveTo(128, 128);
  cd.lineTo(176, 128);
  cd.stroke();
  cd.fillStyle = '#da251d';
  cd.beginPath();
  cd.arc(128, 128, 9, 0, Math.PI * 2);
  cd.fill();
  const clockDial = new THREE.CanvasTexture(cdCanvas);
  clockDial.colorSpace = THREE.SRGBColorSpace;
  clockDial.needsUpdate = true;

  const benThanhSign = createNeonSignTexture('CHỢ BẾN THÀNH', '#c9a653', '#8c1d18', '#f5e6bd');
  const nguyenHueSign = createNeonSignTexture('PHỐ ĐI BỘ NGUYỄN HUỆ', '#da251d', '#ffcd00', '#ffaa00');
  const bachDangSign = createNeonSignTexture('BẾN BẠCH ĐẰNG', '#0e3352', '#ffffff', '#26e8ff');
  const landmark81Sign = createNeonSignTexture('LANDMARK 81', '#0e1d30', '#ffd26d', '#38bdf8');
  const busRouteSign = createNeonSignTexture('01 BẾN THÀNH', '#0d2918', '#7dff9e', '#22c55e');

  // Richer, deeper Miami Art Deco stucco hues that never wash out in tropical daylight!
  const facades = [
    createArtDecoFacade('#c87974', '#e8dad3', ['#ffe09c', '#ff8ab0', '#8ef0f5'], anisotropy, 1),
    createArtDecoFacade('#5ea39a', '#dcebe7', ['#ffebb0', '#6ee8f5', '#ff99b5'], anisotropy, 2),
    createArtDecoFacade('#c4a370', '#ede2ce', ['#ffd17d', '#ff9975', '#9eeaf8'], anisotropy, 3),
    createArtDecoFacade('#6288ad', '#d7e3ee', ['#ffe29c', '#7ee8ff', '#eda0ff'], anisotropy, 4),
    createArtDecoFacade('#be8462', '#ebe0d5', ['#ffcf78', '#ff8ca0', '#84e0d4'], anisotropy, 5),
  ];

  const glassTower = createGlassTowerFacade(anisotropy);

  const vnShopSigns: THREE.CanvasTexture[] = [
    createNeonSignTexture('CÀ PHÊ SÀI GÒN', '#2c1810', '#fde68a', '#d97706'),
    createNeonSignTexture('TẠP HÓA 24H', '#0b3b2c', '#86efac', '#16a34a'),
    createNeonSignTexture('PHỞ BÒ BÌNH DÂN', '#6b1414', '#fef08a', '#dc2626'),
    createNeonSignTexture('BÁNH MÌ NÓNG GIÒN', '#4a2508', '#fed7aa', '#f59e0b'),
    createNeonSignTexture('TRÀ SỮA TRÂN CHÂU', '#3b1546', '#fbcfe8', '#ec4899'),
    createNeonSignTexture('NHÀ THUỐC TÂY', '#0c3558', '#e0f2fe', '#38bdf8'),
    createNeonSignTexture('CƠM TẤM SƯỜN BÌ', '#5c1f12', '#fde68a', '#ea580c'),
    createNeonSignTexture('HỦ TIẾU NAM VANG', '#1e2f4d', '#fef9c3', '#eab308'),
  ];

  // Warm plank wood floor for Café & Modern Townhouse interiors
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = 256;
  woodCanvas.height = 256;
  const wCtx = woodCanvas.getContext('2d')!;
  wCtx.fillStyle = '#8b5e3c';
  wCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    const shade = ((row * 17) % 18) - 9;
    wCtx.fillStyle = `rgb(${139 + shade},${94 + shade},${60 + shade})`;
    wCtx.fillRect(0, row * 32 + 1, 256, 30);
    wCtx.fillStyle = 'rgba(50,30,15,0.35)';
    wCtx.fillRect(0, row * 32, 256, 2);
    const seam = ((row * 73) % 180) + 32;
    wCtx.fillRect(seam, row * 32, 2, 32);
  }
  const interiorWoodFloor = finalizeTexture(woodCanvas, anisotropy, true, 3, 3);

  // Retro Vietnamese encaustic patterned tile floor for Phở & Tạp Hóa interiors
  const tileCanvas = document.createElement('canvas');
  tileCanvas.width = 256;
  tileCanvas.height = 256;
  const tCtx = tileCanvas.getContext('2d')!;
  tCtx.fillStyle = '#efe7d6';
  tCtx.fillRect(0, 0, 256, 256);
  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      const cx = tx * 64 + 32;
      const cy = ty * 64 + 32;
      const alt = (tx + ty) % 2 === 0;
      tCtx.fillStyle = alt ? '#e8dfd0' : '#cdd8d0';
      tCtx.fillRect(tx * 64 + 2, ty * 64 + 2, 60, 60);
      tCtx.strokeStyle = alt ? '#c99b49' : '#356b5d';
      tCtx.lineWidth = 3;
      tCtx.beginPath();
      tCtx.moveTo(cx, cy - 18);
      tCtx.lineTo(cx + 18, cy);
      tCtx.lineTo(cx, cy + 18);
      tCtx.lineTo(cx - 18, cy);
      tCtx.closePath();
      tCtx.stroke();
    }
  }
  const interiorTileFloor = finalizeTexture(tileCanvas, anisotropy, true, 3, 3);

  const all: THREE.Texture[] = [
    roadStraight,
    roadBump,
    roadRoughness,
    roadIntersection,
    sidewalk,
    sidewalkBump,
    sand,
    sandBump,
    grass,
    boardwalkWood,
    boardwalkBump,
    contactShadow,
    containerRed,
    containerTeal,
    containerAmber,
    ...neonSigns,
    ...vnShopSigns,
    interiorWoodFloor,
    interiorTileFloor,
    vietnamFlag,
    clockDial,
    benThanhSign,
    nguyenHueSign,
    bachDangSign,
    landmark81Sign,
    busRouteSign,
    glassTower.map,
    glassTower.emissiveMap,
    glassTower.roughnessMap,
    glassTower.bumpMap,
    ...facades.flatMap((f) => [f.map, f.emissiveMap, f.roughnessMap, f.bumpMap]),
  ];

  return {
    roadStraight,
    roadBump,
    roadRoughness,
    roadIntersection,
    sidewalk,
    sidewalkBump,
    sand,
    sandBump,
    grass,
    boardwalkWood,
    boardwalkBump,
    contactShadow,
    containerRed,
    containerTeal,
    containerAmber,
    neonSigns,
    vnShopSigns,
    interiorWoodFloor,
    interiorTileFloor,
    vietnamFlag,
    clockDial,
    benThanhSign,
    nguyenHueSign,
    bachDangSign,
    landmark81Sign,
    busRouteSign,
    facades,
    glassTower,
    dispose: () => {
      for (const tex of all) tex.dispose();
    },
  };
}

export function createSkyGradientTexture(mode: 'sunset' | 'day' | 'night'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);

  if (mode === 'sunset') {
    grad.addColorStop(0.0, '#0f0c2e');
    grad.addColorStop(0.18, '#2d1654');
    grad.addColorStop(0.36, '#7c2564');
    grad.addColorStop(0.54, '#cc4268');
    grad.addColorStop(0.68, '#f0714d');
    grad.addColorStop(0.80, '#f9aa5c');
    grad.addColorStop(0.90, '#ffd485');
    grad.addColorStop(1.0, '#d96c5a');
  } else if (mode === 'day') {
    grad.addColorStop(0.0, '#0a3a82');
    grad.addColorStop(0.28, '#1a68c4');
    grad.addColorStop(0.58, '#46a3eb');
    grad.addColorStop(0.80, '#7ccbf5');
    grad.addColorStop(0.93, '#b8e4f9');
    grad.addColorStop(1.0, '#dcf1fb');
  } else {
    grad.addColorStop(0.0, '#02030a');
    grad.addColorStop(0.30, '#070a1f');
    grad.addColorStop(0.58, '#121038');
    grad.addColorStop(0.78, '#271447');
    grad.addColorStop(0.90, '#451a4e');
    grad.addColorStop(1.0, '#1f1030');
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  if (mode === 'night') {
    // Subtle diagonal Milky Way glow band
    ctx.save();
    ctx.translate(256, 130);
    ctx.rotate(-0.38);
    const mw = ctx.createLinearGradient(0, -48, 0, 48);
    mw.addColorStop(0, 'rgba(130, 155, 255, 0)');
    mw.addColorStop(0.5, 'rgba(165, 145, 255, 0.14)');
    mw.addColorStop(1, 'rgba(130, 155, 255, 0)');
    ctx.fillStyle = mw;
    ctx.fillRect(-320, -48, 640, 96);
    ctx.restore();

    // Horizon city light pollution haze (Saigon magenta-amber glow)
    const haze = ctx.createRadialGradient(256, 370, 20, 256, 370, 260);
    haze.addColorStop(0, 'rgba(255, 92, 168, 0.24)');
    haze.addColorStop(0.55, 'rgba(62, 180, 255, 0.08)');
    haze.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 220, 512, 260);

    // Crisp multi-tier stars
    let sSeed = 918273;
    const srand = () => {
      sSeed = (sSeed * 16807) % 2147483647;
      return (sSeed - 1) / 2147483646;
    };
    for (let i = 0; i < 360; i++) {
      const sx = srand() * 512;
      const sy = srand() * 270;
      const bright = srand();
      const r = bright > 0.92 ? 1.9 : bright > 0.72 ? 1.2 : 0.7;
      const tint = bright > 0.88 ? '200, 225, 255' : bright < 0.2 ? '255, 220, 195' : '255, 255, 255';
      ctx.fillStyle = `rgba(${tint},${0.28 + bright * 0.68})`;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Distant atmospheric horizon glow band
    const hg = ctx.createRadialGradient(256, 330, 15, 256, 330, 220);
    if (mode === 'sunset') {
      hg.addColorStop(0, 'rgba(255, 220, 130, 0.45)');
      hg.addColorStop(0.5, 'rgba(255, 118, 88, 0.16)');
      hg.addColorStop(1, 'rgba(255, 118, 88, 0)');
    } else {
      hg.addColorStop(0, 'rgba(255, 250, 228, 0.34)');
      hg.addColorStop(0.5, 'rgba(170, 228, 255, 0.12)');
      hg.addColorStop(1, 'rgba(170, 228, 255, 0)');
    }
    ctx.fillStyle = hg;
    ctx.fillRect(0, 160, 512, 260);

    // Layered GTA 6 tropical cumulus clouds (shaded crown + lit underbelly)
    let cSeed = mode === 'sunset' ? 424242 : 778899;
    const crand = () => {
      cSeed = (cSeed * 16807) % 2147483647;
      return (cSeed - 1) / 2147483646;
    };
    for (let i = 0; i < 32; i++) {
      const cx = crand() * 512;
      const cy = 115 + crand() * 140;
      const rx = 34 + crand() * 68;
      const ry = 7 + crand() * 13;
      const alpha = 0.16 + crand() * 0.16;

      // Shaded upper volume
      ctx.fillStyle =
        mode === 'sunset'
          ? `rgba(110, 44, 96, ${alpha * 0.72})`
          : `rgba(130, 178, 220, ${alpha * 0.45})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy - ry * 0.25, rx * 0.96, ry * 0.92, 0, 0, Math.PI * 2);
      ctx.fill();

      // Sunlit rim underbelly
      ctx.fillStyle =
        mode === 'sunset'
          ? `rgba(255, 198, 138, ${alpha * 1.15})`
          : `rgba(255, 255, 255, ${alpha * 1.25})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy + ry * 0.15, rx, ry * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSunGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 128);
  grad.addColorStop(0.0, 'rgba(255, 255, 240, 1.0)');
  grad.addColorStop(0.18, 'rgba(255, 232, 175, 0.85)');
  grad.addColorStop(0.45, 'rgba(255, 160, 110, 0.28)');
  grad.addColorStop(0.75, 'rgba(255, 110, 130, 0.08)');
  grad.addColorStop(1.0, 'rgba(255, 110, 130, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createNeonPoolTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.85)');
  grad.addColorStop(0.4, 'rgba(255, 255, 255, 0.35)');
  grad.addColorStop(0.75, 'rgba(255, 255, 255, 0.08)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
