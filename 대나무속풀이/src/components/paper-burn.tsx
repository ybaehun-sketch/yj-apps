import { useEffect, useRef } from "react";
import { useT } from "@/lib/story-lang-context";

type Shard = {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  poly: Array<[number, number]>;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  scale: number;
  alpha: number;
  delay: number;
};

type Leaf = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  size: number;
  alpha: number;
};

type WindLine = {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
};

function buildPaperCanvas(text: string, brand: string, w: number, h: number): HTMLCanvasElement {
  const off = document.createElement("canvas");
  off.width = w;
  off.height = h;
  const g = off.getContext("2d")!;

  const grad = g.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#f5ecd7");
  grad.addColorStop(1, "#e5d3ae");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  // 한지 미세 섬유결
  g.strokeStyle = "rgba(130, 95, 55, 0.08)";
  g.lineWidth = 1;
  for (let i = 0; i < 40; i++) {
    const x1 = Math.random() * w;
    const y1 = Math.random() * h;
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x1 + (Math.random() - 0.5) * 28, y1 + (Math.random() - 0.5) * 28);
    g.stroke();
  }

  g.strokeStyle = "rgba(130, 75, 38, 0.35)";
  g.lineWidth = 2.5;
  g.strokeRect(10, 10, w - 20, h - 20);

  g.fillStyle = "rgba(153, 51, 34, 0.8)";
  g.font = 'bold 13px "Gowun Batang", serif';
  g.textAlign = "center";
  g.fillText(brand, w / 2, 34);

  g.fillStyle = "#292018";
  g.font = 'bold 15px "Gowun Batang", sans-serif';
  g.textAlign = "left";
  const maxW = w - 40;
  let line = "";
  let y = 68;
  const chars = Array.from(text.trim());
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === "\n") {
      g.fillText(line, 20, y);
      line = "";
      y += 24;
      if (y > h - 24) break;
      continue;
    }
    const test = line + ch;
    if (g.measureText(test).width > maxW) {
      g.fillText(line, 20, y);
      line = ch;
      y += 24;
      if (y > h - 24) break;
    } else {
      line = test;
    }
  }
  if (line && y <= h - 20) g.fillText(line, 20, y);

  return off;
}

export function PaperBurn({ text }: { text: string }) {
  const { t } = useT();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const r = cv.getBoundingClientRect();
    const W = Math.max(280, r.width || 340);
    const H = Math.max(280, r.height || 340);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr;
    cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const paperW = Math.min(248, W * 0.72);
    const paperH = 230;
    const paperX = (W - paperW) / 2;
    const paperY = (H - paperH) / 2;
    const paperImg = buildPaperCanvas(text, t.lotto.brand, paperW, paperH);

    const cols = 7;
    const rows = 7;
    const sw = paperW / cols;
    const sh = paperH / rows;
    const shards: Shard[] = [];

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const sx = col * sw;
        const sy = row * sh;
        const order = (cols - col) * 0.08 + row * 0.06 + Math.random() * 0.25;
        // 약간 울퉁불퉁한 다각형 조각
        const pad = 2.5;
        const poly: Array<[number, number]> = [
          [-sw / 2 - Math.random() * pad, -sh / 2 - Math.random() * pad],
          [sw / 2 + Math.random() * pad, -sh / 2 - Math.random() * pad],
          [sw / 2 + Math.random() * pad, sh / 2 + Math.random() * pad],
          [-sw / 2 - Math.random() * pad, sh / 2 + Math.random() * pad],
        ];
        shards.push({
          sx,
          sy,
          sw,
          sh,
          poly,
          x: paperX + sx + sw / 2,
          y: paperY + sy + sh / 2,
          vx: 1.6 + Math.random() * 4.2,
          vy: -1.8 - Math.random() * 3.4,
          rot: 0,
          vrot: (Math.random() - 0.5) * 0.18,
          scale: 1,
          alpha: 1,
          delay: 0.65 + order * 1.15,
        });
      }
    }

    const leaves: Leaf[] = Array.from({ length: 24 }, () => ({
      x: -20 - Math.random() * W * 0.7,
      y: Math.random() * H,
      vx: 3.5 + Math.random() * 4.2,
      vy: -0.6 - Math.random() * 1.5,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.12,
      size: 6 + Math.random() * 8,
      alpha: 0.45 + Math.random() * 0.45,
    }));

    const windLines: WindLine[] = Array.from({ length: 12 }, () => ({
      x: -120 - Math.random() * W,
      y: 25 + Math.random() * (H - 50),
      len: 70 + Math.random() * 100,
      speed: 6.5 + Math.random() * 5.5,
      alpha: 0.12 + Math.random() * 0.2,
    }));

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      ctx.clearRect(0, 0, W, H);

      for (const w of windLines) {
        if (elapsed > 0.25) {
          w.x += w.speed;
          if (w.x > W + 40) w.x = -w.len - Math.random() * 80;
          ctx.beginPath();
          ctx.strokeStyle = `rgba(167, 243, 208, ${w.alpha})`;
          ctx.lineWidth = 1.5;
          ctx.moveTo(w.x, w.y);
          ctx.quadraticCurveTo(w.x + w.len * 0.5, w.y - 8, w.x + w.len, w.y - 2);
          ctx.stroke();
        }
      }

      let alive = 0;
      for (const s of shards) {
        if (elapsed < s.delay) {
          const shake = elapsed > 0.4 ? Math.sin(elapsed * 45 + s.sx) * 1.4 : 0;
          ctx.save();
          ctx.translate(s.x + shake, s.y);
          ctx.drawImage(paperImg, s.sx, s.sy, s.sw, s.sh, -s.sw / 2, -s.sh / 2, s.sw + 0.5, s.sh + 0.5);
          ctx.restore();
          alive++;
        } else {
          const dt = elapsed - s.delay;
          s.x += s.vx + dt * 2.3;
          s.y += s.vy - Math.sin(dt * 4 + s.sx) * 0.7;
          s.rot += s.vrot;
          s.alpha = Math.max(0, 1 - dt * 0.45);
          s.scale = Math.max(0.22, 1 - dt * 0.2);
          if (s.alpha > 0.01) {
            alive++;
            ctx.save();
            ctx.globalAlpha = s.alpha;
            ctx.translate(s.x, s.y);
            ctx.rotate(s.rot);
            ctx.scale(s.scale, s.scale);
            ctx.beginPath();
            ctx.moveTo(s.poly[0][0], s.poly[0][1]);
            for (let i = 1; i < s.poly.length; i++) ctx.lineTo(s.poly[i][0], s.poly[i][1]);
            ctx.closePath();
            ctx.clip();
            ctx.drawImage(paperImg, s.sx, s.sy, s.sw, s.sh, -s.sw / 2, -s.sh / 2, s.sw, s.sh);
            ctx.restore();
          }
        }
      }

      for (const l of leaves) {
        if (elapsed > 0.3) {
          l.x += l.vx;
          l.y += l.vy + Math.sin(elapsed * 3 + l.x * 0.02) * 0.8;
          l.rot += l.vrot;
          if (l.x > W + 30) {
            l.x = -30;
            l.y = Math.random() * H;
          }
          ctx.save();
          ctx.globalAlpha = l.alpha;
          ctx.translate(l.x, l.y);
          ctx.rotate(l.rot);
          ctx.fillStyle = "#34d399";
          ctx.beginPath();
          ctx.ellipse(0, 0, l.size, l.size * 0.32, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      if (elapsed < 5.6 || alive > 0) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [text, t.lotto.brand]);

  return (
    <div className="relative mx-auto w-full max-w-sm overflow-hidden rounded-2xl border border-emerald-500/30 bg-emerald-950/30 backdrop-blur" aria-label={t.home.burnAria}>
      <canvas ref={canvasRef} className="block h-[330px] w-full" />
    </div>
  );
}
