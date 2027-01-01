import { useEffect, useRef } from 'react';
import {
  BEACH_304_PLAZA_Z,
  BEACH_304_SEAWALL_Z,
  BEACH_304_WATER_Z,
  CAN_GIO_START_Z,
  FERRY_NORTH_START_Z,
  FERRY_SOUTH_END_Z,
  HTP_WIDTH,
  MEMORIAL_POS,
  MONKEY_ISLAND_POS,
  Q7_CROSS_ZS,
  Q7_END_Z,
  Q7_START_Z,
  RIVER_SR_NORTH_Z,
  RIVER_SR_SOUTH_Z,
  RUNG_SAC_WIDTH,
} from '../game/expansion';
import { MinimapFrame } from '../game/types';

interface MinimapProps {
  getFrame: () => MinimapFrame | null;
}

export function Minimap({ getFrame }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let rafId = 0;
    let blinkTick = 0;
    let lastDraw = 0;
    const canvas = canvasRef.current;
    const ctx = canvas ? canvas.getContext('2d') : null;

    const draw = (now: number) => {
      rafId = requestAnimationFrame(draw);
      if (now - lastDraw < 66) return;
      lastDraw = now;
      if (!canvas || !ctx) return;
      const frame = getFrame();
      if (!frame) return;

      blinkTick += 0.14;
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const scale = 0.72; // pixels per world meter

      ctx.clearRect(0, 0, w, h);

      // Ocean base
      ctx.fillStyle = '#0f3f59';
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(cx, cy);
      // Orient radar relative to camera yaw so "up" is forward!
      ctx.rotate(frame.cameraYaw);

      const toX = (wx: number) => (wx - frame.playerX) * scale;
      const toY = (wz: number) => (wz - frame.playerZ) * scale;

      const riverWest = frame.riverBounds?.westX ?? 166;
      const riverEast = frame.riverBounds?.eastX ?? 264;

      // District 1 West Bank land mass
      ctx.fillStyle = '#2a2f3a';
      ctx.fillRect(toX(-206), toY(-195), (206 + riverWest) * scale, 390 * scale);

      // Bến Bạch Đằng granite riverfront promenade
      ctx.fillStyle = '#cfc5b4';
      ctx.fillRect(toX(frame.beachX), toY(-195), (riverWest - frame.beachX) * scale, 390 * scale);

      // Sông Sài Gòn river channel
      ctx.fillStyle = '#126e84';
      ctx.fillRect(toX(riverWest), toY(-260), (riverEast - riverWest) * scale, 520 * scale);

      // Thủ Thiêm / Vinhomes Central Park East Bank
      ctx.fillStyle = '#335d42';
      ctx.fillRect(toX(riverEast), toY(-195), (412 - riverEast) * scale, 390 * scale);

      // Floating boat piers at Bến Bạch Đằng & Ba Son
      ctx.fillStyle = '#8b6a48';
      ctx.fillRect(toX(166), toY(28), 30 * scale, 8 * scale);
      ctx.fillRect(toX(166), toY(-82), 28 * scale, 8 * scale);

      // East Bank boulevard & Landmark 81 plaza
      ctx.fillStyle = '#626877';
      ctx.fillRect(toX(285), toY(-150), 14 * scale, 300 * scale);
      ctx.fillRect(toX(285), toY(-7), 56 * scale, 14 * scale);

      // Bridges across Sông Sài Gòn (Cầu Ba Son & Cầu Thủ Thiêm)
      ctx.fillStyle = '#cbd5e1';
      for (const bz of frame.bridgeZs ?? [0, 140]) {
        ctx.fillRect(toX(146), toY(bz - 7), 138 * scale, 14 * scale);
      }

      // District 1 road grid
      ctx.strokeStyle = '#626877';
      ctx.lineWidth = 10 * scale;
      for (const rc of frame.roadCoords) {
        ctx.beginPath();
        ctx.moveTo(toX(rc), toY(-150));
        ctx.lineTo(toX(rc), toY(150));
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(toX(-150), toY(rc));
        ctx.lineTo(toX(150), toY(rc));
        ctx.stroke();
      }

      // Highlight Phố đi bộ Nguyễn Huệ & Chợ Bến Thành blocks
      ctx.fillStyle = '#b99d6d';
      ctx.fillRect(toX(15), toY(-55), 40 * scale, 40 * scale);
      ctx.fillStyle = '#a85a3a';
      ctx.fillRect(toX(17), toY(20), 36 * scale, 28 * scale);

      // --- Southern Expansion: Quận 7, Sông Soài Rạp, Bến phà Bình Khánh, Cần Giờ & Biển 30/4 ---
      // Zone 1: Quận 7 landmass & Huỳnh Tấn Phát avenue
      ctx.fillStyle = '#3f4a3b';
      ctx.fillRect(toX(-130), toY(Q7_START_Z), 260 * scale, (Q7_END_Z - Q7_START_Z) * scale);
      ctx.fillStyle = '#626877';
      ctx.fillRect(toX(-HTP_WIDTH / 2), toY(Q7_START_Z - 2), HTP_WIDTH * scale, (Q7_END_Z - Q7_START_Z + 4) * scale);
      for (const cz of Q7_CROSS_ZS) {
        ctx.fillRect(toX(-122), toY(cz - 7), 244 * scale, 14 * scale);
      }

      // Zone 2: Nhà Bè & Bình Khánh concrete ferry aprons + Sông Soài Rạp river channel
      ctx.fillStyle = '#6b7280';
      ctx.fillRect(toX(-44), toY(FERRY_NORTH_START_Z), 88 * scale, (RIVER_SR_NORTH_Z - FERRY_NORTH_START_Z) * scale);
      ctx.fillRect(toX(-44), toY(RIVER_SR_SOUTH_Z), 88 * scale, (FERRY_SOUTH_END_Z - RIVER_SR_SOUTH_Z) * scale);
      ctx.fillStyle = '#334155';
      ctx.fillRect(toX(-19), toY(FERRY_NORTH_START_Z), 38 * scale, (RIVER_SR_NORTH_Z - FERRY_NORTH_START_Z - 4) * scale);
      ctx.fillRect(toX(-19), toY(RIVER_SR_SOUTH_Z + 4), 38 * scale, (FERRY_SOUTH_END_Z - RIVER_SR_SOUTH_Z - 4) * scale);
      ctx.fillStyle = '#126e84';
      ctx.fillRect(toX(-420), toY(RIVER_SR_NORTH_Z), 900 * scale, (RIVER_SR_SOUTH_Z - RIVER_SR_NORTH_Z) * scale);

      // Zone 3: Cần Giờ mangrove forest, Đường Rừng Sác, Đảo Khỉ & Memorial spurs, Biển 30/4
      ctx.fillStyle = '#2d442b';
      ctx.fillRect(toX(-190), toY(CAN_GIO_START_Z), 380 * scale, (BEACH_304_SEAWALL_Z - CAN_GIO_START_Z) * scale);
      ctx.fillStyle = '#5a4d41'; // dark sand beach 30/4
      ctx.fillRect(toX(-170), toY(BEACH_304_SEAWALL_Z), 340 * scale, (BEACH_304_WATER_Z - BEACH_304_SEAWALL_Z) * scale);
      ctx.fillStyle = '#626877'; // Đường Rừng Sác
      ctx.fillRect(toX(-RUNG_SAC_WIDTH / 2), toY(CAN_GIO_START_Z), RUNG_SAC_WIDTH * scale, (BEACH_304_PLAZA_Z + 6 - CAN_GIO_START_Z) * scale);
      ctx.fillRect(toX(-62), toY(MONKEY_ISLAND_POS.z - 4.5), 56 * scale, 9 * scale);
      ctx.fillRect(toX(6), toY(MEMORIAL_POS.z - 4.5), 52 * scale, 9 * scale);
      ctx.fillRect(toX(-90), toY(BEACH_304_PLAZA_Z - 11), 180 * scale, 22 * scale);
      ctx.fillStyle = '#8f7a56';
      ctx.beginPath();
      ctx.arc(toX(MONKEY_ISLAND_POS.x), toY(MONKEY_ISLAND_POS.z), 28 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a8a29e';
      ctx.fillRect(toX(MEMORIAL_POS.x - 32), toY(MEMORIAL_POS.z - 31), 64 * scale, 62 * scale);

      // Landmark 81 gold/cyan diamond emblem
      if (frame.landmark81) {
        const lx = toX(frame.landmark81.x);
        const ly = toY(frame.landmark81.z);
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-5.5, -5.5, 11, 11);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-5.5, -5.5, 11, 11);
        ctx.restore();
      }

      // Entities
      for (const e of frame.entities) {
        const ex = toX(e.x);
        const ey = toY(e.z);
        if (Math.hypot(ex, ey) > w * 0.72) continue;

        if (e.type === 'civilian') {
          ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
          ctx.fillRect(ex - 2, ey - 2, 4, 4);
        } else if (e.type === 'boat') {
          ctx.save();
          ctx.translate(ex, ey);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = '#26e8ff';
          ctx.fillRect(-3.4, -3.4, 6.8, 6.8);
          ctx.strokeStyle = '#0d0a14';
          ctx.lineWidth = 1;
          ctx.strokeRect(-3.4, -3.4, 6.8, 6.8);
          ctx.restore();
        } else if (e.type === 'ped') {
          ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
          ctx.fillRect(ex - 1.2, ey - 1.2, 2.4, 2.4);
        } else if (e.type === 'police') {
          const isRed = Math.sin(blinkTick * 1.4) > 0;
          ctx.fillStyle = frame.wantedStars > 0 ? (isRed ? '#ff3355' : '#38bdf8') : '#60a5fa';
          ctx.beginPath();
          ctx.arc(ex, ey, frame.wantedStars > 0 ? 4.2 : 3, 0, Math.PI * 2);
          ctx.fill();
        } else if (e.type === 'target') {
          ctx.fillStyle = '#ff3b5c';
          ctx.beginPath();
          ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.stroke();
        } else if (e.type === 'thief') {
          ctx.save();
          ctx.translate(ex, ey);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = '#f97316';
          ctx.fillRect(-3.4, -3.4, 6.8, 6.8);
          ctx.strokeStyle = '#0d0a14';
          ctx.lineWidth = 1;
          ctx.strokeRect(-3.4, -3.4, 6.8, 6.8);
          ctx.restore();
        } else if (e.type === 'pickup_cash') {
          ctx.fillStyle = '#f5c542';
          ctx.fillRect(ex - 2.5, ey - 2.5, 5, 5);
        } else if (e.type === 'pickup_health') {
          ctx.fillStyle = '#ff5c8a';
          ctx.fillRect(ex - 2.5, ey - 2.5, 5, 5);
        } else if (e.type === 'pickup_armor') {
          ctx.fillStyle = '#26d9f5';
          ctx.fillRect(ex - 2.5, ey - 2.5, 5, 5);
        } else if (e.type === 'roadblock') {
          ctx.save();
          ctx.translate(ex, ey);
          ctx.rotate(-(e.heading ?? 0));
          ctx.fillStyle = '#f97316';
          ctx.fillRect(-6, -2.2, 12, 4.4);
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(-3, -2.2, 3, 4.4);
          ctx.fillRect(3, -2.2, 3, 4.4);
          ctx.restore();
        } else if (e.type === 'garage') {
          ctx.fillStyle = '#4ade80';
          ctx.beginPath();
          ctx.arc(ex, ey, 5.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0d0a14';
          ctx.font = 'bold 8px "Chakra Petch", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('G', ex, ey + 0.5);
        } else if (e.type === 'wash') {
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(ex, ey, 5.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#061522';
          ctx.font = 'bold 7.5px "Chakra Petch", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('W', ex, ey + 0.5);
        } else if (e.type === 'nh_event') {
          ctx.save();
          ctx.translate(ex, ey);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = '#ff4f9a';
          ctx.fillRect(-4.6, -4.6, 9.2, 9.2);
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 1.4;
          ctx.strokeRect(-4.6, -4.6, 9.2, 9.2);
          ctx.restore();
        } else if (e.type === 'showroom') {
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(ex, ey, 5.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0d0a14';
          ctx.font = 'bold 8px "Chakra Petch", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('S', ex, ey + 0.5);
        } else if (e.type === 'bar') {
          ctx.fillStyle = '#ff2d85';
          ctx.beginPath();
          ctx.arc(ex, ey, 5.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 7px "Chakra Petch", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('♪', ex, ey + 0.5);
        } else if (e.type === 'priority') {
          const isAlt = Math.sin(blinkTick * 1.6) > 0;
          ctx.fillStyle = e.color ?? (isAlt ? '#ff3344' : '#facc15');
          ctx.beginPath();
          ctx.arc(ex, ey, 4.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.stroke();
        } else if (e.type === 'racer') {
          ctx.fillStyle = '#22d3ee';
          ctx.fillRect(ex - 2.6, ey - 2.6, 5.2, 5.2);
        } else if (e.type === 'biker') {
          ctx.fillStyle = '#fb923c';
          ctx.beginPath();
          ctx.arc(ex, ey, 2.8, 0, Math.PI * 2);
          ctx.fill();
        } else if (e.type === 'ferry') {
          ctx.fillStyle = '#facc15';
          ctx.fillRect(ex - 5, ey - 7, 10, 14);
          ctx.strokeStyle = '#0c4a6e';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(ex - 5, ey - 7, 10, 14);
        } else if (e.type === 'ferry_terminal') {
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(ex, ey, 6.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.fillStyle = '#04121f';
          ctx.font = 'bold 8.5px "Chakra Petch", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('B', ex, ey + 0.5);
        } else if (e.type === 'monkey_island') {
          ctx.fillStyle = '#d97706';
          ctx.beginPath();
          ctx.arc(ex, ey, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 7.5px "Chakra Petch", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('K', ex, ey + 0.5);
        } else if (e.type === 'memorial') {
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(ex, ey, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.font = 'bold 7.5px "Chakra Petch", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('D', ex, ey + 0.5);
        } else if (e.type === 'beach_304') {
          ctx.fillStyle = '#06b6d4';
          ctx.beginPath();
          ctx.arc(ex, ey, 5.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#061522';
          ctx.font = 'bold 6.5px "Chakra Petch", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('30', ex, ey + 0.5);
        } else if (e.type === 'store') {
          ctx.fillStyle = '#ffc83d';
          ctx.fillRect(ex - 4.5, ey - 4.5, 9, 9);
          ctx.fillStyle = '#0d0a14';
          ctx.font = 'bold 8px "Chakra Petch", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('$', ex, ey + 0.5);
        } else if (e.type === 'cash_truck') {
          ctx.save();
          ctx.translate(ex, ey);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(-4.5, -4.5, 9, 9);
          ctx.strokeStyle = '#0d0a14';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(-4.5, -4.5, 9, 9);
          ctx.restore();
        } else if (e.type === 'partner') {
          ctx.fillStyle = e.color ?? '#38e8ff';
          ctx.beginPath();
          ctx.arc(ex, ey, 3.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        } else if (e.type === 'beacon' || e.type === 'mission_target') {
          ctx.fillStyle = e.color ?? '#f7c948';
          ctx.beginPath();
          ctx.arc(ex, ey, e.type === 'mission_target' ? 6 : 4.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#0d0a14';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }

      ctx.restore();

      // Player heading arrow in center
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(frame.cameraYaw - frame.playerHeading);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0d0a14';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(5.5, 6);
      ctx.lineTo(0, 3);
      ctx.lineTo(-5.5, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // North indicator
      const nx = cx + Math.sin(frame.cameraYaw) * (w / 2 - 12);
      const ny = cy - Math.cos(frame.cameraYaw) * (h / 2 - 12);
      ctx.fillStyle = '#0d0a14';
      ctx.fillRect(nx - 7, ny - 7, 14, 14);
      ctx.fillStyle = '#ff5a79';
      ctx.font = 'bold 10px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('B', nx, ny + 0.5);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [getFrame]);

  return (
    <div className="relative overflow-hidden rounded-lg border-2 border-white/25 bg-[#0f3f59] shadow-lg">
      <canvas ref={canvasRef} width={186} height={140} className="block h-[132px] w-[176px] sm:h-[140px] sm:w-[186px]" />
    </div>
  );
}
