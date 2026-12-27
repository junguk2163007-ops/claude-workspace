// 마을 그리기와 금화 연출. 게임 상태는 읽기만 한다.
import { PHASE, openLots } from './config.js';

const COLS = 3;
const ROWS = 4;
const COATS = ['#e2574c', '#3d7ec2', '#8b5fbf', '#2f9e74', '#e08a2e', '#c2497f'];

export function lotRect(w, h, i) {
  const cw = w / COLS;
  const ch = h / ROWS;
  return { x: (i % COLS) * cw, y: Math.floor(i / COLS) * ch, w: cw, h: ch };
}

export function lotAt(w, h, x, y) {
  if (x < 0 || y < 0 || x >= w || y >= h) return -1;
  return Math.floor(y / (h / ROWS)) * COLS + Math.floor(x / (w / COLS));
}

const rect = (c, x, y, w, h, fill) => { c.fillStyle = fill; c.fillRect(x, y, w, h); };
const poly = (c, pts, fill) => {
  c.fillStyle = fill;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
};
const dot = (c, x, y, r, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };

export const nightness = (t) => {
  if (t > 0.86) return Math.min(1, (t - 0.86) / 0.08);
  if (t < 0.08) return 1 - t / 0.08;
  return 0;
};

// 건물은 (0,0)이 바닥 가운데인 100×80 좌표로 그린다.
function windowPane(c, x, y, w, h, lit) {
  rect(c, x - 1, y - 1, w + 2, h + 2, '#5b4636');
  rect(c, x, y, w, h, lit ? '#ffd96b' : '#a9d8e6');
}

const draw = {
  house(c, b, lit) {
    const wide = b.level > 1;
    const half = wide ? 36 : 27;
    rect(c, -half, -34, half * 2, 34, '#f3e2bf');
    rect(c, half - 17, -54, 8, 14, '#8a5a44');
    poly(c, [[-half - 6, -32], [0, -60], [half + 6, -32]], wide ? '#b8473b' : '#cf6a4c');
    rect(c, -6, -20, 12, 20, '#7a4f36');
    windowPane(c, -half + 6, -26, 11, 11, lit);
    windowPane(c, half - 17, -26, 11, 11, lit);
  },
  bank(c, b, lit, time) {
    const top = -38 - (b.level - 1) * 8;
    rect(c, -40, -6, 80, 6, '#b9ac8f');
    rect(c, -34, top, 68, -top - 6, '#efe7d0');
    for (let x = -30; x <= 24; x += 18) rect(c, x, top + 4, 6, -top - 10, '#fffaf0');
    rect(c, -6, -22, 12, 16, lit ? '#ffd96b' : '#4a5a52');
    poly(c, [[-40, top], [0, top - 17], [40, top]], '#d9ceb0');
    if (b.level >= 2) {
      c.fillStyle = '#e8b12f';
      c.beginPath();
      c.arc(0, top - 16, 9 + b.level, Math.PI, 0);
      c.fill();
      rect(c, -1.5, top - 37, 3, 12, '#e8b12f');
    }
    const bob = Math.sin(time * 3) * 1.5;
    dot(c, 0, top - 6 + bob * 0.3, 6, '#f6c445');
    rect(c, -1, top - 9.5 + bob * 0.3, 2, 7, '#9a6b12');
  },
  shop(c, b, lit) {
    const top = -36 - (b.level - 1) * 9;
    rect(c, -34, top, 68, -top, '#7fc4b0');
    rect(c, -28, -22, 34, 18, lit ? '#ffe28a' : '#d9f2f5');
    rect(c, 12, -23, 16, 23, '#2f6f62');
    for (let i = 0; i < 8; i++) {
      poly(c, [[-36 + i * 9, -34], [-27 + i * 9, -34], [-27 + i * 9, -25], [-31.5 + i * 9, -22], [-36 + i * 9, -25]],
        i % 2 ? '#fff6e3' : '#e2574c');
    }
    rect(c, -18, top - 9, 36, 10, '#ffcf4a');
    dot(c, -9, top - 4, 2.5, '#7a4f36');
    dot(c, 0, top - 4, 2.5, '#7a4f36');
    dot(c, 9, top - 4, 2.5, '#7a4f36');
    for (let f = 1; f < b.level; f++) for (let x = -26; x <= 16; x += 21) windowPane(c, x, -45 - (f - 1) * 9, 10, 6, lit);
  },
  rental(c, b, lit) {
    const floors = 2 + b.level;
    const height = floors * 13 + 6;
    rect(c, -28, -height, 56, height, '#d98f62');
    rect(c, -31, -height - 4, 62, 5, '#8a5a44');
    for (let f = 0; f < floors; f++) {
      for (let k = 0; k < 3; k++) {
        if (f === 0 && k === 1) rect(c, -5, -13, 10, 13, '#5b4636');
        else windowPane(c, -21 + k * 16, -height + 6 + (floors - 1 - f) * 13, 9, 8, lit && (f + k) % 3 !== 0);
      }
    }
  },
};

function person(c, x, y, u, color, time, carrying) {
  const bob = Math.abs(Math.sin(time * 10)) * 2 * u;
  rect(c, x - 3 * u, y - 4 * u, 2 * u, 4 * u, '#3a2f2a');
  rect(c, x + u, y - 4 * u, 2 * u, 4 * u, '#3a2f2a');
  rect(c, x - 4 * u, y - 14 * u - bob, 8 * u, 10 * u, color);
  dot(c, x, y - 18 * u - bob, 4.5 * u, '#f6cfa8');
  if (carrying) {
    dot(c, x + 7 * u, y - 7 * u - bob, 5 * u, '#c99a3d');
    dot(c, x + 7 * u, y - 7 * u - bob, 2 * u, '#ffe07a');
  }
}

export function drawTown(c, w, h, s, selected, time) {
  c.clearRect(0, 0, w, h);
  const open = openLots(s.goal);
  const night = nightness(s.t);
  const lit = night > 0.3 || (s.t > 0.74 && s.t < 0.86);
  const unit = Math.min(w / COLS / 100, h / ROWS / 92);
  const road = 14 * unit;

  for (let i = 0; i < COLS * ROWS; i++) {
    const r = lotRect(w, h, i);
    rect(c, r.x, r.y, r.w, r.h, (i + Math.floor(i / COLS)) % 2 ? '#86b465' : '#8fbd6c');
    rect(c, r.x, r.y + r.h - road, r.w, road, '#d8c49a');
    const cx = r.x + r.w / 2;
    const ground = r.y + r.h - road - 2 * unit;
    const b = s.lots[i];
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    if (i >= open) {
      rect(c, r.x, r.y, r.w, r.h - road, 'rgba(30,45,35,0.45)');
      c.fillStyle = '#f4ead2';
      c.font = `${11 * unit}px Jua, sans-serif`;
      c.fillText(i < 9 ? '목표 2에서 열림' : '목표 4에서 열림', cx, r.y + (r.h - road) / 2);
    } else if (!b) {
      c.strokeStyle = 'rgba(255,250,235,0.85)';
      c.lineWidth = 2;
      c.setLineDash([6, 5]);
      c.strokeRect(r.x + 8, r.y + 8, r.w - 16, r.h - road - 14);
      c.setLineDash([]);
      c.fillStyle = '#fffaeb';
      c.font = `${26 * unit}px Jua, sans-serif`;
      c.fillText('+', cx, r.y + (r.h - road) / 2);
    } else {
      c.save();
      c.translate(cx, ground);
      c.scale(unit, unit);
      c.fillStyle = 'rgba(40,60,30,0.25)';
      c.beginPath();
      c.ellipse(0, 0, 44, 5, 0, 0, Math.PI * 2);
      c.fill();
      draw[b.type](c, b, lit, time + i);
      c.restore();
    }
    if (i === selected) {
      c.strokeStyle = '#fff3b0';
      c.lineWidth = 3;
      c.strokeRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
    }
  }

  // 출근(집 → 길 → 오른쪽 끝)과 퇴근
  let n = 0;
  s.lots.forEach((b, i) => {
    if (!b?.residents) return;
    b.residents.forEach((p, k) => {
      const color = COATS[n++ % COATS.length];
      const r = lotRect(w, h, i);
      const doorX = r.x + r.w / 2 + (k ? 9 : -9) * unit;
      const roadY = r.y + r.h - 3 * unit;
      const far = w + 20 * unit + k * 14 * unit;
      const between = (a, z) => Math.min(1, Math.max(0, (s.t - a) / (z - a)));
      if (p.out && s.t < PHASE.gone) {
        const q = between(PHASE.leave + k * 0.015, PHASE.gone);
        person(c, doorX + (far - doorX) * q, roadY, unit, color, time + k, false);
      } else if (p.out && s.t >= PHASE.back) {
        const q = between(PHASE.back + k * 0.015, PHASE.home);
        person(c, far + (doorX - far) * q, roadY, unit, color, time + k, true);
      }
    });
  });

  if (s.t > 0.62 && night < 1) rect(c, 0, 0, w, h, `rgba(255,140,60,${0.16 * Math.min(1, (s.t - 0.62) / 0.15) * (1 - night)})`);
  if (night > 0) rect(c, 0, 0, w, h, `rgba(24,32,84,${0.38 * night})`);
}

// 화면 전체를 덮는 캔버스: 금화가 건물에서 통장으로 날아간다.
export function createCoinLayer(canvas, onArrive) {
  const c = canvas.getContext('2d');
  let coins = [];
  let texts = [];
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  return {
    spawn(from, to, count, label, big) {
      texts.push({ x: from.x, y: from.y, age: 0, label, big });
      for (let i = 0; i < (calm ? 1 : count); i++) {
        coins.push({
          from, to, age: -i * 0.05, life: 0.7 + Math.random() * 0.25,
          mx: from.x + (Math.random() - 0.5) * 120, my: from.y - 40 - Math.random() * 70,
        });
      }
      coins = coins.slice(-80);
    },
    frame(dt, w, h) {
      c.clearRect(0, 0, w, h);
      coins = coins.filter((o) => {
        o.age += dt;
        if (o.age < 0) return true;
        const q = o.age / o.life;
        if (q >= 1) { onArrive(); return false; }
        const a = (1 - q) * (1 - q);
        const m = 2 * q * (1 - q);
        const x = a * o.from.x + m * o.mx + q * q * o.to.x;
        const y = a * o.from.y + m * o.my + q * q * o.to.y;
        const squash = Math.abs(Math.cos(o.age * 12)) * 0.7 + 0.3;
        c.save();
        c.translate(x, y);
        c.scale(squash, 1);
        dot(c, 0, 0, 7, '#f6c445');
        c.strokeStyle = '#9a6b12';
        c.lineWidth = 1.5;
        c.stroke();
        rect(c, -1, -3.5, 2, 7, '#9a6b12');
        c.restore();
        return true;
      });
      texts = texts.filter((t) => {
        t.age += dt;
        if (t.age > 1.1) return false;
        c.globalAlpha = Math.min(1, (1.1 - t.age) * 2.5);
        c.font = `${t.big ? 22 : 15}px Jua, sans-serif`;
        c.textAlign = 'center';
        c.lineWidth = 4;
        c.strokeStyle = '#3b2a12';
        c.strokeText(t.label, t.x, t.y - t.age * 30);
        c.fillStyle = '#ffe27a';
        c.fillText(t.label, t.x, t.y - t.age * 30);
        c.globalAlpha = 1;
        return true;
      });
    },
  };
}
