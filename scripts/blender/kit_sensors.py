"""High-realism Blender generators for Kit Sensors & Inputs:
dht, hcsr, ldr, joystick, ir, button, pot.
"""
import math
import os
import bpy
from common import (
    clear_scene, g2b, rot_g2b, get_mats, make_mat, make_tex_mat,
    add_box, add_cyl, add_sphere, add_lathe, add_plane,
    add_pin_header, add_mounting_holes, add_mini_cap, add_mini_resistor, add_smd_parts,
    join_objects, export_glb, render_studio_thumb, hex_rgb,
)
from textures import Canvas, make_pcb_texture


def build_dht(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    # PCB: [-0.53..+0.53, 0.22..0.32, -0.41..+0.41] (1.04 x 0.08 x 0.80 centered at y=0.27)
    add_box("dht_pcb", 1.04, 0.08, 0.80, mats['pcb_blue'], pos=(0, 0.27, 0), bevel=0.02)
    pcb_img = make_pcb_texture(
        "dht_pcb_tex", w=512, h=400, bg=0x164a96, seed=12, traces=10,
        pads=[(0.26, 0.10, 9), (0.50, 0.10, 9), (0.74, 0.10, 9)],
        holes=[(0.10, 0.88, 12), (0.90, 0.88, 12), (0.10, 0.12, 12), (0.90, 0.12, 12)],
        outlines=[(0.16, 0.26, 0.84, 0.84)],
        texts=[("DHT11", 0.50, 0.22, 24), ("VCC  DATA  GND", 0.50, 0.15, 13)],
    )
    add_plane("dht_pcb_top", 1.00, 0.76, make_tex_mat("M_DHT_PCB", pcb_img, roughness=0.45, coat=0.14), pos=(0, 0.312, 0), normal='+y')
    add_mounting_holes("dht_mh", [(-0.42, -0.30), (0.42, -0.30), (-0.42, 0.31), (0.42, 0.31)], 0.312, 0.08, 0.042, mats)

    # SMD cap & pull-up resistor
    add_smd_parts("dht_smd", [('cap', -0.28, -0.26, 0), ('res', 0.28, -0.26, 1.57), ('led_g', 0.38, 0.10, 0)], 0.312, mats=mats)

    # Vented blue DHT11 sensor housing: [-0.34..+0.34, 0.31..1.17, -0.16..+0.13]
    add_box("dht_base_rim", 0.66, 0.06, 0.28, mats['dht_blue'], pos=(0, 0.34, -0.015), bevel=0.015)
    # Side & back walls + top cap around recessed dark cavity
    add_box("dht_back", 0.64, 0.82, 0.14, mats['dht_blue'], pos=(0, 0.75, -0.085), bevel=0.03)
    add_box("dht_top", 0.64, 0.08, 0.24, mats['dht_blue'], pos=(0, 1.12, -0.025), bevel=0.025)
    add_box("dht_wall_l", 0.07, 0.78, 0.24, mats['dht_blue'], pos=(-0.285, 0.74, -0.025), bevel=0.02)
    add_box("dht_wall_r", 0.07, 0.78, 0.24, mats['dht_blue'], pos=(0.285, 0.74, -0.025), bevel=0.02)
    # Dark interior sensor core visible behind vents
    add_box("dht_core", 0.48, 0.68, 0.06, mats['dark'], pos=(0, 0.74, 0.02))
    # Front vented grille (5 vertical + 6 horizontal bars)
    for i in range(5):
        vx = -0.20 + i * 0.10
        add_box(f"dht_gv_{i}", 0.022, 0.68, 0.028, mats['dht_blue'], pos=(vx, 0.74, 0.088), bevel=0.005)
    for j in range(6):
        vy = 0.44 + j * 0.12
        add_box(f"dht_gh_{j}", 0.50, 0.022, 0.028, mats['dht_blue'], pos=(0, vy, 0.088), bevel=0.005)
    # Crisp DHT11 front housing badge
    lbl_cv = Canvas(192, 64, bg=0x237ac6)
    lbl_cv.text("DHT11", 96, 32, 30, color=0xf4f8ff)
    add_plane("dht_front_lbl", 0.28, 0.08, make_tex_mat("M_DHT_Lbl", lbl_cv.to_blender_image("dht_lbl_tex"), roughness=0.35), pos=(0, 0.35, 0.127), normal='+z')

    # 3 pins (VCC, DATA, GND) at x=[-0.25, 0, +0.25], y=0.11..0.54, z=+0.33
    add_pin_header("dht_hdr", [-0.25, 0.0, 0.25], 0.31, 0.33, top_h=0.10, up_h=0.10, down_h=0.16, pin_w=0.046, base_d=0.12, mats=mats)

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "DHT11")
    export_glb(os.path.join(out_dir_glb, "dht.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "dht.webp"), dir_gltf=(0.72, 0.58, 1.25))


def build_hcsr(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    # PCB: [-0.89..+0.89, 0.67..1.63, -0.06..+0.06] (1.76 x 0.95 x 0.10 centered at y=1.15, z=0)
    add_box("hcsr_pcb", 1.76, 0.95, 0.10, mats['pcb_blue'], pos=(0, 1.15, 0), bevel=0.025)
    pcb_img = make_pcb_texture(
        "hcsr_pcb_tex", w=700, h=380, bg=0x164a96, seed=22, traces=14,
        pads=[(0.286, 0.08, 8), (0.429, 0.08, 8), (0.571, 0.08, 8), (0.714, 0.08, 8)],
        holes=[(0.06, 0.10, 12), (0.94, 0.10, 12), (0.06, 0.90, 12), (0.94, 0.90, 12)],
        texts=[("HC-SR04", 0.50, 0.90, 26), ("T", 0.26, 0.52, 24), ("R", 0.74, 0.52, 24), ("VCC TRIG ECHO GND", 0.50, 0.14, 14)],
    )
    add_plane("hcsr_pcb_front", 1.72, 0.91, make_tex_mat("M_HCSR_PCB", pcb_img, roughness=0.45, coat=0.14), pos=(0, 1.15, 0.052), normal='+z')

    # Mounting holes
    for hx in (-0.78, 0.78):
        for hy in (0.76, 1.54):
            add_lathe(f"hc_mh_{hx}_{hy}", [(0.042, -0.054), (0.072, -0.054), (0.072, 0.054), (0.042, 0.054)], mats['gold'], pos=(hx, hy, 0), axis='z', segs=18)
            add_cyl(f"hc_mhb_{hx}_{hy}", 0.040, 0.040, 0.11, mats['dark'], pos=(hx, hy, 0), axis='z', segs=16)

    # Dual brushed aluminum transducer cans: [-0.75..-0.09] and [+0.09..+0.75], y=[0.88..1.55], z=[0..0.36]
    # Center x = ±0.42, y = 1.215, radius = 0.325
    mesh_cv = Canvas(256, 256, bg=0x171a20)
    for r in range(28, 120, 24):
        mesh_cv.ring(128, 128, r - 2.5, r + 2.5, 0xc8d0da, 0.55)
    for k in range(10, 250, 14):
        mesh_cv.line(k, 10, k, 246, 2.2, 0x9aa2ad, 0.42)
        mesh_cv.line(10, k, 246, k, 2.2, 0x9aa2ad, 0.42)
    mesh_cv.circle(128, 128, 22, 0xbec6d0, 0.75)
    mesh_mat = make_tex_mat("M_HCSR_Mesh", mesh_cv.to_blender_image("hcsr_mesh_tex"), roughness=0.45, metallic=0.45)

    can_prof = [(0.31, 0.04), (0.31, 0.27), (0.328, 0.285), (0.328, 0.33), (0.31, 0.345), (0.275, 0.345), (0.265, 0.325), (0.265, 0.29)]
    for cx in (-0.42, 0.42):
        add_cyl(f"hc_collar_{cx}", 0.325, 0.325, 0.05, mats['dark'], pos=(cx, 1.215, 0.045), axis='z', segs=32)
        add_lathe(f"hc_can_{cx}", can_prof, mats['silver'], pos=(cx, 1.215, 0.0), axis='z', segs=36)
        add_cyl(f"hc_cone_{cx}", 0.14, 0.04, 0.08, mats['silver'], pos=(cx, 1.215, 0.26), axis='z', segs=24)
        add_plane(f"hc_grille_{cx}", 0.52, 0.52, mesh_mat, pos=(cx, 1.215, 0.305), normal='+z')

    # 4.000 MHz silver quartz crystal + backside 3 ICs
    add_lathe("hc_xtal", [(0.0, 0.0), (0.085, 0.0), (0.085, 0.11), (0.068, 0.14), (0.0, 0.14)], mats['silver'], pos=(0, 1.00, 0.04), axis='z', segs=20)
    for ix in (-0.48, 0.0, 0.48):
        add_box(f"hc_ic_{ix}", 0.34, 0.22, 0.05, mats['ic'], pos=(ix, 1.15, -0.075), bevel=0.008)

    # 4 pins down: [-0.375, -0.125, +0.125, +0.375], y=0.17..0.70, z=0
    add_box("hc_hdr_blk", 0.96, 0.10, 0.12, mats['black'], pos=(0, 0.64, 0), bevel=0.015)
    for i, px in enumerate([-0.375, -0.125, 0.125, 0.375]):
        add_box(f"hc_pin_{i}", 0.046, 0.48, 0.046, mats['gold'], pos=(px, 0.43, 0), bevel=0.005)
        add_cyl(f"hc_tip_{i}", 0.030, 0.004, 0.05, mats['gold'], pos=(px, 0.17, 0), axis='y', segs=4)

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "HC_SR04")
    export_glb(os.path.join(out_dir_glb, "hcsr.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "hcsr.webp"), dir_gltf=(0.62, 0.45, 1.25))


def build_ldr(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    # Ceramic disc [-0.31..+0.31, 0.64..1.26, -0.05..+0.05] centered at (0, 0.95, 0)
    disc_prof = [(0.0, -0.036), (0.28, -0.036), (0.305, -0.02), (0.305, 0.02), (0.28, 0.036), (0.0, 0.036)]
    add_lathe("ldr_disc", disc_prof, mats['ceramic'], pos=(0, 0.95, 0), axis='z', segs=36)

    cv = Canvas(256, 256, bg=0xebe3d0)
    cv.ring(128, 128, 118, 126, 0x8a7e64)
    cv.polyline([(60, 58), (60, 96)], 12, 0xb8bcc2)
    cv.polyline([(196, 58), (196, 96)], 12, 0xb8bcc2)
    cv.polyline([(60, 96), (86, 178), (108, 126), (128, 178), (148, 126), (170, 178), (196, 96)], 8.5, 0x8c3a1a)
    ldr_mat = make_tex_mat("M_LDR_Face", cv.to_blender_image("ldr_face_tex"), roughness=0.20, coat=0.75, coat_rough=0.08)
    add_plane("ldr_face", 0.54, 0.54, ldr_mat, pos=(0, 0.95, 0.038), normal='+z')

    # 2 formed tinned leads at x = ±0.12, y = 0.0..0.64
    for s in (-1, 1):
        add_cyl(f"ldr_leg_{s}", 0.022, 0.022, 0.65, mats['tin'], pos=(s * 0.12, 0.325, 0), axis='y', segs=12)
        add_cyl(f"ldr_sh_{s}", 0.030, 0.030, 0.08, mats['tin'], pos=(s * 0.12, 0.62, 0), axis='y', segs=12)

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "LDR_GL5528")
    export_glb(os.path.join(out_dir_glb, "ldr.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "ldr.webp"), dir_gltf=(0.65, 0.45, 1.25))


def build_joystick(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    # PCB: [-0.77..+0.77, 0.32..0.40, -0.65..+0.65] (1.50 x 0.07 x 1.26 at y=0.36)
    add_box("joy_pcb", 1.50, 0.07, 1.26, mats['pcb_black'], pos=(0, 0.36, 0), bevel=0.02)
    pcb_img = make_pcb_texture(
        "joy_pcb_tex", w=512, h=420, bg=0x11151d, trace_col=0x263246, seed=31, traces=10,
        pads=[(0.30, 0.14, 7), (0.40, 0.14, 7), (0.50, 0.14, 7), (0.60, 0.14, 7), (0.70, 0.14, 7)],
        holes=[(0.07, 0.10, 12), (0.93, 0.10, 12), (0.07, 0.90, 12), (0.93, 0.90, 12)],
        texts=[("KY-023", 0.50, 0.88, 22), ("GND +5V VRx VRy SW", 0.50, 0.07, 12)],
    )
    add_plane("joy_pcb_top", 1.46, 1.22, make_tex_mat("M_Joy_PCB", pcb_img, roughness=0.45, coat=0.14), pos=(0, 0.397, 0), normal='+y')
    add_mounting_holes("joy_mh", [(-0.65, -0.52), (0.65, -0.52), (-0.65, 0.52), (0.65, 0.52)], 0.397, 0.07, 0.042, mats)

    # Metal gimbal housing, conical ribbed rubber dust boot & 2 side potentiometers (centered around z = -0.08)
    add_box("joy_gimbal_base", 0.84, 0.14, 0.84, mats['dark'], pos=(0, 0.46, -0.08), bevel=0.02)
    add_box("joy_gimbal_metal", 0.62, 0.04, 0.62, mats['steel'], pos=(0, 0.54, -0.08), bevel=0.01)
    add_cyl("joy_dome_ring", 0.25, 0.29, 0.07, mats['dark'], pos=(0, 0.56, -0.08), axis='y', segs=24)
    # Inner spherical gimbal ball socket + pleated rubber dust boot filling opening up to shaft
    add_sphere("joy_ball_socket", 0.175, mats['charcoal'], pos=(0, 0.54, -0.08), segs=20, rings=12)
    boot_prof = [
        (0.28, 0.57), (0.24, 0.60), (0.26, 0.625), (0.21, 0.65),
        (0.23, 0.675), (0.17, 0.70), (0.13, 0.72), (0.09, 0.71), (0.09, 0.58),
    ]
    add_lathe("joy_dust_boot", boot_prof, mats['rubber'], pos=(0, 0, -0.08), axis='y', segs=28)
    for s in (-1, 1):
        add_box(f"joy_pot_{s}", 0.16, 0.18, 0.32, mats['pcb_green'], pos=(s * 0.45, 0.49, -0.08), bevel=0.015)
        add_box(f"joy_potsl_{s}", 0.04, 0.06, 0.14, mats['silver'], pos=(s * 0.54, 0.49, -0.08))
    # Rear tactile SW switch
    add_box("joy_sw", 0.22, 0.10, 0.22, mats['dark'], pos=(0, 0.44, -0.54), bevel=0.01)
    add_cyl("joy_sw_cap", 0.06, 0.06, 0.06, mats['silver'], pos=(0, 0.51, -0.54), axis='y', segs=12)

    # 5 right-angle pins at x=[-0.30, -0.15, 0, +0.15, +0.30], y=0.05..0.50, z=+0.45
    xs = [-0.30, -0.15, 0.0, 0.15, 0.30]
    add_box("joy_hdr_blk", 0.82, 0.12, 0.12, mats['black'], pos=(0, 0.45, 0.45), bevel=0.015)
    for i, px in enumerate(xs):
        add_box(f"joy_pv_{i}", 0.042, 0.42, 0.042, mats['gold'], pos=(px, 0.26, 0.45), bevel=0.004)
        add_box(f"joy_pf_{i}", 0.042, 0.042, 0.18, mats['gold'], pos=(px, 0.45, 0.53), bevel=0.004)

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "Joystick_Base")

    # Separate child `stick_cap` pivoted at gimbal center (0, 0.448, -0.08)
    cap_objs = []
    # Extended shaft + spherical ball base seated deeply inside dome/dust boot (zero detachment at +-16 deg tilt)
    cap_objs.append(add_sphere("sc_ball", 0.11, mats['charcoal'], pos=(0, 0.448, -0.08), segs=18, rings=12))
    cap_objs.append(add_cyl("sc_shaft", 0.072, 0.078, 0.38, mats['black'], pos=(0, 0.448 + 0.17, -0.08), axis='y', segs=20))
    cap_prof = [(0.0, 0.32), (0.24, 0.32), (0.29, 0.34), (0.31, 0.40), (0.31, 0.48), (0.28, 0.55), (0.18, 0.59), (0.0, 0.58)]
    cap_objs.append(add_lathe("sc_mushroom", cap_prof, mats['rubber'], pos=(0, 0.448, -0.08), axis='y', segs=32))
    # Subtle grip ring around edge
    for k in range(16):
        a = (k / 16.0) * math.pi * 2.0
        cap_objs.append(add_box(f"sc_rib_{k}", 0.025, 0.08, 0.025, mats['dark'],
                                pos=(math.cos(a) * 0.305, 0.448 + 0.44, -0.08 + math.sin(a) * 0.305), rot=(0, -a, 0)))
    sc = join_objects(cap_objs, "stick_cap")
    bpy.ops.object.select_all(action='DESELECT')
    sc.select_set(True)
    bpy.context.view_layer.objects.active = sc
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    # Shift object origin to exact gimbal center (0, 0.448, -0.08)
    pivot_b = g2b(0, 0.448, -0.08)
    for v in sc.data.vertices:
        v.co.x -= pivot_b[0]
        v.co.y -= pivot_b[1]
        v.co.z -= pivot_b[2]
    sc.location = pivot_b

    export_glb(os.path.join(out_dir_glb, "joystick.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "joystick.webp"), dir_gltf=(0.72, 0.58, 1.25))


def build_ir(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    # 1. IR Receiver Module at x=[+0.37..+1.06, 0.31..0.74, -0.31..+0.29], centered at (0.72, 0.36, -0.02)
    add_box("ir_pcb", 0.66, 0.07, 0.56, mats['pcb_black'], pos=(0.72, 0.36, -0.02), bevel=0.018)
    pcb_img = make_pcb_texture(
        "ir_pcb_tex", w=256, h=200, bg=0x11151d, trace_col=0x263246, seed=41, traces=6,
        pads=[(0.32, 0.14, 7), (0.50, 0.14, 7), (0.68, 0.14, 7)],
        texts=[("VS1838", 0.50, 0.84, 16), ("OUT GND VCC", 0.50, 0.24, 12)],
    )
    add_plane("ir_pcb_top", 0.62, 0.52, make_tex_mat("M_IR_PCB", pcb_img, roughness=0.45, coat=0.14), pos=(0.72, 0.397, -0.02), normal='+y')
    # VS1838B metal cage + dark IR dome
    add_box("ir_cage", 0.30, 0.30, 0.24, mats['silver'], pos=(0.72, 0.55, -0.06), bevel=0.025)
    add_sphere("ir_dome", 0.105, mats['ir_lens'], pos=(0.72, 0.56, 0.065), segs=24, rings=16)
    add_smd_parts("ir_smd", [('res', 0.50, 0.12, 0), ('led_r', 0.92, -0.16, 0)], 0.397, mats=mats)
    # 3 pins: OUT, GND, VCC at x=[+0.60, +0.72, +0.84], y=0.05..0.40, z=+0.23
    add_pin_header("ir_hdr", [0.60, 0.72, 0.84], 0.39, 0.23, top_h=0.09, up_h=0.0, down_h=0.34, pin_w=0.042, base_d=0.11, mats=mats, tip=False)

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "IR_Receiver")

    # 2. Separate child `ir_remote` at x=[-1.06..-0.04, 0.50..1.28, -0.92..+0.92]
    rem_objs = []
    rem_objs.append(add_box("rem_body", 0.72, 0.16, 1.76, mats['dark'], pos=(0, 0, 0), bevel=0.045))
    rem_objs.append(add_box("rem_face", 0.58, 0.03, 1.48, mats['charcoal'], pos=(0, 0.082, 0.04), bevel=0.015))
    rem_objs.append(add_sphere("rem_led", 0.065, mats['ir_lens'], pos=(0, 0.02, -0.88), segs=16, rings=12))
    # 17 tactile buttons (3x5 grid + power/menu)
    btn_cols = [mats['red'], mats['blue'], mats['green'], mats['yellow'], mats['white']]
    for r in range(5):
        for c in range(3):
            bm = mats['red'] if (r == 0 and c == 0) else (mats['blue'] if r == 2 and c == 1 else mats['charcoal'])
            if r == 0 and c == 2:
                bm = mats['green']
            bx = -0.18 + c * 0.18
            bz = -0.52 + r * 0.26
            rem_objs.append(add_cyl(f"rem_b_{r}_{c}", 0.068, 0.062, 0.04, bm, pos=(bx, 0.105, bz), axis='y', segs=18, bevel=0.008))
    rem = join_objects(rem_objs, "ir_remote")
    rem.location = g2b(-0.55, 0.84, 0.0)
    rem.rotation_euler = rot_g2b(0.40, 0.18, 0.06)

    export_glb(os.path.join(out_dir_glb, "ir.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "ir.webp"), dir_gltf=(0.70, 0.62, 1.25))


def build_button(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    # Bounds: [-0.32..+0.32, 0.23..0.62, -0.32..+0.32]
    add_box("btn_base", 0.60, 0.18, 0.60, mats['dark'], pos=(0, 0.33, 0), bevel=0.03)
    add_box("btn_plate", 0.56, 0.035, 0.56, mats['steel'], pos=(0, 0.435, 0), bevel=0.015)
    for rx in (-0.23, 0.23):
        for rz in (-0.23, 0.23):
            add_cyl(f"btn_riv_{rx}_{rz}", 0.028, 0.028, 0.02, mats['dark'], pos=(rx, 0.455, rz), axis='y', segs=12)
    # Collar + blue/charcoal plunger
    add_cyl("btn_collar", 0.19, 0.20, 0.05, mats['steel'], pos=(0, 0.475, 0), axis='y', segs=28)
    cap_mat = make_mat("M_Btn_Cap", (0.12, 0.40, 0.82), roughness=0.20, coat=0.80, coat_rough=0.08)
    add_lathe("btn_cap", [(0.0, 0.49), (0.165, 0.49), (0.165, 0.585), (0.145, 0.61), (0.10, 0.605), (0.0, 0.598)],
              cap_mat, pos=(0, 0, 0), axis='y', segs=32)
    # 4 gull-wing tinned legs at (±0.22, 0..0.28, ±0.18)
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * 0.22, sz * 0.18
            add_box(f"btn_sh_{sx}_{sz}", 0.045, 0.12, 0.06, mats['tin'], pos=(sx * 0.27, 0.36, z), bevel=0.006)
            add_box(f"btn_leg_{sx}_{sz}", 0.042, 0.27, 0.036, mats['tin'], pos=(x, 0.135, z), bevel=0.005)
            add_box(f"btn_foot_{sx}_{sz}", 0.07, 0.025, 0.036, mats['tin'], pos=(x + sx * 0.02, 0.0125, z))

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "Tactile_Button")
    export_glb(os.path.join(out_dir_glb, "button.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "button.webp"), dir_gltf=(0.75, 0.60, 1.15))


def build_pot(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    # Bounds: [-0.40..+0.40, 0.22..0.80, -0.26..+0.26]
    add_box("pot_body", 0.74, 0.42, 0.48, mats['pot_blue'], pos=(0, 0.44, 0), bevel=0.04)
    # Side metal brackets & corner feet
    for s in (-1, 1):
        add_box(f"pot_brk_{s}", 0.022, 0.34, 0.12, mats['silver'], pos=(s * 0.375, 0.44, 0))
        add_box(f"pot_brkt_{s}", 0.06, 0.022, 0.12, mats['silver'], pos=(s * 0.35, 0.615, 0))
        for sz in (-0.17, 0.17):
            add_cyl(f"pot_ft_{s}_{sz}", 0.038, 0.038, 0.04, mats['pot_blue'], pos=(s * 0.28, 0.22, sz), axis='y', segs=12)

    # Cream knurled rotor with Phillips slot
    add_cyl("pot_ring", 0.215, 0.215, 0.04, mats['silver'], pos=(0, 0.66, 0), axis='y', segs=28)
    add_cyl("pot_rotor1", 0.20, 0.20, 0.05, mats['cream'], pos=(0, 0.68, 0), axis='y', segs=32, bevel=0.008)
    add_cyl("pot_rotor2", 0.165, 0.165, 0.065, mats['cream'], pos=(0, 0.72, 0), axis='y', segs=32, bevel=0.008)
    for k in range(16):
        a = (k / 16.0) * math.pi * 2.0
        add_box(f"pot_rib_{k}", 0.024, 0.06, 0.024, mats['cream'], pos=(math.cos(a) * 0.168, 0.72, math.sin(a) * 0.168), rot=(0, -a, 0))
    add_box("pot_sl1", 0.21, 0.024, 0.042, mats['dark'], pos=(0, 0.758, 0))
    add_box("pot_sl2", 0.042, 0.024, 0.21, mats['dark'], pos=(0, 0.758, 0))

    # Crisp "103" marking on front
    cv = Canvas(128, 64, bg=0x1c57ae)
    cv.text("103", 64, 32, 34, color=0xf4f8ff)
    add_plane("pot_lbl", 0.32, 0.16, make_tex_mat("M_Pot_Lbl", cv.to_blender_image("pot_lbl_tex"), roughness=0.4), pos=(0, 0.44, 0.242), normal='+z')

    # 3 pins at x=[-0.25, 0, +0.25], y=0..0.48, z=0
    for i, px in enumerate([-0.25, 0.0, 0.25]):
        add_box(f"pot_pin_{i}", 0.046, 0.48, 0.046, mats['tin'], pos=(px, 0.24, 0), bevel=0.005)
        add_box(f"pot_sh_{i}", 0.08, 0.04, 0.08, mats['tin'], pos=(px, 0.30, 0))

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "Potentiometer_3362")
    export_glb(os.path.join(out_dir_glb, "pot.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "pot.webp"), dir_gltf=(0.72, 0.60, 1.15))
