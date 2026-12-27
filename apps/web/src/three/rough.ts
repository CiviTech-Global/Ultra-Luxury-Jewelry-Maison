import * as THREE from 'three';
import { cut, polish, type Facet, type V3 } from '@eleve/atelier';
import { facetGeometry, gemMaterial, planesOf } from './gem';

// One diamond, from crystal to brilliant. Each facet is a plane that travels in from outside the rough until it reaches its place,
// and the stone is whatever is left inside, worked out again for every frame.
const finished = cut('round').facets, s3 = 1 / Math.sqrt(3), ROUGH = 0.8;
const crystal: Facet[] = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z): Facet => ({ n: [x * s3, y * s3, z * s3], d: ROUGH * s3, kind: 'girdle' }))));
/** When each family of facets is ground, on a scale of 0 to 1. */
const WHEN: Record<Facet['kind'], [number, number]> = { table: [0.08, 0.22], girdle: [0.24, 0.42], pavilion: [0.44, 0.58], main: [0.52, 0.66], star: [0.68, 0.78], half: [0.72, 0.84], lower: [0.74, 0.86], step: [0, 1] };
const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const reach = (n: V3) => ROUGH * Math.max(...n.map(Math.abs));      // how far the crystal extends that way
export function facetsAt(t: number): Facet[] {
  return [...crystal, ...finished.map((f, i) => { const [a, b] = WHEN[f.kind], late = ((i * 7) % 16) / 16, k = ease((t - a - late * (b - a) * 0.45) / ((b - a) * 0.55)), from = reach(f.n) + 0.004; return { ...f, d: from + (f.d - from) * k }; })];
}
export class Rough {
  private renderer: THREE.WebGLRenderer; private scene = new THREE.Scene(); private camera = new THREE.PerspectiveCamera(20, 1, 0.1, 50); private mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; private at = -1; private aim = 0; private now = 0; private raf = 0; private last = 0; private seen = false; private watch: ResizeObserver; private near: IntersectionObserver; private ratio = Math.min(devicePixelRatio, 1.75); private slow = 0; private frames = 0;
  constructor(private canvas: HTMLCanvasElement, private still: boolean) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.05;
    const f = facetsAt(0); this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), gemMaterial('diamond', planesOf(f), 'evening', 7) as THREE.ShaderMaterial); this.mesh.frustumCulled = false; this.scene.add(this.mesh);
    this.watch = new ResizeObserver(() => this.resize()); this.watch.observe(canvas); this.near = new IntersectionObserver((e) => { this.seen = e.at(-1)!.isIntersecting; if (this.seen && !this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(this.tick); } }, { rootMargin: '10%' }); this.near.observe(canvas); this.resize();
  }
  /** Moves the work on to `t`, from 0 (crystal) to 1 (brilliant). */
  set(t: number) { this.aim = t; }
  private resize() { const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return; this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  private shape(t: number) {
    if (Math.abs(t - this.at) < 0.0004) return; this.at = t; const f = facetsAt(t); this.mesh.geometry.dispose(); this.mesh.geometry = facetGeometry(polish(f), f); (this.mesh.material.uniforms.planes!.value as THREE.Vector4[]).forEach((v, i) => v.set(...f[i]!.n, f[i]!.d));
    this.mesh.material.uniforms.frost!.value = (1 - ease((t - 0.12) / 0.5)) ** 1.5;      // a crystal's skin is matt; polishing takes that off
  }
  private tick = (now: number) => {
    this.raf = 0; const gap = now - this.last, dt = Math.min(0.05, gap / 1000); this.last = now; this.now += (this.aim - this.now) * (this.still ? 1 : 1 - Math.exp(-dt * 6)); this.shape(this.now);
    // It turns while it is being cut, then settles to face the viewer, which is how a finished stone is judged.
    const face = ease((this.now - 0.86) / 0.13), time = this.still ? 0 : now / 1000; this.mesh.rotation.set(0.32 + face * (1.25 + 0.06 * Math.sin(time * 0.6)), (1 - face) * (0.5 + time * 0.16) % (Math.PI * 2) + face * 0.06 * Math.sin(time * 0.43), 0.12 * (1 - face), 'XYZ');
    const d = 5.4 / Math.min(1, this.camera.aspect * 1.05); this.camera.position.set(0, 0, d); this.camera.lookAt(0, 0, 0); this.mesh.material.uniforms.spin!.value = this.still ? 0 : time * 0.05; this.renderer.render(this.scene, this.camera);
    this.frames++; const least = gap > 250 ? 0.4 : 0.7; this.slow = this.frames < 3 ? 0 : gap > 250 ? 99 : gap > 34 && this.frames > 8 ? this.slow + 1 : Math.max(0, this.slow - 0.5);
    if (this.slow > 10 && this.ratio > least) { this.ratio = Math.max(least, this.ratio * (gap > 250 ? 0.45 : 0.75)); this.slow = 0; this.frames = 0; this.resize(); }
    if (this.seen) this.raf = requestAnimationFrame(this.tick);
  };
  dispose() { this.seen = false; cancelAnimationFrame(this.raf); this.watch.disconnect(); this.near.disconnect(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.renderer.dispose(); }
}
