import { useEffect, useRef } from 'react';
import { MinimapFrame } from '../game/types';

interface MinimapProps {
  getFrame: () => MinimapFrame | null;
}

export function Minimap({ getFrame }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let rafId = 0;
    let blinkTick = 0;

    const draw = () => {
      rafId = requestAnimationFrame(draw);
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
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

      // Shallow turquoise coastal water shelf
      ctx.fillStyle = '#146d86';
      ctx.fillRect(toX(208), toY(-210), 68 * scale, 420 * scale);

      // Island land mass
      ctx.fillStyle = '#2a2f3a';
      ctx.fillRect(toX(-206), toY(-195), (206 + frame.beachX) * scale, 390 * scale);

      // Golden Beach strip
      ctx.fillStyle = '#b99d6d';
      ctx.fillRect(toX(frame.beachX), toY(-195), 60 * scale, 390 * scale);

      // Vice Beach Marina Pier & floating slips
      ctx.fillStyle = '#8b6a48';
      ctx.fillRect(toX(196), toY(18), 72 * scale, 12 * scale);
      ctx.fillRect(toX(244), toY(11), 16 * scale, 26 * scale);
      // North Cove Dock
      ctx.fillRect(toX(200), toY(-82), 42 * scale, 8 * scale);

      // Offshore Vice Keys Tropical Island
      if (frame.islandPos) {
        ctx.fillStyle = '#22b8c4';
        ctx.beginPath();
        ctx.arc(toX(frame.islandPos.x), toY(frame.islandPos.z), (frame.islandPos.radius + 10) * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#c4a76e';
        ctx.beginPath();
        ctx.arc(toX(frame.islandPos.x), toY(frame.islandPos.z), frame.islandPos.radius * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3d704a';
        ctx.beginPath();
        ctx.arc(toX(frame.islandPos.x), toY(frame.islandPos.z), 15 * scale, 0, Math.PI * 2);
        ctx.fill();
      }

      // Road grid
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

      // Highlight Neon Plaza
      ctx.fillStyle = '#36586b';
      ctx.fillRect(toX(15), toY(-55), 40 * scale, 40 * scale);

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
        } else if (e.type === 'garage') {
          ctx.fillStyle = '#4ade80';
          ctx.beginPath();
          ctx.arc(ex, ey, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0d0a14';
          ctx.font = 'bold 8px "Chakra Petch", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('G', ex, ey + 0.5);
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
