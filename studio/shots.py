# Every picture on the site.  blender -b --factory-startup -P studio/shots.py -- [--draft] [--part i/n] [name or prefix ...]
import os, sys, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
INK = (.0022, .0022, .0028); IVORY = (.80, .765, .71); SHOTS = {}

# --- rigs ---------------------------------------------------------------------------------------------------------------
def noir(k=1.0, seed=4, warm=False):
    """Dark field: narrow boxes that draw the edges, one overhead card for the tables, and bare bulbs for fire."""
    world((.004, .004, .005)); a, b = (4300, 5200) if warm else (5600, 6500)
    softbox((-55, 30, 130), (70, 34), 8 * k, k=a); softbox((62, 45, 115), (16, 90), 13 * k, k=b); softbox((0, -125, 62), (150, 16), 5 * k, k=a); softbox((-125, -30, 72), (14, 90), 10 * k, k=a); softbox((112, -62, 46), (14, 70), 8 * k, k=b); softbox((0, 120, 60), (120, 12), 7 * k, k=b)
    r = np.random.default_rng(seed)
    for _ in range(16): a = r.uniform(0, 6.283); e = r.uniform(.35, 1.2); spark((150 * math.cos(a) * math.cos(e), 150 * math.sin(a) * math.cos(e), 150 * math.sin(e)), 2.2, 700 * k)
def lens_cards(bright):
    """Two white cards either side of the lens. A step cut sends the eye back the way it came, so this is what fills it."""
    c = bpy.context.scene.camera; m = c.matrix_world; p = m.translation; f = -m.col[2].to_3d(); r, u = m.col[0].to_3d(), m.col[1].to_3d(); t = p + f * p.length; D = 170
    for sx, sy, w, h in ((-.30, .10, 34, 60), (.26, .22, 26, 44), (0, -.30, 60, 14)): q = t + (-f + r * sx + u * sy).normalized() * D; softbox(tuple(q), (w, h), bright, look=tuple(t))
def ivoire(k=1.0):
    """Daylight studio: a broad soft key from the left, a crisp strip on the right, a card in front to fill the stones."""
    world((.42, .41, .40)); softbox((-140, -40, 180), (120, 90), 4.6 * k); softbox((150, 20, 90), (24, 150), 9 * k); softbox((0, -70, 240), (50, 40), 9 * k); softbox((-70, -180, 45), (12, 100), 7 * k); softbox((70, 160, 160), (60, 20), 8 * k)
def soleil(az=-58, el=34, k=1.0):
    """Late sun through a tall window: hard edges, long shadows, warm stone."""
    world((.085, .10, .125)); l = bpy.data.lights.new('sun', 'SUN'); l.energy = 7.5 * k; l.angle = math.radians(1.1); l.color = kelvin(5000); o = link(bpy.data.objects.new('sun', l)); o.rotation_euler = Euler((math.radians(90 - el), 0, math.radians(az))); softbox((120, -90, 130), (50, 90), 2.2 * k); softbox((0, 60, 200), (90, 40), 2.6 * k, k=6200)

# --- poses: how a kind of jewel likes to sit -------------------------------------------------------------------------------
LEAN = dict(rot=(36, -24, 0), order='YXZ'); LIE = dict(rot=(62, 0, 14)); FLAT = (-90, 0, 0)
def pair(name, metal_kind, gems, gap, tilt=9, drop=9.5, lift=0):
    return place(name, metal_kind, gems, rot=(-90, 0, tilt), pos=(-gap, 1.5, lift), sink=drop, order='ZXY') + place(name, metal_kind, gems, rot=(-90, 0, -tilt * .6), pos=(gap, -2.5, lift), sink=drop, order='ZXY')
def flat(name, m, g, **k): return place(name, m, g, rot=FLAT, **k)
def bangle(name, m, g, **k): return place(name, m, g, rot=(-90, 0, 24 if name != 'accent-cuff' else 196), order='ZXY', **k)
def hoops(name, m, g, **k): return place(name, m, g, rot=(0, 58, 0), pos=(-9, 4, 0)) + place(name, m, g, rot=(0, 24, 0), pos=(9, -5, 0))
def links_(name, m, g, **k): return place(name, m, g, rot=(-72, 20, 0), pos=(-10, 0, 0), sink=.3) + place(name, m, g, rot=(-58, -38, 0), pos=(13, 6, 0), sink=.3)
def front(objs, r):
    """The lower front of a necklace, where the eye goes."""
    p = points(objs); y = p[:, 1].min(); return p[p[:, 1] < y + r]

RINGS = {'elan-solitaire': 'PYR', 'accent-ring': 'PYR', 'aube-ring': 'PYR', 'couronne-ring': 'YP', 'trinite-ring': 'PY', 'serment-band': 'YPR', 'ronde-band': 'PYR', 'cadence-band': 'PY', 'trois-jardins-ring': 'Y', 'verger-ring': 'YP', 'nuit-ring': 'P', 'sceau-signet': 'YP', 'meridien-band': 'PY'}
OTHER = {'lumiere-riviere': 'P', 'lumiere-line': 'PY', 'point-studs': 'PYR', 'orbe-hoops': 'RYP', 'larme-earrings': 'P', 'goutte-pendant': 'PY', 'accent-pendant': 'YPR', 'accent-earrings': 'YP', 'accent-cuff': 'YP', 'grenade-pendant': 'YP', 'verger-earrings': 'YP', 'cascade-collar': 'P', 'floraison-earrings': 'YP', 'aurore-bangle': 'PR', 'carre-cufflinks': 'PY'}
METALS = {'P': 'platinum', 'Y': 'yellow', 'R': 'rose'}
GEMS = {'couronne-ring': {'centre': 'sapphire'}, 'trois-jardins-ring': {'centre': 'emerald', '11': 'ruby', '22': 'sapphire'}, 'verger-ring': {'centre': 'emerald'}, 'nuit-ring': {'centre': 'sapphire'}, 'grenade-pendant': {'centre': 'ruby'}, 'verger-earrings': {'centre': 'emerald'}, 'sceau-signet': {'centre': 'onyx'}, 'carre-cufflinks': {'centre': 'sapphire'}}
PENDANT = {'goutte-pendant': 26, 'accent-pendant': 31, 'grenade-pendant': 21}
def stage(name, m, dark=False):
    g = GEMS.get(name)
    if name in RINGS: return place(name, m, g, **(LIE if dark else LEAN))
    if name in ('point-studs',): return pair(name, m, g, 4.7, 0, 11.4)
    if name == 'orbe-hoops': return hoops(name, m, g)
    if name == 'carre-cufflinks': return links_(name, m, g)
    if name.endswith('earrings'): return pair(name, m, g, {'floraison-earrings': 21, 'larme-earrings': 11}.get(name, 9), {'floraison-earrings': 0}.get(name, 10), 9.2)
    if name in ('lumiere-line', 'aurore-bangle', 'accent-cuff'): return bangle(name, m, g)
    return flat(name, m, g, sink=.4)
def view(name, objs, dark=False, w=None):
    if name in RINGS: return fit(points(objs), 4 if dark else 0, 42 if dark else 22, fill=.70 if dark else .64, up=-.03)
    if name in PENDANT: return fit(front(objs, PENDANT[name]), 0 if not dark else -14, 78 if not dark else 52, fill=.52 if dark else .60, up=-.12)
    if name in ('lumiere-riviere', 'cascade-collar'): return fit(front(objs, 86) if dark else points(objs), -16 if dark else 0, 46 if dark else 80, fill=.90 if dark else .80)
    if name in ('lumiere-line', 'aurore-bangle', 'accent-cuff'): return fit(points(objs), 0, 34 if dark else 30, fill=.70)
    if name == 'orbe-hoops': return fit(points(objs), 0, 24, fill=.62)
    if name == 'carre-cufflinks': return fit(points(objs), 0, 38, fill=.62)
    return fit(points(objs), -10 if dark else 0, 62 if dark else 82, fill=.70)

SILK = {'trois-jardins-ring': (.004, .034, .037), 'verger-ring': (.002, .013, .009), 'verger-earrings': (.002, .013, .009), 'couronne-ring': (.002, .004, .015), 'nuit-ring': (.002, .004, .015), 'grenade-pendant': (.022, .0012, .0035), 'aube-ring': (.022, .0012, .0035), 'lumiere-line': (.002, .004, .015)}
SUN = ('serment-band', 'accent-cuff', 'orbe-hoops', 'sceau-signet', 'meridien-band', 'carre-cufflinks'); STEP = ('accent-pendant', 'accent-earrings', 'cadence-band')
def hero(name, m):
    def go():
        clear()
        if name in SUN:
            stone_block((120, 90, 60), (8, 10, -60), (.60, .52, .42), rot=8); stone_block((46, 40, 34), (48, 58, 0), (.60, .52, .42), rot=-14); sweep_ground((.42, .355, .28)); bpy.data.objects['sweep'].location[2] = -60; o = stage(name, m); soleil(); view(name, o); return dict(warm=.02, exposure=.1)
        s = SEED.get(name, 5); big = name in ('lumiere-riviere', 'cascade-collar') or name in PENDANT; o = stage(name, m, True); c = front(o, PENDANT[name]).mean(0) if name in PENDANT else (0, 0); silk(SILK.get(name, INK), size=150 if big else 82, height=(9 if name in PENDANT else 17) if big else 12, center=(c[0], c[1]), seed=s, calm=17 if name in RINGS else 34 if name.endswith('earrings') or name in ('point-studs', 'lumiere-line', 'aurore-bangle') else 58, sheen=.10 if name in SILK else .0, rough=.27); noir(.40 if name in PENDANT and name not in SILK else .62 if name not in SILK else .75); view(name, o, True); lens_cards(9 if name in STEP else 4); return dict(black=.030 if name in PENDANT else .016, exposure=.22)
    return go
SEED = {}
def packshot(name, m):
    def go(): clear(); sweep_ground(IVORY, back=700 if name in ('lumiere-riviere', 'cascade-collar') or name.endswith('pendant') else 300); o = stage(name, m); ivoire(); view(name, o); return dict(exposure=.17)
    return go
def macro(name, m):
    """The setting, close enough to count the claws."""
    def go():
        clear(); g = GEMS.get(name); slab((.004, .004, .005), .12)
        if name in RINGS: o = place(name, m, g, rot=(50, -26, 0), order='YXZ')
        elif name == 'orbe-hoops': o = place(name, m, g, rot=(0, 40, 0))
        elif name == 'carre-cufflinks': o = place(name, m, g, rot=(-66, 24, 0))
        elif name == 'accent-cuff': o = bangle(name, m, g)
        elif name in ('lumiere-line', 'aurore-bangle'): o = place(name, m, g, rot=(-90, 0, 0))
        else: o = place(name, m, g, rot=(-90, 0, 0), sink=9.2 if name.endswith('earrings') or name == 'point-studs' else .3)
        noir(.80, seed=8); p = points(o)
        if name in RINGS: q = p[p[:, 2] > p[:, 2].max() - 6.4]; fit(q, 8, 34, lens=135, fill=.92, fstop=30)
        elif name in ('lumiere-line', 'aurore-bangle', 'accent-cuff'): q = p[p[:, 1] < p[:, 1].min() + 5]; q = q[np.abs(q[:, 0]) < 13]; fit(q, 10, 24, lens=135, fill=.98, fstop=30)
        elif name in ('lumiere-riviere', 'cascade-collar') or name in PENDANT: q = front(o, 26 if name == 'cascade-collar' else 17); q = q[np.abs(q[:, 0]) < 14]; fit(q, 16, 48, lens=135, fill=1.0 if name not in PENDANT else .8, fstop=30)
        elif name == 'orbe-hoops': q = p[p[:, 2] > p[:, 2].max() - 11]; fit(q, 10, 20, lens=135, fill=.9, fstop=30)
        else: q = p[p[:, 1] < p[:, 1].min() + 17]; fit(q, 14, 52, lens=135, fill=.78, fstop=30)
        lens_cards(5); return dict(black=.012)
    return go
def products():
    for table in (RINGS, OTHER):
        for n, ms in table.items():
            SHOTS[f'{n}-noir'] = (1200, 1500, 3, hero(n, METALS[ms[0]])); SHOTS[f'{n}-macro'] = (1200, 1500, 5, macro(n, METALS[ms[0]]))
            for k in ms: SHOTS[f'{n}-{METALS[k]}'] = (1200, 1500, 3, packshot(n, METALS[k]))
products()

# --- loose stones -----------------------------------------------------------------------------------------------------------
def loose(cut, kind, seed=2, bright=1.0):
    def go(): clear(); o = place(f'loose-{cut}', gems={'centre': kind}, ground=False, rot=(8, 0, 0)); [setattr(x, 'matrix_world', x.matrix_world) for x in o]; cam = (0, -.09, 1); tent(cam, bright, seed); fit(points(o), 0, 84, lens=200, fill=.74, fstop=None); return dict(bloom=.02)
    return go
for c in ('round', 'oval', 'cushion', 'pear', 'marquise', 'emerald', 'asscher'): SHOTS[f'stone-{c}'] = (1000, 1000, 7, loose(c, 'diamond'))
for kind, c, s in (('emerald', 'emerald', 2), ('sapphire', 'cushion', 2), ('ruby', 'oval', 2), ('amethyst', 'pear', 2), ('champagne', 'round', 2)): SHOTS[f'gem-{kind}'] = (1000, 1000, 7, loose(c, kind, s, 1.9 if kind != 'champagne' else 1.0))

# --- editorial --------------------------------------------------------------------------------------------------------------
def spill():
    clear(); silk(INK, size=120, height=12, seed=11, calm=46, sheen=0, rough=.27); r = np.random.default_rng(12); k = 0
    for c, kind, x, y, s, yaw in (('emerald', 'emerald', -21, 3, 1.05, 24), ('round', 'diamond', 1, 9, 1.0, 0), ('oval', 'ruby', 19, -3, .95, -34), ('cushion', 'sapphire', -4, -11, 1.0, 12), ('pear', 'diamond', 33, 12, .8, 60), ('marquise', 'diamond', -36, -9, .62, -40), ('round', 'champagne', 14, -18, .62, 0), ('asscher', 'diamond', -17, -20, .6, 33), ('round', 'diamond', 40, -14, .5, 0), ('round', 'diamond', -31, 18, .55, 0)):
        o = place(f'loose-{c}', gems={'centre': kind}, rot=(r.uniform(-34, 34), yaw, r.uniform(-20, 20)), order='YXZ', ground=False)[0]; o.matrix_world = Matrix.Scale(s, 4) @ o.matrix_world; z = points([o])[:, 2].min(); o.matrix_world = Matrix.Translation((x, y, -z - .3)) @ o.matrix_world
    noir(.7, seed=5); camera((0, -150, 128), (1, -1, 2), lens=100, fstop=26, focus=(0, -4, 3)); return {}
SHOTS['e-stones'] = (2000, 1250, 5, spill)
def bench():
    """A loose stone, a plain band and the solitaire, side by side."""
    clear(); slab((.012, .011, .010), .34); place('elan-solitaire', 'yellow', rot=(36, -20, 0), order='YXZ', pos=(24, 6, 0)); o = place('loose-round', rot=(22, 10, 0), ground=False)[0]; o.matrix_world = Matrix.Scale(8.1 / max(np.ptp(points([o]), axis=0)), 4) @ o.matrix_world; o.matrix_world = Matrix.Translation((-26, -2, -points([o])[:, 2].min())) @ o.matrix_world; place('serment-band', 'yellow', rot=(-90, 0, 0), pos=(-2, 8, 0)); noir(.8, warm=True); camera((-2, -150, 80), (0, 2, 9), lens=80, fstop=30, focus=(-14, 0, 6)); return {}
SHOTS['e-bench'] = (2000, 1250, 5, bench)
def trio():
    clear(); stone_block((74, 60, 26), (0, 6, 0), (.66, .58, .48), rot=6); stone_block((34, 34, 52), (-30, 44, 0), (.66, .58, .48), rot=-9); sweep_ground((.46, .39, .31), back=260)
    place('serment-band', 'yellow', rot=(0, 62, 0), pos=(-15, -6, 26)); place('serment-band', 'platinum', rot=(-90, 0, 0), pos=(4, -14, 26)); place('serment-band', 'rose', rot=(-90, 0, 0), pos=(22, 8, 26)); place('elan-solitaire', 'yellow', rot=(24, -30, 0), order='YXZ', pos=(-30, 40, 52)); soleil(-52, 30); camera((26, -170, 74), (-4, 6, 46), lens=68, fstop=34, focus=(0, -6, 34)); return dict(warm=.02)
SHOTS['e-metals'] = (1500, 1875, 3, trio)
def vow():
    clear(); silk((.62, .57, .50), size=86, height=10, seed=9, calm=24, rough=.42, sheen=.3); place('elan-solitaire', 'platinum', rot=(64, 0, 16), pos=(-7, 0, 0)); place('serment-band', 'platinum', rot=(-84, 0, 10), pos=(15, -6, 0), sink=.3); world((.12, .12, .125)); softbox((-120, 60, 120), (60, 80), 8); softbox((120, 40, 70), (20, 120), 7); softbox((0, -120, 120), (120, 16), 5); softbox((0, 20, 220), (40, 40), 7); camera((8, -110, 118), (3, -4, 5), lens=100, fstop=36, focus=(-7, -10, 9)); return dict(exposure=-.05)
SHOTS['e-vow'] = (1500, 1875, 5, vow)
def gift():
    """Lacquered case, open, ivory silk inside."""
    clear(); sweep_ground((.62, .57, .50), back=340); import bmesh
    def case(size, pos, rx=0, hole=True, col=(.012, .012, .014)):
        me = bpy.data.meshes.new('case'); b = bmesh.new(); bmesh.ops.create_cube(b, size=1); bmesh.ops.scale(b, vec=size, verts=b.verts); b.to_mesh(me); b.free(); o = link(bpy.data.objects.new('case', me)); o.location = pos; o.rotation_euler[0] = math.radians(rx); bv = o.modifiers.new('b', 'BEVEL'); bv.width = min(2.2, size[2] * .4); bv.segments = 5; m, t, out = nodes('lacquer'); p = node(t, 'ShaderNodeBsdfPrincipled', **{'Base Color': (*col, 1), 'Roughness': .16, 'Coat Weight': 1.0, 'Coat Roughness': .03}); t.links.new(p.outputs[0], out.inputs[0]); me.materials.append(m); return o
    case((64, 64, 24), (0, 0, 12)); case((64, 64, 5), (0, 33, 56), 82); case((58, 58, 1.2), (0, 0, 24.3), col=(.75, .70, .62)); case((56, 56, 1.2), (0, 29.6, 56), 82, col=(.75, .70, .62))
    for z, y in ((24.4, -32.4),): b = part_mesh('serment-band', 'metal')
    place('accent-ring', 'yellow', rot=(40, -16, 0), order='YXZ', pos=(0, 2, 24.8), sink=4.5); world((.34, .33, .32)); softbox((-140, -20, 160), (100, 80), 4.8); softbox((150, 0, 90), (20, 140), 8); softbox((0, -160, 90), (90, 14), 5); softbox((0, 0, 230), (40, 40), 7); camera((52, -190, 118), (0, 6, 34), lens=85, fstop=40, focus=(0, 0, 34)); return dict(exposure=.05)
SHOTS['e-gift'] = (1500, 1875, 3, gift)
def wall_of(name, m, seed, w, h, az, el, r, fill, side, up, calm=70, k=.62, color=INK):
    def go(): clear(); silk(color, size=150, height=20, seed=seed, calm=calm, sheen=.0, rough=.27); o = flat(name, m, GEMS.get(name), sink=.4); noir(k, seed=6); fit(front(o, r), az, el, lens=95, fill=fill, side=side, up=up, fstop=30); return dict(black=.010, exposure=.22)
    return (w, h, 5, go)
SHOTS['e-cascade'] = wall_of('cascade-collar', 'platinum', 21, 2400, 1350, -22, 44, 104, .78, .38, .20); SHOTS['e-riviere'] = wall_of('lumiere-riviere', 'platinum', 14, 2000, 1250, 30, 34, 90, 1.02, -.1, .05)

# The light that moves: one frame of the same ring for each position of a lamp carried round it.
N = 14
def orbit(k, w, h, side, up, fill):
    def go():
        clear(); slab((.0035, .0035, .0042), .13); o = place('accent-ring', 'platinum', rot=(42, -27, 0), order='YXZ'); world((.004, .004, .005)); t = k / (N - 1); a = math.radians(-78 + 156 * t)
        softbox((0, 120, 60), (150, 10), 3.2, k=6500); softbox((-130, 20, 50), (10, 90), 2.6, k=5600); softbox((130, 20, 50), (10, 90), 2.6, k=5600); x, y = 118 * math.sin(a), -20 - 74 * math.cos(a)
        softbox((x, y, 96), (44, 74), 21, look=(0, 0, 14), k=5200); softbox((0, 34, 150), (90, 46), 4.2 + 3 * math.cos(a * 2), look=(0, 0, 14), k=5600); softbox((x * .45, -96, 150), (34, 34), 13, look=(0, 0, 14), k=5400); softbox((-x * .55, 46, 124), (54, 16), 14, look=(0, 0, 14), k=6000)
        for j in range(7): b = a + (j - 3) * .19; spark((150 * math.sin(b), -34 - 96 * math.cos(b), 88 + 24 * math.sin(j * 2.1)), 2.4, 820)
        fit(points(o), 0, 21, lens=120, fill=fill, side=side, up=up, fstop=44); return dict(black=.022, exposure=.12)
    return go
for k in range(N): SHOTS[f'light-w{k:02d}'] = (1920, 1080, 3, orbit(k, 0, 0, .36, .05, .70)); SHOTS[f'light-t{k:02d}'] = (900, 1350, 3, orbit(k, 0, 0, 0, .22, .84))

# ---------------------------------------------------------------------------------------------------------------------------
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; draft = '--draft' in args; part = next((a.split('=')[1] for a in args if a.startswith('--part=')), '0/1'); want = [a for a in args if not a.startswith('--')]
i, n = map(int, part.split('/')); names = [s for s in SHOTS if not want or any(s == w or s.startswith(w) for w in want)][i::n]
out = os.path.join(HERE, 'out', 'draft' if draft else 'pictures'); os.makedirs(out, exist_ok=True)
for name in names:
    path = os.path.join(out, name + '.png')
    if not draft and '--again' not in args and os.path.exists(path): continue
    w, h, bands, go = SHOTS[name]; t = time.time(); q = .3 if draft else 1
    try: setup(round(w * q), round(h * q), 40 if draft else {3: 52, 5: 40, 7: 44}[bands]); look = go() or {}; save(grade(shoot(3 if draft else bands), **look), path); print(f'SHOT {name} {time.time() - t:.0f}s', flush=True)
    except Exception as e: import traceback; traceback.print_exc(); print('FAILED', name, e, flush=True)
