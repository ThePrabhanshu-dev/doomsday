// Procedural 3D world for DOOMSDAY, drawn with Three.js.
// All geometry, textures, particle effects and lighting are generated at runtime.

import * as THREE from 'three';
import { ENEMY_DEFS, getHero } from './heroes';
import { buildHeroRig, disposeRig, poseHeroRig, type HeroRig } from './heroModels';
import { Rng } from './rng';
import type { DoomRun } from './core';
import type { EnemyKind, HeroDef, ProjectileState, ProjectileStyle, RunEvent } from './types';

const TAU = Math.PI * 2;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3;
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
}

function disposeObject(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mat = (mesh as unknown as { material?: THREE.Material | THREE.Material[] }).material;
    if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
    else if (mat) mat.dispose();
  });
}

// ------------------------------------------------------------------ textures

function drawCanvas(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  if (g) draw(g);
  return canvas;
}

function makeGlowTexture(): HTMLCanvasElement {
  return drawCanvas(128, 128, (g) => {
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.22, 'rgba(255,255,255,0.72)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.22)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  });
}

function makeShadowTexture(): HTMLCanvasElement {
  return drawCanvas(128, 128, (g) => {
    const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0, 'rgba(0,0,0,0.8)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.42)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  });
}

function makeArenaTexture(): HTMLCanvasElement {
  return drawCanvas(1024, 1024, (g) => {
    const c = 512;
    const bg = g.createRadialGradient(c, c, 20, c, c, 512);
    bg.addColorStop(0, '#2b2028');
    bg.addColorStop(0.55, '#1b1219');
    bg.addColorStop(1, '#0d070c');
    g.fillStyle = bg;
    g.fillRect(0, 0, 1024, 1024);

    // Faint hexagonal lattice.
    g.strokeStyle = 'rgba(255,160,110,0.07)';
    g.lineWidth = 2;
    const R = 46;
    for (let row = -2; row < 26; row++) {
      for (let col = -2; col < 22; col++) {
        const cx = col * R * 1.74 + (row % 2 === 0 ? 0 : R * 0.87);
        const cy = row * R * 1.5;
        g.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * TAU;
          const px = cx + Math.cos(a) * R;
          const py = cy + Math.sin(a) * R;
          if (k === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.closePath();
        g.stroke();
      }
    }

    // Concentric rings.
    const rings: Array<[number, string, number]> = [
      [140, '#ffb067', 6],
      [158, '#7a3a2a', 3],
      [260, '#7f4b3a', 4],
      [300, '#ff8a3a', 3],
      [398, '#8a503a', 4],
      [420, '#ffb067', 5],
      [486, '#ff6a2a', 8],
    ];
    for (const [r, color, width] of rings) {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.beginPath();
      g.arc(c, c, r, 0, TAU);
      g.stroke();
    }

    // Radial spokes and ticks.
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU;
      const inner = i % 2 === 0 ? 160 : 302;
      const outer = i % 2 === 0 ? 486 : 398;
      g.strokeStyle = i % 2 === 0 ? 'rgba(255,150,90,0.34)' : 'rgba(255,180,120,0.2)';
      g.lineWidth = i % 2 === 0 ? 3 : 2;
      g.beginPath();
      g.moveTo(c + Math.cos(a) * inner, c + Math.sin(a) * inner);
      g.lineTo(c + Math.cos(a) * outer, c + Math.sin(a) * outer);
      g.stroke();
    }
    g.strokeStyle = '#ff9a4a';
    g.lineWidth = 3;
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * TAU;
      const r1 = i % 6 === 0 ? 468 : 478;
      g.beginPath();
      g.moveTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1);
      g.lineTo(c + Math.cos(a) * 492, c + Math.sin(a) * 492);
      g.stroke();
    }

    // Central Doomsday sigil.
    g.save();
    g.translate(c, c);
    g.strokeStyle = 'rgba(255,170,100,0.8)';
    g.shadowColor = '#ff7b2a';
    g.shadowBlur = 18;
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + k * 0.13;
        const r = i % 2 === 0 ? 130 - k * 16 : 86 - k * 10;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.stroke();
    }
    g.beginPath();
    g.arc(0, 0, 32, 0, TAU);
    g.fillStyle = '#ff7b2a';
    g.fill();
    g.restore();

    // Glowing lava fissures crawling in from the rim.
    const rng = new Rng(0xd005d);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (let k = 0; k < 14; k++) {
      let a = rng.range(0, TAU);
      let r = rng.range(470, 500);
      let px = c + Math.cos(a) * r;
      let py = c + Math.sin(a) * r;
      const pts: Array<[number, number]> = [[px, py]];
      const steps = rng.int(5, 9);
      const dir = -1;
      for (let s = 0; s < steps; s++) {
        a += rng.range(-0.35, 0.35);
        r += dir * rng.range(22, 48);
        px = c + Math.cos(a) * r + rng.range(-8, 8);
        py = c + Math.sin(a) * r + rng.range(-8, 8);
        pts.push([px, py]);
      }
      for (const pass of [0, 1]) {
        g.beginPath();
        pts.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
        g.strokeStyle = pass === 0 ? 'rgba(255,90,20,0.42)' : '#ffd08a';
        g.lineWidth = pass === 0 ? 12 : 3;
        g.shadowColor = '#ff5a1a';
        g.shadowBlur = pass === 0 ? 26 : 10;
        g.stroke();
      }
    }
    g.shadowBlur = 0;
  });
}

function makeMoonTexture(): HTMLCanvasElement {
  return drawCanvas(512, 512, (g) => {
    const grad = g.createRadialGradient(215, 200, 20, 256, 256, 262);
    grad.addColorStop(0, '#5a1d1c');
    grad.addColorStop(0.45, '#3a1014');
    grad.addColorStop(0.82, '#23090e');
    grad.addColorStop(1, '#12040a');
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 512);

    // Dark seas.
    const rng = new Rng(0xbadc0de);
    for (let i = 0; i < 26; i++) {
      g.fillStyle = `rgba(10,3,8,${rng.range(0.12, 0.32).toFixed(2)})`;
      g.beginPath();
      g.ellipse(rng.range(60, 450), rng.range(60, 450), rng.range(14, 56), rng.range(10, 38), rng.range(0, TAU), 0, TAU);
      g.fill();
    }

    // Lava cracks across the crust.
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (let k = 0; k < 18; k++) {
      let a = rng.range(0, TAU);
      let r = rng.range(50, 235);
      const pts: Array<[number, number]> = [[256 + Math.cos(a) * r, 256 + Math.sin(a) * r]];
      const drift = rng.range(-0.16, 0.16);
      for (let s = 0; s < rng.int(6, 11); s++) {
        a += drift + rng.range(-0.32, 0.32);
        r -= rng.range(4, 22);
        pts.push([256 + Math.cos(a) * r, 256 + Math.sin(a) * r]);
      }
      for (const pass of [0, 1]) {
        g.beginPath();
        pts.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
        g.strokeStyle = pass === 0 ? 'rgba(255,80,20,0.6)' : '#ffcf7a';
        g.lineWidth = pass === 0 ? 9 : 2.4;
        g.shadowColor = '#ff5a1a';
        g.shadowBlur = pass === 0 ? 20 : 8;
        g.stroke();
      }
    }
    g.shadowBlur = 0;
  });
}

function makeLavaTexture(): HTMLCanvasElement {
  return drawCanvas(256, 256, (g) => {
    g.fillStyle = '#1a0508';
    g.fillRect(0, 0, 256, 256);
    const rng = new Rng(0x1a7a7a);
    for (let i = 0; i < 40; i++) {
      const x = rng.range(0, 256);
      const y = rng.range(0, 256);
      const r = rng.range(14, 52);
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      const hot = rng.chance(0.45);
      grad.addColorStop(0, hot ? 'rgba(255,120,40,0.7)' : 'rgba(120,22,16,0.55)');
      grad.addColorStop(0.55, 'rgba(100,18,12,0.28)');
      grad.addColorStop(1, 'rgba(30,5,8,0)');
      g.fillStyle = grad;
      for (const ox of [-256, 0, 256]) {
        for (const oy of [-256, 0, 256]) {
          g.save();
          g.translate(x + ox, y + oy);
          g.fillStyle = grad;
          g.beginPath();
          g.arc(0, 0, r, 0, TAU);
          g.fill();
          g.restore();
        }
      }
    }
    g.strokeStyle = 'rgba(255,170,80,0.6)';
    g.lineWidth = 2.5;
    for (let k = 0; k < 8; k++) {
      g.beginPath();
      const y0 = rng.range(0, 256);
      g.moveTo(-10, y0);
      for (let x = 0; x <= 266; x += 38) {
        g.lineTo(x, y0 + Math.sin(x * 0.05 + k * 1.7) * 14 + rng.range(-7, 7));
      }
      g.stroke();
    }
  });
}

// ----------------------------------------------------------------- particles

const MAX_PARTICLES = 460;

class Particles {
  readonly points: THREE.Points;
  private readonly geo: THREE.BufferGeometry;
  private readonly mat: THREE.ShaderMaterial;
  private readonly posAttr: THREE.BufferAttribute;
  private readonly colAttr: THREE.BufferAttribute;
  private readonly sizeAttr: THREE.BufferAttribute;
  private readonly alphaAttr: THREE.BufferAttribute;

  private readonly px = new Float32Array(MAX_PARTICLES);
  private readonly py = new Float32Array(MAX_PARTICLES);
  private readonly pz = new Float32Array(MAX_PARTICLES);
  private readonly vx = new Float32Array(MAX_PARTICLES);
  private readonly vy = new Float32Array(MAX_PARTICLES);
  private readonly vz = new Float32Array(MAX_PARTICLES);
  private readonly life = new Float32Array(MAX_PARTICLES);
  private readonly maxLife = new Float32Array(MAX_PARTICLES);
  private readonly baseSize = new Float32Array(MAX_PARTICLES);
  private readonly gravity = new Float32Array(MAX_PARTICLES);
  private readonly drag = new Float32Array(MAX_PARTICLES);
  private cursor = 0;

  constructor() {
    this.geo = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(new Float32Array(MAX_PARTICLES * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.colAttr = new THREE.BufferAttribute(new Float32Array(MAX_PARTICLES * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.sizeAttr = new THREE.BufferAttribute(new Float32Array(MAX_PARTICLES), 1).setUsage(THREE.DynamicDrawUsage);
    this.alphaAttr = new THREE.BufferAttribute(new Float32Array(MAX_PARTICLES), 1).setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('position', this.posAttr);
    this.geo.setAttribute('aColor', this.colAttr);
    this.geo.setAttribute('aSize', this.sizeAttr);
    this.geo.setAttribute('aAlpha', this.alphaAttr);

    this.mat = new THREE.ShaderMaterial({
      uniforms: { uScale: { value: 600 } },
      vertexShader: /* glsl */ `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aAlpha;
        varying vec3 vColor;
        varying float vAlpha;
        uniform float uScale;
        void main() {
          vColor = aColor;
          vAlpha = aAlpha;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uScale / max(1.0, -mv.z);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.05, d) * vAlpha;
          if (a < 0.01) discard;
          gl_FragColor = vec4(vColor, a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(this.geo, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
  }

  setScale(scale: number): void {
    this.mat.uniforms.uScale!.value = scale;
  }

  spawn(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    size: number,
    color: THREE.Color,
    gravity = 0,
    drag = 1.5,
  ): void {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % MAX_PARTICLES;
    this.px[i] = x;
    this.py[i] = y;
    this.pz[i] = z;
    this.vx[i] = vx;
    this.vy[i] = vy;
    this.vz[i] = vz;
    this.life[i] = life;
    this.maxLife[i] = life;
    this.baseSize[i] = size;
    this.gravity[i] = gravity;
    this.drag[i] = drag;
    this.posAttr.setXYZ(i, x, y, z);
    this.colAttr.setXYZ(i, color.r, color.g, color.b);
    this.sizeAttr.setX(i, size);
    this.alphaAttr.setX(i, 1);
  }

  update(dt: number): void {
    if (dt <= 0) return;
    const pos = this.posAttr.array as Float32Array;
    const size = this.sizeAttr.array as Float32Array;
    const alpha = this.alphaAttr.array as Float32Array;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      if (this.life[i]! <= 0) continue;
      this.life[i]! -= dt;
      if (this.life[i]! <= 0) {
        alpha[i] = 0;
        size[i] = 0;
        pos[i * 3 + 1] = -999;
        continue;
      }
      const d = Math.exp(-dt * this.drag[i]!);
      this.vx[i]! *= d;
      this.vy[i] = this.vy[i]! * d - this.gravity[i]! * dt;
      this.vz[i]! *= d;
      this.px[i]! += this.vx[i]! * dt;
      this.py[i]! += this.vy[i]! * dt;
      this.pz[i]! += this.vz[i]! * dt;
      pos[i * 3] = this.px[i]!;
      pos[i * 3 + 1] = this.py[i]!;
      pos[i * 3 + 2] = this.pz[i]!;
      const k = this.life[i]! / this.maxLife[i]!;
      alpha[i] = k * k * (3 - 2 * k);
      size[i] = this.baseSize[i]! * (0.6 + 0.4 * k);
    }
    this.posAttr.needsUpdate = true;
    this.sizeAttr.needsUpdate = true;
    this.alphaAttr.needsUpdate = true;
    this.colAttr.needsUpdate = true;
  }
}

// --------------------------------------------------------------------- stage

const SKY_VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAGMENT = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  uniform vec3 uBottom;
  uniform vec3 uGlow;
  uniform vec3 uSunDir;
  uniform float uTime;
  varying vec3 vDir;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    vec3 col = mix(uHorizon, uTop, pow(clamp(h, 0.0, 1.0), 0.42));
    col = mix(col, uBottom, smoothstep(0.0, -0.32, h));

    vec3 sd = normalize(uSunDir);
    float s = max(dot(d, sd), 0.0);
    col += uGlow * (pow(s, 10.0) * 0.36 + pow(s, 70.0) * 0.5);

    if (h > 0.02) {
      vec2 uv = vec2(atan(d.z, d.x) * 2.3, asin(clamp(h, -1.0, 1.0)) * 4.2) * 13.0;
      vec2 id = floor(uv);
      vec2 f = fract(uv) - 0.5;
      float rnd = hash21(id);
      if (rnd > 0.88) {
        vec2 off = (vec2(hash21(id + 1.3), hash21(id + 7.1)) - 0.5) * 0.55;
        float dist = length(f - off);
        float tw = 0.55 + 0.45 * sin(uTime * (1.0 + rnd * 2.5) + rnd * 40.0);
        col += vec3(1.0, 0.82, 0.72) * smoothstep(0.05, 0.0, dist) * tw * smoothstep(0.03, 0.22, h);
      }
    }

    // Slow crimson cloud bands near the horizon.
    float az = atan(d.x, d.z);
    float band = sin(az * 3.0 + uTime * 0.025 + sin(d.x * 4.0 + uTime * 0.04) * 1.6) * sin(h * 16.0 - uTime * 0.035);
    col += vec3(0.5, 0.08, 0.06) * smoothstep(0.78, 1.0, band) * smoothstep(0.0, 0.18, h) * (1.0 - smoothstep(0.2, 0.5, h)) * 0.34;

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

interface MeteorItem {
  group: THREE.Group;
  x0: number;
  y0: number;
  z0: number;
  rate: number;
  phase: number;
}

interface DebrisItem {
  mesh: THREE.Mesh;
  baseY: number;
  phase: number;
  spinX: number;
  spinY: number;
}

interface Brazier {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  phase: number;
  base: number;
}

/** Shared environment: renderer, sky, Doomsday moon, floating arena and lava. */
class Stage {
  protected readonly renderer: THREE.WebGLRenderer;
  protected readonly scene = new THREE.Scene();
  protected readonly camera: THREE.PerspectiveCamera;
  protected readonly glowTex: THREE.CanvasTexture;
  protected readonly shadowTex: THREE.CanvasTexture;
  protected readonly ringGeo: THREE.RingGeometry;
  protected readonly particles: Particles;
  protected time = 0;
  protected aspect = 16 / 9;
  protected portrait = false;
  protected viewW = 1280;
  protected viewH = 720;

  private readonly textures: THREE.Texture[] = [];
  private readonly lavaTex: THREE.CanvasTexture;
  private readonly moon: THREE.Mesh;
  private readonly meteors: MeteorItem[] = [];
  private readonly debris: THREE.Group;
  private readonly debrisItems: DebrisItem[] = [];
  private readonly braziers: Brazier[] = [];
  private readonly embers: THREE.Points;
  private readonly emberPos: Float32Array;
  private readonly emberVel: Float32Array;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.setClearColor('#160710', 1);
    this.scene.fog = new THREE.FogExp2('#190812', 0.0062);
    this.camera = new THREE.PerspectiveCamera(57, 16 / 9, 0.1, 500);
    this.camera.position.set(0, 12, 20);

    this.scene.add(new THREE.HemisphereLight('#ffb39a', '#2a0a16', 1.05));
    const key = new THREE.DirectionalLight('#ffc09a', 2.1);
    key.position.set(-14, 22, 12);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight('#ff5a2a', 1.1);
    rim.position.set(10, 8, -18);
    this.scene.add(rim);
    const arenaPoint = new THREE.PointLight('#ff7a3a', 45, 42, 2);
    arenaPoint.position.set(0, 4.5, 0);
    this.scene.add(arenaPoint);

    this.glowTex = this.trackTex(new THREE.CanvasTexture(makeGlowTexture()));
    this.shadowTex = this.trackTex(new THREE.CanvasTexture(makeShadowTexture()));
    this.ringGeo = new THREE.RingGeometry(0.9, 1, 64);
    this.particles = new Particles();
    this.scene.add(this.particles.points);

    this.buildSky();
    this.buildArena();
    this.moon = this.buildMoon();
    this.debris = this.buildDebris();
    this.buildMeteors();
    const ember = this.buildEmbers();
    this.embers = ember.points;
    this.emberPos = ember.positions;
    this.emberVel = ember.velocities;
    this.lavaTex = this.buildLava();
  }

  private skyMaterialRef: THREE.ShaderMaterial | null = null;

  protected trackTex<T extends THREE.Texture>(tex: T): T {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    this.textures.push(tex);
    return tex;
  }

  private canvasTex(canvas: HTMLCanvasElement): THREE.CanvasTexture {
    return this.trackTex(new THREE.CanvasTexture(canvas));
  }

  private buildSky(): void {
    this.skyMaterialRef = new THREE.ShaderMaterial({
      uniforms: {
        uTop: { value: new THREE.Color('#06030c') },
        uHorizon: { value: new THREE.Color('#55101e') },
        uBottom: { value: new THREE.Color('#13040c') },
        uGlow: { value: new THREE.Color('#ff5a1e') },
        uSunDir: { value: new THREE.Vector3(-11, 9, -62).normalize() },
        uTime: { value: 0 },
      },
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      fog: false,
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(360, 32, 20), this.skyMaterialRef);
    sky.renderOrder = -100;
    sky.frustumCulled = false;
    this.scene.add(sky);

    // Bright star field over the dome.
    const rng = new Rng(0x57a25);
    const count = 420;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const az = rng.range(0, TAU);
      const el = Math.asin(rng.range(0.04, 1));
      positions[i * 3] = Math.cos(el) * Math.cos(az) * 320;
      positions[i * 3 + 1] = Math.sin(el) * 320;
      positions[i * 3 + 2] = Math.cos(el) * Math.sin(az) * 320;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        color: '#ffd9c2',
        size: 1.7,
        sizeAttenuation: false,
        transparent: true,
        opacity: 0.82,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    );
    stars.frustumCulled = false;
    this.scene.add(stars);
  }

  private buildArena(): void {
    const arenaTex = this.canvasTex(makeArenaTexture());
    const topMat = new THREE.MeshStandardMaterial({
      map: arenaTex,
      emissiveMap: arenaTex,
      emissive: '#ff7b3a',
      emissiveIntensity: 0.55,
      roughness: 0.62,
      metalness: 0.32,
    });
    const top = new THREE.Mesh(new THREE.CircleGeometry(15, 96), topMat);
    top.rotation.x = -Math.PI / 2;
    top.position.y = 0.005;
    this.scene.add(top);

    const baseMat = new THREE.MeshStandardMaterial({
      color: '#1c1018',
      roughness: 0.5,
      metalness: 0.55,
      side: THREE.DoubleSide,
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(15.05, 13.8, 2.0, 72, 1, true), baseMat);
    base.position.y = -1.0;
    this.scene.add(base);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(15.12, 0.18, 8, 100),
      new THREE.MeshBasicMaterial({ color: '#ff7b2a', toneMapped: false, fog: false }),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.18;
    this.scene.add(rim);
    const rimDark = new THREE.Mesh(
      new THREE.TorusGeometry(14.82, 0.16, 6, 100),
      new THREE.MeshStandardMaterial({ color: '#2c1c24', roughness: 0.5, metalness: 0.6 }),
    );
    rimDark.rotation.x = Math.PI / 2;
    rimDark.position.y = 0.02;
    this.scene.add(rimDark);

    // Huge under-glow so the arena looks lit from below.
    const under = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTex,
        color: '#ff5a1e',
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
    under.scale.set(48, 48, 1);
    under.position.set(0, -3.2, 0);
    this.scene.add(under);

    const rng = new Rng(0x0a0e11a);
    const pillarMat = new THREE.MeshStandardMaterial({ color: '#2b1d26', roughness: 0.62, metalness: 0.35, flatShading: true });
    const bandMat = new THREE.MeshBasicMaterial({ color: '#ff7b2a', toneMapped: false });
    const capMat = new THREE.MeshStandardMaterial({ color: '#44303c', roughness: 0.55, metalness: 0.45, flatShading: true });
    const pillars = 12;
    for (let i = 0; i < pillars; i++) {
      const a = ((i + 0.5) / pillars) * TAU;
      const r = 16.7;
      const x = Math.sin(a) * r;
      const z = Math.cos(a) * r;
      const h = rng.range(3.4, 7.2);
      const broken = i % 4 === 1;
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.66, h, 6), pillarMat);
      pillar.position.set(x, h / 2 - 1.4, z);
      pillar.rotation.z = broken ? 0.12 : rng.range(-0.03, 0.03);
      this.scene.add(pillar);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.57, 0.59, 0.14, 6), bandMat);
      band.position.set(x, h - 1.55, z);
      band.rotation.z = pillar.rotation.z;
      this.scene.add(band);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.55, 0.36, 6), capMat);
      cap.position.set(x, h - 1.3, z);
      this.scene.add(cap);
      if (!broken || i % 8 === 5) {
        const brazierMat = new THREE.SpriteMaterial({
          map: this.glowTex,
          color: '#ff8a3a',
          transparent: true,
          opacity: 0.62,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
        });
        const sprite = new THREE.Sprite(brazierMat);
        sprite.position.set(x, h - 0.85, z);
        sprite.scale.set(3.2, 3.2, 1);
        this.scene.add(sprite);
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffd08a', toneMapped: false }));
        core.position.copy(sprite.position);
        this.scene.add(core);
        this.braziers.push({ sprite, mat: brazierMat, phase: rng.range(0, TAU), base: rng.range(2.8, 3.9) });
      }
    }

    // Four great chains moor the arena to the void.
    const chainMat = new THREE.MeshStandardMaterial({ color: '#2a1c24', roughness: 0.5, metalness: 0.7 });
    for (const a of [0.6, 2.55, 3.75, 5.6]) {
      for (let i = 0; i < 7; i++) {
        const r = 15.55 + i * 0.52;
        const link = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.11, 5, 10), chainMat);
        link.position.set(Math.sin(a) * r, -0.3 - i * 0.24, Math.cos(a) * r);
        link.rotation.set(i % 2 === 0 ? Math.PI / 2 : 0, a + (i % 2 === 0 ? Math.PI / 2 : 0), i % 2 === 0 ? 0 : 0.4);
        this.scene.add(link);
      }
    }
  }

  private buildMoon(): THREE.Mesh {
    const tex = this.canvasTex(makeMoonTexture());
    const moonMat = new THREE.MeshBasicMaterial({ map: tex, fog: false, toneMapped: false });
    const moon = new THREE.Mesh(new THREE.SphereGeometry(12, 36, 24), moonMat);
    moon.position.set(-11, 7.5, -62);
    moon.rotation.set(0.3, 0.4, 0.15);

    const haloMat = new THREE.SpriteMaterial({
      map: this.glowTex,
      color: '#ff5a1e',
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(58, 58, 1);
    halo.position.set(-11, 7.5, -66);
    halo.renderOrder = -92;
    this.scene.add(halo);

    const outerHaloMat = new THREE.SpriteMaterial({
      map: this.glowTex,
      color: '#a51a24',
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const outerHalo = new THREE.Sprite(outerHaloMat);
    outerHalo.scale.set(115, 115, 1);
    outerHalo.position.set(-11, 7.5, -68);
    outerHalo.renderOrder = -93;
    this.scene.add(outerHalo);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(18.5, 0.2, 6, 72),
      new THREE.MeshBasicMaterial({
        color: '#ff8a5a',
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    );
    ring.rotation.set(1.15, 0.25, 0.28);
    moon.add(ring);
    moon.renderOrder = -91;
    this.scene.add(moon);
    return moon;
  }

  private buildDebris(): THREE.Group {
    const group = new THREE.Group();
    const rng = new Rng(0xdeb415);
    const mat = new THREE.MeshStandardMaterial({ color: '#23131c', roughness: 0.82, metalness: 0.12, flatShading: true });
    const geo = new THREE.DodecahedronGeometry(1, 0);
    for (let i = 0; i < 30; i++) {
      const a = rng.range(0, TAU);
      const r = rng.range(19, 34);
      const y = rng.range(-4, 11);
      const scale = rng.range(0.55, 2.0);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
      mesh.scale.set(scale * rng.range(0.7, 1.3), scale * rng.range(0.6, 1.1), scale * rng.range(0.7, 1.3));
      mesh.rotation.set(rng.range(0, TAU), rng.range(0, TAU), rng.range(0, TAU));
      group.add(mesh);
      this.debrisItems.push({
        mesh,
        baseY: y,
        phase: rng.range(0, TAU),
        spinX: rng.range(-0.16, 0.16),
        spinY: rng.range(-0.16, 0.16),
      });
    }
    this.scene.add(group);
    return group;
  }

  private buildMeteors(): void {
    const rng = new Rng(0x3e7e05);
    const trailMat = new THREE.SpriteMaterial({
      map: this.glowTex,
      color: '#ff8a3a',
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    trailMat.rotation = -0.62;
    const coreMat = new THREE.MeshBasicMaterial({ color: '#ffe2b0', toneMapped: false, fog: false });
    const coreGeo = new THREE.SphereGeometry(0.32, 8, 6);
    for (let i = 0; i < 14; i++) {
      const group = new THREE.Group();
      const core = new THREE.Mesh(coreGeo, coreMat);
      group.add(core);
      const trail = new THREE.Sprite(trailMat);
      trail.scale.set(1.4, 5.2, 1);
      trail.position.set(0.7, 0.9, 0);
      group.add(trail);
      group.scale.setScalar(rng.range(0.7, 1.35));
      this.scene.add(group);
      this.meteors.push({
        group,
        x0: rng.range(-52, 14),
        y0: rng.range(24, 52),
        z0: rng.range(-84, -38),
        rate: rng.range(0.07, 0.15),
        phase: rng.range(0, 1),
      });
    }
  }

  private buildEmbers(): { points: THREE.Points; positions: Float32Array; velocities: Float32Array } {
    const count = 150;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count);
    const rng = new Rng(0xe9be75);
    for (let i = 0; i < count; i++) {
      const a = rng.range(0, TAU);
      const r = Math.sqrt(rng.next()) * 30;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = rng.range(-2, 14);
      positions[i * 3 + 2] = Math.sin(a) * r;
      velocities[i] = rng.range(0.35, 1.3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
    const points = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: '#ff8a3a',
        size: 0.17,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    points.frustumCulled = false;
    this.scene.add(points);
    return { points, positions, velocities };
  }

  private buildLava(): THREE.CanvasTexture {
    const tex = this.canvasTex(makeLavaTexture());
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 6);
    const mat = new THREE.MeshBasicMaterial({ map: tex, color: '#c9a0a0', fog: true });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(340, 340), mat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = -9.5;
    this.scene.add(plane);
    return tex;
  }

  protected updateEnvironment(dt: number): void {
    this.time += dt;
    this.skyMaterialRef!.uniforms.uTime!.value = this.time;
    this.lavaTex.offset.x = (this.lavaTex.offset.x + dt * 0.007) % 1;
    this.lavaTex.offset.y = (this.lavaTex.offset.y + dt * 0.004) % 1;
    this.moon.rotation.y += dt * 0.032;
    for (const b of this.braziers) {
      const s = b.base * (1 + Math.sin(this.time * 8.5 + b.phase) * 0.11);
      b.sprite.scale.set(s, s, 1);
      b.mat.opacity = 0.55 + Math.sin(this.time * 11 + b.phase) * 0.14;
    }
    this.debris.rotation.y += dt * 0.01;
    for (const d of this.debrisItems) {
      d.mesh.position.y = d.baseY + Math.sin(this.time * 0.42 + d.phase) * 0.5;
      d.mesh.rotation.x += d.spinX * dt;
      d.mesh.rotation.y += d.spinY * dt;
    }
    for (const m of this.meteors) {
      const t = (this.time * m.rate + m.phase) % 1;
      m.group.position.set(m.x0 + t * 34, m.y0 - t * 44, m.z0 + t * 9);
    }
    const pos = this.emberPos;
    for (let i = 0; i < this.emberVel.length; i++) {
      pos[i * 3 + 1]! += this.emberVel[i]! * dt;
      pos[i * 3]! += Math.sin(this.time * 0.8 + i) * dt * 0.25;
      if (pos[i * 3 + 1]! > 15) pos[i * 3 + 1] = -1.5;
    }
    this.embers.geometry.attributes.position!.needsUpdate = true;
    this.particles.update(dt);
  }

  resize(width: number, height: number): void {
    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));
    this.viewW = w;
    this.viewH = h;
    this.aspect = w / h;
    this.portrait = this.aspect < 0.82;
    const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = this.aspect;
    this.camera.updateProjectionMatrix();
    this.particles.setScale(h * dpr * 0.7);
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    disposeObject(this.scene);
    this.particles.points.geometry.dispose();
    for (const tex of this.textures) tex.dispose();
    this.ringGeo.dispose();
    this.renderer.dispose();
  }
}

// ------------------------------------------------------------ enemy models

const E_ARMOR = '#2b1820';
const E_PLATE = '#63443b';
const E_FIRE = '#ff6a2a';

function eStd(color: string, metalness = 0.55, roughness = 0.48, emissive = '#000000', intensity = 0): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: true, emissive, emissiveIntensity: intensity });
}

function eGlow(color: string, intensity = 2.6): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: '#160808',
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.3,
    metalness: 0.1,
    flatShading: true,
  });
}

function addPart(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  pos: [number, number, number],
  rot: [number, number, number] = [0, 0, 0],
  scale: [number, number, number] = [1, 1, 1],
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.rotation.set(rot[0], rot[1], rot[2]);
  mesh.scale.set(scale[0], scale[1], scale[2]);
  parent.add(mesh);
  return mesh;
}

function glowSprite(tex: THREE.Texture, color: string, opacity: number, size: number, pos: [number, number, number]): THREE.Sprite {
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex,
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  );
  sprite.position.set(pos[0], pos[1], pos[2]);
  sprite.scale.set(size, size, 1);
  return sprite;
}

interface Spinner {
  obj: THREE.Object3D;
  axis: 'x' | 'y' | 'z';
  speed: number;
}

interface EnemyView {
  id: number;
  kind: EnemyKind;
  group: THREE.Group;
  inner: THREE.Group;
  shadow: THREE.Mesh;
  barGroup: THREE.Group | null;
  barFill: THREE.Mesh | null;
  barWidth: number;
  barHeight: number;
  spinners: Spinner[];
  hover: number;
  scale: number;
  flame: THREE.Mesh | null;
  flameMat: THREE.MeshBasicMaterial | null;
  lastFrac: number;
}

function buildBar(width: number, color: string): { group: THREE.Group; fill: THREE.Mesh } {
  const group = new THREE.Group();
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(width + 0.08, 0.17),
    new THREE.MeshBasicMaterial({ color: '#070307', transparent: true, opacity: 0.8, depthTest: false, depthWrite: false, toneMapped: false, fog: false }),
  );
  bg.renderOrder = 30;
  group.add(bg);
  const fill = new THREE.Mesh(
    new THREE.PlaneGeometry(width, 0.09),
    new THREE.MeshBasicMaterial({ color, depthTest: false, depthWrite: false, toneMapped: false, fog: false }),
  );
  fill.position.z = 0.01;
  fill.renderOrder = 31;
  group.add(fill);
  return { group, fill };
}

function buildEnemyView(kind: EnemyKind, glowTex: THREE.Texture, shadowTex: THREE.Texture, withBar: boolean): EnemyView {
  const def = ENEMY_DEFS[kind];
  const group = new THREE.Group();
  const inner = new THREE.Group();
  group.add(inner);
  const spinners: Spinner[] = [];
  let flame: THREE.Mesh | null = null;
  let flameMat: THREE.MeshBasicMaterial | null = null;
  let hover = 0;
  let scale = 1;

  if (kind === 'crawler') {
    const armor = eStd(E_ARMOR, 0.6, 0.46);
    const plate = eStd(E_PLATE, 0.45, 0.56);
    const fire = eGlow(E_FIRE, 2.8);
    addPart(inner, new THREE.IcosahedronGeometry(0.62, 0), armor, [0, 0.74, 0], [0, 0, 0], [1.28, 0.82, 1.08]);
    addPart(inner, new THREE.BoxGeometry(0.86, 0.2, 0.52), plate, [0, 0.98, -0.14]);
    for (const s of [-1, 0, 1]) {
      addPart(inner, new THREE.ConeGeometry(0.1, 0.34, 5), plate, [s * 0.24, 1.18, -0.18], [-0.25, 0, s * 0.2]);
    }
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addPart(inner, new THREE.BoxGeometry(0.14, 0.7, 0.14), plate, [sx * 0.58, 0.48, sz * 0.32], [sz * 0.34, 0, sx * 0.7]);
      }
    }
    addPart(inner, new THREE.SphereGeometry(0.19, 10, 8), fire, [0, 0.76, 0.56], [0, 0, Math.PI / 2], [1.5, 0.7, 0.7]);
    addPart(inner, new THREE.BoxGeometry(0.56, 0.1, 0.2), armor, [0, 0.92, 0.56]);
    inner.add(glowSprite(glowTex, E_FIRE, 0.52, 1.35, [0, 0.76, 0.62]));
  } else if (kind === 'drone') {
    const armor = eStd(E_ARMOR, 0.68, 0.4);
    const plate = eStd('#7a4b3e', 0.55, 0.42);
    const fire = eGlow('#ffb347', 3.0);
    addPart(inner, new THREE.IcosahedronGeometry(0.58, 1), armor, [0, 0, 0], [0, 0, 0], [1, 1.14, 0.95]);
    const ringPivot = new THREE.Group();
    inner.add(ringPivot);
    addPart(ringPivot, new THREE.TorusGeometry(0.86, 0.068, 6, 26), plate, [0, 0, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU;
      addPart(ringPivot, new THREE.BoxGeometry(0.08, 0.12, 0.3), armor, [Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9], [0, -a, 0]);
    }
    spinners.push({ obj: ringPivot, axis: 'y', speed: 2.0 });
    addPart(inner, new THREE.SphereGeometry(0.2, 10, 8), fire, [0, 0.02, 0.48], [0, 0, Math.PI / 2], [1.25, 0.8, 0.7]);
    addPart(inner, new THREE.BoxGeometry(0.22, 0.5, 0.12), armor, [0, -0.04, 0.58]);
    for (const s of [-1, 1]) {
      addPart(inner, new THREE.ConeGeometry(0.16, 0.55, 5), armor, [s * 0.7, -0.05, -0.1], [0, 0, -s * Math.PI / 2]);
    }
    addPart(inner, new THREE.ConeGeometry(0.2, 0.5, 6), plate, [0, -0.6, 0], [Math.PI, 0, 0]);
    inner.add(glowSprite(glowTex, '#ff8a3a', 0.55, 1.9, [0, 0, 0.55]));
    hover = 2.0;
  } else if (kind === 'brute') {
    const armor = eStd('#2d181d', 0.62, 0.48);
    const plate = eStd('#5c3d34', 0.5, 0.55);
    const fire = eGlow(E_FIRE, 3.0);
    addPart(inner, new THREE.DodecahedronGeometry(0.95, 0), armor, [0, 1.66, 0], [0, 0, 0], [1.06, 1.14, 0.86]);
    addPart(inner, new THREE.BoxGeometry(1.05, 0.3, 0.5), plate, [0, 2.02, 0.38]);
    addPart(inner, new THREE.TorusGeometry(0.37, 0.085, 6, 18), plate, [0, 1.72, 0.72]);
    addPart(inner, new THREE.SphereGeometry(0.27, 10, 8), fire, [0, 1.72, 0.76], [0, 0, 0], [1, 1, 0.55]);
    addPart(inner, new THREE.BoxGeometry(0.52, 0.44, 0.48), plate, [0, 2.62, 0.02]);
    for (const s of [-1, 1]) {
      addPart(inner, new THREE.BoxGeometry(0.15, 0.07, 0.06), fire, [s * 0.13, 2.67, 0.27]);
      addPart(inner, new THREE.SphereGeometry(0.48, 10, 8), plate, [s * 1.0, 2.02, 0], [0, 0, 0], [1.05, 0.9, 1.0]);
      addPart(inner, new THREE.ConeGeometry(0.17, 0.58, 6), armor, [s * 1.0, 2.55, 0], [0, 0, -s * 0.22]);
      addPart(inner, new THREE.CapsuleGeometry(0.25, 0.5, 4, 8), armor, [s * 1.08, 1.3, 0.25], [0.25, 0, s * 0.15]);
      addPart(inner, new THREE.SphereGeometry(0.36, 10, 8), plate, [s * 1.12, 0.84, 0.42]);
      addPart(inner, new THREE.CapsuleGeometry(0.27, 0.5, 4, 8), armor, [s * 0.45, 0.56, 0]);
      addPart(inner, new THREE.BoxGeometry(0.52, 0.26, 0.72), plate, [s * 0.45, 0.16, 0.1]);
    }
    inner.add(glowSprite(glowTex, E_FIRE, 0.34, 3.0, [0, 1.72, 0.7]));
  } else {
    // The Doomsday Core.
    const armor = eStd('#231318', 0.68, 0.42, '#4a120b', 0.4);
    const plate = eStd('#4b2b2a', 0.62, 0.46);
    const hot = eGlow('#ff6a1e', 3.1);
    const hotSoft = eGlow('#ffa13a', 1.9);
    addPart(inner, new THREE.IcosahedronGeometry(2.05, 1), armor, [0, 0, 0], [0, 0, 0], [1.04, 1.0, 0.96]);

    const equator = new THREE.Group();
    inner.add(equator);
    addPart(equator, new THREE.TorusGeometry(2.5, 0.2, 8, 44), plate, [0, 0, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      const spike = new THREE.Group();
      spike.position.set(Math.cos(a) * 2.55, 0, Math.sin(a) * 2.55);
      spike.rotation.y = Math.PI / 2 - a;
      equator.add(spike);
      addPart(spike, new THREE.ConeGeometry(0.3, 1.05, 5), plate, [0, 0, 0.5], [Math.PI / 2, 0, 0]);
    }
    spinners.push({ obj: equator, axis: 'y', speed: 0.55 });

    const tiltA = new THREE.Group();
    tiltA.rotation.set(0.95, 0, 0.35);
    inner.add(tiltA);
    addPart(tiltA, new THREE.TorusGeometry(3.02, 0.12, 6, 48), hotSoft, [0, 0, 0]);
    spinners.push({ obj: tiltA, axis: 'y', speed: -0.8 });

    const tiltB = new THREE.Group();
    tiltB.rotation.set(-0.55, 0, 0.72);
    inner.add(tiltB);
    addPart(tiltB, new THREE.TorusGeometry(3.55, 0.055, 5, 48), hot, [0, 0, 0]);
    spinners.push({ obj: tiltB, axis: 'y', speed: 0.42 });

    // Armoured face and burning eye.
    addPart(inner, new THREE.SphereGeometry(1.2, 14, 10), plate, [0, 0, 1.52], [0, 0, 0], [1.18, 1.08, 0.5]);
    addPart(inner, new THREE.SphereGeometry(0.82, 16, 12), hot, [0, 0, 2.02], [0, 0, 0], [1.1, 1.02, 0.55]);
    addPart(inner, new THREE.BoxGeometry(0.15, 1.08, 0.14), armor, [0, 0, 2.38]);
    addPart(inner, new THREE.SphereGeometry(0.21, 10, 8), hotSoft, [0, 0, 2.44]);
    for (const s of [-1, 1]) {
      addPart(inner, new THREE.BoxGeometry(0.95, 0.24, 0.3), armor, [s * 1.42, 1.12, 1.3], [0.2, s * 0.45, s * 0.18]);
    }
    // Crown of horns.
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.62;
      addPart(inner, new THREE.ConeGeometry(0.28, 1.3, 6), armor, [x, 2.7 - Math.abs(i - 2) * 0.08, -0.2], [-0.25, 0, -x * 0.34]);
    }
    inner.add(glowSprite(glowTex, '#ff6a2a', 0.68, 5.6, [0, 0, 2.4]));

    flameMat = new THREE.MeshBasicMaterial({
      color: '#ff7b2a',
      transparent: true,
      opacity: 0.46,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    flame = addPart(inner, new THREE.ConeGeometry(0.95, 2.0, 10, 1, true), flameMat, [0, -2.75, 0], [0, 0, Math.PI]);
    hover = 3.4;
    scale = 1.0;
  }

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: shadowTex, color: '#000000', transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.045;

  let barGroup: THREE.Group | null = null;
  let barFill: THREE.Mesh | null = null;
  let barWidth = 0;
  if (withBar) {
    barWidth = kind === 'boss' ? 4.8 : kind === 'brute' ? 1.8 : 1.3;
    const bar = buildBar(barWidth, def.barColor);
    barGroup = bar.group;
    barFill = bar.fill;
  }
  const barHeight = kind === 'boss' ? 4.0 : kind === 'drone' ? 1.5 : def.barHeight;

  return { id: 0, kind, group, inner, shadow, barGroup, barFill, barWidth, barHeight, spinners, hover, scale, flame, flameMat, lastFrac: -1 };
}

// --------------------------------------------------------------- game scene

interface ProjectileView {
  group: THREE.Group;
  core: THREE.Object3D;
  glow: THREE.Sprite;
  glowSize: number;
  color: THREE.Color;
  owner: 'hero' | 'enemy';
  style: ProjectileStyle;
}

interface VortexView {
  group: THREE.Group;
  rings: THREE.Mesh[];
  swirl: THREE.Mesh;
  swirlMat: THREE.MeshBasicMaterial;
  glow: THREE.Sprite;
  glowMat: THREE.SpriteMaterial;
}

interface RingVfx {
  kind: 'ring';
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  life: number;
  from: number;
  to: number;
  opacity: number;
}

interface BoltVfx {
  kind: 'bolt';
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  glow: THREE.Sprite;
  glowMat: THREE.SpriteMaterial;
  age: number;
  life: number;
  opacity: number;
}

interface SlashVfx {
  kind: 'slash';
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  life: number;
}

interface FlashVfx {
  kind: 'flash';
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  age: number;
  life: number;
  from: number;
  to: number;
  opacity: number;
}

type Vfx = RingVfx | BoltVfx | SlashVfx | FlashVfx;

export class GameScene extends Stage {
  private readonly hero: HeroDef;
  private readonly rig: HeroRig;
  private readonly heroShadow: THREE.Mesh;
  private readonly enemyLayer = new THREE.Group();
  private readonly barLayer = new THREE.Group();
  private readonly shadowLayer = new THREE.Group();
  private readonly projectileLayer = new THREE.Group();
  private readonly vortexLayer = new THREE.Group();
  private readonly vfxLayer = new THREE.Group();

  private readonly enemyViews = new Map<number, EnemyView>();
  private readonly projectileViews = new Map<number, ProjectileView>();
  private readonly vortexViews = new Map<number, VortexView>();
  private vfx: Vfx[] = [];

  private heroX = 0;
  private heroZ = 3.5;
  private heroFacing = Math.PI;
  private heroReady = false;
  private tilt = 0;

  private camX = 0;
  private camY = 12.2;
  private camZ = 20;
  private camReady = false;
  private shake = 0;
  private fovKick = 0;

  private stormColor: string | null = null;
  private readonly stormTargets: Array<{ x: number; z: number }> = [];

  constructor(canvas: HTMLCanvasElement, hero: HeroDef) {
    super(canvas);
    this.hero = hero;
    this.rig = buildHeroRig(hero, this.glowTex);
    this.rig.group.scale.setScalar(this.rig.scale);
    this.scene.add(this.rig.group);

    this.heroShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: this.shadowTex, color: '#000000', transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false }),
    );
    this.heroShadow.rotation.x = -Math.PI / 2;
    this.heroShadow.position.y = 0.05;
    this.scene.add(this.heroShadow);

    this.scene.add(this.enemyLayer, this.barLayer, this.shadowLayer, this.projectileLayer, this.vortexLayer, this.vfxLayer);
    this.camera.fov = 57;
    this.camera.updateProjectionMatrix();
    this.resize(canvas.clientWidth || 1280, canvas.clientHeight || 720);
  }

  override resize(width: number, height: number): void {
    super.resize(width, height);
  }

  /** Advance the scene with the simulation's latest state and events. */
  sync(run: DoomRun, dt: number, events: RunEvent[]): void {
    this.updateEnvironment(dt);
    this.processEvents(events);
    this.syncHero(run, dt);
    this.syncCamera(dt);
    this.syncEnemies(run, dt);
    this.syncProjectiles(run, dt);
    this.syncVortexes(run, dt);
    this.updateVfx(dt);
  }

  // ------------------------------------------------------------------- hero

  private syncHero(run: DoomRun, dt: number): void {
    const p = run.player;
    if (!this.heroReady) {
      this.heroX = p.x;
      this.heroZ = p.z;
      this.heroFacing = p.facing;
      this.heroReady = true;
    } else if (dt > 0) {
      const k = 1 - Math.exp(-dt * 24);
      this.heroX += (p.x - this.heroX) * k;
      this.heroZ += (p.z - this.heroZ) * k;
      let diff = p.facing - this.heroFacing;
      while (diff > Math.PI) diff -= TAU;
      while (diff < -Math.PI) diff += TAU;
      this.heroFacing += diff * Math.min(1, dt * 18);
    }
    const bounce = run.phase === 'victory' ? Math.abs(Math.sin(this.time * 5.5)) * 0.45 : 0;
    const targetTilt = run.phase === 'defeat' ? 0.95 : 0;
    this.tilt += (targetTilt - this.tilt) * Math.min(1, (dt > 0 ? dt : 0.016) * 5);
    this.rig.group.position.set(this.heroX, bounce, this.heroZ);
    this.rig.group.rotation.set(0, this.heroFacing, this.tilt);
    this.rig.group.scale.setScalar(this.rig.scale);
    poseHeroRig(this.rig, {
      time: this.time,
      moving: p.moving && run.phase === 'running',
      attackAnim: p.attackAnim,
      abilityAnim: p.abilityAnim,
      hitFlash: p.hitFlash > 0 ? 1 : 0,
    });
    this.heroShadow.position.set(this.heroX, 0.05, this.heroZ);
    const s = 2.6 - Math.min(0.5, bounce);
    this.heroShadow.scale.set(s, s, 1);
  }

  private syncCamera(dt: number): void {
    const zoom = clamp(1.36 / Math.max(0.4, this.aspect), 1, 2.05);
    const baseX = this.heroX * 0.38;
    const baseY = 12.2 * zoom;
    const baseZ = this.heroZ + 16.5 * zoom;
    const k = this.camReady && dt > 0 ? 1 - Math.exp(-dt * 5.5) : 1;
    this.camX += (baseX - this.camX) * k;
    this.camY += (baseY - this.camY) * k;
    this.camZ += (baseZ - this.camZ) * k;
    this.shake = Math.max(0, this.shake - dt * 2.8);
    this.fovKick = Math.max(0, this.fovKick - dt * 6);
    const sx = Math.sin(this.time * 83) * this.shake * 0.45;
    const sy = Math.cos(this.time * 71) * this.shake * 0.3;
    this.camera.position.set(this.camX + sx, this.camY + sy, this.camZ);
    this.camera.lookAt(this.heroX * 0.62, 1.2, this.heroZ - 4.6 * zoom);
    const wantFov = (this.portrait ? 60 : 57) + this.fovKick;
    this.camera.fov += (wantFov - this.camera.fov) * Math.min(1, Math.max(dt, 0) * 7);
    this.camera.updateProjectionMatrix();
    this.camReady = true;
  }

  // ---------------------------------------------------------------- enemies

  private syncEnemies(run: DoomRun, dt: number): void {
    const seen = new Set<number>();
    for (const e of run.enemies) {
      if (e.dead) continue;
      seen.add(e.id);
      let view = this.enemyViews.get(e.id);
      if (!view) {
        view = buildEnemyView(e.kind, this.glowTex, this.shadowTex, true);
        view.id = e.id;
        this.enemyLayer.add(view.group);
        this.shadowLayer.add(view.shadow);
        if (view.barGroup) this.barLayer.add(view.barGroup);
        this.enemyViews.set(e.id, view);
      }
      const age = Math.max(0, run.time - e.bornAt);
      const spawnScale = age < 0.32 ? Math.max(0.05, easeOutBack(Math.min(1, age / 0.32))) : 1;
      const flash = clamp(e.hitFlash / 0.14, 0, 1);
      const bobY = e.kind === 'boss' ? Math.sin(this.time * 1.5) * 0.25 : e.kind === 'drone' ? Math.sin(this.time * 2.4 + e.id) * 0.22 : 0;
      const y = view.hover + bobY;

      view.group.position.set(e.x, y, e.z);
      view.group.rotation.y = e.facing;
      view.inner.scale.setScalar(view.scale * spawnScale * (1 + flash * 0.09));
      view.inner.position.x = flash > 0 ? Math.sin(this.time * 90) * 0.055 * flash : 0;
      view.inner.rotation.z = e.kind === 'boss' || e.kind === 'drone' ? 0 : Math.sin(this.time * 7 + e.id) * 0.035;

      for (const sp of view.spinners) {
        sp.obj.rotation[sp.axis] += dt * sp.speed * (e.stun > 0 ? 0.15 : 1);
      }
      if (view.flame && view.flameMat) {
        const f = 1 + Math.sin(this.time * 21 + 1) * 0.22;
        view.flame.scale.set(1 + Math.sin(this.time * 19) * 0.12, f, 1 + Math.sin(this.time * 19) * 0.12);
        view.flameMat.opacity = 0.4 + Math.sin(this.time * 17) * 0.12;
      }

      view.shadow.position.set(e.x, 0.048, e.z);
      const ss = e.radius * (e.kind === 'drone' ? 1.9 : 2.7);
      view.shadow.scale.set(ss, ss, 1);

      if (view.barGroup && view.barFill) {
        const frac = clamp(e.hp / e.maxHp, 0, 1);
        if (Math.abs(frac - view.lastFrac) > 0.0005) {
          view.lastFrac = frac;
          view.barFill.scale.x = Math.max(0.001, frac);
          view.barFill.position.x = -(view.barWidth * (1 - frac)) / 2;
        }
        view.barGroup.visible = frac < 0.999 || e.kind === 'boss';
        view.barGroup.position.set(e.x, y + view.barHeight, e.z);
        view.barGroup.quaternion.copy(this.camera.quaternion);
      }
    }

    for (const [id, view] of this.enemyViews) {
      if (seen.has(id)) continue;
      this.enemyLayer.remove(view.group);
      this.shadowLayer.remove(view.shadow);
      if (view.barGroup) this.barLayer.remove(view.barGroup);
      disposeObject(view.group);
      disposeObject(view.shadow);
      if (view.barGroup) disposeObject(view.barGroup);
      this.enemyViews.delete(id);
    }
  }

  private findBossView(): EnemyView | null {
    for (const view of this.enemyViews.values()) if (view.kind === 'boss') return view;
    return null;
  }

  // ------------------------------------------------------------ projectiles

  private syncProjectiles(run: DoomRun, dt: number): void {
    const seen = new Set<number>();
    for (const p of run.projectiles) {
      seen.add(p.id);
      let view = this.projectileViews.get(p.id);
      if (!view) {
        view = this.buildProjectileView(p);
        this.projectileViews.set(p.id, view);
        this.projectileLayer.add(view.group);
      }
      const y = 1.42 + Math.sin(this.time * 12 + p.id) * 0.04;
      view.group.position.set(p.x, y, p.z);
      if (p.style === 'arrow' || p.style === 'sting' || p.style === 'ice') {
        view.group.rotation.y = Math.atan2(p.vx, p.vz);
      }
      view.core.rotation.z += dt * (p.style === 'shield' ? 20 : 9);
      const pulse = 1 + Math.sin(this.time * 18 + p.id) * 0.08;
      view.glow.scale.set(view.glowSize * pulse, view.glowSize * pulse, 1);
      if (p.homing && p.owner === 'hero' && dt > 0 && Math.random() < dt * 42) {
        this.particles.spawn(
          p.x + (Math.random() - 0.5) * 0.2,
          y,
          p.z + (Math.random() - 0.5) * 0.2,
          -p.vx * 0.07,
          (Math.random() - 0.3) * 0.7,
          -p.vz * 0.07,
          0.32,
          0.3,
          view.color,
          0,
          2.2,
        );
      }
    }
    for (const [id, view] of this.projectileViews) {
      if (seen.has(id)) continue;
      this.projectileLayer.remove(view.group);
      disposeObject(view.group);
      this.projectileViews.delete(id);
    }
  }

  private buildProjectileView(p: ProjectileState): ProjectileView {
    const group = new THREE.Group();
    const isEnemy = p.owner === 'enemy';
    const hero = isEnemy ? null : getHero(p.heroId ?? 'aegis');
    const color = new THREE.Color(isEnemy ? '#ff6a2a' : hero!.colors.glow);
    const hot = isEnemy ? '#ffd08a' : hero!.colors.accent;
    const glowColor = isEnemy ? '#ff6a2a' : hero!.colors.glow;
    let core: THREE.Object3D;
    let glowSize = 1.6;
    const basic = (c: string): THREE.MeshBasicMaterial => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });

    if (isEnemy) {
      core = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 8), basic('#ffb347'));
      group.add(glowSprite(this.glowTex, '#ffd08a', 0.9, 0.7, [0, 0, 0.05]));
      glowSize = 2.2;
    } else {
      switch (p.style) {
        case 'shield': {
          const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 18), basic(hot));
          disc.rotation.x = Math.PI / 2;
          group.add(disc);
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.06, 6, 20), basic(hero!.colors.primary));
          ring.position.z = 0.05;
          group.add(ring);
          core = disc;
          glowSize = 1.9;
          break;
        }
        case 'fire': {
          const outer = new THREE.Mesh(new THREE.SphereGeometry(0.33, 10, 8), basic('#ff8a2a'));
          const innerM = glowSprite(this.glowTex, '#fff0b0', 0.95, 0.9, [0, 0, 0.22]);
          group.add(outer, innerM);
          core = outer;
          glowSize = 2.9;
          break;
        }
        case 'arrow': {
          const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.72, 6), basic(hot));
          tip.rotation.x = Math.PI / 2;
          tip.position.z = 0.25;
          group.add(tip);
          const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.64, 6), basic(hero!.colors.secondary));
          shaft.rotation.x = Math.PI / 2;
          shaft.position.z = -0.26;
          group.add(shaft);
          core = tip;
          glowSize = 1.1;
          break;
        }
        case 'sting': {
          const coneM = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.52, 6), basic(hot));
          coneM.rotation.x = Math.PI / 2;
          group.add(coneM);
          core = coneM;
          glowSize = 1.2;
          break;
        }
        case 'ice': {
          const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.26), basic('#d9f6ff'));
          shard.scale.set(0.65, 0.65, 1.9);
          shard.position.z = 0.22;
          group.add(shard);
          core = shard;
          glowSize = 1.7;
          break;
        }
        case 'hex': {
          const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.26), basic(hot));
          gem.position.z = 0.15;
          group.add(gem);
          core = gem;
          glowSize = 1.7;
          break;
        }
        case 'web': {
          const ball = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 6), basic(hero!.colors.glow));
          ball.position.z = 0.1;
          group.add(ball);
          core = ball;
          glowSize = 1.45;
          break;
        }
        case 'shot': {
          const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), basic(hot));
          bolt.position.z = 0.15;
          group.add(bolt);
          core = bolt;
          glowSize = 1.35;
          break;
        }
        default: {
          const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), basic(hero!.colors.glow));
          bolt.position.z = 0.15;
          group.add(bolt);
          core = bolt;
          glowSize = 1.6;
        }
      }
    }

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTex,
        color: glowColor,
        transparent: true,
        opacity: p.style === 'fire' ? 0.9 : 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
    glow.position.set(0, 0, 0.08);
    glow.scale.set(glowSize, glowSize, 1);
    group.add(glow);

    return { group, core, glow, glowSize, color, owner: p.owner, style: p.style };
  }

  // ---------------------------------------------------------------- vortex

  private syncVortexes(run: DoomRun, dt: number): void {
    const seen = new Set<number>();
    for (const v of run.vortexes) {
      seen.add(v.id);
      let view = this.vortexViews.get(v.id);
      if (!view) {
        const group = new THREE.Group();
        group.position.set(v.x, 0, v.z);
        const discMat = new THREE.MeshBasicMaterial({ color: '#07030c', transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, fog: false });
        const disc = new THREE.Mesh(new THREE.CircleGeometry(v.radius, 40), discMat);
        disc.rotation.x = -Math.PI / 2;
        disc.position.y = 0.065;
        group.add(disc);
        const ringMat = (color: string, opacity: number): THREE.MeshBasicMaterial =>
          new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
        const ring1 = new THREE.Mesh(new THREE.TorusGeometry(v.radius * 0.82, 0.075, 6, 48), ringMat(v.color, 0.9));
        ring1.rotation.x = Math.PI / 2;
        ring1.position.y = 0.24;
        group.add(ring1);
        const ring2 = new THREE.Mesh(new THREE.TorusGeometry(v.radius * 0.48, 0.055, 6, 40), ringMat(v.glow, 0.85));
        ring2.rotation.x = Math.PI / 2;
        ring2.position.y = 0.5;
        group.add(ring2);
        const swirlMat = ringMat(v.glow, 0.75);
        const swirl = new THREE.Mesh(new THREE.BoxGeometry(v.radius * 1.25, 0.045, 0.09), swirlMat);
        swirl.position.y = 0.34;
        group.add(swirl);
        const swirl2 = new THREE.Mesh(new THREE.BoxGeometry(v.radius * 0.9, 0.04, 0.07), swirlMat);
        swirl2.position.y = 0.58;
        swirl2.rotation.y = Math.PI / 2;
        group.add(swirl2);
        const glowMat = new THREE.SpriteMaterial({ map: this.glowTex, color: v.color, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
        const glow = new THREE.Sprite(glowMat);
        glow.position.set(0, 0.65, 0);
        glow.scale.set(v.radius * 2.5, v.radius * 2.5, 1);
        group.add(glow);
        this.vortexLayer.add(group);
        view = { group, rings: [ring1, ring2], swirl, swirlMat, glow, glowMat };
        this.vortexViews.set(v.id, view);
      }
      view.group.rotation.y += dt * 2.6;
      view.swirl.rotation.y -= dt * 5;
      const pulse = 1 + Math.sin(this.time * 7 + v.id) * 0.045;
      view.rings[0]!.scale.set(pulse, pulse, 1);
      view.rings[1]!.scale.set(2 - pulse, 2 - pulse, 1);
      view.glowMat.opacity = 0.36 + Math.sin(this.time * 9) * 0.1;
      const fade = Math.min(1, v.life / 0.5);
      view.group.scale.setScalar(0.55 + 0.45 * fade);
      if (dt > 0 && Math.random() < dt * 48) {
        const a = Math.random() * TAU;
        const r = v.radius * (0.35 + Math.random() * 0.65);
        this.particles.spawn(v.x + Math.cos(a) * r, 0.25, v.z + Math.sin(a) * r, -Math.cos(a) * r * 2.4, 0.7 + Math.random(), -Math.sin(a) * r * 2.4, 0.5, 0.28, new THREE.Color(v.color), 0.4, 1.2);
      }
    }
    for (const [id, view] of this.vortexViews) {
      if (seen.has(id)) continue;
      this.vortexLayer.remove(view.group);
      disposeObject(view.group);
      this.vortexViews.delete(id);
    }
  }

  // ------------------------------------------------------------------- vfx

  private addRing(x: number, z: number, color: string, from: number, to: number, life = 0.45, opacity = 0.9, y = 0.12): void {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
    const mesh = new THREE.Mesh(this.ringGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(Math.max(0.01, from));
    mesh.renderOrder = 6;
    this.vfxLayer.add(mesh);
    this.vfx.push({ kind: 'ring', mesh, mat, age: 0, life, from, to, opacity });
  }

  private addFlash(x: number, y: number, z: number, color: string, from: number, to: number, life: number, opacity = 0.95): void {
    const mat = new THREE.SpriteMaterial({ map: this.glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(x, y, z);
    sprite.scale.set(from, from, 1);
    sprite.renderOrder = 8;
    this.vfxLayer.add(sprite);
    this.vfx.push({ kind: 'flash', sprite, mat, age: 0, life, from, to, opacity });
  }

  private addBolt(x: number, z: number, color: string): void {
    const height = 19;
    const geo = new THREE.CylinderGeometry(0.05, 0.24, height, 6, 1, true);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x + (Math.random() - 0.5) * 1.6, height / 2, z + (Math.random() - 0.5) * 1.2);
    mesh.rotation.z = (Math.random() - 0.5) * 0.16;
    mesh.rotation.x = (Math.random() - 0.5) * 0.12;
    this.vfxLayer.add(mesh);
    const glowMat = new THREE.SpriteMaterial({ map: this.glowTex, color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const glow = new THREE.Sprite(glowMat);
    glow.position.set(x, 1.35, z);
    glow.scale.set(4.2, 4.2, 1);
    this.vfxLayer.add(glow);
    this.vfx.push({ kind: 'bolt', mesh, mat, glow, glowMat, age: 0, life: 0.27, opacity: 0.95 });
  }

  private addSlash(x: number, z: number, angle: number, range: number, color: string): void {
    const arc = 2.15;
    const thetaStart = -angle - Math.PI / 2 - arc / 2;
    const geo = new THREE.RingGeometry(range * 0.42, range, 24, 1, thetaStart, arc);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.3, z);
    mesh.scale.setScalar(0.78);
    this.vfxLayer.add(mesh);
    this.vfx.push({ kind: 'slash', mesh, mat, age: 0, life: 0.24 });
  }

  private burst(x: number, y: number, z: number, color: string, count: number, speed: number, size: number, life: number, gravity = 0): void {
    const col = new THREE.Color(color);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU;
      const up = (Math.random() - 0.25) * 1.2;
      const sp = speed * (0.35 + Math.random() * 0.8);
      this.particles.spawn(
        x + (Math.random() - 0.5) * 0.3,
        y + (Math.random() - 0.5) * 0.3,
        z + (Math.random() - 0.5) * 0.3,
        Math.cos(a) * sp,
        up * speed * 0.55 + 0.6,
        Math.sin(a) * sp,
        life * (0.6 + Math.random() * 0.6),
        size * (0.6 + Math.random() * 0.7),
        col,
        gravity,
        1.8,
      );
    }
  }

  private disposeVfx(f: Vfx): void {
    if (f.kind === 'ring') {
      this.vfxLayer.remove(f.mesh);
      f.mat.dispose();
    } else if (f.kind === 'bolt') {
      this.vfxLayer.remove(f.mesh);
      this.vfxLayer.remove(f.glow);
      f.mesh.geometry.dispose();
      f.mat.dispose();
      f.glowMat.dispose();
    } else if (f.kind === 'slash') {
      this.vfxLayer.remove(f.mesh);
      f.mesh.geometry.dispose();
      f.mat.dispose();
    } else {
      this.vfxLayer.remove(f.sprite);
      f.mat.dispose();
    }
  }

  private updateVfx(dt: number): void {
    const kept: Vfx[] = [];
    for (const f of this.vfx) {
      f.age += dt;
      const k = Math.min(1, f.age / f.life);
      if (f.kind === 'ring') {
        const s = f.from + (f.to - f.from) * easeOutCubic(k);
        f.mesh.scale.setScalar(Math.max(0.01, s));
        f.mat.opacity = f.opacity * (1 - k) ** 1.5;
      } else if (f.kind === 'bolt') {
        f.mat.opacity = f.opacity * (1 - k);
        f.glowMat.opacity = 0.9 * (1 - k);
        f.glow.scale.setScalar(4.2 * (1 + k * 1.6));
      } else if (f.kind === 'slash') {
        f.mesh.scale.setScalar(0.78 + 0.4 * easeOutCubic(k));
        f.mat.opacity = 0.92 * (1 - k) ** 1.3;
      } else {
        const s = f.from + (f.to - f.from) * easeOutCubic(k);
        f.sprite.scale.set(s, s, 1);
        f.mat.opacity = f.opacity * (1 - k) ** 2;
      }
      if (f.age < f.life) kept.push(f);
      else this.disposeVfx(f);
    }
    this.vfx = kept;
  }

  private processEvents(events: RunEvent[]): void {
    if (events.length === 0) return;
    const heroGlow = this.hero.colors.glow;
    const heroAccent = this.hero.colors.accent;
    this.stormColor = null;
    this.stormTargets.length = 0;

    for (const ev of events) {
      switch (ev.type) {
        case 'spawn':
          this.addRing(ev.x, ev.z, '#ff7b2a', 0.2, 1.55, 0.45, 0.9);
          this.burst(ev.x, 0.8, ev.z, '#ff7b2a', 6, 2.2, 0.26, 0.5);
          break;
        case 'shoot':
          if (ev.owner === 'hero') {
            const mx = Math.sin(this.heroFacing) * 0.9;
            const mz = Math.cos(this.heroFacing) * 0.9;
            this.burst(this.heroX + mx, 1.38, this.heroZ + mz, heroGlow, 2, 1.5, 0.2, 0.22);
          }
          break;
        case 'slash':
          this.addSlash(ev.x, ev.z, ev.angle, ev.range, heroGlow);
          break;
        case 'enemyHit':
          if (this.stormColor && !this.stormTargets.some((t) => Math.hypot(t.x - ev.x, t.z - ev.z) < 1.0)) {
            this.stormTargets.push({ x: ev.x, z: ev.z });
          }
          this.burst(ev.x, 1.35, ev.z, ev.heavy ? heroAccent : heroGlow, ev.heavy ? 6 : 3, ev.heavy ? 3.2 : 2.1, ev.heavy ? 0.34 : 0.24, 0.3, 3);
          break;
        case 'enemyDeath':
          this.addRing(ev.x, ev.z, ev.kind === 'brute' ? '#ffb060' : '#ff7b2a', 0.3, ev.kind === 'brute' ? 3.0 : 1.7, 0.42);
          this.burst(ev.x, 1.2, ev.z, '#ff7b2a', ev.kind === 'brute' ? 22 : 13, ev.kind === 'brute' ? 5 : 3.6, 0.36, 0.6, 4);
          this.burst(ev.x, 1.0, ev.z, '#5a3230', 6, 2.6, 0.42, 0.7, 6);
          if (ev.kind === 'brute') this.shake = Math.max(this.shake, 0.35);
          break;
        case 'playerHit':
          this.burst(this.heroX, 1.2, this.heroZ, '#ff3a3a', 10, 3.2, 0.3, 0.45, 3);
          this.shake = Math.max(this.shake, 0.42);
          break;
        case 'ability':
          switch (ev.kind) {
            case 'nova':
              this.addRing(this.heroX, this.heroZ, heroGlow, 0.7, ev.radius, 0.5, 0.95);
              this.addRing(this.heroX, this.heroZ, heroAccent, 0.4, ev.radius * 0.62, 0.42, 0.7);
              this.burst(this.heroX, 0.85, this.heroZ, heroGlow, 26, ev.radius * 1.5, 0.4, 0.55, 1);
              this.shake = Math.max(this.shake, 0.4);
              this.fovKick = Math.max(this.fovKick, 4);
              break;
            case 'storm':
              this.stormColor = heroGlow;
              this.addRing(this.heroX, this.heroZ, heroGlow, 0.8, 5.5, 0.5, 0.8);
              break;
            case 'volley':
              this.addRing(this.heroX, this.heroZ, heroGlow, 0.5, 2.2, 0.36, 0.8);
              this.burst(this.heroX, 1.3, this.heroZ, heroGlow, 12, 3, 0.32, 0.4, 1);
              this.addRing(ev.x, ev.z, heroAccent, 0.3, 1.5, 0.34, 0.8);
              break;
            case 'dash':
              this.burst(this.heroX, 1.1, this.heroZ, heroGlow, 12, 3.5, 0.36, 0.4, 0.5);
              this.shake = Math.max(this.shake, 0.2);
              break;
            case 'rift':
              this.addRing(this.heroX, this.heroZ, heroGlow, 0.5, 2.2, 0.4, 0.8);
              this.addRing(ev.x, ev.z, heroGlow, 0.6, ev.radius, 0.5, 0.9);
              this.burst(ev.x, 0.9, ev.z, heroGlow, 18, ev.radius * 1.2, 0.36, 0.5);
              this.shake = Math.max(this.shake, 0.25);
              break;
            case 'timewarp':
              this.addRing(this.heroX, this.heroZ, '#bfe8ff', 0.6, ev.radius, 0.55, 0.95);
              this.addRing(this.heroX, this.heroZ, heroGlow, 0.4, ev.radius * 0.7, 0.48, 0.7);
              this.burst(this.heroX, 1.0, this.heroZ, '#bfe8ff', 22, ev.radius * 1.2, 0.36, 0.6, 0.2);
              this.shake = Math.max(this.shake, 0.3);
              this.fovKick = Math.max(this.fovKick, 3);
              break;
          }
          break;
        case 'heal':
          this.burst(this.heroX, 1.2, this.heroZ, '#8dff9a', 14, 2.2, 0.3, 0.6, -1.2);
          break;
        case 'bossSpawn':
          this.addRing(0, 0, '#ff5a1a', 0.5, 11, 0.75, 0.85);
          this.shake = Math.max(this.shake, 0.7);
          this.fovKick = Math.max(this.fovKick, 6);
          break;
        case 'summon': {
          const boss = this.findBossView();
          if (boss) {
            this.addRing(boss.group.position.x, boss.group.position.z, '#ff7b2a', 0.4, 4, 0.45, 0.85);
            this.burst(boss.group.position.x, 3.2, boss.group.position.z, '#ff7b2a', 14, 4, 0.36, 0.55, 2);
          }
          break;
        }
        case 'bossDown': {
          const boss = this.findBossView();
          const bx = boss ? boss.group.position.x : 0;
          const bz = boss ? boss.group.position.z : 0;
          this.addFlash(bx, 3.4, bz, '#ffd08a', 2, 32, 1.0);
          this.addRing(bx, bz, '#ffcf70', 0.6, 14, 0.65, 1);
          this.addRing(bx, bz, '#ff6a2a', 0.4, 10, 0.9, 0.9);
          this.addRing(bx, bz, '#ffe6b0', 0.2, 7, 1.1, 0.8);
          this.burst(bx, 3.0, bz, '#ffb347', 70, 9, 0.55, 1.1, 2);
          this.burst(bx, 2.4, bz, '#ff5a1a', 45, 12, 0.5, 0.9, 1);
          this.shake = 1.15;
          this.fovKick = 10;
          break;
        }
        default:
          break;
      }
    }

    if (this.stormColor) {
      if (this.stormTargets.length === 0) {
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * TAU + this.heroFacing;
          this.stormTargets.push({
            x: this.heroX + Math.cos(a) * (2.5 + i * 1.8),
            z: this.heroZ + Math.sin(a) * (2.5 + i * 1.8),
          });
        }
      }
      for (const t of this.stormTargets) this.addBolt(t.x, t.z, this.stormColor);
      this.shake = Math.max(this.shake, 0.45);
      this.fovKick = Math.max(this.fovKick, 5);
      this.stormColor = null;
      this.stormTargets.length = 0;
    }
  }

  override dispose(): void {
    this.enemyViews.clear();
    this.projectileViews.clear();
    this.vortexViews.clear();
    this.vfx = [];
    super.dispose();
  }
}

// ------------------------------------------------------------ attract scene

interface Dummy {
  view: EnemyView;
  homeX: number;
  homeZ: number;
  phase: number;
}

export class AttractScene extends Stage {
  private rig: HeroRig;
  private heroDef: HeroDef;
  private readonly dummies: Dummy[] = [];
  private heroHome = { x: 2.55, z: 0 };
  private attackAnim = 0;
  private attackTimer = 1.4;
  private abilityAnim = 0;
  private abilityTimer = 4.2;

  constructor(canvas: HTMLCanvasElement, hero: HeroDef) {
    super(canvas);
    this.heroDef = hero;
    this.rig = buildHeroRig(hero, this.glowTex);
    this.rig.group.scale.setScalar(this.rig.scale);
    this.scene.add(this.rig.group);
    this.spawnDummies();
    this.resize(canvas.clientWidth || 1280, canvas.clientHeight || 720);
  }

  private spawnDummies(): void {
    const layout: Array<{ kind: EnemyKind; x: number; z: number }> = [
      { kind: 'crawler', x: -5.9, z: -1.2 },
      { kind: 'crawler', x: -3.5, z: -4.7 },
      { kind: 'brute', x: -7.3, z: -4.6 },
      { kind: 'drone', x: -2.0, z: -6.8 },
      { kind: 'crawler', x: 5.9, z: -4.9 },
      { kind: 'drone', x: 7.7, z: -1.5 },
    ];
    layout.forEach((item, index) => {
      const view = buildEnemyView(item.kind, this.glowTex, this.shadowTex, false);
      this.scene.add(view.group, view.shadow);
      view.group.position.set(item.x, view.hover, item.z);
      const s = view.hover > 0 ? 1 : 1.15;
      view.group.scale.setScalar(s);
      view.shadow.position.set(item.x, 0.046, item.z);
      this.dummies.push({ view, homeX: item.x, homeZ: item.z, phase: index * 1.7 });
    });
  }

  setHero(hero: HeroDef): void {
    if (hero.id === this.heroDef.id) return;
    this.scene.remove(this.rig.group);
    disposeRig(this.rig);
    this.heroDef = hero;
    this.rig = buildHeroRig(hero, this.glowTex);
    this.scene.add(this.rig.group);
    this.layoutHero();
  }

  private layoutHero(): void {
    this.heroHome = this.portrait ? { x: 0.35, z: 0.1 } : { x: 2.6, z: 0.0 };
    if (this.rig) {
      this.rig.group.scale.setScalar(this.rig.scale);
      this.rig.group.position.set(this.heroHome.x, 0, this.heroHome.z);
    }
  }

  override resize(width: number, height: number): void {
    super.resize(width, height);
    this.layoutHero();
  }

  update(dt: number): void {
    this.updateEnvironment(dt);
    this.attackAnim = Math.max(0, this.attackAnim - dt);
    this.abilityAnim = Math.max(0, this.abilityAnim - dt);
    this.attackTimer -= dt;
    this.abilityTimer -= dt;
    if (this.attackTimer <= 0) {
      this.attackAnim = 0.22;
      this.attackTimer = 2.6;
    }
    if (this.abilityTimer <= 0) {
      this.abilityAnim = 0.42;
      this.abilityTimer = 7.4;
      const col = new THREE.Color(this.heroDef.colors.glow);
      for (let i = 0; i < 16; i++) {
        const a = Math.random() * TAU;
        const r = 0.4 + Math.random() * 1.1;
        this.particles.spawn(
          this.heroHome.x + Math.cos(a) * r,
          0.25,
          this.heroHome.z + Math.sin(a) * r + 0.3,
          Math.cos(a) * 1.2,
          1.8 + Math.random() * 1.5,
          Math.sin(a) * 1.2,
          0.9,
          0.3,
          col,
          0.5,
          1.2,
        );
      }
    }

    poseHeroRig(this.rig, {
      time: this.time,
      moving: false,
      attackAnim: this.attackAnim,
      abilityAnim: this.abilityAnim,
    });
    const cast = this.abilityAnim > 0 ? Math.sin((1 - this.abilityAnim / 0.42) * Math.PI) : 0;
    const facing = (this.portrait ? 0.22 : 0.42) + Math.sin(this.time * 0.42) * 0.2;
    this.rig.group.position.set(this.heroHome.x, Math.sin(this.time * 1.5) * 0.035 + cast * 0.16, this.heroHome.z);
    this.rig.group.rotation.set(0, facing, 0);
    this.rig.group.scale.setScalar(this.rig.scale * (this.portrait ? 0.96 : 1));

    this.dummies.forEach((d) => {
      const x = d.homeX + Math.sin(this.time * 0.35 + d.phase) * 0.45;
      const z = d.homeZ + Math.cos(this.time * 0.3 + d.phase) * 0.3;
      const bob = d.view.hover > 0 ? Math.sin(this.time * 2.2 + d.phase) * 0.25 : 0;
      d.view.group.position.set(x, d.view.hover + bob, z);
      d.view.group.rotation.y = Math.atan2(this.heroHome.x - x, this.heroHome.z - z);
      d.view.inner.rotation.z = d.view.hover > 0 ? 0 : Math.sin(this.time * 1.5 + d.phase) * 0.035;
      d.view.inner.position.x = 0;
      for (const sp of d.view.spinners) sp.obj.rotation[sp.axis] += dt * sp.speed * 0.6;
      if (d.view.flame && d.view.flameMat) d.view.flameMat.opacity = 0.35 + Math.sin(this.time * 13 + d.phase) * 0.1;
      d.view.shadow.position.set(x, 0.046, z);
    });

    if (this.portrait) {
      this.camera.position.set(Math.sin(this.time * 0.2) * 0.7, 5.5, 16.4);
      this.camera.lookAt(0, 1.5, 0.2);
      this.camera.fov = 52;
    } else {
      this.camera.position.set(1.0 + Math.sin(this.time * 0.21) * 0.9, 4.2 + Math.sin(this.time * 0.17) * 0.22, 12.8);
      this.camera.lookAt(0.5, 1.55, 0.1);
      this.camera.fov = 46;
    }
    this.camera.updateProjectionMatrix();
  }

  override dispose(): void {
    this.dummies.length = 0;
    super.dispose();
  }
}
