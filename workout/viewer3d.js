// 푸시업 3D 보기: 손가락으로 돌려 보고, 동작에 맞춰 호흡과 운동 부위를 보여준다.
import * as THREE from './vendor/three.module.min.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

// 근육 번호(render/export3d.py 의 muscle, muscle2 순서)
const MUSCLE_NAMES = ['가슴', '삼두', '어깨 앞', '복근', '허벅지 앞', '엉덩이', '허벅지 뒤', '옆구리'];
const COLORS = ['#fa4832', '#ff8c1e', '#ffaa28', '#ffcd32']; // 막대 순서대로 주된 부위가 붉은색
const GLOW = [[0.82, 0.025, 0.012], [0.86, 0.13, 0.0], [0.9, 0.2, 0.0], [0.86, 0.42, 0.0]];

// 한 회(1.0)를 구간으로 나눈다. depth: 동작 깊이(0→1), effort: 막대 순서대로 힘이 들어가는 정도(일반적인 경향)
const ph = (end, key, title, text, depth, from, to) => ({ end, key, title, text, depth, effort: [from, to] });
const MOVES = {
  pushup: {
    label: '푸시업', muscles: [0, 1, 2, 3], detail: '손', inset: '손·손목', close: [8.2, 24, 22, 0.75],
    phases: [
      ph(0.45, 'in', '↓ 들숨', '코로 마시며 천천히 내려가요', [0, 1], [0.35, 0.3, 0.3, 0.55], [0.7, 0.45, 0.55, 0.6]),
      ph(0.55, 'hold', '· 멈춤', '가슴이 바닥 가까이, 잠깐 멈춰요', [1, 1], [0.85, 0.55, 0.7, 0.65], [0.85, 0.55, 0.7, 0.65]),
      ph(0.9, 'out', '↑ 날숨', '입으로 내쉬며 밀어 올려요', [1, 0], [1.0, 0.7, 0.9, 0.7], [0.7, 1.0, 0.6, 0.65]),
      ph(1, 'top', '· 준비', '팔을 펴고 다음 들숨을 준비해요', [0, 0], [0.3, 0.55, 0.3, 0.55], [0.3, 0.4, 0.3, 0.55]),
    ],
  },
  squat: {
    label: '스쿼트', muscles: [4, 5, 6, 3], detail: '무릎', inset: '무릎·발', close: [12.5, 48, 14, 0.13],
    phases: [
      ph(0.45, 'in', '↓ 들숨', '코로 마시며 엉덩이를 뒤로 빼고 앉아요', [0, 1], [0.35, 0.3, 0.25, 0.29], [0.75, 0.7, 0.45, 0.39]),
      ph(0.55, 'hold', '· 멈춤', '허벅지가 바닥과 나란하게, 잠깐 멈춰요', [1, 1], [0.85, 0.8, 0.5, 0.42], [0.85, 0.8, 0.5, 0.42]),
      ph(0.9, 'out', '↑ 날숨', '입으로 내쉬며 발바닥 전체로 일어나요', [1, 0], [1, 0.95, 0.55, 0.42], [0.65, 0.7, 0.35, 0.36]),
      ph(1, 'top', '· 준비', '다음 들숨을 준비해요', [0, 0], [0.25, 0.35, 0.2, 0.26], [0.25, 0.3, 0.2, 0.26]),
    ],
  },
  lunge: {
    label: '런지', muscles: [4, 5, 6, 3], detail: '무릎', inset: '앞무릎·발', close: [12.5, 14, 12, 0.13],
    phases: [
      ph(0.45, 'in', '↓ 들숨', '코로 마시며 뒤로 내딛고 낮춰요', [0, 1], [0.35, 0.35, 0.25, 0.29], [0.75, 0.75, 0.5, 0.39]),
      ph(0.55, 'hold', '· 멈춤', '뒷무릎이 바닥에 닿기 직전이에요', [1, 1], [0.85, 0.8, 0.55, 0.42], [0.85, 0.8, 0.55, 0.42]),
      ph(0.9, 'out', '↑ 날숨', '입으로 내쉬며 앞발로 밀어 돌아와요', [1, 0], [1, 1, 0.6, 0.42], [0.6, 0.65, 0.35, 0.33]),
      ph(1, 'top', '· 준비', '다음은 반대쪽 다리예요', [0, 0], [0.25, 0.3, 0.2, 0.26], [0.25, 0.3, 0.2, 0.26]),
    ],
  },
  plank: {
    label: '플랭크', muscles: [3, 7, 2, 5], detail: '팔꿈치', inset: '팔꿈치·어깨', close: [11, 20, 16, 1.0],
    phases: [
      ph(0.45, 'in', '· 들숨', '코로 천천히 마셔요, 자세는 그대로', [0, 1], [0.85, 0.65, 0.55, 0.55], [0.7, 0.55, 0.55, 0.55]),
      ph(1, 'out', '· 날숨', '길게 내쉬며 배와 엉덩이를 조여요', [1, 0], [0.75, 0.6, 0.55, 0.6], [1.0, 0.85, 0.6, 0.7]),
    ],
  },
  crunch: {
    label: '크런치', muscles: [3, 7, 4], detail: '목', inset: '목·턱', close: [9.5, 18, 12, 0.3],
    phases: [
      ph(0.4, 'out', '↑ 날숨', '입으로 내쉬며 어깨를 말아 올려요', [0, 1], [0.4, 0.25, 0.15], [1.0, 0.65, 0.25]),
      ph(0.52, 'hold', '· 멈춤', '배를 조인 채 잠깐 멈춰요', [1, 1], [1.0, 0.65, 0.25], [1.0, 0.65, 0.25]),
      ph(0.92, 'in', '↓ 들숨', '코로 마시며 천천히 내려가요', [1, 0], [0.8, 0.5, 0.2], [0.35, 0.2, 0.1]),
      ph(1, 'top', '· 준비', '허리는 바닥에 둔 채 다음 날숨을 준비해요', [0, 0], [0.25, 0.15, 0.1], [0.25, 0.15, 0.1]),
    ],
  },
};
const VIEWS = { 옆: [0, 8], 비스듬: [32, 12], 정면: [88, 10], 뒤: [-122, 24], 위: [4, 66] };
const ease = (x) => x * x * (3 - 2 * x);

function phaseAt(move, p) {
  let start = 0;
  for (const s of move.phases) {
    if (p < s.end) return { ...s, f: (p - start) / (s.end - start) };
    start = s.end;
  }
  return { ...move.phases[move.phases.length - 1], f: 1 };
}

// 모델 파일(render/pack.py 형식)은 한 번만 내려받아 풀고 기억해 둔다
const models = new Map();
export function loadModel(url, onProgress) {
  let entry = models.get(url);
  if (!entry) {
    entry = { listen: null };
    entry.promise = readModel(url, (r) => entry.listen && entry.listen(r));
    entry.promise.catch(() => models.delete(url));
    models.set(url, entry);
  }
  if (onProgress) entry.listen = onProgress;
  return entry.promise;
}

async function download(url, onProgress) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('model ' + res.status);
  const total = Number(res.headers.get('Content-Length'));
  if (!res.body || !total) return res.arrayBuffer();
  const reader = res.body.getReader(), parts = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    got += value.length;
    onProgress(Math.min(0.99, got / total));
  }
  return new Blob(parts).arrayBuffer();
}

async function readModel(url, onProgress) {
  let buf = await download(url, onProgress);
  const magic = new Uint8Array(buf, 0, 2);
  if (magic[0] === 0x1f && magic[1] === 0x8b) {
    buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  const n = new DataView(buf).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  const base = 4 + n;
  const raw = {};
  for (const [name, off, len] of head.chunks) raw[name] = new Uint8Array(buf, base + off, len);
  const nv = head.verts;
  // 16비트 값은 아래 바이트 묶음과 위 바이트 묶음을 다시 합친다
  const wide = (b) => {
    const half = b.length / 2, out = new Uint16Array(half);
    for (let i = 0; i < half; i++) out[i] = b[i] | (b[half + i] << 8);
    return out;
  };
  const position = new Float32Array(nv * 3), zig = wide(raw.position);
  for (let c = 0; c < 3; c++) {
    let q = 0;
    for (let i = 0; i < nv; i++) {
      const z = zig[c * nv + i];
      q += z & 1 ? -((z + 1) >> 1) : z >> 1;
      position[i * 3 + c] = head.pmin[c] + q * head.pstep[c];
    }
  }
  const index = wide(raw.index);
  for (let i = 0, high = 0; i < index.length; i++) {
    const v = high - index[i];
    if (v === high) high++;
    index[i] = v;
  }
  const bytes = (name, size) => {
    const src = raw[name], cols = src.length / nv, out = new Uint8Array(nv * size);
    for (let c = 0; c < cols; c++) {
      let v = 0;
      for (let i = 0; i < nv; i++) {
        v = (v + src[c * nv + i]) & 255;
        out[i * size + c] = v;
      }
    }
    return out;
  };
  const data = {
    position, index,
    normal: new Int8Array(bytes('normal', 3).buffer),
    skinIndex: bytes('skinIndex', 4), skinWeight: bytes('skinWeight', 4),
    muscle: bytes('muscle', 4), muscle2: bytes('muscle2', 4), look: bytes('look', 4), more: bytes('more', 4),
  };
  for (const name of Object.keys(head.moves)) data['frames_' + name] = new Float32Array(raw['frames_' + name].slice().buffer);
  return { head, data };
}

// ---------- 몸: 듀얼 쿼터니언 스키닝 + 피부·옷·근육 색 ----------
const SKIN_PARS = (nb) => `
attribute vec4 aBone; attribute vec4 aWeight;
uniform vec4 uBones[${nb * 2}];
vec4 qr, qd;
void blendBones() {
  ivec4 i = ivec4(aBone + 0.5) * 2;
  vec4 r0 = uBones[i.x];
  qr = r0 * aWeight.x; qd = uBones[i.x + 1] * aWeight.x;
  for (int k = 1; k < 4; k++) {
    int j = i[k];
    vec4 r = uBones[j];
    float w = aWeight[k] * (dot(r, r0) < 0.0 ? -1.0 : 1.0);
    qr += r * w; qd += uBones[j + 1] * w;
  }
  float len = length(qr); qr /= len; qd /= len;
}
vec3 turn(vec3 v) { return v + 2.0 * cross(qr.yzw, cross(qr.yzw, v) + qr.x * v); }
vec3 move(vec3 v) { return turn(v) + 2.0 * (qr.x * qd.yzw - qd.x * qr.yzw + cross(qr.yzw, qd.yzw)); }
`;

const NOISE = `
float hash13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vnoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash13(i), hash13(i + vec3(1,0,0)), f.x), mix(hash13(i + vec3(0,1,0)), hash13(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash13(i + vec3(0,0,1)), hash13(i + vec3(1,0,1)), f.x), mix(hash13(i + vec3(0,1,1)), hash13(i + vec3(1,1,1)), f.x), f.y), f.z);
}
`;

function bodyMaterials(nb, gender, uniforms) {
  const skin = new THREE.Color(gender === 'f' ? '#bd8d79' : '#a67561');
  const mat = new THREE.MeshPhysicalMaterial({
    roughness: 0.5, metalness: 0, sheen: 0.25, sheenColor: new THREE.Color('#ff8a6a'), sheenRoughness: 0.5,
    clearcoat: 0.1, clearcoatRoughness: 0.35, side: THREE.FrontSide, shadowSide: THREE.BackSide,
  });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms, {
      uSkin: { value: skin },
      uCloth: { value: new THREE.Color(gender === 'f' ? '#20242e' : '#1d2026') },
      uTop: { value: new THREE.Color('#243a5e') },
    });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>${SKIN_PARS(nb)}
        attribute vec4 aMus; attribute vec4 aMus2; attribute vec4 aLook; attribute vec4 aMore;
        varying vec4 vMus; varying vec4 vMus2; varying vec4 vLook; varying vec4 vMore; varying vec3 vRest;`)
      .replace('#include <beginnormal_vertex>', 'blendBones(); vec3 objectNormal = turn(normal);')
      .replace('#include <begin_vertex>', 'vec3 transformed = move(position); vMus = aMus; vMus2 = aMus2; vLook = aLook; vMore = aMore; vRest = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>${NOISE}
        uniform vec3 uSkin, uCloth, uTop; uniform vec4 uMus, uMus2; uniform vec3 uGlow[8]; uniform float uMono;
        varying vec4 vMus; varying vec4 vMus2; varying vec4 vLook; varying vec4 vMore; varying vec3 vRest;
        float cloth, hl; vec3 hlColor;`)
      .replace('#include <color_fragment>', `
        cloth = smoothstep(0.43, 0.57, vLook.x);
        float n1 = vnoise(vRest * 2.3), n2 = vnoise(vRest * 7.0), n3 = vnoise(vRest * 23.0);
        vec3 sk = uSkin * (0.9 + 0.12 * n1 + 0.08 * n2);
        sk = mix(sk, sk * vec3(1.06, 0.93, 0.9), smoothstep(0.45, 0.8, vnoise(vRest * 4.1 + 7.0)));
        sk = mix(sk, vec3(0.42, 0.13, 0.1), vLook.z * 0.5);
        sk *= 0.93 + 0.14 * n3;
        sk = mix(sk, vec3(0.62, 0.34, 0.3), vMore.x * 0.85);
        vec3 fab = mix(uCloth, uTop, step(0.5, vLook.y)) * (0.85 + 0.3 * vnoise(vRest * 38.0));
        fab = mix(fab, vec3(0.16, 0.17, 0.19), vMore.y);
        diffuseColor.rgb = mix(sk, fab, cloth);
        diffuseColor.rgb *= mix(1.0, vLook.w, 0.9);
        float lum = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1));
        diffuseColor.rgb = mix(diffuseColor.rgb, lum * vec3(0.8, 0.95, 1.25), uMono);
        vec4 w = vMus * uMus, w2 = vMus2 * uMus2;
        vec4 mx = max(w, w2);
        float a = max(max(mx.x, mx.y), max(mx.z, mx.w));
        vec4 p = w * w * w * w, p2 = w2 * w2 * w2 * w2;
        float sum = p.x + p.y + p.z + p.w + p2.x + p2.y + p2.z + p2.w + 1e-5;
        hlColor = (p.x * uGlow[0] + p.y * uGlow[1] + p.z * uGlow[2] + p.w * uGlow[3]
          + p2.x * uGlow[4] + p2.y * uGlow[5] + p2.z * uGlow[6] + p2.w * uGlow[7]) / sum;
        hl = clamp(a, 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, hlColor * (0.55 + 0.45 * vLook.w) * (0.9 + 0.2 * n2), hl * mix(0.82, 0.66, cloth));
      `)
      .replace('#include <roughnessmap_fragment>', `
        float roughnessFactor = mix(0.46 + 0.16 * vnoise(vRest * 5.0), 0.82, cloth);
        roughnessFactor = mix(roughnessFactor, 0.28, vMore.x);
      `)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          float h = mix(vnoise(vRest * 16.0) * 0.0035 + vnoise(vRest * 41.0) * 0.0016, vnoise(vRest * 30.0) * 0.005, cloth);
          vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition);
          vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx);
          float det = dot(dpx, r1);
          vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
          normal = normalize(abs(det) * normal - grad);
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * vec3(0.07, 0.025, 0.012) * (1.0 - cloth);
        totalEmissiveRadiance += hlColor * hl * hl * 0.1;`);
  };
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.BackSide });
  depth.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>' + SKIN_PARS(nb))
      .replace('#include <begin_vertex>', 'blendBones(); vec3 transformed = move(position);');
  };
  return { mat, depth };
}

function bodyMesh({ head, data }, gender, uniforms) {
  const g = new THREE.BufferGeometry();
  const attr = (name, arr, size, norm) => g.setAttribute(name, new THREE.BufferAttribute(arr, size, norm));
  attr('position', data.position, 3);
  attr('normal', data.normal, 3, true);
  attr('aBone', data.skinIndex, 4);
  attr('aWeight', data.skinWeight, 4, true);
  attr('aMus', data.muscle, 4, true);
  attr('aMus2', data.muscle2, 4, true);
  attr('aLook', data.look, 4, true);
  attr('aMore', data.more, 4, true);
  g.setIndex(new THREE.BufferAttribute(data.index, 1));
  const { mat, depth } = bodyMaterials(head.bones, gender, uniforms);
  const mesh = new THREE.Mesh(g, mat);
  mesh.customDepthMaterial = depth;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

// ---------- 헬스장 ----------
function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function gym(center) {
  seed = 7;
  const room = new THREE.Group();
  const std = (color, roughness = 0.7, metalness = 0, extra) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const add = (geo, mat, x, y, z, parent = room) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const speckle = canvasTexture(512, 512, (x, w, h) => {
    x.fillStyle = '#34373d'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const v = 30 + Math.floor(rnd() * 70);
      x.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      x.fillRect(rnd() * w, rnd() * h, 1.5, 1.5);
    }
    x.strokeStyle = '#24262b'; x.lineWidth = 3; x.strokeRect(0, 0, w, h);
  });
  speckle.wrapS = speckle.wrapT = THREE.RepeatWrapping;
  speckle.repeat.set(20, 20);
  speckle.anisotropy = 4;
  const floor = add(new THREE.CircleGeometry(75, 64), std('#ffffff', 0.85, 0, { map: speckle }), center, -0.16, 0);
  floor.rotation.x = -Math.PI / 2;
  // 매트
  const matShape = new THREE.Shape();
  const [mw, md, mr] = [21, 7.6, 0.7];
  matShape.moveTo(-mw / 2 + mr, -md / 2);
  matShape.lineTo(mw / 2 - mr, -md / 2); matShape.quadraticCurveTo(mw / 2, -md / 2, mw / 2, -md / 2 + mr);
  matShape.lineTo(mw / 2, md / 2 - mr); matShape.quadraticCurveTo(mw / 2, md / 2, mw / 2 - mr, md / 2);
  matShape.lineTo(-mw / 2 + mr, md / 2); matShape.quadraticCurveTo(-mw / 2, md / 2, -mw / 2, md / 2 - mr);
  matShape.lineTo(-mw / 2, -md / 2 + mr); matShape.quadraticCurveTo(-mw / 2, -md / 2, -mw / 2 + mr, -md / 2);
  const mat = add(new THREE.ExtrudeGeometry(matShape, { depth: 0.14, bevelEnabled: false }), std('#2b4356', 0.92), center, -0.145, 0);
  mat.rotation.x = -Math.PI / 2;
  // 둥근 벽: 창과 불빛을 그려 넣는다
  const wall = canvasTexture(2048, 512, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#171b23'); g.addColorStop(0.55, '#3a4050'); g.addColorStop(1, '#22262e');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.filter = 'blur(3px)';
    for (let i = 0; i < 6; i++) {
      const wx = i * (w / 6) + 80, wy = 384, ww = 170, wh = 84;
      const sky = x.createLinearGradient(0, wy, 0, wy + wh);
      sky.addColorStop(0, '#9fb4d4'); sky.addColorStop(1, '#e8d3b8');
      x.fillStyle = sky; x.fillRect(wx, wy, ww, wh);
      for (let bx = wx; bx < wx + ww; bx += 30) {
        const bh = 12 + rnd() * 52;
        x.fillStyle = `rgba(52,62,84,${0.55 + rnd() * 0.3})`;
        x.fillRect(bx, wy + wh - bh, 26, bh);
      }
      x.fillStyle = '#1b1f27';
      for (const dx of [0, ww / 2, ww]) x.fillRect(wx + dx - 4, wy, 8, wh);
      x.fillRect(wx, wy + 38, ww, 4);
      x.fillStyle = '#fff1d6'; x.fillRect(wx + 225, wy - 44, 60, 6);
    }
    x.filter = 'none';
  });
  const drum = add(new THREE.CylinderGeometry(72, 72, 46, 72, 1, true), new THREE.MeshBasicMaterial({ map: wall, side: THREE.BackSide, fog: false }), center, 22.8, 0);
  drum.receiveShadow = false;
  // 아령 거치대·케틀벨·원판: 카메라보다 바깥에 둔다
  const steel = std('#a9afb8', 0.3, 0.9), black = std('#14161a', 0.55), frame = std('#23262d', 0.5, 0.5);
  const hex = new THREE.CylinderGeometry(1, 1, 1, 6), rod = new THREE.CylinderGeometry(0.22, 0.22, 2.2, 10), box = new THREE.BoxGeometry(1, 1, 1);
  const rack = () => {
    const g = new THREE.Group();
    for (const x of [-7, 7]) add(box, frame, x, 3, 0, g).scale.set(0.4, 6, 2.6);
    for (const [y, z] of [[2.2, 0.6], [4.8, -0.5]]) {
      add(box, frame, 0, y - 0.3, z, g).scale.set(14.4, 0.3, 1.8);
      for (let i = 0; i < 7; i++) {
        const r = 0.6 + i * 0.05, x = -5.8 + i * 1.95;
        add(rod, steel, x, y + r, z, g).rotation.x = Math.PI / 2;
        for (const d of [-0.85, 0.85]) {
          const e = add(hex, black, x, y + r, z + d, g);
          e.scale.set(r, 0.6, r);
          e.rotation.x = Math.PI / 2;
        }
      }
    }
    return g;
  };
  const place = (obj, deg, radius) => {
    const a = (deg * Math.PI) / 180;
    obj.position.set(center + Math.sin(a) * radius, 0, Math.cos(a) * radius);
    obj.lookAt(center, 0, 0);
    obj.userData.prop = { deg, radius };
    room.add(obj);
  };
  for (const deg of [155, 205, 25, -55, 95]) place(rack(), deg, 50);
  for (const deg of [128, 232, -15, 62, -100]) {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const r = 1.3 - i * 0.2;
      add(new THREE.SphereGeometry(r, 20, 14), black, i * 2.6 - 2.6, r * 0.9, 0, g);
      add(new THREE.TorusGeometry(r * 0.55, r * 0.17, 8, 20), black, i * 2.6 - 2.6, r * 1.85, 0, g);
    }
    place(g, deg, 46);
  }
  room.name = 'gym';
  return room;
}

// ---------- 보기 ----------
// 그리기 장치(헬스장·조명·셰이더·몸)는 한 번만 만들고, 화면을 열 때마다 다시 붙여 쓴다
let engine = null;
const lerp = (a, b, f) => a + (b - a) * f;
const rad = (d) => (d * Math.PI) / 180;

function buildEngine(center, nb) {
  const root = document.createElement('div');
  root.className = 'v3d';
  root.innerHTML = `<div class="v-breath"><b></b><span></span><i><u></u></i></div>
    <button type="button" class="v-inset" aria-label="손과 손목 크게 보기"><span>손·손목</span></button>
    <div class="v-views">${Object.keys(VIEWS).concat('손').map((n) => `<button type="button" data-view="${n}">${n}</button>`).join('')}</div>`;
  const q = (s) => root.querySelector(s);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  root.prepend(canvas);
  canvas.setAttribute('aria-label', '푸시업 3D 동작. 끌어서 돌려 볼 수 있어요');

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1b1f27');
  function environment() {
    const pmrem = new THREE.PMREMGenerator(renderer);
    if (scene.environment) scene.environment.dispose();
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
  }
  environment();
  canvas.addEventListener('webglcontextrestored', environment);
  scene.environmentIntensity = 0.32;
  scene.add(new THREE.HemisphereLight('#cfd8ff', '#3a2c24', 0.55));
  const key = new THREE.DirectionalLight('#fff0df', 2.7);
  key.position.set(center + 9, 22, 15);
  key.target.position.set(center, 1, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -13, right: 13, top: 11, bottom: -11, near: 5, far: 60 });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.05;
  key.shadow.radius = 4;
  const rim = new THREE.DirectionalLight('#9ec2ff', 2.2);
  rim.position.set(center - 14, 10, -18);
  rim.target.position.set(center, 2, 0);
  const warm = new THREE.DirectionalLight('#ffd2a8', 0.8);
  warm.position.set(center + 20, 4, -8);
  warm.target.position.set(center, 2, 0);
  scene.add(key, key.target, rim, rim.target, warm, warm.target, gym(center));

  const uniforms = {
    uBones: { value: Array.from({ length: nb * 2 }, () => new THREE.Vector4()) },
    uMus: { value: new THREE.Vector4() }, uMus2: { value: new THREE.Vector4() }, uMono: { value: 0 },
    uGlow: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) },
  };
  const bodies = new Map();
  const room = scene.getObjectByName('gym');
  const props = room.children.filter((o) => o.userData.prop);
  let move = MOVES.pushup, moveName = 'pushup', info = null, frames = null, side = 0;
  const offset = new THREE.Vector3(), half = new THREE.Vector3(), heart = new THREE.Vector3();
  // 지금 보여줄 몸과 동작을 고른다. 처음 보는 몸만 새로 만든다
  function use(url, model, gender, name) {
    let mesh = bodies.get(url);
    if (!mesh) {
      mesh = bodyMesh(model, gender, uniforms);
      bodies.set(url, mesh);
      scene.add(mesh);
    }
    for (const m of bodies.values()) m.visible = m === mesh;
    moveName = name; move = MOVES[name]; info = model.head.moves[name]; frames = model.data['frames_' + name]; side = 0;
    // 푸시업은 가슴 쪽, 나머지는 동작이 차지하는 범위의 가운데를 매트 가운데에 둔다
    const [lo, hi] = info.box;
    if (name === 'pushup') offset.set(center - info.anchors.mid[0][0], 0, 0);
    else offset.set(center - (lo[0] + hi[0]) / 2, 0, -(lo[2] + hi[2]) / 2);
    mesh.position.copy(offset);
    half.set((hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2, (hi[2] - lo[2]) / 2);
    heart.set(center, (hi[1] + lo[1]) / 2, 0);
    const reachY = Math.max(11, hi[1] + 2);
    Object.assign(key.shadow.camera, { left: -13, right: 13, top: reachY, bottom: -11 });
    key.shadow.camera.updateProjectionMatrix();
    uniforms.uGlow.value.forEach((v) => v.set(0, 0, 0));
    move.muscles.forEach((m, i) => uniforms.uGlow.value[m].fromArray(GLOW[i]));
    canvas.setAttribute('aria-label', `${move.label} 3D 동작. 끌어서 돌려 볼 수 있어요`);
    q('.v-inset').setAttribute('aria-label', `${move.inset} 크게 보기`);
    q('.v-inset span').textContent = move.inset;
    q('[data-view="손"]').textContent = move.detail;
    for (const p of props) p.visible = true;
  }

  // 뼈 자세: 25장 사이를 이어 준다
  function pose(t) {
    const keys = info.keys;
    const x = Math.min(keys - 1.0001, Math.max(0, t * (keys - 1)));
    const k = Math.floor(x), f = x - k;
    const A = (side * keys + k) * nb * 8, B = A + nb * 8;
    for (let i = 0; i < nb * 2; i++) {
      const o = i * 4;
      uniforms.uBones.value[i].set(lerp(frames[A + o], frames[B + o], f), lerp(frames[A + o + 1], frames[B + o + 1], f),
        lerp(frames[A + o + 2], frames[B + o + 2], f), lerp(frames[A + o + 3], frames[B + o + 3], f));
    }
  }
  const anchor = (name, t) => {
    const list = info.anchors[name], keys = info.keys, x = t * (keys - 1), k = Math.min(keys - 2, Math.floor(x)), f = x - k;
    const at = side * keys + k;
    return new THREE.Vector3().fromArray(list[at]).lerp(new THREE.Vector3().fromArray(list[at + 1]), f).add(offset);
  };

  // 카메라: 끌면 돌고, 두 손가락으로 확대
  const camera = new THREE.PerspectiveCamera(30, 4 / 3, 0.5, 250);
  const close = new THREE.PerspectiveCamera(30, 1, 0.2, 250);
  const cam = {}, goal = {};
  const orbit = (c, target, az, el, dist) => {
    c.position.set(target.x + Math.sin(rad(az)) * Math.cos(rad(el)) * dist, target.y + Math.sin(rad(el)) * dist,
      target.z + Math.cos(rad(az)) * Math.cos(rad(el)) * dist);
    c.lookAt(target);
  };
  const markView = (name) => root.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('on', b.dataset.view === name));
  function setView(name) {
    if (name === '손') {
      const side = Math.cos(rad(goal.az)) >= 0 ? 35 : 145;
      Object.assign(goal, { az: side, el: 28, zoom: 1, hand: true });
    } else Object.assign(goal, { az: VIEWS[name][0], el: VIEWS[name][1], zoom: 1, hand: false });
    // 가까운 쪽으로 돈다
    goal.az += Math.round((cam.az - goal.az) / 360) * 360;
    markView(name);
  }
  q('.v-views').addEventListener('click', (e) => { const b = e.target.closest('[data-view]'); if (b) setView(b.dataset.view); });
  q('.v-inset').addEventListener('click', () => setView(goal.hand ? '비스듬' : '손'));
  const pointers = new Map();
  const spread = () => { const [a, b] = [...pointers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  let pinch = 0;
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) pinch = spread();
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (pointers.size === 2) {
      const d = spread();
      if (pinch) goal.zoom = Math.min(2.6, Math.max(0.7, goal.zoom * (d / pinch)));
      pinch = d;
    } else {
      goal.az -= dx * 0.55;
      goal.el = Math.min(72, Math.max(2, goal.el + dy * 0.35));
      cam.az = goal.az; cam.el = goal.el;
    }
    markView('');
  });
  const lift = (e) => { pointers.delete(e.pointerId); pinch = 0; };
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); goal.zoom = Math.min(2.6, Math.max(0.7, goal.zoom * (e.deltaY > 0 ? 0.92 : 1.08))); }, { passive: false });

  let width = 1, height = 1, shift = 0.11, stage = null, bars = null, barEls = [];
  const inset = q('.v-inset');
  function resize() {
    width = (stage && stage.clientWidth) || 402; height = (stage && stage.clientHeight) || 402;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.setViewOffset(width, height, 0, -height * shift, width, height);
  }

  const breath = q('.v-breath'), bTitle = breath.querySelector('b'), bText = breath.querySelector('span'), bBar = breath.querySelector('u');

  let clock = null, speed = 4, raf = 0, last = performance.now(), shown = '', idle = 0.0, lastT = -1;
  const effort = [0, 0, 0, 0], level = new Array(8).fill(0);
  const mid = new THREE.Vector3(), hand = new THREE.Vector3(), handGoal = new THREE.Vector3();
  function draw(now) {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    const real = Math.max(0, (now - last) / 1000);
    last = now;
    let p, lead = 0;
    if (clock) {
      const c = clock();
      p = c.p; lead = c.lead || 0;
    } else {
      idle += Math.min(real, 0.5) / speed;
      p = idle;
    }
    side = lead > 0 ? 0 : Math.floor(p) % info.sides; // 런지는 한 번마다 다리를 바꾼다
    p %= 1;
    const now_ = phaseAt(move, lead > 0 ? 0.999 : p);
    const t = lead > 0 ? 0 : lerp(now_.depth[0], now_.depth[1], ease(now_.f));
    pose(t);
    const [from, to] = now_.effort;
    const k = 1 - Math.exp(-dt * 12);
    level.fill(0);
    move.muscles.forEach((m, i) => {
      const want = lead > 0 ? 0.25 : lerp(from[i], to[i], now_.f);
      effort[i] += (want - effort[i]) * (dt ? k : 1);
      level[m] = effort[i];
      if (barEls[i]) barEls[i].style.width = Math.round(effort[i] * 100) + '%';
    });
    uniforms.uMus.value.fromArray(level, 0);
    uniforms.uMus2.value.fromArray(level, 4);
    const title = lead > 0 ? '준비' : now_.title;
    const text = lead > 0 ? '곧 시작해요' : now_.text;
    if (title + text !== shown) {
      shown = title + text;
      bTitle.textContent = title;
      bText.textContent = text;
      breath.dataset.phase = lead > 0 ? 'top' : now_.key;
    }
    bBar.style.width = Math.round((lead > 0 ? 0 : now_.f) * 100) + '%';

    const s = 1 - Math.exp(-dt * 7);
    for (const n of ['az', 'el', 'zoom']) cam[n] += (goal[n] - cam[n]) * (dt ? s : 1);
    // 확대 화면이 볼 곳: 지금 카메라에 가까운 쪽
    const near = Math.cos(rad(cam.az)) >= 0 ? 'r' : 'l';
    handGoal.copy(anchor(near, t));
    hand.lerp(handGoal, lastT < 0 ? 1 : 1 - Math.exp(-dt * 10));
    lastT = t;
    const [closeDist, closeAz, closeEl, closeUp] = move.close;
    const tanV = Math.tan(rad(camera.fov / 2)), tanH = tanV * camera.aspect;
    let dist, lift = 0.11;
    if (moveName === 'pushup') {
      const flat = Math.abs(Math.cos(rad(cam.az)));
      dist = Math.max((4.6 + flat * 5.0) / tanH, 7.4 / tanV) / cam.zoom;
      mid.set(center + (1 - flat) * 1.2, 3.3 - (1 - flat) * 0.3, 0);
    } else {
      // 동작 전체가 화면에 들어오게: 보이는 가로·세로 반폭을 구해 거리를 정한다
      const c = Math.abs(Math.cos(rad(cam.az))), n = Math.abs(Math.sin(rad(cam.az)));
      const wide = c * half.x + n * half.z, deep = n * half.x + c * half.z;
      const tall = half.y * Math.cos(rad(cam.el)) + deep * Math.sin(rad(cam.el));
      lift = 0.07;
      dist = Math.max(wide / (tanH * 0.9), tall / (tanV * 0.65)) + deep * 0.5;
      dist = Math.min(52, Math.max(24, dist)) / cam.zoom;
      mid.copy(heart);
    }
    if (goal.studio) { lift = 0; mid.set(center + 0.8, 2.3, 0); dist = 21; }
    if (lift !== shift) { shift = lift; resize(); }
    if (goal.hand) { mid.copy(hand); mid.y += closeUp * 0.7; dist = (closeDist * 1.35) / cam.zoom; }
    if (goal.look) { mid.fromArray(goal.look); dist = goal.dist; }
    orbit(camera, mid, cam.az, cam.el, dist);
    // 카메라를 가리는 소품은 잠깐 숨긴다
    const flatDist = Math.cos(rad(cam.el)) * dist;
    for (const o of props) {
      const { deg, radius } = o.userData.prop;
      const off = Math.abs(((deg - cam.az) % 360 + 540) % 360 - 180);
      o.visible = !(flatDist > radius - 9 && off < 40);
    }
    // studio: 첫 화면 대표 그림을 찍을 때만 헬스장을 끄고 어두운 배경
    room.visible = !goal.studio;
    scene.background.set(goal.studio ? '#07090d' : '#1b1f27');
    uniforms.uMono.value = goal.studio ? 1 : 0;
    scene.environmentIntensity = goal.studio ? 0.14 : 0.32;
    key.intensity = goal.studio ? 1.5 : 2.7;
    rim.intensity = goal.studio ? 6 : 2.2;
    renderer.shadowMap.needsUpdate = true;
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, width, height);
    renderer.render(scene, camera);
    // 손·손목 작은 화면
    if (!goal.hand && !goal.noInset) {
      const w = inset.offsetWidth, h = inset.offsetHeight;
      const x = inset.offsetLeft, y = height - inset.offsetTop - h;
      const look = hand.clone(); look.y += closeUp;
      orbit(close, look, near === 'r' ? closeAz : 180 - closeAz, closeEl, closeDist);
      close.aspect = w / h; close.updateProjectionMatrix();
      renderer.setScissorTest(true);
      renderer.setViewport(x, y, w, h);
      renderer.setScissor(x, y, w, h);
      renderer.render(scene, close);
    }
    inset.classList.toggle('off', !!goal.hand);
  }
  // 배터리: 초당 30장까지만, 화면 밖으로 밀리면 그리지 않는다(시험에서는 더 드물게)
  const gap = window.LITE3D ? 2000 : 30;
  let seen = true;
  const watcher = new ResizeObserver(() => { if (stage) resize(); });
  const sight = new IntersectionObserver((list) => { seen = list[list.length - 1].isIntersecting; });
  const loop = (now) => { raf = requestAnimationFrame(loop); if (seen && now - last >= gap) draw(now); };

  // 처음 상태로 되돌려 화면에 붙인다
  function attach(el, opts) {
    detach();
    stage = el; bars = opts.bars; clock = null; speed = opts.tempo; idle = 0; shown = ''; lastT = -1; seen = true;
    effort.fill(0);
    pointers.clear(); pinch = 0;
    for (const o of [cam, goal]) { for (const k of Object.keys(o)) delete o[k]; Object.assign(o, { az: 32, el: 12, zoom: 1, hand: false }); }
    markView('');
    if (bars) bars.innerHTML = move.muscles.map((m, i) => `<div><span>${MUSCLE_NAMES[m]}</span><i><u style="background:${COLORS[i]}"></u></i></div>`).join('');
    barEls = bars ? [...bars.querySelectorAll('u')] : [];
    stage.appendChild(root);
    resize();
    watcher.observe(stage);
    sight.observe(stage);
    last = performance.now();
    draw(last);
    raf = requestAnimationFrame(loop);
  }
  function detach() {
    cancelAnimationFrame(raf);
    watcher.disconnect();
    sight.disconnect();
    root.remove();
    stage = null;
  }
  // 화면에 붙기 전에 셰이더와 몸을 미리 올려 둔다
  async function warmUp() {
    Object.assign(goal, { az: 32, el: 12, zoom: 1, hand: false });
    Object.assign(cam, goal);
    resize();
    await renderer.compileAsync(scene, camera);
    if (stage) return;
    last = performance.now();
    draw(last);
  }

  return {
    use, attach, detach, warmUp, setView, canvas,
    get lost() { return renderer.getContext().isContextLost(); },
    destroy() {
      detach();
      scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      renderer.dispose();
      renderer.forceContextLoss();
    },
    setClock(fn) { clock = fn; if (!fn) idle = 0; },
    setTempo(s) { speed = s; },
    // 시험·그림 저장용: 한 순간을 고정해 바로 그린다
    snapshot(p, view) {
      cancelAnimationFrame(raf);
      clock = () => ({ p });
      if (view) { if (view.name) setView(view.name); Object.assign(goal, view); Object.assign(cam, goal); }
      last = performance.now() - 100;
      for (let i = 0; i < 30; i++) draw(last + 100);
      return canvas.toDataURL('image/png');
    },
    resume() { cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); },
  };
}

function engineFor(url, model, gender, name) {
  if (engine && engine.lost) { engine.destroy(); engine = null; }
  if (!engine) engine = buildEngine(model.head.moves.pushup.anchors.mid[0][0], model.head.bones);
  engine.use(url, model, gender, name);
  return engine;
}

// 동작 화면에 들어가기 전에 모델과 그리기 장치를 준비해 둔다
export async function preload(url, gender) {
  const model = await loadModel(url);
  if (engine) return;
  await engineFor(url, model, gender, 'pushup').warmUp();
}

let shownBy = 0;
export async function createViewer(stage, { url, gender, move = 'pushup', bars, tempo = 4 }) {
  // 기다리는 화면(대표 그림과 글)은 app.js 가 미리 넣어 둔다
  const wait = stage.querySelector('.v-wait');
  const label = wait && wait.querySelector('span');
  const model = await loadModel(url, (r) => { if (label) label.textContent = `3D 불러오는 중 ${Math.round(r * 100)}%`; });
  if (!stage.isConnected) return null;
  const e = engineFor(url, model, gender, move);
  if (wait) wait.remove();
  e.attach(stage, { bars, tempo });
  const ticket = ++shownBy;
  return {
    setClock: e.setClock,
    setTempo: e.setTempo,
    setView: e.setView,
    snapshot: e.snapshot,
    resume: e.resume,
    dispose() { if (ticket === shownBy) e.detach(); },
  };
}
