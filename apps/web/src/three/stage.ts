import * as THREE from 'three';
import { cut, type Piece, type V3 } from '@eleve/atelier';
import { cutGeometry, gemMaterial, planesOf, type GemKind } from './gem';
import { panorama, type Room } from './light';

export type MetalKind = 'platinum' | 'yellow' | 'rose' | 'white';
const METAL: Record<MetalKind, [number, number, number]> = { yellow: [0.96, 0.7, 0.33], rose: [0.93, 0.6, 0.455], white: [0.8, 0.785, 0.76], platinum: [0.7, 0.69, 0.675] };
export interface Look { metal: MetalKind; gems: (role: string, index: number) => GemKind }
export interface Framing { centre: V3; radius: number; yaw?: number; pitch?: number }
/** False where the browser can't run the stage at all. Photographs are shown instead. */
export const canStage = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };

/** A turntable for one piece: drag, pinch or press the arrow keys. It draws only while something moves. */
export class Stage {
  readonly renderer: THREE.WebGLRenderer; readonly scene = new THREE.Scene(); readonly camera = new THREE.PerspectiveCamera(24, 1, 1, 4000);
  private group = new THREE.Group(); private pmrem: THREE.PMREMGenerator; private env = new Map<Room, THREE.Texture>(); private room: Room = 'evening';
  private yaw = -0.5; private pitch = 0.42; private zoom = 1; private to = { yaw: -0.5, pitch: 0.42, zoom: 1 }; private centre = new THREE.Vector3(); private radius = 14;
  private sway = 0; private first = { yaw: -0.5, pitch: 0.42 }; private raf = 0; private last = 0; private awake = 0; private seen = true; private ratio: number; private slow = 0; private frames = 0; private idle: boolean; private watch: ResizeObserver; private near: IntersectionObserver; private off = new AbortController();
  private held = new Map<number, [number, number]>(); private spread = 0;
  constructor(private canvas: HTMLCanvasElement, o: { still?: boolean; room?: Room } = {}) {
    this.idle = !o.still; this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.1; this.ratio = Math.min(2, Math.max(1.6, devicePixelRatio)); this.pmrem = new THREE.PMREMGenerator(this.renderer); this.scene.add(this.group); this.light(o.room ?? 'evening');
    this.watch = new ResizeObserver(() => this.resize()); this.watch.observe(canvas); this.near = new IntersectionObserver((e) => { this.seen = e.at(-1)!.isIntersecting; if (this.seen) this.wake(); }); this.near.observe(canvas); this.controls(); this.resize();
  }
  light(room: Room) {
    this.room = room; let t = this.env.get(room); if (!t) { t = this.pmrem.fromEquirectangular(panorama(room)).texture; this.env.set(room, t); } this.scene.environment = t;
    this.group.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined; if (m?.uniforms?.room) m.uniforms.room.value = panorama(room); }); this.wake();
  }
  show(piece: Piece, look: Look, f: Framing, pair = false) {
    this.clear(); const make = (satin: boolean) => new THREE.MeshPhysicalMaterial({ color: new THREE.Color().setRGB(...METAL[look.metal], THREE.LinearSRGBColorSpace), metalness: 1, roughness: satin ? 0.36 : 0.13, envMapIntensity: 1.15 });
    const b = piece.bounds(), wide = b.hi[0] - b.lo[0], gap = Math.max(wide * 0.62, 4), offsets = pair ? [-gap, gap] : [0];
    for (const x of offsets) {
      const one = new THREE.Group(); one.position.x = x; if (pair) one.rotation.y = x < 0 ? 0.12 : -0.2;
      for (const [part, satin] of [[piece.metal, false], [piece.satin, true]] as const) if (part.p.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(part.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(part.n, 3)); g.setIndex(part.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(part.i, 1) : new THREE.Uint16BufferAttribute(part.i, 1)); one.add(new THREE.Mesh(g, make(satin))); }
      const sets = new Map<string, { cut: Piece['stones'][number]['cut']; kind: GemKind; m: number[][] }>();
      // Small brilliants are traced with fewer facets: at their size nobody can count them, and there may be hundreds.
      piece.stones.forEach((s, k) => { const kind = look.gems(s.role, k), id = s.cut === 'round' && s.width < 3.4 ? 'single' : s.cut, key = `${id}|${kind}|${s.role === 'melee'}`, had = sets.get(key) ?? { cut: id, kind, m: [] }; had.m.push(s.m); sets.set(key, had); });
      for (const [key, s] of sets) { const mesh = new THREE.InstancedMesh(cutGeometry(s.cut), gemMaterial(s.kind, planesOf(cut(s.cut).facets), this.room, key.endsWith('true') ? 4 : 7), s.m.length); s.m.forEach((m, k) => mesh.setMatrixAt(k, new THREE.Matrix4().fromArray(m))); mesh.frustumCulled = false; one.add(mesh); if ((mesh.material as THREE.ShaderMaterial).isShaderMaterial) this.gems.push(mesh.material as THREE.ShaderMaterial); }
      this.group.add(one);
    }
    this.centre.set(...f.centre); this.radius = pair ? Math.max(f.radius, gap + wide * 0.62) : f.radius; if (f.yaw !== undefined) this.first.yaw = this.to.yaw = f.yaw; if (f.pitch !== undefined) this.first.pitch = this.to.pitch = f.pitch; this.wake();
  }
  turn(dx: number, dy = 0) { this.idle = false; this.to.yaw += dx; this.to.pitch = Math.min(1.5, Math.max(-0.6, this.to.pitch + dy)); this.wake(); }
  closer(k: number) { this.idle = false; this.to.zoom = Math.min(4.2, Math.max(0.8, this.to.zoom * k)); this.wake(); }
  look(yaw: number, pitch: number, zoom = 1) { this.idle = false; this.to = { yaw, pitch, zoom }; this.wake(); }
  /** Cuts words inside a band: a strip bent to its inner face, read from above through the ring. */
  engrave(words: string, r: number) {
    if (this.words) { this.words.geometry.dispose(); this.words.material.map?.dispose(); this.words.material.dispose(); this.words.removeFromParent(); this.words = null; } this.wake(); if (!words) return;
    const c = document.createElement('canvas'), g = c.getContext('2d')!, font = `italic 500 84px ${getComputedStyle(document.documentElement).getPropertyValue('--cormorant-i') || 'serif'}, serif`; g.font = font; const w = Math.ceil(g.measureText(words).width) + 40; c.width = w; c.height = 128; g.font = font; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(words, w / 2, 62);
    const h = Math.min(2.1, (Math.PI * 1.25 * r) / (w / 128)), arc = (h * w) / 128 / r, geo = new THREE.PlaneGeometry(1, 1, 64, 1), p = geo.attributes.position!, n = geo.attributes.normal!, map = new THREE.CanvasTexture(c); map.anisotropy = 8;
    for (let i = 0; i < p.count; i++) { const a = -Math.PI / 2 + p.getX(i) * arc, q = r - 0.03; p.setXYZ(i, q * Math.cos(a), q * Math.sin(a), -p.getY(i) * h); n.setXYZ(i, -Math.cos(a), -Math.sin(a), 0); }
    this.words = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x17120e, map, transparent: true, roughness: 0.6, metalness: 0.3, envMapIntensity: 0.5, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide, depthWrite: false })); this.scene.add(this.words);
  }
  private words: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial> | null = null;
  home() { this.to = { ...this.first, zoom: 1 }; this.wake(); }
  /** The current view as a small picture, for comparing designs side by side. */
  picture(size = 360) { this.draw(); const c = document.createElement('canvas'), w = this.canvas.width, h = this.canvas.height, s = Math.min(w, h); c.width = c.height = size; c.getContext('2d')!.drawImage(this.canvas, (w - s) / 2, (h - s) / 2, s, s, 0, 0, size, size); return c.toDataURL('image/webp', 0.85); }
  private controls() {
    const s = { signal: this.off.signal }, c = this.canvas, gap = () => { const [a, b] = [...this.held.values()]; return Math.hypot(a![0] - b![0], a![1] - b![1]); };
    c.addEventListener('pointerdown', (e) => { c.setPointerCapture(e.pointerId); this.held.set(e.pointerId, [e.clientX, e.clientY]); if (this.held.size === 2) this.spread = gap(); }, s);
    c.addEventListener('pointermove', (e) => { const p = this.held.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; this.held.set(e.pointerId, [e.clientX, e.clientY]); if (this.held.size === 2) { const g = gap(); this.closer(g / (this.spread || g)); this.spread = g; } else this.turn(dx * -0.0085, e.pointerType === 'touch' ? 0 : dy * 0.007); }, s);
    for (const k of ['pointerup', 'pointercancel'] as const) c.addEventListener(k, (e) => this.held.delete(e.pointerId), s);
    c.addEventListener('wheel', (e) => { if (!e.ctrlKey) return; e.preventDefault(); this.closer(Math.exp(-e.deltaY * 0.01)); }, { ...s, passive: false });
    c.addEventListener('keydown', (e) => { const k = { ArrowLeft: [0.2, 0], ArrowRight: [-0.2, 0], ArrowUp: [0, 0.14], ArrowDown: [0, -0.14] }[e.key]; if (k) { e.preventDefault(); this.turn(k[0]!, k[1]); } else if (e.key === '+' || e.key === '=') this.closer(1.25); else if (e.key === '-') this.closer(0.8); }, s);
  }
  private resize() { const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return; this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.wake(); }
  private wake() { this.awake = performance.now() + 900; if (!this.raf && this.seen) { this.last = performance.now(); this.raf = requestAnimationFrame(this.tick); } }
  private tick = (now: number) => {
    this.raf = 0; const dt = Math.min(0.05, (now - this.last) / 1000), gap = now - this.last; this.last = now; if (this.idle && !this.held.size) { this.sway += dt; this.to.yaw = this.first.yaw + Math.sin(this.sway * 0.42) * 0.75; }
    const k = 1 - Math.exp(-dt * 7); this.yaw += (this.to.yaw - this.yaw) * k; this.pitch += (this.to.pitch - this.pitch) * k; this.zoom += (this.to.zoom - this.zoom) * k; this.draw();
    // Slow machines get fewer pixels, not fewer frames.
    this.frames++; const least = gap > 250 ? 0.4 : 0.75; this.slow = this.frames < 3 ? 0 : gap > 250 ? 99 : gap > 34 && this.frames > 8 ? this.slow + 1 : Math.max(0, this.slow - 0.5);
    if (this.slow > 10 && this.ratio > least) { this.ratio = Math.max(least, this.ratio * (gap > 250 ? 0.45 : 0.75)); this.slow = 0; this.frames = 0; this.resize(); }
    if (!this.raf && this.seen && (this.idle || now < this.awake || this.held.size)) this.raf = requestAnimationFrame(this.tick);
  };
  private draw() {
    const fit = this.radius / Math.sin((this.camera.fov * Math.PI) / 360) / Math.min(1, this.camera.aspect) / this.zoom, c = Math.cos(this.pitch); this.camera.position.set(this.centre.x + Math.sin(this.yaw) * c * fit, this.centre.y + Math.sin(this.pitch) * fit, this.centre.z + Math.cos(this.yaw) * c * fit); this.camera.near = Math.max(0.5, fit - this.radius * 8); this.camera.far = fit + this.radius * 12; this.camera.updateProjectionMatrix(); this.camera.lookAt(this.centre); // The lamps stay with the viewer while the piece turns, as on a jeweler's turntable.
    this.scene.environmentRotation.y = this.yaw; for (const g of this.gems) g.uniforms.spin!.value = -this.yaw;
    this.renderer.render(this.scene, this.camera);
  }
  private gems: THREE.ShaderMaterial[] = [];
  private clear() { this.group.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; if (!(m as unknown as THREE.InstancedMesh).isInstancedMesh) m.geometry.dispose(); else (m as unknown as THREE.InstancedMesh).dispose(); (m.material as THREE.Material).dispose(); }); this.group.clear(); this.gems = []; }
  dispose() { cancelAnimationFrame(this.raf); this.engrave('', 1); this.seen = false; this.off.abort(); this.watch.disconnect(); this.near.disconnect(); this.clear(); this.env.forEach((t) => t.dispose()); this.pmrem.dispose(); this.renderer.dispose(); }
}
/** Where to point the camera. Pendants are framed on the jewel, not on forty centimetres of chain. */
export function framing(id: string, piece: Piece): Framing {
  const b = piece.bounds(), c = [0, 1, 2].map((k) => (b.lo[k]! + b.hi[k]!) / 2) as V3, size = [0, 1, 2].map((k) => b.hi[k]! - b.lo[k]!) as V3;
  if (id.endsWith('pendant')) return { centre: [0, b.lo[1] + 13, 0], radius: 17, yaw: 0.35, pitch: 0.12 };
  if (id === 'cascade-collar' || id === 'lumiere-riviere') return { centre: [0, b.lo[1] + 46, 0], radius: 62, yaw: 0.2, pitch: 0.1 };
  if (size[2] > 14 && size[0] < 14) return { centre: [0, c[1], 0], radius: size[1] * 0.62 + 5, yaw: 0.4, pitch: 0.12 };
  return { centre: c, radius: Math.hypot(...size) * 0.46, yaw: -0.5, pitch: id.endsWith('ring') || id.endsWith('solitaire') || id.endsWith('band') || id.endsWith('signet') ? 0.5 : 0.35 };
}
