"""High-realism Blender generators for Kit Actuators, Buzzers, Displays & ICs:
servo, relay, motor, buzzer-on, buzzer-passive, seg1, seg4, chip.
"""
import math
import os
import bpy
import bmesh
from common import (
    clear_scene, g2b, rot_g2b, get_mats, make_mat, make_tex_mat,
    add_box, add_cyl, add_lathe, add_tube, add_extrude_poly, add_plane,
    add_pin_header, add_mounting_holes, add_mini_resistor, add_smd_parts,
    join_objects, export_glb, render_studio_thumb,
)
from textures import Canvas, make_pcb_texture


def _reorigin(obj, pivot_gltf):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    pb = g2b(*pivot_gltf)
    for v in obj.data.vertices:
        v.co.x -= pb[0]
        v.co.y -= pb[1]
        v.co.z -= pb[2]
    obj.location = pb


def build_servo(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    # Bounds: [-0.57..+0.57, 0..1.20, -0.43..+0.43], plug [+0.55..+0.87, 0..0.19, -0.59..-0.29]
    # Body centered around x=0, grounded flush on ESD mat (y=0.01..0.72); output shaft at x=-0.056, z=0!
    add_box("srv_lower", 0.64, 0.71, 0.48, mats['servo_blue'], pos=(0, 0.365, 0), bevel=0.04)
    add_box("srv_upper", 0.64, 0.36, 0.48, mats['servo_blue'], pos=(0, 0.89, 0), bevel=0.04)
    add_box("srv_seam", 0.65, 0.03, 0.49, mats['pcb_blue'], pos=(0, 0.71, 0), bevel=0.01)

    # Mounting ears with brass eyelets and Phillips screws
    for s in (-1, 1):
        add_box(f"srv_ear_{s}", 0.28, 0.07, 0.46, mats['servo_blue'], pos=(s * 0.42, 0.85, 0), bevel=0.02)
        add_lathe(f"srv_eye_{s}", [(0.042, -0.04), (0.072, -0.04), (0.072, 0.04), (0.042, 0.04)], mats['brass'], pos=(s * 0.49, 0.85, 0), axis='y', segs=18)
        add_cyl(f"srv_scr_{s}", 0.035, 0.035, 0.025, mats['silver'], pos=(s * 0.49, 0.898, 0), axis='y', segs=14)

    # Front SG90 label
    cv = Canvas(256, 128, bg=0x1e6bb8)
    cv.text("SG90", 128, 84, 42, color=0xf4f8ff)
    cv.text("Micro Servo 9g", 128, 36, 20, color=0xdbeafe)
    add_plane("srv_lbl", 0.46, 0.23, make_tex_mat("M_SRV_Lbl", cv.to_blender_image("srv_lbl_tex"), roughness=0.35), pos=(0, 0.46, 0.242), normal='+z')

    # Gearbox cap + output spline centered at x = -0.056, z = 0
    add_cyl("srv_gear_big", 0.22, 0.22, 0.10, mats['servo_blue'], pos=(-0.056, 1.11, 0), axis='y', segs=28, bevel=0.015)
    add_cyl("srv_gear_sm", 0.12, 0.12, 0.10, mats['servo_blue'], pos=(0.14, 1.09, 0), axis='y', segs=20, bevel=0.01)
    add_cyl("srv_shaft", 0.095, 0.095, 0.09, mats['white'], pos=(-0.056, 1.18, 0), axis='y', segs=24)

    # 3-wire cable to Dupont plug at x=[+0.55..+0.87], y=0..0.19, z=[-0.59..-0.29]
    wire_specs = [
        (-0.50, mats['brown'], -0.02),
        (-0.44, mats['red'], 0.0),
        (-0.38, mats['orange'], 0.02),
    ]
    for i, (pz, wm, dz) in enumerate(wire_specs):
        pts = [(-0.20, 0.30, -0.22), (-0.30, 0.15, -0.34 + dz), (-0.05, 0.06, -0.44 + dz), (0.35, 0.06, pz), (0.62, 0.095, pz)]
        add_tube(f"srv_wire_{i}", pts, 0.026, wm, segs_per_span=6, ring_segs=10)
    add_box("srv_plug", 0.30, 0.16, 0.24, mats['black'], pos=(0.71, 0.095, -0.44), bevel=0.02)
    for i, pz in enumerate([-0.50, -0.44, -0.38]):
        add_box(f"srv_con_{i}", 0.04, 0.055, 0.036, mats['gold'], pos=(0.865, 0.095, pz))

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "Servo_Body")

    # Separate child `servo_horn` pivoted at (-0.056, 0, 0)
    horn_objs = [
        add_box("sh_arm1", 0.88, 0.048, 0.13, mats['white'], pos=(-0.056, 1.24, 0), bevel=0.015),
        add_box("sh_arm2", 0.13, 0.048, 0.88, mats['white'], pos=(-0.056, 1.24, 0), bevel=0.015),
        add_cyl("sh_hub", 0.085, 0.085, 0.075, mats['white'], pos=(-0.056, 1.245, 0), axis='y', segs=24, bevel=0.01),
    ]
    for dx, dz in [(-0.34, 0), (0.34, 0), (0, -0.34), (0, 0.34)]:
        horn_objs.append(add_cyl(f"sh_h_{dx}_{dz}", 0.026, 0.026, 0.054, mats['dark'], pos=(-0.056 + dx, 1.24, dz), axis='y', segs=12))
    horn = join_objects(horn_objs, "servo_horn")
    _reorigin(horn, (-0.056, 0.0, 0.0))

    # Separate child `screw_horn` pivoted at (-0.056, 0, 0)
    scr = add_cyl("screw_horn", 0.032, 0.032, 0.035, mats['silver'], pos=(-0.056, 1.288, 0), axis='y', segs=14, bevel=0.005)
    _reorigin(scr, (-0.056, 0.0, 0.0))

    export_glb(os.path.join(out_dir_glb, "servo.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "servo.webp"), dir_gltf=(0.75, 0.58, 1.20))


def build_relay(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    # PCB: [-0.89..+0.89, 0.37..0.45, -0.69..+0.69] (1.76 x 0.07 x 1.36 at y=0.41)
    add_box("rel_pcb", 1.76, 0.07, 1.36, mats['pcb_blue'], pos=(0, 0.41, 0), bevel=0.02)
    pcb_img = make_pcb_texture(
        "rel_pcb_tex", w=512, h=400, bg=0x164a96, seed=51, traces=12,
        pads=[(0.09, 0.16, 8), (0.18, 0.16, 8), (0.27, 0.16, 8)],
        holes=[(0.65, 0.06, 12), (0.65, 0.94, 12), (0.06, 0.06, 12), (0.06, 0.94, 12)],
        texts=[("5V RELAY", 0.50, 0.90, 22), ("VCC GND IN", 0.18, 0.08, 13)],
    )
    add_plane("rel_pcb_top", 1.72, 1.32, make_tex_mat("M_Rel_PCB", pcb_img, roughness=0.45, coat=0.14), pos=(0, 0.447, 0), normal='+y')
    add_mounting_holes("rel_mh", [(0.26, -0.60), (0.26, 0.60), (-0.78, -0.60), (-0.78, 0.60)], 0.447, 0.07, 0.042, mats)

    # Songle blue relay cube: [-0.74..+0.18, 0.44..1.22, -0.51..+0.31]
    add_box("rel_cube", 0.88, 0.76, 0.78, mats['relay_blue'], pos=(-0.28, 0.83, -0.10), bevel=0.03)
    rc_cv = Canvas(256, 200, bg=0x1848c0)
    rc_cv.text("SONGLE", 128, 152, 26, color=0xf4f8ff)
    rc_cv.text("SRD-05VDC-SL-C", 128, 102, 18, color=0xf4f8ff)
    rc_cv.text("10A 250VAC", 128, 52, 20, color=0xdbeafe)
    add_plane("rel_top_lbl", 0.74, 0.58, make_tex_mat("M_Rel_CubeLbl", rc_cv.to_blender_image("rel_cube_tex"), roughness=0.38), pos=(-0.28, 1.212, -0.10), normal='+y')

    # 3 green KF301 screw terminals: NO (-0.42), COM (0), NC (+0.42) at x=+0.66
    for name, tz in [("NO", -0.42), ("COM", 0.0), ("NC", 0.42)]:
        add_box(f"rel_tb_{name}", 0.30, 0.36, 0.34, mats['green_term'], pos=(0.66, 0.625, tz), bevel=0.025)
        add_box(f"rel_tcav_{name}", 0.06, 0.16, 0.16, mats['dark'], pos=(0.80, 0.56, tz))
        add_box(f"rel_tcag_{name}", 0.04, 0.10, 0.10, mats['silver'], pos=(0.79, 0.56, tz))
        add_cyl(f"rel_tscr_{name}", 0.075, 0.075, 0.04, mats['silver'], pos=(0.66, 0.81, tz), axis='y', segs=20, bevel=0.008)
        add_box(f"rel_tsl_{name}", 0.10, 0.015, 0.024, mats['dark'], pos=(0.66, 0.832, tz))

    # Control components: transistor, flyback diode, resistors
    add_box("rel_q1", 0.18, 0.14, 0.12, mats['ic'], pos=(0.24, 0.515, 0.40), bevel=0.015)
    add_cyl("rel_d1", 0.042, 0.042, 0.20, mats['ic'], pos=(0.14, 0.48, -0.54), axis='x', segs=14)
    add_cyl("rel_d1_b", 0.044, 0.044, 0.03, mats['silver'], pos=(0.20, 0.48, -0.54), axis='x', segs=14)
    add_mini_resistor("rel_r1", (0.37, 0.48, -0.54), length=0.18, r=0.035, mats=mats)
    add_mini_resistor("rel_r2", (0.36, 0.47, 0.26), length=0.16, r=0.030, mats=mats)

    # 3 control pins VCC, GND, IN at x=[-0.72, -0.56, -0.40], y=0.08..0.45, z=+0.46
    add_pin_header("rel_hdr", [-0.72, -0.56, -0.40], 0.445, 0.46, top_h=0.11, up_h=0.10, down_h=0.35, pin_w=0.044, base_d=0.12, mats=mats)

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "Relay_Module")

    # Separate named mesh `status_led` (emissive green)
    add_box("status_led", 0.10, 0.06, 0.07, mats['status_led'], pos=(0.42, 0.475, 0.42), bevel=0.01)

    export_glb(os.path.join(out_dir_glb, "relay.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "relay.webp"), dir_gltf=(0.75, 0.62, 1.20))


def build_motor(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    # Brushed steel motor can [-0.32..+0.32, 0.04..0.64, -0.49..+0.29], centered at (0, 0.34, -0.10)
    can_prof = [(0.0, -0.28), (0.25, -0.28), (0.28, -0.25), (0.28, 0.22), (0.29, 0.24), (0.29, 0.27), (0.27, 0.28), (0.0, 0.28)]
    add_lathe("mot_can", can_prof, mats['steel'], pos=(0, 0.34, -0.10), axis='z', segs=36)
    for vx in (-0.10, 0.0, 0.10):
        add_box(f"mot_vent_{vx}", 0.045, 0.014, 0.30, mats['dark'], pos=(vx, 0.625 if vx == 0 else 0.61, -0.10))
    add_cyl("mot_front", 0.29, 0.29, 0.05, mats['silver'], pos=(0, 0.34, 0.20), axis='z', segs=32, bevel=0.008)
    add_cyl("mot_rear", 0.29, 0.29, 0.07, mats['dark'], pos=(0, 0.34, -0.40), axis='z', segs=32, bevel=0.008)
    add_box("mot_brush", 0.16, 0.10, 0.06, mats['black'], pos=(0, 0.34, -0.44), bevel=0.01)
    add_cyl("mot_shaft", 0.038, 0.038, 0.26, mats['steel'], pos=(0, 0.34, 0.34), axis='z', segs=18)

    # Red & black wires to anchors (±0.68, 0.10, -0.48)
    add_tube("mot_wr", [(0.10, 0.14, -0.40), (0.22, 0.09, -0.56), (0.44, 0.07, -0.62), (0.64, 0.09, -0.48)], 0.030, mats['red'], 6, 10)
    add_tube("mot_wb", [(-0.10, 0.14, -0.40), (-0.22, 0.09, -0.56), (-0.44, 0.07, -0.62), (-0.64, 0.09, -0.48)], 0.030, mats['black'], 6, 10)
    add_box("mot_tr", 0.10, 0.032, 0.032, mats['tin'], pos=(0.68, 0.10, -0.48))
    add_box("mot_tb", 0.10, 0.032, 0.032, mats['tin'], pos=(-0.68, 0.10, -0.48))

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "Motor_DC")

    # Separate child `propeller` centered at (0, 0.34, +0.46), bounds [-0.34..+0.34, 0.03..0.65, +0.41..+0.51]
    prop_objs = [
        add_cyl("prop_hub", 0.088, 0.088, 0.08, mats['dark'], pos=(0, 0.34, 0.44), axis='z', segs=24, bevel=0.01),
        add_cyl("prop_nut", 0.036, 0.030, 0.04, mats['silver'], pos=(0, 0.34, 0.49), axis='z', segs=16),
    ]
    blade_poly = [(-0.025, 0.03), (-0.055, 0.14), (-0.040, 0.27), (0.010, 0.30), (0.042, 0.22), (0.035, 0.10), (0.025, 0.03)]
    for k in range(3):
        ang = (k * math.pi * 2.0) / 3.0
        b = add_extrude_poly(f"prop_b_{k}", blade_poly, 0.016, mats['orange'], pos=(0, 0.34, 0.46), plane='xy', bevel=0.004)
        # Twist blade pitch + radial placement
        b.rotation_euler = rot_g2b(0.0, 0.32, ang)
        prop_objs.append(b)
    prop = join_objects(prop_objs, "propeller")
    _reorigin(prop, (0.0, 0.34, 0.46))

    export_glb(os.path.join(out_dir_glb, "motor.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "motor.webp"), dir_gltf=(0.75, 0.55, 1.25))


def _build_buzzer(active, out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()
    name = "buzzer-on" if active else "buzzer-passive"

    # PCB [-0.31..+0.31, 0.25..0.38, -0.33..+0.69] (0.60 x 0.08 x 1.00 centered at (0, 0.30, 0.18))
    add_box("buz_pcb", 0.60, 0.08, 1.00, mats['pcb_dark'], pos=(0, 0.30, 0.18), bevel=0.02)
    pcb_img = make_pcb_texture(
        f"{name}_pcb_tex", w=256, h=420, bg=0x102242, seed=61 if active else 62, traces=6,
        pads=[(0.33, 0.25, 8), (0.67, 0.25, 8)], holes=[(0.10, 0.22, 10), (0.90, 0.22, 10)],
        texts=[("+  -", 0.50, 0.15, 22), ("ACTIF" if active else "PASSIF", 0.50, 0.08, 18)],
    )
    add_plane("buz_pcb_top", 0.56, 0.96, make_tex_mat(f"M_{name}_PCB", pcb_img, roughness=0.45, coat=0.14), pos=(0, 0.342, 0.18), normal='+y')
    add_mounting_holes("buz_mh", [(-0.24, 0.46), (0.24, 0.46)], 0.342, 0.08, 0.036, mats)

    # Buzzer cylinder [-0.31..+0.31, 0.34..0.73, -0.28..+0.34] (r=0.30 at (0, y, 0.03))
    can_prof = [(0.0, 0.34), (0.29, 0.34), (0.305, 0.36), (0.305, 0.69), (0.285, 0.72), (0.09, 0.72), (0.085, 0.64), (0.0, 0.64)]
    add_lathe("buz_can", can_prof, mats['black'], pos=(0, 0, 0.03), axis='y', segs=36)
    if active:
        # White + polarity ring & ACTIF sticker on top
        cv = Canvas(256, 256, bg=0x16181e)
        cv.ring(128, 128, 96, 110, 0xf2f4f8)
        cv.circle(128, 128, 34, 0x090b0e)
        cv.text("+", 76, 180, 44, color=0xf2f4f8)
        add_plane("buz_top_lbl", 0.50, 0.50, make_tex_mat(f"M_{name}_Top", cv.to_blender_image(f"{name}_top_tex"), roughness=0.5), pos=(0, 0.722, 0.03), normal='+y')
    else:
        # Brass piezo element visible inside acoustic port + PASSIF label
        add_cyl("buz_piezo", 0.085, 0.085, 0.02, mats['brass'], pos=(0, 0.65, 0.03), axis='y', segs=20)
        cv = Canvas(256, 256, bg=0x16181e)
        cv.circle(128, 128, 36, 0x090b0e)
        cv.text("PASSIF", 128, 60, 26, color=0xc8d0da)
        add_plane("buz_top_lbl", 0.50, 0.50, make_tex_mat(f"M_{name}_Top", cv.to_blender_image(f"{name}_top_tex"), roughness=0.5), pos=(0, 0.722, 0.03), normal='+y')

    # 2 pins (+, -) at x=[-0.10, +0.10], y=0.04..0.34, z=+0.43
    add_pin_header("buz_hdr", [-0.10, 0.10], 0.34, 0.43, top_h=0.10, up_h=0.09, down_h=0.30, pin_w=0.044, base_d=0.12, mats=mats)
    add_smd_parts("buz_smd", [('res', 0.18, 0.30, 0)], 0.342, mats=mats)

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], f"Buzzer_{'Active' if active else 'Passive'}")
    export_glb(os.path.join(out_dir_glb, f"{name}.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, f"{name}.webp"), dir_gltf=(0.75, 0.65, 1.20))


def build_buzzer_on(out_dir_glb, out_dir_thumb):
    _build_buzzer(True, out_dir_glb, out_dir_thumb)


def build_buzzer_passive(out_dir_glb, out_dir_thumb):
    _build_buzzer(False, out_dir_glb, out_dir_thumb)


def _draw_7seg_canvas(chars, w=512, h=256):
    SEG_MAP = {'0': 'abcdef', '1': 'bc', '2': 'abdeg', '3': 'abcdg', '4': 'bcfg', '5': 'acdfg', '6': 'acdefg', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg'}
    SEG_PATHS = {'a': (14, 114, 50, 114), 'b': (54, 110, 54, 68), 'c': (54, 58, 54, 16), 'd': (14, 12, 50, 12), 'e': (10, 58, 10, 16), 'f': (10, 110, 10, 68), 'g': (14, 64, 50, 64)}
    cv = Canvas(w, h, bg=0x110a0a)
    total_units = sum(24 if ch == ':' else 64 for ch in chars)
    sx = (w - 32) / max(1, total_units)
    sy = (h - 24) / 128.0
    ox = 16.0
    for ch in chars:
        if ch == ':':
            cv.circle(ox + 12 * sx, 84 * sy + 12, max(4, 6 * sx), 0xff3b2c)
            cv.circle(ox + 12 * sx, 44 * sy + 12, max(4, 6 * sx), 0xff3b2c)
            ox += 24 * sx
            continue
        lit = SEG_MAP.get(ch, '')
        for k, (x1, y1, x2, y2) in SEG_PATHS.items():
            on = k in lit
            cv.line(ox + x1 * sx, y1 * sy + 12, ox + x2 * sx, y2 * sy + 12, max(4, 8 * sx), 0xff3b2c if on else 0x351412)
        ox += 64 * sx
    return cv


def build_seg1(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    # Box 0.78 x 1.02 x 0.16 above y=0.32, 5 bottom pins at y=0.02..0.32
    y_base, w, h, d = 0.32, 0.78, 1.02, 0.16
    add_box("s1_body", w, h, d, mats['black'], pos=(0, y_base + h * 0.5, 0), bevel=0.02)
    for s in (-1, 1):
        add_box(f"s1_fh_{s}", w * 0.90, 0.03, 0.03, mats['charcoal'], pos=(0, y_base + h * 0.5 + s * h * 0.44, d * 0.5 + 0.01))
        add_box(f"s1_fv_{s}", 0.03, h * 0.88, 0.03, mats['charcoal'], pos=(s * w * 0.44, y_base + h * 0.5, d * 0.5 + 0.01))
    for i in range(5):
        px = -0.30 + i * 0.15
        add_box(f"s1_pb_{i}", 0.040, 0.30, 0.040, mats['tin'], pos=(px, 0.17, 0), bevel=0.004)
        add_box(f"s1_pt_{i}", 0.040, 0.10, 0.040, mats['tin'], pos=(px, y_base + h + 0.05, 0), bevel=0.004)

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "Seg1_Body")

    cv = _draw_7seg_canvas("8", w=160, h=256)
    s_mat = make_tex_mat("M_Seg1_Disp", cv.to_blender_image("seg1_disp_tex"), roughness=0.14, coat=0.80, emissive_strength=0.65)
    add_plane("seg_display", w * 0.82, h * 0.82, s_mat, pos=(0, y_base + h * 0.5, d * 0.5 + 0.006), normal='+z')

    export_glb(os.path.join(out_dir_glb, "seg1.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "seg1.webp"), dir_gltf=(0.65, 0.45, 1.25))


def build_seg4(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    # Bounds PART_BOXES.seg4: [-0.83..+0.83, 0.31..1.05, -0.10..+0.10] (1.64 x 0.72 x 0.18 at y=0.68)
    # 12 pins: bottom 1-6 at x=-0.6+(n-1)*0.24, y=0.14..0.32, z=0; top 7-12 at x=0.6-(n-7)*0.24, y=1.05..1.18, z=0
    y_base, w, h, d = 0.32, 1.64, 0.72, 0.18
    add_box("s4_body", w, h, d, mats['black'], pos=(0, y_base + h * 0.5, 0), bevel=0.025)
    for s in (-1, 1):
        add_box(f"s4_fh_{s}", w * 0.92, 0.03, 0.03, mats['charcoal'], pos=(0, y_base + h * 0.5 + s * h * 0.44, d * 0.5 + 0.008))
        add_box(f"s4_fv_{s}", 0.03, h * 0.88, 0.03, mats['charcoal'], pos=(s * w * 0.45, y_base + h * 0.5, d * 0.5 + 0.008))
    for i in range(6):
        px = -0.6 + i * 0.24
        add_box(f"s4_pb_{i}", 0.044, 0.20, 0.044, mats['tin'], pos=(px, 0.22, 0), bevel=0.004)
        add_box(f"s4_pt_{i}", 0.044, 0.14, 0.044, mats['tin'], pos=(px, 1.11, 0), bevel=0.004)

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "Seg4_Body")

    # Separate named `seg_display` with clean [0,1]x[0,1] UVs facing +Z
    cv = _draw_7seg_canvas("12:34", w=512, h=256)
    s_mat = make_tex_mat("M_Seg4_Disp", cv.to_blender_image("seg4_disp_tex"), roughness=0.14, coat=0.80, emissive_strength=0.65)
    add_plane("seg_display", w * 0.84, h * 0.80, s_mat, pos=(0, y_base + h * 0.5, d * 0.5 + 0.006), normal='+z')

    export_glb(os.path.join(out_dir_glb, "seg4.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "seg4.webp"), dir_gltf=(0.60, 0.42, 1.25))


def build_chip(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    # Bounds PART_BOXES.chip: [-0.77..+0.77, 0.32..0.56, -0.22..+0.22] (1.50 x 0.22 x 0.42 at y=0.44)
    add_box("ic_body", 1.50, 0.22, 0.42, mats['ic'], pos=(0, 0.44, 0), bevel=0.025)
    add_cyl("ic_notch", 0.09, 0.09, 0.225, mats['dark'], pos=(-0.72, 0.442, 0), axis='y', segs=20)
    add_cyl("ic_dot", 0.042, 0.042, 0.01, mats['white'], pos=(-0.58, 0.553, 0.11), axis='y', segs=16)

    cv = Canvas(512, 140, bg=0x111216)
    cv.text("74HC595", 256, 92, 42, color=0xd8dce4)
    cv.text("SN74HC595N", 256, 40, 26, color=0x9ea6b2)
    add_plane("ic_lbl", 1.15, 0.30, make_tex_mat("M_Chip_Lbl", cv.to_blender_image("chip_lbl_tex"), roughness=0.45), pos=(0.04, 0.552, 0), normal='+y')

    # 16 formed DIP pins: x=-0.63 + idx*0.18, z=±0.30, y=0.03..0.36
    for i in range(8):
        px = -0.63 + i * 0.18
        for s in (-1, 1):
            add_box(f"ic_sh_{i}_{s}", 0.068, 0.05, 0.11, mats['tin'], pos=(px, 0.36, s * 0.25), bevel=0.008)
            add_box(f"ic_lg_{i}_{s}", 0.046, 0.31, 0.034, mats['tin'], pos=(px, 0.185, s * 0.30), bevel=0.005)
            add_box(f"ic_ft_{i}_{s}", 0.052, 0.025, 0.08, mats['tin'], pos=(px, 0.03, s * 0.33))

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "IC_74HC595")
    export_glb(os.path.join(out_dir_glb, "chip.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "chip.webp"), dir_gltf=(0.75, 0.62, 1.15))
