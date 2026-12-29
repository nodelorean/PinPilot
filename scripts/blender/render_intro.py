"""Blender 5.3 scrollytelling intro video generator for PinPilot.

Renders:
  - public/scroll.mp4 (1280x720, 96 frames @ 24fps, H264 MPEG4, gopsize=4, <= 5MB)
  - public/scroll-poster.png (frame 1)
  - public/scroll-end.png (frame 96)

Choreography matches src/intro.js:
  - 0-33%  (frames  1..32): Disassembled PinPilot parts (Uno, breadboard, sensors, robot shell)
  - 31-64% (frames 31..62): Precision assembly coming together into the PinPilot robot
  - 59-79% (frames 57..76): Power-on with glowing cyan (#22d3ee) & violet (#a855f7) eyes
  - 79-100%(frames 77..96): Heroic steady hold on #000000
"""
import math
import os
import sys
import bpy
from mathutils import Vector

HERE = r"d:\PinPilot\scripts\blender"
if HERE not in sys.path:
    sys.path.insert(0, HERE)

from common import (
    clear_scene, g2b, rot_g2b, get_mats, make_mat, make_tex_mat,
    add_box, add_cyl, add_sphere, add_lathe, add_plane,
    add_pin_header, add_mini_cap, join_objects,
)
from textures import Canvas, make_pcb_texture


def ease_in_out_cubic(t):
    t = max(0.0, min(1.0, t))
    return 4 * t * t * t if t < 0.5 else 1 - ((-2 * t + 2) ** 3) / 2


def ease_out_back(t):
    t = max(0.0, min(1.0, t))
    c1 = 1.4
    c3 = c1 + 1.0
    return 1.0 + c3 * ((t - 1.0) ** 3) + c1 * ((t - 1.0) ** 2)


def _set_keyframe_loc_rot(obj, frame, loc_gltf, rot_gltf=(0, 0, 0)):
    obj.location = g2b(*loc_gltf)
    obj.rotation_euler = rot_g2b(*rot_gltf)
    obj.keyframe_insert(data_path="location", frame=frame)
    obj.keyframe_insert(data_path="rotation_euler", frame=frame)


def _smooth_all(obj):
    if obj is None or obj.type != 'MESH':
        return obj
    mesh = obj.data
    for p in mesh.polygons:
        p.use_smooth = True
    for e in mesh.edges:
        e.use_edge_sharp = False
    return obj


def _subsurf(obj, levels=2):
    if obj is None or obj.type != 'MESH':
        return obj
    _smooth_all(obj)
    mod = obj.modifiers.new("Subsurf", 'SUBSURF')
    mod.levels = levels
    mod.render_levels = levels
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    _smooth_all(obj)
    return obj


def build_intro_scene():
    clear_scene()
    mats = get_mats()

    # Materials for the PinPilot Robot
    armor_mat = make_mat("Robot_Armor", (0.14, 0.18, 0.24), metallic=0.55, roughness=0.25, coat=0.55, coat_rough=0.10)
    armor_trim = make_mat("Robot_Trim", (0.045, 0.055, 0.072), metallic=0.40, roughness=0.38, coat=0.15)
    bay_mat = make_mat("Robot_Bay", (0.025, 0.030, 0.040), metallic=0.15, roughness=0.72, coat=0.0)
    visor_mat = make_mat("Robot_Visor", (0.008, 0.010, 0.015), metallic=0.05, roughness=0.14, coat=0.42, coat_rough=0.16)
    eye_cyan = make_mat("Robot_Eye_Cyan", (0.01, 0.012, 0.018), roughness=0.16, emissive=(0.02, 0.78, 0.96), emissive_strength=0.0)
    eye_violet = make_mat("Robot_Eye_Violet", (0.01, 0.012, 0.018), roughness=0.16, emissive=(0.50, 0.12, 0.98), emissive_strength=0.0)
    chest_glow = make_mat("Robot_Chest_Glow", (0.02, 0.03, 0.04), roughness=0.20, emissive=(0.04, 0.78, 0.95), emissive_strength=0.0)

    # Pure #000000 world background
    scene = bpy.context.scene
    world = bpy.data.worlds.new("IntroWorld")
    scene.world = world
    world.use_nodes = True
    bg = next((n for n in world.node_tree.nodes if n.type == 'BACKGROUND'), None)
    if bg:
        bg.inputs['Color'].default_value = (0.0, 0.0, 0.0, 1.0)
        bg.inputs['Strength'].default_value = 0.0

    # --- Build Robot Subassemblies (authored in assembled pose around origin, centered nicely at y~0.9) ---

    # 1. Core Torso + Chest Bay
    torso_objs = [
        _subsurf(add_box("r_torso_core", 1.38, 1.24, 0.94, armor_mat, pos=(0, 0, 0), bevel=0.18, segs=2), 2),
        _subsurf(add_box("r_torso_belt", 1.18, 0.26, 0.94, armor_trim, pos=(0, -0.46, 0), bevel=0.06, segs=2), 2),
        _subsurf(add_box("r_torso_collar", 0.62, 0.20, 0.56, armor_trim, pos=(0, 0.64, 0), bevel=0.06, segs=2), 2),
        add_box("r_chest_bay", 0.96, 0.52, 0.08, bay_mat, pos=(0, 0.12, 0.41), bevel=0.02, segs=2),
    ]
    torso = join_objects(torso_objs, "Robot_Torso")
    chest_bar = _subsurf(add_box("Robot_ChestBar", 0.62, 0.055, 0.04, chest_glow, pos=(0, 0.96, 0.52), bevel=0.012, segs=1), 2)

    # 2. Front Armor Plate (opens/hovers forward in Chapter 1, closes cleanly over the Arduino heart in Chapter 2)
    front_objs = [
        _subsurf(add_box("r_front_plate", 1.16, 0.72, 0.10, armor_mat, pos=(0, 0, 0), bevel=0.04, segs=2), 2),
        _subsurf(add_box("r_front_vent1", 0.64, 0.045, 0.11, armor_trim, pos=(0, 0.12, 0.015), bevel=0.01, segs=1), 1),
        _subsurf(add_box("r_front_vent2", 0.64, 0.045, 0.11, armor_trim, pos=(0, 0.01, 0.015), bevel=0.01, segs=1), 1),
    ]
    front_plate = join_objects(front_objs, "Robot_FrontPlate")

    # 3. Internal Electronic Heart (Arduino-style blue PCB scaled to fit cleanly inside chest bay)
    pcb_img = make_pcb_texture(
        "intro_uno_tex", w=512, h=384, bg=0x134a9c, trace_col=0x2a6cd0, seed=99, traces=18,
        pads=[(0.12, 0.12, 6), (0.20, 0.12, 6), (0.28, 0.12, 6), (0.36, 0.12, 6), (0.44, 0.12, 6)],
        holes=[(0.08, 0.88, 10), (0.92, 0.88, 10), (0.08, 0.12, 10), (0.92, 0.12, 10)],
        texts=[("PINPILOT", 0.50, 0.56, 36), ("UNO R3", 0.50, 0.34, 24)],
    )
    pcb_objs = [
        add_box("iu_pcb", 0.78, 0.54, 0.045, mats['pcb_blue'], pos=(0, 0, 0), bevel=0.015),
        add_plane("iu_face", 0.74, 0.50, make_tex_mat("M_Intro_PCB", pcb_img, roughness=0.42, coat=0.2), pos=(0, 0, 0.024), normal='+z'),
        add_box("iu_usb", 0.18, 0.16, 0.12, mats['silver'], pos=(-0.30, 0.13, 0.06), bevel=0.015),
        add_box("iu_mcu", 0.38, 0.12, 0.06, mats['ic'], pos=(0.06, -0.06, 0.04), bevel=0.01),
        add_box("iu_hdr1", 0.48, 0.065, 0.08, mats['black'], pos=(0.10, 0.21, 0.05), bevel=0.01),
        add_box("iu_hdr2", 0.48, 0.065, 0.08, mats['black'], pos=(0.10, -0.21, 0.05), bevel=0.01),
    ]
    pcb_heart = join_objects(pcb_objs, "Intro_PCB_Heart")

    # Floating sensor module (Detailed Breadboard with rails, trough, holes, LED & resistor)
    bb_cv = Canvas(512, 192, bg=0xded7c7)
    bb_cv.rect(0, 86, 512, 106, 0xc4baa6)
    bb_cv.line(24, 174, 488, 174, 4.0, 0xb83028)
    bb_cv.line(24, 158, 488, 158, 4.0, 0x1e52a8)
    bb_cv.line(24, 34, 488, 34, 4.0, 0xb83028)
    bb_cv.line(24, 18, 488, 18, 4.0, 0x1e52a8)
    for col in range(28):
        hx = 36 + col * 16.2
        for hy in (174, 158, 138, 124, 110, 82, 68, 54, 34, 18):
            bb_cv.circle(hx, hy, 2.4, 0x2a251d)
    bb_mat = make_tex_mat("M_Intro_BB", bb_cv.to_blender_image("intro_bb_tex"), roughness=0.78, coat=0.0)
    bb_objs = [
        add_box("ibb_body", 0.84, 0.28, 0.10, mats['cream'], pos=(0, 0, 0), bevel=0.02),
        add_plane("ibb_top", 0.80, 0.25, bb_mat, pos=(0, 0, 0.052), normal='+z'),
        add_cyl("ibb_led", 0.032, 0.032, 0.06, eye_cyan, pos=(-0.18, 0.04, 0.09), axis='z', segs=16),
        add_box("ibb_res", 0.10, 0.03, 0.03, mats['res_beige'], pos=(0.12, -0.04, 0.075), bevel=0.008),
    ]
    mini_bb = join_objects(bb_objs, "Intro_MiniBB")

    # 4. Head Shell + Glossy Visor + Glowing Eyes (cleanly layered, zero z-fighting!)
    head_shell = _subsurf(add_box("r_head_shell", 1.94, 1.44, 1.32, armor_mat, pos=(0, 0, -0.04), bevel=0.22, segs=2), 2)
    visor_glass = _subsurf(add_box("r_visor_recess", 1.42, 0.96, 0.14, visor_mat, pos=(0, 0.02, 0.62), bevel=0.10, segs=2), 2)
    head_objs = [
        head_shell,
        visor_glass,
        add_cyl("r_ear_l", 0.32, 0.28, 0.14, armor_trim, pos=(-0.98, 0.04, -0.04), axis='x', segs=28, bevel=0.03),
        add_cyl("r_ear_r", 0.32, 0.28, 0.14, armor_trim, pos=(0.98, 0.04, -0.04), axis='x', segs=28, bevel=0.03),
        add_cyl("r_ear_ring_l", 0.22, 0.22, 0.16, armor_mat, pos=(-0.99, 0.04, -0.04), axis='x', segs=28),
        add_cyl("r_ear_ring_r", 0.22, 0.22, 0.16, armor_mat, pos=(0.99, 0.04, -0.04), axis='x', segs=28),
    ]
    head = join_objects(head_objs, "Robot_Head")

    # Eyes (placed clearly in front of visor front face at z = 0.725)
    eye_l = _subsurf(add_box("Robot_Eye_L", 0.34, 0.30, 0.05, eye_cyan, pos=(-0.29, 2.38, 0.725), bevel=0.06, segs=2), 2)
    eye_r = _subsurf(add_box("Robot_Eye_R", 0.34, 0.30, 0.05, eye_violet, pos=(0.29, 2.38, 0.725), bevel=0.06, segs=2), 2)

    # 5. Arms (Left & Right)
    def make_arm(side_sgn, name):
        arm_objs = [
            add_cyl(f"{name}_sh", 0.16, 0.16, 0.18, armor_trim, pos=(0, 0.30, 0), axis='x', segs=20),
            _subsurf(add_box(f"{name}_up", 0.28, 0.44, 0.30, armor_mat, pos=(side_sgn * 0.10, 0.12, 0), bevel=0.05, segs=2), 2),
            _subsurf(add_box(f"{name}_elb", 0.22, 0.14, 0.22, armor_trim, pos=(side_sgn * 0.10, -0.14, 0), bevel=0.03, segs=2), 1),
            _subsurf(add_box(f"{name}_lo", 0.26, 0.42, 0.28, armor_mat, pos=(side_sgn * 0.10, -0.38, 0.03), bevel=0.05, segs=2), 2),
            _subsurf(add_box(f"{name}_hand", 0.18, 0.16, 0.22, armor_trim, pos=(side_sgn * 0.10, -0.64, 0.05), bevel=0.03, segs=2), 1),
        ]
        return join_objects(arm_objs, name)

    arm_l = make_arm(-1, "Robot_Arm_L")
    arm_r = make_arm(1, "Robot_Arm_R")

    # 6. Legs / Feet (Left & Right) — taller hip overlap so legs seat cleanly into torso
    def make_leg(name):
        leg_objs = [
            _subsurf(add_box(f"{name}_th", 0.36, 0.50, 0.38, armor_mat, pos=(0, 0.34, 0), bevel=0.05, segs=2), 2),
            _subsurf(add_box(f"{name}_ft", 0.48, 0.26, 0.68, armor_mat, pos=(0, 0.04, 0.10), bevel=0.06, segs=2), 2),
            _subsurf(add_box(f"{name}_sole", 0.50, 0.07, 0.70, armor_trim, pos=(0, -0.07, 0.10), bevel=0.02, segs=2), 1),
        ]
        return join_objects(leg_objs, name)

    leg_l = make_leg("Robot_Leg_L")
    leg_r = make_leg("Robot_Leg_R")

    # --- Assembled target positions (PinPilot glTF space) ---
    T_TORSO = (0.0, 0.96, 0.0)
    T_FRONT = (0.0, 0.96, 0.48)
    T_PCB   = (0.0, 1.00, 0.18)
    T_BB    = (0.0, 0.96, 0.08)
    T_HEAD  = (0.0, 2.36, 0.0)
    T_ARML  = (-0.78, 1.12, 0.0)
    T_ARMR  = (0.78, 1.12, 0.0)
    T_LEGL  = (-0.36, 0.10, 0.0)
    T_LEGR  = (0.36, 0.10, 0.0)

    # Disassembled Chapter 1 poses (spread gracefully inside full frame on #000000)
    D_TORSO = (0.0, 1.02, -0.35)
    D_FRONT = (0.0, 0.62, 1.15)
    D_PCB   = (-1.18, 1.32, 0.85)
    D_BB    = (1.18, 0.86, 0.82)
    D_HEAD  = (0.0, 2.75, -0.10)
    D_ARML  = (-2.05, 1.36, 0.25)
    D_ARMR  = (2.05, 1.34, 0.25)
    D_LEGL  = (-0.88, -0.25, 0.42)
    D_LEGR  = (0.88, -0.25, 0.42)

    # Camera setup: 1280x720, 42mm, frames full robot head-to-toe with clean margin
    cam_data = bpy.data.cameras.new("IntroCam")
    cam_data.lens = 42.0
    cam_data.sensor_width = 36.0
    cam = bpy.data.objects.new("IntroCam", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam

    # Dramatic studio rim + key lighting (Cyan left rim + Violet right rim + crisp soft top key)
    def add_light(name, ltype, pos, target, energy, color, size=2.5):
        ld = bpy.data.lights.new(name, type=ltype)
        ld.energy = energy
        ld.color = color
        if ltype == 'AREA':
            ld.size = size
        lo = bpy.data.objects.new(name, ld)
        scene.collection.objects.link(lo)
        lo.location = g2b(*pos)
        lo.rotation_euler = (Vector(g2b(*target)) - lo.location).to_track_quat('-Z', 'Y').to_euler()
        return lo

    add_light("KeyLight", 'AREA', (3.0, 5.2, 5.0), (0, 1.3, 0), 380.0, (1.0, 0.98, 0.96), size=3.5)
    add_light("FillLight", 'AREA', (-4.2, 2.5, 4.2), (0, 1.3, 0), 110.0, (0.85, 0.92, 1.0), size=4.0)
    add_light("CyanRim", 'AREA', (-3.4, 2.8, -2.8), (0, 1.4, 0), 420.0, (0.13, 0.83, 0.93), size=2.4)
    add_light("VioletRim", 'AREA', (3.4, 2.8, -2.8), (0, 1.4, 0), 420.0, (0.66, 0.33, 0.97), size=2.4)

    # Animate all 96 frames cleanly
    TOTAL_FRAMES = 96
    scene.frame_start = 1
    scene.frame_end = TOTAL_FRAMES

    bsdf_cyan = next(n for n in eye_cyan.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf_violet = next(n for n in eye_violet.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf_chest = next(n for n in chest_glow.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')

    for f in range(1, TOTAL_FRAMES + 1):
        p = (f - 1) / (TOTAL_FRAMES - 1)  # 0.0 -> 1.0

        # Chapter 1 drift (0..0.32), Chapter 2 assembly (0.30..0.64), Chapter 3 power-on (0.58..0.79), Hold (0.79..1.0)
        if p <= 0.30:
            asm = 0.0
        elif p >= 0.64:
            asm = 1.0
        else:
            asm = ease_in_out_cubic((p - 0.30) / 0.34)

        hover = (1.0 - asm) * 0.08 * math.sin(p * math.pi * 4.0)

        def lerp3(a, b, t):
            return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)

        # Subassemblies
        _set_keyframe_loc_rot(torso, f, lerp3(D_TORSO, T_TORSO, asm), (0, (1 - asm) * 0.25, 0))
        _set_keyframe_loc_rot(front_plate, f, lerp3(D_FRONT, T_FRONT, asm), ((1 - asm) * -0.15, (1 - asm) * 0.20, 0))
        _set_keyframe_loc_rot(pcb_heart, f, lerp3(D_PCB, T_PCB, asm), ((1 - asm) * 0.25, (1 - asm) * -0.45, (1 - asm) * 0.18))
        _set_keyframe_loc_rot(mini_bb, f, lerp3(D_BB, T_BB, asm), ((1 - asm) * -0.22, (1 - asm) * 0.42, (1 - asm) * -0.15))

        # Head settles slightly after torso
        asm_h = ease_in_out_cubic((p - 0.34) / 0.32) if p > 0.34 else 0.0
        _set_keyframe_loc_rot(head, f, (lerp3(D_HEAD, T_HEAD, asm_h)[0], lerp3(D_HEAD, T_HEAD, asm_h)[1] + hover, lerp3(D_HEAD, T_HEAD, asm_h)[2]),
                              (0, (1 - asm_h) * -0.28, 0))

        # Arms & legs lock in smoothly
        asm_l = ease_in_out_cubic((p - 0.28) / 0.34) if p > 0.28 else 0.0
        _set_keyframe_loc_rot(arm_l, f, lerp3(D_ARML, T_ARML, asm_l), ((1 - asm_l) * 0.2, 0, (1 - asm_l) * 0.35))
        _set_keyframe_loc_rot(arm_r, f, lerp3(D_ARMR, T_ARMR, asm_l), ((1 - asm_l) * -0.2, 0, (1 - asm_l) * -0.35))
        _set_keyframe_loc_rot(leg_l, f, lerp3(D_LEGL, T_LEGL, asm_l), ((1 - asm_l) * 0.18, 0, 0))
        _set_keyframe_loc_rot(leg_r, f, lerp3(D_LEGR, T_LEGR, asm_l), ((1 - asm_l) * -0.18, 0, 0))

        # Eyes follow head position!
        h_loc = lerp3(D_HEAD, T_HEAD, asm_h)
        h_yaw = (1 - asm_h) * -0.28
        cy, sy = math.cos(h_yaw), math.sin(h_yaw)
        for eye_obj, ex in ((eye_l, -0.29), (eye_r, 0.29)):
            ez = 0.725
            wx = h_loc[0] + ex * cy + ez * sy
            wz = h_loc[2] - ex * sy + ez * cy
            _set_keyframe_loc_rot(eye_obj, f, (wx, h_loc[1] + 0.02 + hover, wz), (0, h_yaw, 0))

        # Chest bar follows torso
        t_loc = lerp3(D_TORSO, T_TORSO, asm)
        t_yaw = (1 - asm) * 0.25
        _set_keyframe_loc_rot(chest_bar, f, (t_loc[0] + 0.52 * math.sin(t_yaw), t_loc[1] - 0.16, t_loc[2] + 0.52 * math.cos(t_yaw)), (0, t_yaw, 0))

        # Power-on emissive & base color ramp (0.58 -> 0.78) — dark visor when off, vivid cyan/violet when on
        pwr = 0.0 if p < 0.58 else (1.0 if p > 0.78 else ease_in_out_cubic((p - 0.58) / 0.20))
        eye_strength = pwr * 1.25
        chest_strength = pwr * 1.35
        bsdf_cyan.inputs['Base Color'].default_value = (0.01 + 0.02 * pwr, 0.012 + 0.76 * pwr, 0.018 + 0.94 * pwr, 1.0)
        bsdf_cyan.inputs['Base Color'].keyframe_insert(data_path="default_value", frame=f)
        bsdf_violet.inputs['Base Color'].default_value = (0.01 + 0.50 * pwr, 0.012 + 0.12 * pwr, 0.018 + 0.96 * pwr, 1.0)
        bsdf_violet.inputs['Base Color'].keyframe_insert(data_path="default_value", frame=f)
        bsdf_chest.inputs['Base Color'].default_value = (0.02 + 0.03 * pwr, 0.03 + 0.75 * pwr, 0.04 + 0.91 * pwr, 1.0)
        bsdf_chest.inputs['Base Color'].keyframe_insert(data_path="default_value", frame=f)
        bsdf_cyan.inputs['Emission Strength'].default_value = eye_strength
        bsdf_cyan.inputs['Emission Strength'].keyframe_insert(data_path="default_value", frame=f)
        bsdf_violet.inputs['Emission Strength'].default_value = eye_strength
        bsdf_violet.inputs['Emission Strength'].keyframe_insert(data_path="default_value", frame=f)
        bsdf_chest.inputs['Emission Strength'].default_value = chest_strength
        bsdf_chest.inputs['Emission Strength'].keyframe_insert(data_path="default_value", frame=f)

        # Camera smooth orbit/dolly from wide 3/4 view (Chapter 1) -> centered full-body heroic shot (Chapter 3 hold)
        cam_t = ease_in_out_cubic(min(1.0, p / 0.80))
        cam_pos = lerp3((2.4, 2.2, 9.6), (0.35, 1.85, 8.6), cam_t)
        cam_tgt = lerp3((0.0, 1.38, 0.0), (0.0, 1.48, 0.0), cam_t)
        cam.location = g2b(*cam_pos)
        cam.rotation_euler = (Vector(g2b(*cam_tgt)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
        cam.keyframe_insert(data_path="location", frame=f)
        cam.keyframe_insert(data_path="rotation_euler", frame=f)


def render_intro_outputs(out_dir=r"d:\PinPilot\public"):
    build_intro_scene()
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE'
    scene.render.film_transparent = False
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720
    scene.render.resolution_percentage = 100
    if hasattr(scene.eevee, 'taa_render_samples'):
        scene.eevee.taa_render_samples = 24
    try:
        scene.view_settings.view_transform = 'AgX'
        scene.view_settings.look = 'AgX - Medium High Contrast'
        scene.view_settings.exposure = 0.25
    except Exception:
        scene.view_settings.exposure = 0.25

    # 1. Render Frame 1 as scroll-poster.png
    scene.frame_set(1)
    scene.render.image_settings.media_type = 'IMAGE'
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    scene.render.filepath = os.path.join(out_dir, "scroll-poster.png")
    bpy.ops.render.render(write_still=True)

    # 2. Render Frame 96 as scroll-end.png
    scene.frame_set(96)
    scene.render.filepath = os.path.join(out_dir, "scroll-end.png")
    bpy.ops.render.render(write_still=True)

    # 3. Render Animation 1..96 as scroll.mp4 (H264 MPEG4, gopsize=4 for instant scroll scrubbing)
    scene.render.fps = 24
    scene.render.image_settings.media_type = 'VIDEO'
    scene.render.image_settings.file_format = 'FFMPEG'
    scene.render.ffmpeg.format = 'MPEG4'
    scene.render.ffmpeg.codec = 'H264'
    scene.render.ffmpeg.constant_rate_factor = 'HIGH'
    scene.render.ffmpeg.gopsize = 4
    scene.render.ffmpeg.audio_codec = 'NONE'
    scene.render.filepath = os.path.join(out_dir, "scroll.mp4")
    bpy.ops.render.render(animation=True)
    # Restore IMAGE media_type cleanly
    scene.render.image_settings.media_type = 'IMAGE'
    print("Intro video & posters rendered successfully!")
