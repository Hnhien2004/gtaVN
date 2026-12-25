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
  facades: { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture }[];
  glassTower: { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture };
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
): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = 256;
  diffCanvas.height = 512;
  const dCtx = diffCanvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = 256;
  emCanvas.height = 512;
  const eCtx = emCanvas.getContext('2d')!;

  dCtx.fillStyle = baseColor;
  dCtx.fillRect(0, 0, 256, 512);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 256, 512);

  // Architectural cornice & horizontal banding with shadow depth
  for (let y = 0; y < 512; y += 64) {
    dCtx.fillStyle = trimColor;
    dCtx.fillRect(0, y, 256, 7);
    dCtx.fillStyle = 'rgba(0,0,0,0.22)';
    dCtx.fillRect(0, y + 7, 256, 3);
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

      // Window mullion & sill
      dCtx.fillStyle = 'rgba(16,20,28,0.65)';
      dCtx.fillRect(x + winW / 2 - 1, y, 2, winH);
      dCtx.fillStyle = trimColor;
      dCtx.fillRect(x - 4, y + winH + 1, winW + 8, 4);
      eCtx.fillStyle = '#000000';
      eCtx.fillRect(x + winW / 2 - 1, y, 2, winH);
    }
  }

  return {
    map: finalizeTexture(diffCanvas, anisotropy, true),
    emissiveMap: finalizeTexture(emCanvas, anisotropy, true),
  };
}

function createGlassTowerFacade(anisotropy: number): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = 256;
  diffCanvas.height = 512;
  const dCtx = diffCanvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = 256;
  emCanvas.height = 512;
  const eCtx = emCanvas.getContext('2d')!;

  dCtx.fillStyle = '#112031';
  dCtx.fillRect(0, 0, 256, 512);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 256, 512);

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
    }
    dCtx.fillStyle = '#0a121b';
    dCtx.fillRect(0, y, 256, 4);
  }

  return {
    map: finalizeTexture(diffCanvas, anisotropy, true),
    emissiveMap: finalizeTexture(emCanvas, anisotropy, true),
  };
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTexturePack {
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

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
    createNeonSignTexture('VICE HOTEL', '#1b0c26', '#ff5ca8', '#ff3b8d'),
    createNeonSignTexture('OCEAN CLUB', '#0a1f2b', '#2ee8ff', '#18c2e0'),
    createNeonSignTexture('PALM LOUNGE', '#241418', '#ffd166', '#ff9b42'),
    createNeonSignTexture('VICE CUSTOMS', '#141c24', '#4ade80', '#22c55e'),
  ];

  // Richer, deeper Miami Art Deco stucco hues that never wash out in tropical daylight!
  const facades = [
    createArtDecoFacade('#c87974', '#e8dad3', ['#ffe09c', '#ff8ab0', '#8ef0f5'], anisotropy, 1),
    createArtDecoFacade('#5ea39a', '#dcebe7', ['#ffebb0', '#6ee8f5', '#ff99b5'], anisotropy, 2),
    createArtDecoFacade('#c4a370', '#ede2ce', ['#ffd17d', '#ff9975', '#9eeaf8'], anisotropy, 3),
    createArtDecoFacade('#6288ad', '#d7e3ee', ['#ffe29c', '#7ee8ff', '#eda0ff'], anisotropy, 4),
    createArtDecoFacade('#be8462', '#ebe0d5', ['#ffcf78', '#ff8ca0', '#84e0d4'], anisotropy, 5),
  ];

  const glassTower = createGlassTowerFacade(anisotropy);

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
    glassTower.map,
    glassTower.emissiveMap,
    ...facades.flatMap((f) => [f.map, f.emissiveMap]),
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
    grad.addColorStop(0.0, '#140c30');
    grad.addColorStop(0.24, '#471b59');
    grad.addColorStop(0.48, '#b53b68');
    grad.addColorStop(0.68, '#eb724c');
    grad.addColorStop(0.84, '#f5b864');
    grad.addColorStop(1.0, '#d87d52');
  } else if (mode === 'day') {
    grad.addColorStop(0.0, '#10448c');
    grad.addColorStop(0.38, '#2979cc');
    grad.addColorStop(0.72, '#5cb0eb');
    grad.addColorStop(0.92, '#92cef2');
    grad.addColorStop(1.0, '#b5ddf5');
  } else {
    grad.addColorStop(0.0, '#03040b');
    grad.addColorStop(0.38, '#090c21');
    grad.addColorStop(0.72, '#161032');
    grad.addColorStop(0.9, '#2b153f');
    grad.addColorStop(1.0, '#1a0d29');
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  if (mode === 'night') {
    for (let i = 0; i < 280; i++) {
      const sx = Math.random() * 512;
      const sy = Math.random() * 250;
      const r = Math.random() > 0.85 ? 1.8 : 0.9;
      ctx.fillStyle = `rgba(255,255,255,${0.32 + Math.random() * 0.6})`;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    for (let i = 0; i < 26; i++) {
      const cx = Math.random() * 512;
      const cy = 110 + Math.random() * 145;
      const rx = 38 + Math.random() * 68;
      const ry = 8 + Math.random() * 14;
      ctx.fillStyle =
        mode === 'sunset'
          ? `rgba(255, 184, 152, ${0.16 + Math.random() * 0.14})`
          : `rgba(255, 255, 255, ${0.18 + Math.random() * 0.18})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
