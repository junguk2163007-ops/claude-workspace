// 임시 그림: 직접 만든 SVG 관절 인형. 영상이 들어오면 videos.js에 등록해서 대체한다.
(function () {
  'use strict';
  const FLOOR = 290;
  const lerp = (a, b, t) => a + (b - a) * t;
  const P = (x, y) => ({ x, y });
  const add = (p, q) => P(p.x + q.x, p.y + q.y);
  const sub = (p, q) => P(p.x - q.x, p.y - q.y);
  const mul = (p, s) => P(p.x * s, p.y * s);
  const len = (p) => Math.hypot(p.x, p.y);
  const unit = (p) => mul(p, 1 / (len(p) || 1));
  const mix = (p, q, t) => P(lerp(p.x, q.x, t), lerp(p.y, q.y, t));
  const perp = (d) => P(-d.y, d.x); // 몸의 앞쪽 방향
  const dirDeg = (deg) => P(Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180));
  const f = (n) => Math.round(n * 10) / 10;

  // 두 뼈 역운동학: 시작점과 끝점이 주어지면 가운데 관절을 구한다
  function joint(a, c, l1, l2, pick) {
    const d = sub(c, a);
    const dist = Math.min(len(d), l1 + l2 - 0.01);
    const u = unit(d);
    const x = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist || 1);
    const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const base = add(a, mul(u, x));
    const s1 = add(base, mul(perp(u), h));
    const s2 = add(base, mul(perp(u), -h));
    return pick(s1, s2) ? s1 : s2;
  }

  const BODY = {
    m: {
      upper: 52, fore: 49, thigh: 72, shin: 70, torso: 88,
      arm: [15, 11, 10, 6], leg: [21, 13, 13, 7],
      front: [13, 14, 27, 17], back: [18, 13, 18, 15],
      skin: '#d99c72', skinFar: '#a87350', hair: '#22180f',
      top: '#2b3a55', bottom: '#15181f', bottomFar: '#0e1015', shoe: '#c6f432',
    },
    f: {
      upper: 50, fore: 47, thigh: 72, shin: 70, torso: 84,
      arm: [10.5, 8, 7.5, 4.5], leg: [19, 10.5, 10.5, 5.5],
      front: [11, 9, 22, 11], back: [21, 8, 12, 10],
      skin: '#edb590', skinFar: '#bd8767', hair: '#3a2417',
      top: '#ff5d8f', bottom: '#2a2440', bottomFar: '#1c182c', shoe: '#f4f4f5',
    },
  };

  function capsule(a, b, ra, rb, fill) {
    const u = unit(sub(b, a));
    const n = perp(u);
    const p1 = add(a, mul(n, ra)), p2 = add(b, mul(n, rb));
    const p3 = add(b, mul(n, -rb)), p4 = add(a, mul(n, -ra));
    return `<path fill="${fill}" d="M${f(p1.x)} ${f(p1.y)}L${f(p2.x)} ${f(p2.y)}L${f(p3.x)} ${f(p3.y)}L${f(p4.x)} ${f(p4.y)}Z"/>` +
      `<circle cx="${f(a.x)}" cy="${f(a.y)}" r="${f(ra)}" fill="${fill}"/>` +
      `<circle cx="${f(b.x)}" cy="${f(b.y)}" r="${f(rb)}" fill="${fill}"/>`;
  }

  function arm(B, s, e, h, far) {
    const skin = far ? B.skinFar : B.skin;
    return capsule(s, e, B.arm[0], B.arm[1], skin) + capsule(e, h, B.arm[2], B.arm[3], skin) +
      `<circle cx="${f(h.x)}" cy="${f(h.y)}" r="${f(B.arm[3] + 1.5)}" fill="${skin}"/>`;
  }

  function leg(B, hip, knee, ankle, footDir, far) {
    const skin = far ? B.skinFar : B.skin;
    const cloth = far ? B.bottomFar : B.bottom;
    const toe = add(ankle, mul(unit(footDir), 24));
    let s = capsule(hip, knee, B.leg[0], B.leg[1], skin) + capsule(knee, ankle, B.leg[2], B.leg[3], skin);
    if (B === BODY.f) { // 레깅스
      s = capsule(hip, knee, B.leg[0] + 0.5, B.leg[1] + 0.5, cloth) +
        capsule(knee, mix(knee, ankle, 0.82), B.leg[2] + 0.5, B.leg[3] + 2, cloth) +
        capsule(mix(knee, ankle, 0.82), ankle, B.leg[3] + 1, B.leg[3], skin);
    } else { // 반바지
      s += capsule(hip, mix(hip, knee, 0.62), B.leg[0] + 1.5, B.leg[1] + 5, cloth);
    }
    return s + capsule(ankle, toe, 8, 6.5, far ? '#7d8590' : B.shoe);
  }

  // 옆에서 본 몸통. hip → mid(허리) → sh(어깨)
  function torso(B, hip, mid, sh) {
    const pts = [hip, mid, mix(mid, sh, 0.62), sh];
    const dirs = [
      unit(sub(mid, hip)), unit(sub(sh, hip)), unit(sub(sh, mid)), unit(sub(sh, mid)),
    ];
    const fr = pts.map((p, i) => add(p, mul(perp(dirs[i]), B.front[i])));
    const bk = pts.map((p, i) => add(p, mul(perp(dirs[i]), -B.back[i])));
    const top = add(sh, mul(dirs[3], 9));
    const bot = add(hip, mul(dirs[0], -12));
    const q = (p) => `${f(p.x)} ${f(p.y)}`;
    const outline = `M${q(bot)}Q${q(fr[0])} ${q(mix(fr[0], fr[1], 0.5))}Q${q(fr[1])} ${q(mix(fr[1], fr[2], 0.5))}` +
      `Q${q(fr[2])} ${q(mix(fr[2], fr[3], 0.5))}Q${q(fr[3])} ${q(top)}` +
      `Q${q(bk[3])} ${q(mix(bk[3], bk[2], 0.5))}Q${q(bk[2])} ${q(mix(bk[2], bk[1], 0.5))}` +
      `Q${q(bk[1])} ${q(mix(bk[1], bk[0], 0.5))}Q${q(bk[0])} ${q(bot)}Z`;
    let s = '';
    if (B === BODY.f) { // 맨 허리 + 스포츠 브라
      s += `<path fill="${B.skin}" d="${outline}"/>`;
      const a = mix(mid, sh, 0.3), b = mix(mid, sh, 0.92);
      s += capsule(a, mix(mid, sh, 0.62), B.back[1] + 2, B.front[2] - 5, B.top) +
        capsule(mix(mid, sh, 0.62), b, B.front[2] - 7, B.back[3] - 1, B.top);
    } else {
      s += `<path fill="${B.top}" d="${outline}"/>`;
    }
    s += capsule(add(hip, mul(dirs[0], -3)), add(hip, mul(dirs[0], 15)), B === BODY.f ? 17 : 17, B === BODY.f ? 12 : 14, B.bottom);
    return s;
  }

  function head(B, sh, neckDir, female) {
    const u = unit(neckDir);
    const c = add(sh, mul(u, 30));
    const deg = (Math.atan2(u.y, u.x) * 180) / Math.PI + 90;
    let s = capsule(sh, add(sh, mul(u, 18)), female ? 6.5 : 10, female ? 6 : 9, B.skin);
    s += `<g transform="translate(${f(c.x)} ${f(c.y)}) rotate(${f(deg)})">`;
    if (female) s += `<path fill="${B.hair}" d="M-10 -10C-30 -12 -36 8 -27 30C-24 18 -18 8 -8 2Z"/>`;
    s += `<ellipse rx="15" ry="17" fill="${B.skin}"/>`;
    s += female
      ? `<path fill="${B.hair}" d="M15 -5C13 -20 -6 -24 -14 -12C-18 -5 -17 6 -11 10C-10 -2 -3 -9 15 -5Z"/>`
      : `<path fill="${B.hair}" d="M15 -6C15 -22 -8 -24 -15 -11C-17 -5 -16 2 -13 6C-9 -4 0 -9 15 -6Z"/>`;
    s += `<circle cx="7" cy="-1" r="1.8" fill="#1b130d"/><path d="M6 8q4 2 7 0" stroke="#8a4b3a" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
    return s + '</g>';
  }

  const glow = (p, rx, ry, deg) =>
    `<ellipse cx="${f(p.x)}" cy="${f(p.y)}" rx="${rx}" ry="${ry}" transform="rotate(${f(deg || 0)} ${f(p.x)} ${f(p.y)})" fill="url(#muscle)"/>`;
  const angle = (a, b) => (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;

  // t: 0 = 시작 자세, 1 = 가장 힘든 자세
  const POSES = {
    pushup(B, t) {
      const ankle = P(66, 262);
      const L = B.shin + B.thigh + B.torso;
      const hand = P(ankle.x + L - 10, FLOOR - 7);
      const sy = lerp(hand.y - (B.upper + B.fore - 2), FLOOR - 42, t);
      const sin = (ankle.y - sy) / L;
      const u = P(Math.sqrt(1 - sin * sin), -sin);
      const knee = add(ankle, mul(u, B.shin));
      const hip = add(knee, mul(u, B.thigh));
      const sh = add(hip, mul(u, B.torso));
      const elbow = joint(sh, hand, B.upper, B.fore, (a, b) => a.x < b.x);
      return { hip, mid: mix(hip, sh, 0.45), sh, neck: add(u, P(0.1, -0.05)),
        legs: [[hip, knee, ankle, P(-0.35, 1)]], arms: [[sh, elbow, hand]],
        muscle: glow(add(mix(hip, sh, 0.82), P(0, 12)), 24, 14, angle(hip, sh)) + glow(mix(sh, elbow, 0.5), 24, 11, angle(sh, elbow)) };
    },
    plank(B, t) {
      const ankle = P(62, 262);
      const L = B.shin + B.thigh + B.torso;
      const elbow = P(ankle.x + L - 14, FLOOR - 10);
      const sy = elbow.y - B.upper + 3 - t * 2.5; // 숨쉬기
      const sin = (ankle.y - sy) / L;
      const u = P(Math.sqrt(1 - sin * sin), -sin);
      const knee = add(ankle, mul(u, B.shin));
      const hip = add(knee, mul(u, B.thigh));
      const sh = add(hip, mul(u, B.torso));
      const hand = add(elbow, P(B.fore - 3, 2));
      return { hip, mid: mix(hip, sh, 0.45), sh, neck: add(u, P(0.15, -0.02)),
        legs: [[hip, knee, ankle, P(-0.35, 1)]], arms: [[sh, elbow, hand]],
        muscle: glow(add(mix(hip, sh, 0.35), P(2, 9)), 38, 13, angle(hip, sh)) };
    },
    squat(B, t) {
      const ankle = P(196, FLOOR - 9);
      const hip = P(lerp(196, 154, t), lerp(ankle.y - B.shin - B.thigh + 2, 214, t));
      const knee = joint(hip, ankle, B.thigh, B.shin, (a, b) => a.x > b.x);
      const lean = lerp(2, 40, t);
      const sh = add(hip, mul(dirDeg(-90 + lean), B.torso));
      const armDeg = lerp(86, 2, t);
      const elbow = add(sh, mul(dirDeg(armDeg), B.upper));
      const hand = add(elbow, mul(dirDeg(armDeg - lerp(6, 3, t)), B.fore));
      const sh2 = add(sh, P(-5, 1));
      return { hip, mid: mix(hip, sh, 0.45), sh, neck: dirDeg(-90 + lean * 0.45),
        legs: [[add(hip, P(8, 0)), add(knee, P(10, -2)), add(ankle, P(14, 0)), P(1, 0.15), true], [hip, knee, ankle, P(1, 0.15)]],
        arms: [[sh2, add(elbow, P(-2, -4)), add(hand, P(0, -6)), true], [sh, elbow, hand]],
        muscle: glow(mix(hip, knee, 0.55), 30, 14, angle(hip, knee)) + glow(add(hip, P(-10, 2)), 15, 15) };
    },
    lunge(B, t) {
      const front = P(245, FLOOR - 9);
      const back = P(100, FLOOR - 23);
      const hip = P(lerp(178, 180, t), lerp(155, 207, t));
      const kf = joint(hip, front, B.thigh, B.shin, (a, b) => a.x > b.x);
      const kb = joint(hip, back, B.thigh, B.shin, (a, b) => a.y > b.y);
      const sh = add(hip, mul(dirDeg(-87), B.torso));
      const hand = add(hip, P(7, -9));
      const elbow = joint(sh, hand, B.upper, B.fore, (a, b) => a.x < b.x);
      return { hip, mid: mix(hip, sh, 0.45), sh, neck: dirDeg(-88),
        legs: [[hip, kb, back, P(0.45, 0.9), true], [hip, kf, front, P(1, 0.12)]],
        arms: [[sh, elbow, hand]],
        muscle: glow(mix(hip, kf, 0.55), 30, 14, angle(hip, kf)) + glow(add(hip, P(-10, 4)), 15, 15) };
    },
    crunch(B, t) {
      const hip = P(208, FLOOR - 19);
      const mid = add(hip, mul(dirDeg(180 + lerp(0, 12, t)), B.torso * 0.45));
      const sh = add(mid, mul(dirDeg(180 + lerp(0, 46, t)), B.torso * 0.55));
      const ankle = P(300, FLOOR - 9);
      const knee = joint(hip, ankle, B.thigh, B.shin, (a, b) => a.y < b.y);
      const neck = dirDeg(180 + lerp(3, 58, t));
      // 팔은 가슴 위에 교차
      const chest = unit(sub(mid, sh));
      const hand = add(add(sh, mul(chest, -2)), mul(perp(unit(sub(sh, mid))), 24));
      const elbow = add(add(sh, mul(chest, 40)), mul(perp(unit(sub(sh, mid))), 27));
      return { hip, mid, sh, neck,
        legs: [[hip, add(knee, P(9, 0)), add(ankle, P(12, 0)), P(1, 0.1), true], [hip, knee, ankle, P(1, 0.1)]],
        arms: [[sh, elbow, hand]],
        muscle: glow(add(mid, P(0, -9)), 34, 13, angle(hip, sh)) };
    },
  };

  function draw(trainer, ex, t) {
    const B = BODY[trainer] || BODY.m;
    const female = trainer === 'f';
    const p = POSES[ex](B, t);
    let s = `<defs><radialGradient id="muscle"><stop offset="0" stop-color="#ff6a2b" stop-opacity="${f(0.25 + 0.5 * t)}"/><stop offset="1" stop-color="#ff6a2b" stop-opacity="0"/></radialGradient></defs>`;
    s += `<rect x="24" y="${FLOOR}" width="352" height="3" rx="1.5" fill="#3a4150"/>`;
    s += `<ellipse cx="${f((p.hip.x + p.sh.x) / 2)}" cy="${FLOOR + 2}" rx="92" ry="6" fill="#000" opacity=".35"/>`;
    const farArms = p.arms.filter((a) => a[3]);
    const nearArms = p.arms.filter((a) => !a[3]);
    // 팔이 하나만 지정된 자세는 뒤쪽 팔을 살짝 어긋나게 그린다
    if (!farArms.length) nearArms.forEach(([a, b, c]) => farArms.push([add(a, P(7, -2)), add(b, P(9, -3)), add(c, P(9, -1)), true]));
    const farLegs = p.legs.filter((l) => l[4]);
    const nearLegs = p.legs.filter((l) => !l[4]);
    if (!farLegs.length) nearLegs.forEach(([a, b, c, d]) => farLegs.push([add(a, P(5, -3)), add(b, P(6, -5)), add(c, P(8, -2)), d, true]));
    farArms.forEach(([a, b, c]) => (s += arm(B, a, b, c, true)));
    farLegs.forEach(([a, b, c, d]) => (s += leg(B, a, b, c, d, true)));
    s += torso(B, p.hip, p.mid, p.sh);
    nearLegs.forEach(([a, b, c, d]) => (s += leg(B, a, b, c, d, false)));
    s += head(B, p.sh, p.neck, female);
    nearArms.forEach(([a, b, c]) => (s += arm(B, a, b, c, false)));
    return s + p.muscle;
  }

  window.Figure = { draw };
  if (typeof module !== 'undefined') module.exports = { draw };
})();
