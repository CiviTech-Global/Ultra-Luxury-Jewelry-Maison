# Stage, materials, light and camera for every picture of the collection. Runs inside Blender 5.
# Units are millimetres. Geometry arrives from packages/atelier with Y up and is turned to Blender's Z up here.
import bpy, json, math, os, sys
import numpy as np
from mathutils import Matrix, Vector, Euler

HERE = os.path.dirname(os.path.abspath(__file__)); GEO = os.path.join(HERE, 'out', 'geometry')
Y2Z = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
CUTS = json.load(open(os.path.join(GEO, 'cuts.json')))
# Refractive index at the red, green and blue ends of the picture. The spread between them is the stone's fire.
INDEX = {'diamond': (2.408, 2.4215, 2.446), 'sapphire': (1.762, 1.768, 1.778), 'ruby': (1.762, 1.768, 1.778), 'emerald': (1.574, 1.580, 1.588), 'champagne': (2.408, 2.4215, 2.446), 'amethyst': (1.543, 1.548, 1.556), 'onyx': (1.54, 1.54, 1.54)}
# Light lost per millimetre inside the stone, for red, green and blue.
ABSORB = {'sapphire': (.30, .215, .058), 'ruby': (.030, .33, .215), 'emerald': (.33, .082, .165), 'champagne': (.012, .035, .075), 'amethyst': (.085, .23, .05)}
METAL = {'yellow': (.96, .70, .33), 'rose': (.93, .60, .455), 'white': (.80, .785, .76), 'platinum': (.70, .69, .675)}
DISPERSIVE = []

def nodes(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); out = t.nodes.new('ShaderNodeOutputMaterial'); return m, t, out
def node(t, kind, **kw):
    n = t.nodes.new(kind)
    for k, v in kw.items():
        if k in n.inputs: n.inputs[k].default_value = v
        else: setattr(n, k, v)
    return n

MATS = {}
def gem(kind):
    if kind in MATS: return MATS[kind]
    m, t, out = nodes('gem-' + kind)
    if kind == 'onyx':
        b = node(t, 'ShaderNodeBsdfPrincipled', **{'Base Color': (.004, .004, .005, 1), 'Roughness': .035, 'IOR': 1.54}); t.links.new(b.outputs[0], out.inputs[0]); MATS[kind] = m; return m
    g = node(t, 'ShaderNodeBsdfGlass', **{'Roughness': 0.0, 'IOR': INDEX[kind][1]}); DISPERSIVE.append((g, INDEX[kind]))
    # Shadow rays pass through most of the stone, standing in for the light a cut stone throws on what it touches.
    lp = node(t, 'ShaderNodeLightPath'); tr = node(t, 'ShaderNodeBsdfTransparent'); mx = node(t, 'ShaderNodeMixShader'); a = ABSORB.get(kind)
    tr.inputs[0].default_value = (*(math.exp(-c * 2.4) * .72 for c in a), 1) if a else (.72, .72, .72, 1)
    t.links.new(lp.outputs['Is Shadow Ray'], mx.inputs[0]); t.links.new(g.outputs[0], mx.inputs[1]); t.links.new(tr.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], out.inputs['Surface'])
    if a:
        k = max(a); v = node(t, 'ShaderNodeVolumeAbsorption', Density=k); v.inputs['Color'].default_value = (*(1 - c / k for c in a), 1); t.links.new(v.outputs[0], out.inputs['Volume'])
    MATS[kind] = m; return m
def metal(kind, satin=False):
    key = kind + ('-satin' if satin else '')
    if key in MATS: return MATS[key]
    m, t, out = nodes('metal-' + key); c = METAL[kind]
    b = node(t, 'ShaderNodeBsdfPrincipled', **{'Base Color': (*c, 1), 'Metallic': 1.0, 'Roughness': .30 if satin else .075}); b.inputs['Specular Tint'].default_value = (1, 1, 1, 1)
    co = node(t, 'ShaderNodeTexCoord'); mp = node(t, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.2, 1.2, 26) if satin else (.9, 5, 1.6); t.links.new(co.outputs['Object'], mp.inputs[0])
    # Hand-polished metal is never perfectly smooth: a slow unevenness, and wear too fine to see except in a highlight.
    n1 = node(t, 'ShaderNodeTexNoise', Scale=.55, Detail=2.0); n2 = node(t, 'ShaderNodeTexNoise', Scale=9.0 if satin else 14.0, Detail=5.0, Roughness=.7); t.links.new(co.outputs['Object'], n1.inputs['Vector']); t.links.new(mp.outputs[0], n2.inputs['Vector'])
    r = node(t, 'ShaderNodeMapRange'); r.inputs['To Min'].default_value = .24 if satin else .045; r.inputs['To Max'].default_value = .38 if satin else .125; t.links.new(n2.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], b.inputs['Roughness'])
    b1 = node(t, 'ShaderNodeBump', Strength=.05, Distance=.25); b2 = node(t, 'ShaderNodeBump', Strength=.16 if satin else .005, Distance=.05); t.links.new(n1.outputs[0], b1.inputs['Height']); t.links.new(n2.outputs[0], b2.inputs['Height']); t.links.new(b1.outputs[0], b2.inputs['Normal']); t.links.new(b2.outputs[0], b.inputs['Normal'])
    t.links.new(b.outputs[0], out.inputs[0]); MATS[key] = m; return m

MESHES = {}
def cut_mesh(cut):
    if cut not in MESHES:
        v, f = [], []
        for poly in CUTS[cut]: f.append(list(range(len(v), len(v) + len(poly)))); v += poly
        me = bpy.data.meshes.new('cut-' + cut); me.from_pydata(v, [], f); me.materials.append(None)
        import bmesh; b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free(); me.polygons.foreach_set('use_smooth', [False] * len(me.polygons)); MESHES[cut] = me
    return MESHES[cut]
def part_mesh(name, part):
    key = (name, part)
    if key not in MESHES:
        meta = json.load(open(f'{GEO}/{name}.json')); p = meta['parts'].get(part)
        if not p: MESHES[key] = None; return None
        raw = open(f'{GEO}/{name}.bin', 'rb').read(); n, k, o = p['vertices'], p['indices'], p['offset']
        v = np.frombuffer(raw, np.float32, n * 3, o); nn = np.frombuffer(raw, np.float32, n * 3, o + n * 12); i = np.frombuffer(raw, np.uint32, k, o + n * 24).astype(np.int32)
        me = bpy.data.meshes.new(f'{name}-{part}'); me.vertices.add(n); me.vertices.foreach_set('co', v); me.loops.add(k); me.loops.foreach_set('vertex_index', i); me.polygons.add(k // 3); me.polygons.foreach_set('loop_start', np.arange(0, k, 3, dtype=np.int32)); me.polygons.foreach_set('use_smooth', np.ones(k // 3, bool)); me.update(calc_edges=True); me.normals_split_custom_set_from_vertices(nn.reshape(-1, 3)); me.materials.append(None); MESHES[key] = me
    return MESHES[key]

def link(o): bpy.context.scene.collection.objects.link(o); return o
def place(name, metal_kind='platinum', gems=None, rot=(0, 0, 0), pos=(0, 0, 0), ground=True, sink=0.0, order='XYZ'):
    """Puts a piece on the stage. `rot` is in degrees in the drawing's own axes; the piece is then lowered until it touches z = pos.z."""
    gems = {'centre': 'diamond', 'side': 'diamond', 'melee': 'diamond', **(gems or {})}; meta = json.load(open(f'{GEO}/{name}.json')); objs = []
    base = Y2Z @ Euler([math.radians(a) for a in rot], order).to_matrix().to_4x4()
    for part in ('metal', 'satin'):
        me = part_mesh(name, part)
        if me: o = link(bpy.data.objects.new(f'{name}-{part}', me)); o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = metal(metal_kind, part == 'satin'); o.matrix_world = base; objs.append(o)
    for k, s in enumerate(meta['stones']):
        o = link(bpy.data.objects.new(f'{name}-stone{k}', cut_mesh(s['cut']))); o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = gem(gems.get(str(k), gems[s['role']])); a = s['m']; o.matrix_world = base @ Matrix([[a[r + c * 4] for c in range(4)] for r in range(4)]); objs.append(o)
    lo = 0
    if ground:
        lo = 1e9
        for o in objs:
            c = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', c); m = o.matrix_world; lo = min(lo, float((c.reshape(-1, 3) @ np.array([m[2][0], m[2][1], m[2][2]])).min() + m[2][3]))
    t = Matrix.Translation(Vector((pos[0], pos[1], pos[2] - lo - sink)))
    for o in objs: o.matrix_world = t @ o.matrix_world
    return objs

# --- grounds --------------------------------------------------------------------------------------------------------------
def folds(x, y, seed, size):
    """Height of a piece of silk that has been dropped and nudged into place, calm in the middle."""
    r = np.random.default_rng(seed); h = np.zeros_like(x); u, v = x / size, y / size
    wx = .35 * np.sin(2.1 * v + r.uniform(0, 6)) + .22 * np.sin(3.7 * u + r.uniform(0, 6)); wy = .35 * np.sin(1.9 * u + r.uniform(0, 6)) + .2 * np.sin(3.1 * v + r.uniform(0, 6))
    for k in range(7):
        a = r.uniform(-.5, .9) + (k % 2) * .5; f = r.uniform(1.6, 4.6); s = np.sin(f * ((u + wx) * math.cos(a) + (v + wy) * math.sin(a)) * 2 + r.uniform(0, 6)); h += (1 - np.abs(s)) ** 2.2 * r.uniform(.35, 1) / (1 + k * .25)
    return h
def silk(color, size=70, height=9, seed=3, calm=16, rough=.34, sheen=.25, center=(0, 0), weave=9.0, n=620):
    ext = size * 3.4; g = np.linspace(-ext, ext, n); x, y = np.meshgrid(g, g); h = folds(x, y, seed, size); d = np.hypot(x - center[0], y - center[1]); k = np.clip((d - calm) / (calm * 1.9), 0, 1); k = k * k * (3 - 2 * k); base = h.min()
    z = (h - base) * height * (.10 + .90 * k); z -= z[d < calm].max() if (d < calm).any() else 0
    for _ in range(4): z[1:-1, 1:-1] = (z[1:-1, 1:-1] * 2 + z[:-2, 1:-1] + z[2:, 1:-1] + z[1:-1, :-2] + z[1:-1, 2:]) / 6
    v = np.stack([x, y, z], -1).reshape(-1, 3); i = np.arange(n * n).reshape(n, n); f = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new('silk'); me.from_pydata(v.tolist(), [], f.tolist()); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o = link(bpy.data.objects.new('silk', me))
    m, t, out = nodes('silk'); b = node(t, 'ShaderNodeBsdfPrincipled', **{'Base Color': (*color, 1), 'Roughness': rough, 'Anisotropic': .55, 'Sheen Weight': sheen, 'Sheen Roughness': .4}); b.inputs['Specular IOR Level'].default_value = .34; b.inputs['Sheen Tint'].default_value = (*[min(1, c * 6 + .12) for c in color], 1)
    co = node(t, 'ShaderNodeTexCoord'); w1 = node(t, 'ShaderNodeTexWave', Scale=weave, Distortion=.6, bands_direction='X'); w2 = node(t, 'ShaderNodeTexWave', Scale=weave, Distortion=.6, bands_direction='Y'); ad = node(t, 'ShaderNodeMath', operation='ADD'); bp = node(t, 'ShaderNodeBump', Strength=.10, Distance=.05)
    for w in (w1, w2): t.links.new(co.outputs['Object'], w.inputs[0])
    t.links.new(w1.outputs['Fac'], ad.inputs[0]); t.links.new(w2.outputs['Fac'], ad.inputs[1]); t.links.new(ad.outputs[0], bp.inputs['Height']); t.links.new(bp.outputs[0], b.inputs['Normal']); t.links.new(b.outputs[0], out.inputs[0]); me.materials.append(m); return o
def sweep_ground(color, rough=.6, spec=.3, size=900, curve=140, back=260):
    """A seamless paper sweep: floor that rises into a wall behind the piece."""
    p = [(-size, 0), (back - curve, 0)] + [(back - curve + curve * math.sin(a), curve - curve * math.cos(a)) for a in np.linspace(0, math.pi / 2, 24)[1:]] + [(back, size)]
    v = [(x, y, z) for y, z in p for x in (-size, size)]; f = [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(len(p) - 1)]; me = bpy.data.meshes.new('sweep'); me.from_pydata(v, [], f); me.polygons.foreach_set('use_smooth', [True] * len(f)); o = link(bpy.data.objects.new('sweep', me))
    m, t, out = nodes('sweep'); b = node(t, 'ShaderNodeBsdfPrincipled', **{'Base Color': (*color, 1), 'Roughness': rough}); b.inputs['Specular IOR Level'].default_value = spec
    co = node(t, 'ShaderNodeTexCoord'); n = node(t, 'ShaderNodeTexNoise', Scale=1.4, Detail=6.0); bp = node(t, 'ShaderNodeBump', Strength=.05, Distance=.08); t.links.new(co.outputs['Object'], n.inputs[0]); t.links.new(n.outputs[0], bp.inputs['Height']); t.links.new(bp.outputs[0], b.inputs['Normal']); t.links.new(b.outputs[0], out.inputs[0]); me.materials.append(m); return o
def slab(color=(.006, .006, .007), rough=.09, size=600):
    """Black lacquer: a dark mirror that gives a faint, soft reflection."""
    me = bpy.data.meshes.new('slab'); me.from_pydata([(-size, -size, 0), (size, -size, 0), (size, size, 0), (-size, size, 0)], [], [(0, 1, 2, 3)]); o = link(bpy.data.objects.new('slab', me)); m, t, out = nodes('slab')
    b = node(t, 'ShaderNodeBsdfPrincipled', **{'Base Color': (*color, 1), 'Roughness': rough}); b.inputs['Specular IOR Level'].default_value = .16; co = node(t, 'ShaderNodeTexCoord'); n = node(t, 'ShaderNodeTexNoise', Scale=.5, Detail=8.0, Roughness=.65); r = node(t, 'ShaderNodeMapRange'); r.inputs['To Min'].default_value = rough * .6; r.inputs['To Max'].default_value = rough * 1.9; t.links.new(co.outputs['Object'], n.inputs[0]); t.links.new(n.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], b.inputs['Roughness']); t.links.new(b.outputs[0], out.inputs[0]); me.materials.append(m); return o
def stone_block(size, pos, color=(.62, .55, .46), rough=.5, rot=0, vein=.35):
    """A sawn block of travertine or marble."""
    import bmesh; me = bpy.data.meshes.new('block'); b = bmesh.new(); bmesh.ops.create_cube(b, size=1); bmesh.ops.scale(b, vec=size, verts=b.verts); b.to_mesh(me); b.free(); o = link(bpy.data.objects.new('block', me)); o.location = (pos[0], pos[1], pos[2] + size[2] / 2); o.rotation_euler[2] = math.radians(rot); bv = o.modifiers.new('b', 'BEVEL'); bv.width = .7; bv.segments = 3; bv.harden_normals = False
    m, t, out = nodes('stone'); bs = node(t, 'ShaderNodeBsdfPrincipled', Roughness=rough); co = node(t, 'ShaderNodeNewGeometry'); mp = node(t, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.012, .012, .10); mp.inputs['Rotation'].default_value = (.12, .2, 0); t.links.new(co.outputs['Position'], mp.inputs[0])
    n = node(t, 'ShaderNodeTexNoise', Scale=1.0, Detail=9.0, Roughness=.62, Distortion=.6); fine = node(t, 'ShaderNodeTexNoise', Scale=.55, Detail=8.0, Roughness=.7); t.links.new(mp.outputs[0], n.inputs[0]); t.links.new(co.outputs['Position'], fine.inputs[0]); cr = node(t, 'ShaderNodeValToRGB'); e = cr.color_ramp.elements; e[0].position = .32; e[1].position = .68; e[0].color = (*[c * (1 - vein) for c in color], 1); e[1].color = (*[min(1, c * (1 + vein * .35)) for c in color], 1); t.links.new(n.outputs[0], cr.inputs[0]); t.links.new(cr.outputs[0], bs.inputs['Base Color']); bp = node(t, 'ShaderNodeBump', Strength=.22, Distance=.25); t.links.new(fine.outputs[0], bp.inputs['Height']); t.links.new(bp.outputs[0], bs.inputs['Normal']); t.links.new(bs.outputs[0], out.inputs[0]); me.materials.append(m); return o

# --- light ------------------------------------------------------------------------------------------------------------------
def kelvin(k):
    t = k / 100; r = 1 if t <= 66 else min(1, 1.2929 * (t - 60) ** -.1332); g = max(0, .39008 * math.log(t) - .63184) if t <= 66 else 1.1299 * (t - 60) ** -.0755; b = 1 if t >= 66 else 0 if t <= 19 else max(0, .54321 * math.log(t - 10) - 1.19625); return tuple(min(1, c) ** 2.2 for c in (r, g, b))
def softbox(pos, size, bright, look=(0, 0, 4), k=5600, spread=180, name='box'):
    """A studio softbox given by its brightness, not its wattage, so it reads the same in a facet at any size."""
    l = bpy.data.lights.new(name, 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = bright * math.pi * size[0] * size[1]; l.color = kelvin(k); l.spread = math.radians(spread); o = link(bpy.data.objects.new(name, l)); o.location = pos; o.rotation_euler = (Vector(look) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; return o
def spark(pos, radius, bright, k=5200):
    """A small bare bulb. Facets split it into flashes of colour."""
    l = bpy.data.lights.new('spark', 'POINT'); l.shadow_soft_size = radius; l.energy = bright * 4 * math.pi ** 2 * radius ** 2; l.color = kelvin(k); o = link(bpy.data.objects.new('spark', l)); o.location = pos; o.visible_camera = False; return o
def world(c):
    w = bpy.context.scene.world or bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; t = w.node_tree; t.nodes.clear(); bg = t.nodes.new('ShaderNodeBackground'); wo = t.nodes.new('ShaderNodeOutputWorld'); t.links.new(bg.outputs[0], wo.inputs[0]); bg.inputs[0].default_value = (*c, 1); bg.inputs[1].default_value = 1
def camera(pos, look, lens=100, fstop=None, focus=None, shift=(0, 0)):
    c = bpy.data.cameras.new('cam'); c.lens = lens; c.sensor_width = 36; c.sensor_fit = 'AUTO'; c.clip_start = .5; c.clip_end = 5000; c.shift_x, c.shift_y = shift; o = link(bpy.data.objects.new('cam', c)); o.location = pos; o.rotation_euler = (Vector(look) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    if fstop: c.dof.use_dof = True; c.dof.focus_distance = (Vector(focus or look) - Vector(pos)).length; c.dof.aperture_fstop = fstop / 1000; c.dof.aperture_blades = 9     # the scene is in millimetres, Blender thinks in metres
    bpy.context.scene.camera = o; return o

def tent(cam, bright=1.0, seed=2, cone=.965):
    """Light tent for stones: white all round with dark cards in it, and darkness where the camera looks in. Facets need both to show."""
    world((0, 0, 0)); w = bpy.context.scene.world; t = w.node_tree; t.nodes.clear(); out = t.nodes.new('ShaderNodeOutputWorld'); bg = t.nodes.new('ShaderNodeBackground'); co = t.nodes.new('ShaderNodeTexCoord'); d = t.nodes.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; d.inputs[1].default_value = Vector(cam).normalized(); t.links.new(co.outputs['Generated'], d.inputs[0])
    r = t.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = 0; e[0].color = (.015, .015, .018, 1); e[1].position = cone; e[1].color = (.01, .01, .012, 1)
    for p, c in ((.18, .05), (.34, .42), (.52, .95), (.70, 1.25), (.86, .8), (cone - .04, .25)): x = e.new(p); x.color = (c, c, c * 1.03, 1)
    t.links.new(d.outputs['Value'], r.inputs[0]); n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 2.3; n.inputs['Detail'].default_value = 1; n.noise_dimensions = '4D'; n.inputs['W'].default_value = seed; t.links.new(co.outputs['Generated'], n.inputs['Vector']); m = t.nodes.new('ShaderNodeMapRange'); m.inputs['From Min'].default_value = .42; m.inputs['From Max'].default_value = .56; m.inputs['To Min'].default_value = .06; m.inputs['To Max'].default_value = bright * 1.7; t.links.new(n.outputs[0], m.inputs[0])
    t.links.new(r.outputs[0], bg.inputs[0]); t.links.new(m.outputs[0], bg.inputs[1]); lp = t.nodes.new('ShaderNodeLightPath'); mx = t.nodes.new('ShaderNodeMixShader'); dark = t.nodes.new('ShaderNodeBackground'); dark.inputs[0].default_value = (.0015, .0015, .002, 1); t.links.new(lp.outputs['Is Camera Ray'], mx.inputs[0]); t.links.new(bg.outputs[0], mx.inputs[1]); t.links.new(dark.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], out.inputs[0])
def points(objs):
    out = []
    for o in objs:
        c = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', c); c = c.reshape(-1, 3); c = c[:: max(1, len(c) // 900)]; m = np.array(o.matrix_world); out.append(c @ m[:3, :3].T + m[:3, 3])
    return np.concatenate(out)
def fit(pts, az, el, lens=110, fill=.72, fstop=48, up=.0, side=.0, focus=None):
    """Stands the camera where the given points fill `fill` of the frame. `up` and `side` slide the subject within it."""
    s = bpy.context.scene.render; a, e = math.radians(az), math.radians(el); d = np.array([math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)]); right = np.array([math.cos(a), math.sin(a), 0]); top = np.cross(d, right) * 1.0
    big = max(s.resolution_x, s.resolution_y); hx, hy = 18 / lens * s.resolution_x / big * fill, 18 / lens * s.resolution_y / big * fill; c = (pts.min(0) + pts.max(0)) / 2; D = 100.0
    for _ in range(12):
        q = pts - c; depth = D - q @ d; x, y = (q @ right) / depth, (q @ top) / depth; c = c + right * ((x.max() + x.min()) / 2 * D) + top * ((y.max() + y.min()) / 2 * D); D *= max((x.max() - x.min()) / 2 / hx, (y.max() - y.min()) / 2 / hy)
    c = c - right * side * hx / fill * D - top * up * hy / fill * D; return camera(tuple(c + d * D), tuple(c), lens=lens, fstop=fstop, focus=focus if focus is not None else tuple(pts.mean(0)))

# --- picture ------------------------------------------------------------------------------------------------------------------
def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for coll in (bpy.data.lights, bpy.data.cameras):
        for x in list(coll): coll.remove(x)
    for me in list(bpy.data.meshes):
        if me.users == 0 and me not in MESHES.values(): bpy.data.meshes.remove(me)
def setup(w, h, samples):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
    c = s.cycles; c.device = 'GPU'; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .035; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.denoising_use_gpu = True
    c.max_bounces = 12; c.diffuse_bounces = 3; c.glossy_bounces = 8; c.transmission_bounces = 11; c.transparent_max_bounces = 12; c.volume_bounces = 0; c.caustics_reflective = False; c.caustics_refractive = True; c.blur_glossy = .3; c.sample_clamp_indirect = 12; c.sample_clamp_direct = 60
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100; s.render.use_persistent_data = True; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '32'; s.view_settings.view_transform = 'Raw'
# Seven wavelengths, how each one feeds red, green and blue, and where it lies between the red and blue index.
BANDS = np.array([(-.12, .30, 0, .02), (.0, .42, .02, 0), (.17, .24, .20, 0), (.36, .04, .42, 0), (.58, 0, .30, .14), (.82, 0, .06, .44), (1.08, 0, 0, .40)])
def shoot(bands=3):
    """One exposure per wavelength, each with the stones' true refractive index there. Together they make real dispersion."""
    s = bpy.context.scene; w, h = s.render.resolution_x, s.render.resolution_y; tmp = os.path.join(bpy.app.tempdir, 'pass.exr'); out = np.zeros((h, w, 3), np.float32)
    use = BANDS[{3: [1, 3, 5], 5: [1, 2, 3, 4, 6], 7: list(range(7))}[bands]].copy(); use[:, 1:] /= use[:, 1:].sum(0)     # white must stay white however many are used
    for k in range(bands):
        for g, idx in DISPERSIVE:
            t = use[k][0]; g.inputs['IOR'].default_value = idx[k] if bands == 3 else idx[0] + (idx[2] - idx[0]) * t
        s.render.filepath = tmp; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(tmp); a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); a = a.reshape(h, w, 4)[..., :3]
        if bands == 3: out[..., k] = a[..., k]
        else: out += a * use[k][1:].astype(np.float32)
    return out
def blur(a, sigma):
    h, w = a.shape[:2]; f = np.exp(-2 * (math.pi * sigma) ** 2 * (np.fft.fftfreq(h)[:, None] ** 2 + np.fft.rfftfreq(w)[None] ** 2)); return np.stack([np.fft.irfft2(np.fft.rfft2(a[..., c]) * f, (h, w)) for c in range(3)], -1)
def grade(a, exposure=0.0, bloom=.035, warm=0.0, sat=1.0, black=0.0):
    """Film response with a soft shoulder, and the slight veil a real lens puts around a highlight."""
    a = np.maximum(a, 0) * 2 ** exposure; m = a.shape[1] / 1200
    if bloom: hot = np.minimum(np.maximum(a - 1.0, 0), 10); a = a + bloom * (.6 * blur(hot, 3 * m) + .3 * blur(hot, 11 * m) + .1 * blur(hot, 40 * m))
    a = a * np.array([1 + warm, 1, 1 - warm]); a = np.maximum(a - black, 0); l = a @ np.array([.2126, .7152, .0722]); a = np.maximum(l[..., None] + (a - l[..., None]) * sat, 0)
    x = a * .72; y = (x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14); y = np.clip(y, 0, 1); return np.where(y <= .0031308, y * 12.92, 1.055 * y ** (1 / 2.4) - .055)
def save(a, path):
    h, w = a.shape[:2]; im = bpy.data.images.new('out', w, h, float_buffer=False); im.colorspace_settings.name = 'Non-Color'; r = np.random.default_rng(1).uniform(-.5, .5, (h, w, 1)) / 255; px = np.ones((h, w, 4), np.float32); px[..., :3] = np.clip(a + r, 0, 1); im.pixels.foreach_set(px.ravel()); im.filepath_raw = path; im.file_format = 'PNG'; im.save(); bpy.data.images.remove(im)
