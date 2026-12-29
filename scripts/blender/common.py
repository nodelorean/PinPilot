"""Shared Blender 5.3 geometry, material, glTF export, and studio thumbnail helpers.

All geometry functions accept PinPilot glTF coordinates:
  +X right, +Y up, +Z front, 1 unit = 1 PinPilot scene unit (scale = 1.0).
Internally converted to Blender space (bx = gx, by = -gz, bz = gy) so that
`bpy.ops.export_scene.gltf(..., export_yup=True)` produces exact 1:1 glTF coordinates.
"""
import math
import os
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler


def clear_scene():
    """Cleanly clear all scene objects & orphan data without unloading MCP addon."""
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for col in list(bpy.data.collections):
        bpy.data.collections.remove(col)
    bpy.ops.outliner.orphans_purge(do_recursive=True)
    for block_coll in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.cameras, bpy.data.lights):
        for b in list(block_coll):
            if b.users == 0:
                block_coll.remove(b)


def g2b(gx, gy, gz):
    return (float(gx), float(-gz), float(gy))


def rot_g2b(rx, ry, rz):
    # Euler XYZ in glTF (+Y up) -> Blender (+Z up) via matrix conjugation
    m_g = Euler((rx, ry, rz), 'XYZ').to_matrix().to_4x4()
    # glTF = P * Blender, where P maps (bx, by, bz) -> (bx, bz, -by)
    P = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))
    m_b = P.inverted() @ m_g @ P
    return m_b.to_euler('XYZ')


def _link(obj, parent=None):
    bpy.context.scene.collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def _set_smooth(obj, angle_deg=38.0):
    mesh = obj.data
    for p in mesh.polygons:
        p.use_smooth = True
    # Blender 4.1+ / 5.x auto-smooth via modifier or sharp edges by angle
    bm = bmesh.new()
    bm.from_mesh(mesh)
    rad = math.radians(angle_deg)
    for e in bm.edges:
        if len(e.link_faces) == 2:
            ang = e.link_faces[0].normal.angle(e.link_faces[1].normal, 0.0)
            e.smooth = ang < rad
        else:
            e.smooth = False
    bm.to_mesh(mesh)
    bm.free()


def _bsdf_of(mat):
    return next((n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)


def make_mat(name, color=(0.8, 0.8, 0.8), metallic=0.0, roughness=0.5, coat=0.0, coat_rough=0.2,
             alpha=1.0, transmission=0.0, ior=1.45, emissive=(0.0, 0.0, 0.0), emissive_strength=0.0):
    existing = bpy.data.materials.get(name)
    if existing is not None:
        return existing
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = _bsdf_of(mat)
    bsdf.inputs['Base Color'].default_value = (color[0], color[1], color[2], 1.0)
    bsdf.inputs['Metallic'].default_value = metallic
    bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['IOR'].default_value = ior
    bsdf.inputs['Alpha'].default_value = alpha
    if 'Coat Weight' in bsdf.inputs:
        bsdf.inputs['Coat Weight'].default_value = coat
        bsdf.inputs['Coat Roughness'].default_value = coat_rough
    if 'Transmission Weight' in bsdf.inputs:
        bsdf.inputs['Transmission Weight'].default_value = transmission
    if 'Emission Color' in bsdf.inputs:
        bsdf.inputs['Emission Color'].default_value = (emissive[0], emissive[1], emissive[2], 1.0)
        bsdf.inputs['Emission Strength'].default_value = emissive_strength
    if alpha < 0.999:
        mat.blend_method = 'BLEND' if hasattr(mat, 'blend_method') else 'HASHED'
    return mat


def make_tex_mat(name, image, roughness=0.42, metallic=0.02, coat=0.22, coat_rough=0.28,
                 emissive_strength=0.0, alpha_clip=False):
    existing = bpy.data.materials.get(name)
    if existing is not None:
        return existing
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = _bsdf_of(mat)
    uv_node = nt.nodes.new('ShaderNodeUVMap')
    uv_node.uv_map = 'UVMap'
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = image
    tex.extension = 'EXTEND'
    nt.links.new(uv_node.outputs['UV'], tex.inputs['Vector'])
    nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Metallic'].default_value = metallic
    bsdf.inputs['Roughness'].default_value = roughness
    if 'Coat Weight' in bsdf.inputs:
        bsdf.inputs['Coat Weight'].default_value = coat
        bsdf.inputs['Coat Roughness'].default_value = coat_rough
    if emissive_strength > 0.0 and 'Emission Color' in bsdf.inputs:
        nt.links.new(tex.outputs['Color'], bsdf.inputs['Emission Color'])
        bsdf.inputs['Emission Strength'].default_value = emissive_strength
    if alpha_clip:
        nt.links.new(tex.outputs['Alpha'], bsdf.inputs['Alpha'])
    return mat


def hex_rgb(h):
    return (((h >> 16) & 255) / 255.0, ((h >> 8) & 255) / 255.0, (h & 255) / 255.0)


def get_mats():
    return {
        'gold': make_mat('M_Gold', (0.90, 0.72, 0.29), metallic=0.88, roughness=0.23),
        'tin': make_mat('M_Tin', (0.84, 0.87, 0.91), metallic=0.88, roughness=0.24),
        'silver': make_mat('M_Silver', (0.87, 0.89, 0.92), metallic=0.88, roughness=0.22),
        'steel': make_mat('M_Steel', (0.72, 0.76, 0.80), metallic=0.86, roughness=0.28),
        'copper': make_mat('M_Copper', (0.80, 0.51, 0.28), metallic=0.88, roughness=0.23),
        'solder': make_mat('M_Solder', (0.88, 0.90, 0.93), metallic=0.86, roughness=0.20),
        'brass': make_mat('M_Brass', (0.82, 0.65, 0.29), metallic=0.88, roughness=0.24),
        'dark': make_mat('M_Dark', (0.055, 0.06, 0.072), metallic=0.0, roughness=0.68, coat=0.05),
        'black': make_mat('M_Black', (0.032, 0.035, 0.042), metallic=0.0, roughness=0.72, coat=0.04),
        'charcoal': make_mat('M_Charcoal', (0.09, 0.10, 0.12), metallic=0.0, roughness=0.65, coat=0.05),
        'ic': make_mat('M_IC_Epoxy', (0.042, 0.044, 0.050), metallic=0.0, roughness=0.40, coat=0.14, coat_rough=0.25),
        'pcb_blue': make_mat('M_PCB_Blue', (0.06, 0.21, 0.50), metallic=0.02, roughness=0.42, coat=0.28, coat_rough=0.28),
        'pcb_dark': make_mat('M_PCB_Dark', (0.04, 0.10, 0.22), metallic=0.02, roughness=0.42, coat=0.28, coat_rough=0.28),
        'pcb_green': make_mat('M_PCB_Green', (0.055, 0.34, 0.18), metallic=0.02, roughness=0.42, coat=0.28, coat_rough=0.28),
        'pcb_black': make_mat('M_PCB_Black', (0.05, 0.055, 0.065), metallic=0.02, roughness=0.40, coat=0.25, coat_rough=0.26),
        'dht_blue': make_mat('M_DHT_Blue', (0.14, 0.48, 0.78), metallic=0.0, roughness=0.35, coat=0.45, coat_rough=0.15),
        'servo_blue': make_mat('M_Servo_Blue', (0.12, 0.42, 0.74), metallic=0.0, roughness=0.32, coat=0.50, coat_rough=0.14),
        'relay_blue': make_mat('M_Relay_Blue', (0.09, 0.28, 0.76), metallic=0.0, roughness=0.40, coat=0.35, coat_rough=0.20),
        'pot_blue': make_mat('M_Pot_Blue', (0.11, 0.34, 0.68), metallic=0.0, roughness=0.36, coat=0.45, coat_rough=0.16),
        'green_term': make_mat('M_Term_Green', (0.11, 0.52, 0.24), metallic=0.0, roughness=0.42, coat=0.30, coat_rough=0.22),
        'white': make_mat('M_White', (0.86, 0.87, 0.89), metallic=0.0, roughness=0.55, coat=0.10),
        'cream': make_mat('M_Cream', (0.84, 0.80, 0.73), metallic=0.0, roughness=0.72, coat=0.04),
        'ceramic': make_mat('M_Ceramic', (0.82, 0.76, 0.64), metallic=0.0, roughness=0.52, coat=0.15),
        'rubber': make_mat('M_Rubber', (0.04, 0.042, 0.048), metallic=0.0, roughness=0.86),
        'red': make_mat('M_Red', (0.72, 0.11, 0.10), metallic=0.0, roughness=0.46, coat=0.25),
        'orange': make_mat('M_Orange', (0.85, 0.32, 0.06), metallic=0.0, roughness=0.42, coat=0.35),
        'yellow': make_mat('M_Yellow', (0.88, 0.66, 0.08), metallic=0.0, roughness=0.42, coat=0.30),
        'green': make_mat('M_Green', (0.10, 0.58, 0.25), metallic=0.0, roughness=0.46, coat=0.25),
        'blue': make_mat('M_Blue', (0.11, 0.32, 0.72), metallic=0.0, roughness=0.46, coat=0.25),
        'pink': make_mat('M_Pink', (0.80, 0.28, 0.55), metallic=0.0, roughness=0.46, coat=0.25),
        'brown': make_mat('M_Brown', (0.35, 0.20, 0.11), metallic=0.0, roughness=0.52, coat=0.20),
        'res_beige': make_mat('M_Res_Beige', (0.80, 0.71, 0.54), metallic=0.0, roughness=0.45, coat=0.22),
        'band_red': make_mat('M_Band_Red', (0.78, 0.13, 0.11), metallic=0.0, roughness=0.38, coat=0.30),
        'band_brown': make_mat('M_Band_Brown', (0.34, 0.16, 0.07), metallic=0.0, roughness=0.38, coat=0.30),
        'status_led': make_mat('M_Status_LED', (0.14, 0.85, 0.36), metallic=0.0, roughness=0.22,
                               emissive=(0.14, 0.85, 0.36), emissive_strength=1.2),
        'led_on': make_mat('M_LED_On', (0.20, 0.88, 0.42), metallic=0.0, roughness=0.22,
                           emissive=(0.16, 0.85, 0.38), emissive_strength=1.5),
        'led_l': make_mat('M_LED_L', (0.95, 0.65, 0.14), metallic=0.0, roughness=0.22,
                          emissive=(0.95, 0.60, 0.10), emissive_strength=1.2),
        'glass': make_mat('M_Glass', (0.92, 0.96, 1.0), metallic=0.0, roughness=0.06, coat=0.8,
                          alpha=0.20, ior=1.50),
        'ir_lens': make_mat('M_IR_Lens', (0.10, 0.04, 0.14), metallic=0.0, roughness=0.10, coat=0.9,
                            coat_rough=0.04, alpha=0.88, ior=1.52),
    }


def add_box(name, w, h, d, mat=None, pos=(0, 0, 0), rot=(0, 0, 0), bevel=0.0, segs=2, parent=None):
    """Box in glTF size (w=X, h=Y, d=Z) centered at `pos`."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    # Scale to (w, d, h) in Blender space (since glTF Z -> Blender Y, glTF Y -> Blender Z)
    bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    if bevel > 0.0:
        b = min(bevel, w * 0.45, h * 0.45, d * 0.45)
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=b, segments=segs, affect='EDGES', clamp_overlap=True)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = g2b(*pos)
    if any(abs(a) > 1e-6 for a in rot):
        obj.rotation_euler = rot_g2b(*rot)
    if mat is not None:
        obj.data.materials.append(mat)
    _set_smooth(obj)
    return _link(obj, parent)


def add_cyl(name, r1, r2, h, mat=None, pos=(0, 0, 0), axis='y', segs=24, bevel=0.0, parent=None):
    """Cylinder/cone along `axis` ('x', 'y', 'z' in glTF space), height `h`, centered at `pos`."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r1, radius2=r2, depth=h)
    if bevel > 0.0 and h > bevel * 2.5:
        cap_edges = [e for e in bm.edges if len(e.link_faces) == 2 and abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-5]
        if cap_edges:
            bmesh.ops.bevel(bm, geom=cap_edges, offset=bevel, segments=2, affect='EDGES', clamp_overlap=True)
    # In bmesh, cone is along Blender Z (which is glTF Y). Rotate if axis is 'x' or 'z'
    if axis == 'x':
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi / 2, 3, 'Y'))
    elif axis == 'z':
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi / 2, 3, 'X'))
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = g2b(*pos)
    if mat is not None:
        obj.data.materials.append(mat)
    _set_smooth(obj)
    return _link(obj, parent)


def add_sphere(name, r, mat=None, pos=(0, 0, 0), scale=(1, 1, 1), segs=24, rings=16, parent=None):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=r)
    bmesh.ops.scale(bm, vec=(scale[0], scale[2], scale[1]), verts=bm.verts)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = g2b(*pos)
    if mat is not None:
        obj.data.materials.append(mat)
    _set_smooth(obj, 60.0)
    return _link(obj, parent)


def add_lathe(name, profile_rh, mat=None, pos=(0, 0, 0), axis='y', segs=32, parent=None):
    """Revolve [(r, h), ...] around `axis` in glTF space."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = []
    for r, h in profile_rh:
        if r <= 1e-6:
            v = bm.verts.new((0.0, 0.0, float(h)))
            rings.append([v])
        else:
            ring = []
            for i in range(segs):
                a = (i / segs) * math.pi * 2.0
                ring.append(bm.verts.new((r * math.cos(a), r * math.sin(a), float(h))))
            rings.append(ring)
    for k in range(len(rings) - 1):
        r0, r1 = rings[k], rings[k + 1]
        if len(r0) == 1 and len(r1) > 1:
            c = r0[0]
            for i in range(segs):
                bm.faces.new((c, r1[i], r1[(i + 1) % segs]))
        elif len(r1) == 1 and len(r0) > 1:
            c = r1[0]
            for i in range(segs):
                bm.faces.new((r0[i], c, r0[(i + 1) % segs]))
        elif len(r0) > 1 and len(r1) > 1:
            for i in range(segs):
                ni = (i + 1) % segs
                bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if axis == 'x':
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi / 2, 3, 'Y'))
    elif axis == 'z':
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi / 2, 3, 'X'))
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = g2b(*pos)
    if mat is not None:
        obj.data.materials.append(mat)
    _set_smooth(obj, 50.0)
    return _link(obj, parent)


def _catmull_rom(pts, segs_per_span=8):
    if len(pts) < 2:
        return [Vector(p) for p in pts]
    v = [Vector(p) for p in pts]
    ext = [v[0] * 2 - v[1]] + v + [v[-1] * 2 - v[-2]]
    out = []
    for i in range(1, len(ext) - 2):
        p0, p1, p2, p3 = ext[i - 1], ext[i], ext[i + 1], ext[i + 2]
        for k in range(segs_per_span):
            t = k / segs_per_span
            t2, t3 = t * t, t * t * t
            p = 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
            out.append(p)
    out.append(v[-1])
    return out


def add_tube(name, pts_gltf, radius, mat=None, segs_per_span=8, ring_segs=10, cap=True, parent=None):
    """Smooth tube through glTF waypoints."""
    spine = _catmull_rom([g2b(*p) for p in pts_gltf], segs_per_span)
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = []
    prev_n = None
    for idx, p in enumerate(spine):
        if idx == 0:
            tang = (spine[1] - spine[0]).normalized()
        elif idx == len(spine) - 1:
            tang = (spine[-1] - spine[-2]).normalized()
        else:
            tang = (spine[idx + 1] - spine[idx - 1]).normalized()
        if prev_n is None:
            ref = Vector((0, 0, 1)) if abs(tang.z) < 0.9 else Vector((1, 0, 0))
            n = tang.cross(ref).normalized()
        else:
            n = (prev_n - tang * prev_n.dot(tang))
            if n.length < 1e-6:
                ref = Vector((0, 0, 1)) if abs(tang.z) < 0.9 else Vector((1, 0, 0))
                n = tang.cross(ref)
            n.normalize()
        b = tang.cross(n).normalized()
        prev_n = n
        ring = []
        for j in range(ring_segs):
            a = (j / ring_segs) * math.pi * 2.0
            ring.append(bm.verts.new(p + (n * math.cos(a) + b * math.sin(a)) * radius))
        rings.append(ring)
    for k in range(len(rings) - 1):
        r0, r1 = rings[k], rings[k + 1]
        for j in range(ring_segs):
            nj = (j + 1) % ring_segs
            bm.faces.new((r0[j], r0[nj], r1[nj], r1[j]))
    if cap:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    if mat is not None:
        obj.data.materials.append(mat)
    _set_smooth(obj, 60.0)
    return _link(obj, parent)


def add_extrude_poly(name, pts_2d, depth, mat=None, pos=(0, 0, 0), plane='xy', bevel=0.006, parent=None):
    """Extrude a 2D polygon centered along the perpendicular axis.
    plane='xy': pts in (gx, gy), extruded along glTF Z (Blender Y).
    plane='xz': pts in (gx, gz), extruded along glTF Y (Blender Z).
    """
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    if plane == 'xy':
        verts = [bm.verts.new((x, 0.0, y)) for (x, y) in pts_2d]
        f = bm.faces.new(verts)
        bmesh.ops.recalc_face_normals(bm, faces=[f])
        res = bmesh.ops.extrude_face_region(bm, geom=[f])
        ext_verts = [g for g in res['geom'] if isinstance(g, bmesh.types.BMVert)]
        bmesh.ops.translate(bm, verts=ext_verts, vec=(0.0, -depth, 0.0))
        bmesh.ops.translate(bm, verts=bm.verts, vec=(0.0, depth * 0.5, 0.0))
    else:
        verts = [bm.verts.new((x, -z, 0.0)) for (x, z) in pts_2d]
        f = bm.faces.new(verts)
        bmesh.ops.recalc_face_normals(bm, faces=[f])
        res = bmesh.ops.extrude_face_region(bm, geom=[f])
        ext_verts = [g for g in res['geom'] if isinstance(g, bmesh.types.BMVert)]
        bmesh.ops.translate(bm, verts=ext_verts, vec=(0.0, 0.0, depth))
        bmesh.ops.translate(bm, verts=bm.verts, vec=(0.0, 0.0, -depth * 0.5))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel > 0.0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=2, affect='EDGES', clamp_overlap=True)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = g2b(*pos)
    if mat is not None:
        obj.data.materials.append(mat)
    _set_smooth(obj)
    return _link(obj, parent)


def add_plane(name, w, h, mat=None, pos=(0, 0, 0), normal='+z', parent=None):
    """Textured quad with clean [0,1]x[0,1] UVs.
    normal='+z': faces glTF +Z (front), width along +X, height along +Y.
    normal='+y': faces glTF +Y (top), width along +X, height along -Z (readable from front camera).
    normal='-y': faces glTF -Y (bottom).
    """
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new('UVMap')
    hw, hh = w * 0.5, h * 0.5
    if normal == '+z':
        coords = [(-hw, 0, -hh), (hw, 0, -hh), (hw, 0, hh), (-hw, 0, hh)]
    elif normal == '-z':
        coords = [(hw, 0, -hh), (-hw, 0, -hh), (-hw, 0, hh), (hw, 0, hh)]
    elif normal == '+y':
        # glTF (x, 0, +hh) -> Blender (x, -hh, 0) = bottom-left/right when viewed from front (+Z)
        coords = [(-hw, -hh, 0), (hw, -hh, 0), (hw, hh, 0), (-hw, hh, 0)]
    else:
        coords = [(-hw, hh, 0), (hw, hh, 0), (hw, -hh, 0), (-hw, -hh, 0)]
    vs = [bm.verts.new(c) for c in coords]
    f = bm.faces.new(vs)
    uvs = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
    for loop, uv in zip(f.loops, uvs):
        loop[uv_layer].uv = uv
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = g2b(*pos)
    if mat is not None:
        obj.data.materials.append(mat)
    return _link(obj, parent)


def add_pin_header(prefix, xs, y_pcb, z, top_h=0.11, up_h=0.10, down_h=0.28, pin_w=0.044, base_d=0.12,
                   mats=None, tip=True, solder_fillets=True, parent=None):
    """Realistic shrouded pin header with chamfered gold pins, tin tails, and solder fillets."""
    if mats is None:
        mats = get_mats()
    objs = []
    x0, x1 = min(xs), max(xs)
    cx = (x0 + x1) * 0.5
    bw = (x1 - x0) + max(0.13, base_d)
    if top_h > 0:
        objs.append(add_box(f"{prefix}_base", bw, top_h, base_d, mats['black'], (cx, y_pcb + top_h * 0.5, z), bevel=0.015, parent=parent))
    for i, x in enumerate(xs):
        # Upper gold pin
        if up_h > 0:
            objs.append(add_box(f"{prefix}_up_{i}", pin_w, up_h, pin_w, mats['gold'], (x, y_pcb + top_h + up_h * 0.5, z), bevel=0.005, parent=parent))
            if tip:
                objs.append(add_cyl(f"{prefix}_tip_{i}", pin_w * 0.65, 0.004, pin_w * 1.1, mats['gold'],
                                    (x, y_pcb + top_h + up_h + pin_w * 0.55, z), axis='y', segs=4, parent=parent))
        if down_h > 0:
            objs.append(add_box(f"{prefix}_dn_{i}", pin_w, down_h, pin_w, mats['tin'], (x, y_pcb - down_h * 0.5, z), bevel=0.005, parent=parent))
        if solder_fillets:
            objs.append(add_lathe(f"{prefix}_fil_{i}", [(0.056, 0.0), (0.044, 0.012), (0.036, 0.03), (0.032, 0.05)],
                                  mats['solder'], (x, y_pcb, z), axis='y', segs=12, parent=parent))
    return objs


def add_mounting_holes(prefix, pts_xz, y_top, thickness=0.07, r=0.045, mats=None, parent=None):
    if mats is None:
        mats = get_mats()
    objs = []
    for i, (x, z) in enumerate(pts_xz):
        # Gold annular pad top & bottom
        objs.append(add_lathe(f"{prefix}_pad_{i}",
                              [(r * 0.92, -0.002), (r * 1.60, -0.002), (r * 1.60, 0.006), (r * 0.92, 0.006)],
                              mats['gold'], (x, y_top, z), axis='y', segs=20, parent=parent))
        # Dark bore
        objs.append(add_cyl(f"{prefix}_bore_{i}", r * 0.90, r * 0.90, thickness + 0.014, mats['dark'],
                            (x, y_top - thickness * 0.5, z), axis='y', segs=16, parent=parent))
    return objs


def add_mini_resistor(prefix, pos, length=0.16, r=0.032, rot_y=0.0, bands=(0xca2420, 0xca2420, 0x5c3018, 0xd4ad52), mats=None, parent=None):
    if mats is None:
        mats = get_mats()
    objs = []
    x, y, z = pos
    # Ceramic peanut body
    prof = [(0.0, -length * 0.5), (r * 0.72, -length * 0.5), (r * 1.05, -length * 0.36),
            (r * 0.96, -length * 0.16), (r * 0.96, length * 0.16),
            (r * 1.05, length * 0.36), (r * 0.72, length * 0.5), (0.0, length * 0.5)]
    b = add_lathe(f"{prefix}_body", prof, mats['res_beige'], (x, y, z), axis='x', segs=18, parent=parent)
    if abs(rot_y) > 1e-5:
        b.rotation_euler = rot_g2b(0, rot_y, 0)
    objs.append(b)
    # Color bands
    n = len(bands)
    for idx, col in enumerate(bands):
        bx = -length * 0.30 + (idx * length * 0.60) / max(1, n - 1)
        bm_col = mats['gold'] if col == 0xd4ad52 else make_mat(f"M_Band_{col:06x}", hex_rgb(col), roughness=0.38, coat=0.3)
        rx = x + bx * math.cos(rot_y)
        rz = z - bx * math.sin(rot_y)
        band = add_cyl(f"{prefix}_b{idx}", r * 1.06, r * 1.06, length * 0.09, bm_col, (rx, y, rz), axis='x', segs=16, parent=parent)
        if abs(rot_y) > 1e-5:
            band.rotation_euler = rot_g2b(0, rot_y, 0)
        objs.append(band)
    # Tinned leads
    for s in (-1, 1):
        lx = x + s * length * 0.68 * math.cos(rot_y)
        lz = z - s * length * 0.68 * math.sin(rot_y)
        leg = add_cyl(f"{prefix}_leg{s}", r * 0.38, r * 0.38, length * 0.44, mats['tin'], (lx, y, lz), axis='x', segs=10, parent=parent)
        if abs(rot_y) > 1e-5:
            leg.rotation_euler = rot_g2b(0, rot_y, 0)
        objs.append(leg)
    return objs


def add_mini_cap(prefix, pos, r=0.075, h=0.18, mats=None, parent=None):
    if mats is None:
        mats = get_mats()
    x, y, z = pos
    objs = [
        add_cyl(f"{prefix}_can", r, r, h, mats['black'], (x, y + h * 0.5, z), axis='y', segs=20, bevel=0.008, parent=parent),
        add_cyl(f"{prefix}_top", r * 0.85, r * 0.85, 0.012, mats['silver'], (x, y + h + 0.002, z), axis='y', segs=20, parent=parent),
        add_box(f"{prefix}_stripe", r * 0.30, h * 0.84, 0.012, mats['silver'], (x - r * 0.68, y + h * 0.5, z + r * 0.68), rot=(0, math.pi * 0.25, 0), parent=parent),
    ]
    return objs


def add_smd_parts(prefix, specs, y_top, mats=None, parent=None):
    """specs: list of (kind, x, z, rot_y) where kind in ('res', 'cap', 'led_g', 'led_r', 'ic8')."""
    if mats is None:
        mats = get_mats()
    objs = []
    for i, (kind, x, z, ry) in enumerate(specs):
        if kind == 'res':
            objs.append(add_box(f"{prefix}_r{i}", 0.085, 0.03, 0.045, mats['black'], (x, y_top + 0.015, z), rot=(0, ry, 0), bevel=0.004, parent=parent))
            for s in (-1, 1):
                dx = s * 0.045 * math.cos(ry)
                dz = -s * 0.045 * math.sin(ry)
                objs.append(add_box(f"{prefix}_rt{i}_{s}", 0.02, 0.032, 0.046, mats['tin'], (x + dx, y_top + 0.016, z + dz), rot=(0, ry, 0), parent=parent))
        elif kind == 'cap':
            c_mat = make_mat('M_MLCC', (0.68, 0.46, 0.24), roughness=0.35, coat=0.25)
            objs.append(add_box(f"{prefix}_c{i}", 0.085, 0.04, 0.045, c_mat, (x, y_top + 0.02, z), rot=(0, ry, 0), bevel=0.005, parent=parent))
            for s in (-1, 1):
                dx = s * 0.045 * math.cos(ry)
                dz = -s * 0.045 * math.sin(ry)
                objs.append(add_box(f"{prefix}_ct{i}_{s}", 0.02, 0.042, 0.046, mats['tin'], (x + dx, y_top + 0.021, z + dz), rot=(0, ry, 0), parent=parent))
        elif kind in ('led_g', 'led_r'):
            lm = mats['led_on'] if kind == 'led_g' else make_mat('M_SMD_Red', (0.9, 0.18, 0.12), roughness=0.2, emissive=(0.9, 0.15, 0.1), emissive_strength=1.1)
            objs.append(add_box(f"{prefix}_l{i}", 0.08, 0.035, 0.05, lm, (x, y_top + 0.017, z), rot=(0, ry, 0), bevel=0.004, parent=parent))
    return objs


def join_objects(objs, name, parent=None):
    """Merge a list of mesh objects into one multi-material mesh object cleanly."""
    valid = [o for o in objs if o is not None and o.type == 'MESH']
    if not valid:
        return None
    if len(valid) == 1:
        valid[0].name = name
        if parent is not None:
            valid[0].parent = parent
        return valid[0]
    bpy.ops.object.select_all(action='DESELECT')
    for o in valid:
        o.select_set(True)
    bpy.context.view_layer.objects.active = valid[0]
    bpy.ops.object.join()
    joined = bpy.context.active_object
    joined.name = name
    if len(joined.data.uv_layers) > 0:
        joined.data.uv_layers.active = joined.data.uv_layers[0]
        joined.data.uv_layers[0].active_render = True
    if parent is not None:
        joined.parent = parent
    return joined


def export_glb(filepath):
    """Export all mesh/empty objects in scene to uncompressed glTF 2.0 binary (.glb)."""
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in bpy.data.objects:
        if o.type in ('MESH', 'EMPTY'):
            o.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format='GLB',
        use_selection=True,
        export_yup=True,
        export_draco_mesh_compression_enable=False,
        export_apply=True,
        export_materials='EXPORT',
        export_image_format='AUTO',
        export_tangents=False,
    )


def render_studio_thumb(out_webp, size=512, dir_gltf=(0.78, 0.56, 1.15), fill_ratio=0.78):
    """Render current scene objects with 3-point studio lighting onto transparent 512x512 RGBA WebP."""
    os.makedirs(os.path.dirname(out_webp), exist_ok=True)
    scene = bpy.context.scene

    # Compute world-space bounding box of all mesh objects in Blender space
    mins = Vector((1e9, 1e9, 1e9))
    maxs = Vector((-1e9, -1e9, -1e9))
    has_mesh = False
    for o in bpy.data.objects:
        if o.type != 'MESH':
            continue
        has_mesh = True
        for corner in o.bound_box:
            wc = o.matrix_world @ Vector(corner)
            mins.x = min(mins.x, wc.x)
            mins.y = min(mins.y, wc.y)
            mins.z = min(mins.z, wc.z)
            maxs.x = max(maxs.x, wc.x)
            maxs.y = max(maxs.y, wc.y)
            maxs.z = max(maxs.z, wc.z)
    if not has_mesh:
        return

    center = (mins + maxs) * 0.5
    corners = [Vector((x, y, z)) for x in (mins.x, maxs.x) for y in (mins.y, maxs.y) for z in (mins.z, maxs.z)]

    # Remove old studio lights/cameras if re-rendering
    for o in list(bpy.data.objects):
        if o.name.startswith('_Studio'):
            bpy.data.objects.remove(o, do_unlink=True)

    # Studio World (soft mid-grey studio dome so metallic pins catch bright softbox reflections while film_transparent stays RGBA)
    world = scene.world
    if world is None:
        world = bpy.data.worlds.new("StudioWorld")
        scene.world = world
    world.use_nodes = True
    bg = next((n for n in world.node_tree.nodes if n.type == 'BACKGROUND'), None)
    if bg:
        bg.inputs['Color'].default_value = (0.28, 0.30, 0.35, 1.0)
        bg.inputs['Strength'].default_value = 0.75

    # Camera aiming at center from 3/4 hero direction
    view_dir_b = Vector(g2b(*dir_gltf)).normalized()
    up_b = Vector((0, 0, 1))
    right_b = up_b.cross(view_dir_b).normalized()
    cam_up_b = view_dir_b.cross(right_b).normalized()

    # Use telephoto perspective (55mm) for clean product-photography framing with zero distortion
    cam_data = bpy.data.cameras.new("_StudioCam")
    cam_data.lens = 55.0
    cam_data.sensor_width = 36.0
    cam = bpy.data.objects.new("_StudioCam", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam

    # Compute distance so bounding box projects to `fill_ratio` of square frame
    fov_half = math.atan(18.0 / 55.0)
    tan_f = math.tan(fov_half)
    span = max((maxs - mins).length, 0.1)
    # Exact projected radius in camera plane
    req_dist = 0.0
    for c in corners:
        d = c - center
        px = abs(d.dot(right_b))
        py = abs(d.dot(cam_up_b))
        pz = d.dot(view_dir_b)
        need = max(px, py) / (tan_f * fill_ratio) + pz
        req_dist = max(req_dist, need)
    cam_pos = center + view_dir_b * max(req_dist, span * 1.4)
    cam.location = cam_pos
    cam.rotation_euler = (center - cam_pos).to_track_quat('-Z', 'Y').to_euler()

    # 3-point studio lighting scaled to object span (offset from mirror reflection angle)
    s = max(span, 1.0)
    def add_area(lname, loc_offset, energy, color, area_size):
        ld = bpy.data.lights.new(lname, type='AREA')
        ld.energy = energy * (s * s) * 0.42
        ld.color = color
        ld.size = area_size * s
        lo = bpy.data.objects.new(lname, ld)
        scene.collection.objects.link(lo)
        lo.location = center + Vector(g2b(*loc_offset)).normalized() * (s * 2.8)
        lo.rotation_euler = (center - lo.location).to_track_quat('-Z', 'Y').to_euler()
        return lo

    add_area("_StudioKey", (1.6, 1.8, 0.6), 165.0, (1.0, 0.97, 0.94), 1.8)
    add_area("_StudioFill", (-1.7, 0.6, 1.4), 85.0, (0.86, 0.92, 1.0), 2.6)
    add_area("_StudioRim", (-0.8, 1.0, -1.7), 150.0, (0.62, 0.88, 1.0), 1.2)

    # Render settings
    scene.render.engine = 'BLENDER_EEVEE'
    scene.render.film_transparent = True
    scene.render.resolution_x = size
    scene.render.resolution_y = size
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'WEBP'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.image_settings.quality = 90
    if hasattr(scene.eevee, 'taa_render_samples'):
        scene.eevee.taa_render_samples = 32
    try:
        scene.view_settings.view_transform = 'AgX'
        scene.view_settings.look = 'AgX - Medium High Contrast'
        scene.view_settings.exposure = 0.25
    except Exception:
        scene.view_settings.exposure = 0.25
    scene.render.filepath = out_webp
    bpy.ops.render.render(write_still=True)

    # Clean up studio lights/cam so subsequent GLB exports don't include them
    for o in list(bpy.data.objects):
        if o.name.startswith('_Studio'):
            bpy.data.objects.remove(o, do_unlink=True)
