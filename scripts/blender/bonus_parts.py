"""High-realism Blender generators for the 11 Bonus Parts (extraParts in src/data.js):
oled, pir, dht22, rotary, soil, stepper, uln2003, transistor, capacitor, diode, pi.
"""
import math
import os
import bpy
import bmesh
from common import (
    clear_scene, g2b, rot_g2b, get_mats, make_mat, make_tex_mat,
    add_box, add_cyl, add_sphere, add_lathe, add_tube, add_extrude_poly, add_plane,
    add_pin_header, add_mounting_holes, add_mini_cap, add_mini_resistor, add_smd_parts,
    join_objects, export_glb, render_studio_thumb,
)
from textures import Canvas, make_pcb_texture


def build_oled(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    # 1.35 x 0.45 x 1.25, base y>=0 (PCB at y=0.30, pins down to y=0.02)
    add_box("oled_pcb", 1.35, 0.06, 1.25, mats['pcb_blue'], pos=(0, 0.30, 0), bevel=0.02)
    pcb_img = make_pcb_texture(
        "oled_pcb_tex", w=512, h=480, bg=0x164a96, seed=101, traces=10,
        pads=[(0.35, 0.14, 8), (0.45, 0.14, 8), (0.55, 0.14, 8), (0.65, 0.14, 8)],
        holes=[(0.06, 0.10, 11), (0.94, 0.10, 11), (0.06, 0.90, 11), (0.94, 0.90, 11)],
        texts=[("OLED 0.96\"", 0.50, 0.90, 20), ("GND VCC SCL SDA", 0.50, 0.07, 13)],
    )
    add_plane("oled_pcb_top", 1.31, 1.21, make_tex_mat("M_OLED_PCB", pcb_img, roughness=0.45, coat=0.14), pos=(0, 0.332, 0), normal='+y')
    add_mounting_holes("oled_mh", [(-0.59, -0.50), (0.59, -0.50), (-0.59, 0.50), (0.59, 0.50)], 0.332, 0.06, 0.042, mats)

    # Dark OLED glass panel + cyan-glowing SSD1306 readout
    glass_mat = make_mat("M_OLED_Glass", (0.02, 0.025, 0.035), roughness=0.28, coat=0.20, coat_rough=0.18)
    add_box("oled_panel", 1.18, 0.07, 0.72, glass_mat, pos=(0, 0.365, -0.02), bevel=0.018)
    scv = Canvas(512, 256, bg=0x04070c)
    scv.stroke_rect(12, 12, 500, 244, 3.0, 0x22d3ee, 0.55)
    scv.text("T:22.5C H:48%", 34, 168, 42, color=0x8be9ff, align='left')
    scv.text("Presence !", 34, 82, 42, color=0x8be9ff, align='left')
    add_plane("oled_screen", 1.06, 0.56, make_tex_mat("M_OLED_Scr", scv.to_blender_image("oled_scr_tex"), roughness=0.32, coat=0.12, emissive_strength=1.15),
              pos=(0, 0.402, -0.02), normal='+y')

    # Orange flex ribbon + SMD passives + 4-pin header
    fcv = Canvas(128, 32, bg=0xd98f2b)
    for fx in range(8, 124, 10):
        fcv.line(fx, 0, fx, 32, 2.0, 0xf2c668)
    add_plane("oled_flex", 0.48, 0.11, make_tex_mat("M_OLED_Flex", fcv.to_blender_image("oled_flex_tex"), roughness=0.35), pos=(0, 0.335, 0.37), normal='+y')
    add_smd_parts("oled_smd", [('cap', -0.48, 0.44, 0), ('res', 0.48, 0.44, 0)], 0.332, mats=mats)
    add_pin_header("oled_hdr", [-0.30, -0.10, 0.10, 0.30], 0.33, 0.46, top_h=0.10, up_h=0.10, down_h=0.28, mats=mats)

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "OLED_SSD1306")
    export_glb(os.path.join(out_dir_glb, "oled.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "oled.webp"), dir_gltf=(0.70, 0.65, 1.20))


def build_pir(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    # 1.3 x 0.72 x 1.5, green PCB + geodesic faceted Fresnel dome
    add_box("pir_pcb", 1.30, 0.06, 1.50, mats['pcb_green'], pos=(0, 0.30, 0), bevel=0.02)
    pcb_img = make_pcb_texture(
        "pir_pcb_tex", w=512, h=560, bg=0x13663a, trace_col=0x268a54, seed=111, traces=12,
        pads=[(0.27, 0.13, 8), (0.50, 0.13, 8), (0.73, 0.13, 8)],
        holes=[(0.08, 0.07, 11), (0.92, 0.07, 11), (0.08, 0.93, 11), (0.92, 0.93, 11)],
        texts=[("HC-SR501", 0.50, 0.76, 20), ("VCC OUT GND", 0.50, 0.07, 14)],
    )
    add_plane("pir_pcb_top", 1.26, 1.46, make_tex_mat("M_PIR_PCB", pcb_img, roughness=0.45, coat=0.14), pos=(0, 0.332, 0), normal='+y')
    add_mounting_holes("pir_mh", [(-0.55, -0.64), (0.55, -0.64), (-0.55, 0.64), (0.55, 0.64)], 0.332, 0.06, 0.042, mats)

    # White Fresnel collar + faceted dome
    add_cyl("pir_collar", 0.50, 0.51, 0.06, mats['white'], pos=(0, 0.36, -0.04), axis='y', segs=36, bevel=0.01)
    # Build faceted dome in bmesh (flat shading for authentic Fresnel look!)
    d_mesh = bpy.data.meshes.new("pir_fresnel")
    dbm = bmesh.new()
    bmesh.ops.create_icosphere(dbm, subdivisions=2, radius=0.48)
    # Keep upper hemisphere + scale Y
    del_verts = [v for v in dbm.verts if v.co.z < -0.01]
    bmesh.ops.delete(dbm, geom=del_verts, context='VERTS')
    bmesh.ops.scale(dbm, vec=(1.0, 1.0, 0.72), verts=dbm.verts)
    for f in dbm.faces:
        f.smooth = False
    dbm.to_mesh(d_mesh)
    dbm.free()
    dome_obj = bpy.data.objects.new("pir_fresnel", d_mesh)
    dome_obj.location = g2b(0, 0.38, -0.04)
    dome_mat = make_mat("M_PIR_Dome", (0.93, 0.92, 0.89), roughness=0.30, coat=0.55, alpha=0.94)
    dome_obj.data.materials.append(dome_mat)
    bpy.context.scene.collection.objects.link(dome_obj)

    # Dual orange/blue trimpots + jumper block + 3-pin header
    for tx in (-0.40, 0.40):
        add_box(f"pir_tp_{tx}", 0.22, 0.14, 0.22, mats['orange'], pos=(tx, 0.40, -0.54), bevel=0.02)
        add_cyl(f"pir_tps_{tx}", 0.06, 0.06, 0.03, mats['silver'], pos=(tx, 0.48, -0.54), axis='y', segs=16)
        add_box(f"pir_tpsl_{tx}", 0.08, 0.015, 0.018, mats['dark'], pos=(tx, 0.498, -0.54))
    for jx in (-0.08, 0.0, 0.08):
        add_box(f"pir_jp_{jx}", 0.03, 0.16, 0.03, mats['gold'], pos=(jx, 0.41, -0.60))
    add_box("pir_jblk", 0.14, 0.12, 0.10, mats['black'], pos=(0.04, 0.46, -0.60), bevel=0.015)

    add_pin_header("pir_hdr", [-0.30, 0.0, 0.30], 0.33, 0.56, top_h=0.11, up_h=0.10, down_h=0.30, mats=mats)

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "PIR_HCSR501")
    export_glb(os.path.join(out_dir_glb, "pir.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "pir.webp"), dir_gltf=(0.75, 0.62, 1.20))


def build_dht22(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    # AM2302 / DHT22 (1.0 x 1.35 x 0.86)
    add_box("d22_pcb", 1.00, 0.08, 0.86, mats['pcb_blue'], pos=(0, 0.28, 0), bevel=0.02)
    pcb_img = make_pcb_texture(
        "d22_pcb_tex", w=512, h=440, bg=0x164a96, seed=121, traces=8,
        pads=[(0.28, 0.18, 9), (0.50, 0.18, 9), (0.72, 0.18, 9)],
        holes=[(0.08, 0.84, 11), (0.92, 0.84, 11)],
        texts=[("DHT22", 0.50, 0.24, 24), ("VCC DATA GND", 0.50, 0.10, 14)],
    )
    add_plane("d22_pcb_top", 0.96, 0.82, make_tex_mat("M_D22_PCB", pcb_img, roughness=0.45, coat=0.14), pos=(0, 0.322, 0), normal='+y')
    add_mounting_holes("d22_mh", [(-0.42, -0.30), (0.42, -0.30)], 0.322, 0.08, 0.042, mats)

    # Slotted white housing + mounting tab with hole
    add_box("d22_back", 0.86, 1.00, 0.16, mats['white'], pos=(0, 0.82, -0.14), bevel=0.03)
    add_box("d22_top", 0.86, 0.08, 0.32, mats['white'], pos=(0, 1.28, -0.06), bevel=0.03)
    add_box("d22_wl", 0.09, 0.96, 0.32, mats['white'], pos=(-0.385, 0.82, -0.06), bevel=0.02)
    add_box("d22_wr", 0.09, 0.96, 0.32, mats['white'], pos=(0.385, 0.82, -0.06), bevel=0.02)
    add_box("d22_core", 0.68, 0.80, 0.06, mats['dark'], pos=(0, 0.84, -0.02))
    for i in range(5):
        add_box(f"d22_gv_{i}", 0.026, 0.80, 0.028, mats['white'], pos=(-0.26 + i * 0.13, 0.84, 0.085))
    for j in range(6):
        add_box(f"d22_gh_{j}", 0.68, 0.026, 0.028, mats['white'], pos=(0, 0.48 + j * 0.14, 0.085))

    # Top mounting ear with hole
    add_box("d22_tab", 0.34, 0.24, 0.12, mats['white'], pos=(0, 1.40, -0.16), bevel=0.02)
    add_cyl("d22_thole", 0.06, 0.06, 0.14, mats['dark'], pos=(0, 1.41, -0.16), axis='z', segs=16)

    add_pin_header("d22_hdr", [-0.22, 0.0, 0.22], 0.32, 0.27, top_h=0.11, up_h=0.10, down_h=0.28, mats=mats)

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "DHT22_AM2302")
    export_glb(os.path.join(out_dir_glb, "dht22.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "dht22.webp"), dir_gltf=(0.72, 0.55, 1.25))


def build_rotary(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    # KY-040 rotary encoder (1.05 x 1.20 x 1.50)
    add_box("rot_pcb", 1.05, 0.06, 1.50, mats['pcb_blue'], pos=(0, 0.30, 0), bevel=0.02)
    pcb_img = make_pcb_texture(
        "rot_pcb_tex", w=420, h=560, bg=0x164a96, seed=131, traces=10,
        pads=[(0.20, 0.16, 7), (0.35, 0.16, 7), (0.50, 0.16, 7), (0.65, 0.16, 7), (0.80, 0.16, 7)],
        holes=[(0.08, 0.90, 11), (0.92, 0.90, 11)],
        texts=[("KY-040", 0.50, 0.94, 18), ("CLK DT SW + GND", 0.50, 0.07, 13)],
    )
    add_plane("rot_pcb_top", 1.01, 1.46, make_tex_mat("M_Rot_PCB", pcb_img, roughness=0.45, coat=0.14), pos=(0, 0.332, 0), normal='+y')
    add_mounting_holes("rot_mh", [(-0.44, -0.62), (0.44, -0.62)], 0.332, 0.06, 0.042, mats)

    # Brushed metal encoder body, hex nut, threaded bushing, knurled matte black cap
    add_box("rot_body", 0.52, 0.42, 0.44, mats['steel'], pos=(0, 0.54, -0.20), bevel=0.03)
    add_box("rot_plate", 0.58, 0.05, 0.50, mats['silver'], pos=(0, 0.765, -0.20), bevel=0.015)
    add_cyl("rot_nut", 0.15, 0.15, 0.05, mats['silver'], pos=(0, 0.815, -0.20), axis='y', segs=6)
    add_cyl("rot_bush", 0.12, 0.12, 0.14, mats['silver'], pos=(0, 0.86, -0.20), axis='y', segs=24)
    add_cyl("rot_shaft", 0.06, 0.06, 0.16, mats['steel'], pos=(0, 0.98, -0.20), axis='y', segs=18)

    # Knurled matte black knob + white index marker
    knob_prof = [(0.0, -0.14), (0.25, -0.14), (0.27, -0.10), (0.27, 0.10), (0.25, 0.14), (0.20, 0.15), (0.0, 0.145)]
    add_lathe("rot_knob", knob_prof, mats['dark'], pos=(0, 1.06, -0.20), axis='y', segs=32)
    for k in range(16):
        a = (k / 16.0) * math.pi * 2.0
        add_box(f"rot_rib_{k}", 0.032, 0.24, 0.032, mats['dark'], pos=(math.cos(a) * 0.265, 1.06, -0.20 + math.sin(a) * 0.265), rot=(0, -a, 0))
    add_box("rot_mark", 0.035, 0.02, 0.20, mats['white'], pos=(0, 1.215, -0.13))

    add_mini_resistor("rot_r1", (-0.32, 0.36, 0.16), length=0.18, r=0.034, mats=mats)
    add_mini_resistor("rot_r2", (0.32, 0.36, 0.16), length=0.18, r=0.034, mats=mats)
    add_pin_header("rot_hdr", [-0.32, -0.16, 0.0, 0.16, 0.32], 0.33, 0.50, top_h=0.11, up_h=0.10, down_h=0.28, mats=mats)

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "Rotary_KY040")
    export_glb(os.path.join(out_dir_glb, "rotary.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "rotary.webp"), dir_gltf=(0.72, 0.58, 1.20))


def build_soil(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    # Comparator PCB at z=-0.65 (1.00 x 0.06 x 0.85) + probe fork extending to +Z
    add_box("soil_pcb", 1.00, 0.06, 0.85, mats['pcb_blue'], pos=(0, 0.30, -0.65), bevel=0.02)
    pcb_img = make_pcb_texture(
        "soil_pcb_tex", w=420, h=360, bg=0x164a96, seed=141, traces=8,
        pads=[(0.20, 0.12, 7), (0.40, 0.12, 7), (0.60, 0.12, 7), (0.80, 0.12, 7)],
        holes=[(0.10, 0.86, 10), (0.90, 0.86, 10)],
        texts=[("SOIL LM393", 0.50, 0.75, 17), ("VCC GND DO AO", 0.50, 0.06, 12)],
    )
    add_plane("soil_pcb_top", 0.96, 0.81, make_tex_mat("M_Soil_PCB", pcb_img, roughness=0.45, coat=0.14), pos=(0, 0.332, -0.65), normal='+y')
    add_mounting_holes("soil_mh", [(-0.40, -0.95), (0.40, -0.95)], 0.332, 0.06, 0.038, mats)

    # Fork probe extending forward (+Z) with copper/gold prongs
    fork_poly = [(-0.30, -0.25), (0.30, -0.25), (0.30, 1.12), (0.19, 1.27), (0.08, 1.12),
                 (0.08, -0.05), (-0.08, -0.05), (-0.08, 1.12), (-0.19, 1.27), (-0.30, 1.12)]
    add_extrude_poly("soil_fork", fork_poly, 0.055, mats['pcb_blue'], pos=(0, 0.30, 0), plane='xz', bevel=0.008)
    for sx in (-0.19, 0.19):
        prong_poly = [(sx - 0.06, -0.02), (sx + 0.06, -0.02), (sx + 0.06, 1.10), (sx, 1.23), (sx - 0.06, 1.10)]
        add_extrude_poly(f"soil_prong_{sx}", prong_poly, 0.008, mats['gold'], pos=(0, 0.332, 0), plane='xz', bevel=0.002)

    # LM393 DIP-8 + blue trimmer pot + LEDs + 4-pin header
    add_box("soil_ic", 0.34, 0.12, 0.24, mats['ic'], pos=(-0.10, 0.39, -0.60), bevel=0.015)
    for i in range(4):
        for s in (-1, 1):
            add_box(f"soil_icp_{i}_{s}", 0.035, 0.04, 0.06, mats['tin'], pos=(-0.22 + i * 0.08, 0.355, -0.60 + s * 0.15))
    add_box("soil_pot", 0.28, 0.20, 0.28, mats['pot_blue'], pos=(0.26, 0.43, -0.66), bevel=0.02)
    add_cyl("soil_pots", 0.07, 0.07, 0.03, mats['silver'], pos=(0.26, 0.545, -0.66), axis='y', segs=16)
    add_smd_parts("soil_smd", [('led_r', -0.32, -0.42, 0), ('led_g', -0.14, -0.42, 0), ('res', 0.08, -0.42, 0)], 0.332, mats=mats)
    add_pin_header("soil_hdr", [-0.30, -0.10, 0.10, 0.30], 0.33, -0.99, top_h=0.11, up_h=0.10, down_h=0.28, mats=mats)

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "Soil_Moisture")
    export_glb(os.path.join(out_dir_glb, "soil.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "soil.webp"), dir_gltf=(0.75, 0.65, 1.25))


def build_stepper(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    # 28BYJ-48 stepper motor (1.4 x 1.1 x 1.9)
    steel_can = make_mat("M_Stepper_Can", (0.64, 0.68, 0.74), metallic=0.90, roughness=0.26)
    drum_prof = [(0.0, -0.38), (0.47, -0.38), (0.51, -0.34), (0.51, 0.34), (0.48, 0.38), (0.0, 0.38)]
    add_lathe("stp_drum", drum_prof, steel_can, pos=(0, 0.56, -0.12), axis='z', segs=36)
    add_cyl("stp_rear", 0.45, 0.45, 0.14, mats['servo_blue'], pos=(0, 0.56, -0.45), axis='z', segs=32, bevel=0.015)
    add_cyl("stp_gb", 0.47, 0.47, 0.14, mats['white'], pos=(0, 0.56, 0.34), axis='z', segs=32, bevel=0.01)
    add_cyl("stp_cap", 0.25, 0.27, 0.16, mats['white'], pos=(0, 0.56, 0.46), axis='z', segs=24, bevel=0.01)

    for s in (-1, 1):
        add_box(f"stp_ear_{s}", 0.22, 0.15, 0.10, mats['silver'], pos=(s * 0.58, 0.56, 0.35), bevel=0.02)
        add_cyl(f"stp_hole_{s}", 0.044, 0.044, 0.11, mats['dark'], pos=(s * 0.61, 0.56, 0.35), axis='z', segs=12)

    # Shaft + brass pinion gear
    add_cyl("stp_shaft", 0.055, 0.055, 0.28, mats['steel'], pos=(0, 0.56, 0.66), axis='z', segs=18)
    add_cyl("stp_pinion", 0.095, 0.095, 0.14, mats['brass'], pos=(0, 0.56, 0.84), axis='z', segs=18, bevel=0.008)
    for k in range(10):
        a = (k / 10.0) * math.pi * 2.0
        add_box(f"stp_t_{k}", 0.028, 0.04, 0.12, mats['brass'], pos=(math.cos(a) * 0.098, 0.56 + math.sin(a) * 0.098, 0.84), rot=(0, 0, a))

    # 5-wire rainbow ribbon to JST-XH white 5-pin plug
    cols = [mats['blue'], mats['pink'], mats['yellow'], mats['orange'], mats['red']]
    for i, wm in enumerate(cols):
        pts = [(0.26, 0.20, -0.34), (0.34 + i * 0.02, 0.10, -0.58), (0.20 + i * 0.042, 0.055, -0.78), (0.12 + i * 0.042, 0.08, -0.96)]
        add_tube(f"stp_w_{i}", pts, 0.022, wm, segs_per_span=6, ring_segs=8)
    add_box("stp_jst", 0.44, 0.14, 0.22, mats['white'], pos=(0.20, 0.085, -1.04), bevel=0.015)
    for i in range(5):
        add_box(f"stp_js_{i}", 0.04, 0.03, 0.06, mats['dark'], pos=(0.04 + i * 0.08, 0.155, -1.04))
        add_box(f"stp_jg_{i}", 0.022, 0.02, 0.045, mats['gold'], pos=(0.04 + i * 0.08, 0.152, -1.04))

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "Stepper_28BYJ48")
    export_glb(os.path.join(out_dir_glb, "stepper.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "stepper.webp"), dir_gltf=(0.75, 0.58, 1.25))


def build_uln2003(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    # 1.5 x 0.56 x 1.5 driver board
    add_box("uln_pcb", 1.50, 0.06, 1.50, mats['pcb_blue'], pos=(0, 0.30, 0), bevel=0.02)
    pcb_img = make_pcb_texture(
        "uln_pcb_tex", w=512, h=512, bg=0x164a96, seed=151, traces=12,
        pads=[(0.25, 0.18, 7), (0.35, 0.18, 7), (0.45, 0.18, 7), (0.55, 0.18, 7), (0.65, 0.18, 7), (0.75, 0.18, 7)],
        holes=[(0.07, 0.07, 11), (0.93, 0.93, 11), (0.07, 0.93, 11), (0.93, 0.07, 11)],
        texts=[("ULN2003", 0.50, 0.90, 22), ("IN1 IN2 IN3 IN4 + -", 0.50, 0.07, 13)],
    )
    add_plane("uln_pcb_top", 1.46, 1.46, make_tex_mat("M_ULN_PCB", pcb_img, roughness=0.45, coat=0.14), pos=(0, 0.332, 0), normal='+y')
    add_mounting_holes("uln_mh", [(-0.64, -0.64), (0.64, 0.64), (-0.64, 0.64), (0.64, -0.64)], 0.332, 0.06, 0.042, mats)

    # DIP-16 ULN2003A IC
    add_box("uln_ic", 0.88, 0.14, 0.34, mats['ic'], pos=(0, 0.40, -0.05), bevel=0.02)
    add_cyl("uln_notch", 0.07, 0.07, 0.145, mats['dark'], pos=(-0.41, 0.402, -0.05), axis='y', segs=16)
    icv = Canvas(256, 64, bg=0x111216)
    icv.text("ULN2003A", 128, 32, 26, color=0xd8dce4)
    add_plane("uln_ic_lbl", 0.72, 0.18, make_tex_mat("M_ULN_IC", icv.to_blender_image("uln_ic_tex"), roughness=0.45), pos=(0.03, 0.472, -0.05), normal='+y')
    for i in range(8):
        px = -0.37 + i * 0.106
        for s in (-1, 1):
            add_box(f"uln_p_{i}_{s}", 0.038, 0.08, 0.06, mats['tin'], pos=(px, 0.355, -0.05 + s * 0.20))

    # 4 red LEDs + resistor array + white 5-pin JST-XH socket + input pins
    red_led = make_mat("M_ULN_LED", (0.90, 0.14, 0.10), roughness=0.22, emissive=(0.90, 0.14, 0.10), emissive_strength=1.0)
    for i in range(4):
        lx = -0.42 + i * 0.28
        add_box(f"uln_led_{i}", 0.11, 0.06, 0.08, red_led, pos=(lx, 0.36, -0.34), bevel=0.01)
        add_mini_resistor(f"uln_r_{i}", (lx, 0.35, -0.46), length=0.15, r=0.028, mats=mats)

    add_box("uln_jst", 0.62, 0.22, 0.20, mats['white'], pos=(0, 0.44, -0.62), bevel=0.02)
    for i in range(5):
        add_box(f"uln_js_{i}", 0.065, 0.03, 0.10, mats['dark'], pos=(-0.20 + i * 0.10, 0.555, -0.62))
        add_box(f"uln_jg_{i}", 0.036, 0.02, 0.07, mats['gold'], pos=(-0.20 + i * 0.10, 0.552, -0.62))

    add_pin_header("uln_hdr", [-0.375, -0.225, -0.075, 0.075, 0.225, 0.375], 0.33, 0.48, top_h=0.11, up_h=0.10, down_h=0.28, mats=mats)

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "ULN2003_Driver")
    export_glb(os.path.join(out_dir_glb, "uln2003.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "uln2003.webp"), dir_gltf=(0.72, 0.62, 1.20))


def build_transistor(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    # TO-92 D-shaped body (0.48 x 0.80 x 0.36) with flat face toward +Z
    pts = [(-0.20, 0.14), (0.20, 0.14)]
    a0 = math.atan2(0.14, 0.20)
    steps = 16
    for k in range(1, steps):
        ang = a0 - (k / steps) * (math.pi + 2 * a0)
        pts.append((0.245 * math.cos(ang), 0.245 * math.sin(ang)))
    # In plane='xz', +Z is front; flat face at z = +0.14, curved arc toward -Z
    add_extrude_poly("to92_body", pts, 0.38, mats['ic'], pos=(0, 0.61, 0), plane='xz', bevel=0.015)

    cv = Canvas(256, 160, bg=0x111216)
    cv.text("2N2222", 128, 114, 34, color=0xd8dce4)
    cv.text("NPN", 128, 74, 24, color=0xaeb6c2)
    cv.text("E  B  C", 128, 32, 22, color=0xd8dce4)
    add_plane("to92_lbl", 0.34, 0.22, make_tex_mat("M_TO92_Lbl", cv.to_blender_image("to92_lbl_tex"), roughness=0.45), pos=(0, 0.62, 0.142), normal='+z')

    for i, lx in enumerate([-0.12, 0.0, 0.12]):
        add_box(f"to92_leg_{i}", 0.036, 0.44, 0.022, mats['tin'], pos=(lx, 0.22, 0.02), bevel=0.004)
        add_box(f"to92_sh_{i}", 0.056, 0.06, 0.030, mats['tin'], pos=(lx, 0.42, 0.02))

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "Transistor_2N2222")
    export_glb(os.path.join(out_dir_glb, "transistor.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "transistor.webp"), dir_gltf=(0.68, 0.48, 1.25))


def build_capacitor(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    # Radial electrolytic 470uF 16V (0.56 x 0.92 x 0.56), raised so both asymmetric leads are unmistakable
    prof = [(0.0, 0.28), (0.24, 0.28), (0.27, 0.30), (0.28, 0.34), (0.28, 0.85), (0.27, 0.88), (0.25, 0.90), (0.0, 0.90)]
    add_lathe("cap_base", prof, mats['black'], pos=(0, 0, 0), axis='y', segs=36)

    # Cylindrical PVC sleeve with UV-mapped cylinder:
    # a = (k/segs)*2*pi + pi*0.5 maps:
    #   u=0.25 -> -X (+ lead), u=0.50 -> +Z (front), u=0.75 -> +X (- lead)
    cv = Canvas(512, 256, bg=0x141720)
    # Grey '-' polarity stripe on right-front (+X, u=0.72..0.81) directly above shorter '-' lead
    cv.rect(368, 0, 416, 256, 0xc8ced6)
    for my in (56, 128, 200):
        cv.text("-", 392, my, 34, color=0x141720)
    # Crisp 470uF 16V text centered squarely on +Z front / 3-4 hero face (u=0.53 -> x=272)
    cv.text("470uF", 272, 162, 36, color=0xf4f8ff)
    cv.text("16V", 272, 92, 30, color=0x93c5fd)
    slv_mat = make_tex_mat("M_Cap_Sleeve", cv.to_blender_image("cap_slv_tex"), roughness=0.36, coat=0.45)

    # Cylinder UV mesh for sleeve (y=0.34..0.85)
    mesh = bpy.data.meshes.new("cap_sleeve")
    bm = bmesh.new()
    uv_l = bm.loops.layers.uv.new('UVMap')
    segs = 36
    r, y0, y1 = 0.282, 0.34, 0.85
    bot_v, top_v = [], []
    for k in range(segs + 1):
        a = (k / segs) * math.pi * 2.0 + math.pi * 0.5
        bx, by = r * math.cos(a), r * math.sin(a)
        bot_v.append(bm.verts.new((bx, by, y0)))
        top_v.append(bm.verts.new((bx, by, y1)))
    for k in range(segs):
        f = bm.faces.new((bot_v[k], bot_v[k + 1], top_v[k + 1], top_v[k]))
        f.smooth = True
        u0, u1 = k / segs, (k + 1) / segs
        for loop, uv in zip(f.loops, [(u0, 0.0), (u1, 0.0), (u1, 1.0), (u0, 1.0)]):
            loop[uv_l].uv = uv
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    slv = bpy.data.objects.new("cap_sleeve", mesh)
    slv.data.materials.append(slv_mat)
    bpy.context.scene.collection.objects.link(slv)

    # Scored aluminum top vent + rubber bung + asymmetric leads (+ noticeably longer than -)
    add_cyl("cap_top", 0.25, 0.25, 0.025, mats['silver'], pos=(0, 0.903, 0), axis='y', segs=32)
    add_box("cap_sc1", 0.26, 0.008, 0.02, mats['dark'], pos=(0, 0.918, 0))
    add_box("cap_sc2", 0.02, 0.008, 0.26, mats['dark'], pos=(0, 0.918, 0))
    add_cyl("cap_bung", 0.23, 0.23, 0.04, mats['rubber'], pos=(0, 0.28, 0), axis='y', segs=24)
    add_cyl("cap_leg_p", 0.028, 0.028, 0.28, mats['tin'], pos=(-0.10, 0.14, 0), axis='y', segs=12)
    add_cyl("cap_leg_m", 0.028, 0.028, 0.20, mats['tin'], pos=(0.10, 0.18, 0), axis='y', segs=12)

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "Capacitor_470uF")
    export_glb(os.path.join(out_dir_glb, "capacitor.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "capacitor.webp"), dir_gltf=(0.72, 0.55, 1.25))


def build_diode(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    # DO-41 axial diode 1N4007 (1.20 x 0.42 x 0.23)
    prof = [(0.0, -0.22), (0.08, -0.22), (0.11, -0.19), (0.11, 0.19), (0.08, 0.22), (0.0, 0.22)]
    add_lathe("dio_body", prof, mats['ic'], pos=(0, 0.30, 0), axis='x', segs=28)
    add_cyl("dio_band", 0.113, 0.113, 0.055, mats['silver'], pos=(0.15, 0.30, 0), axis='x', segs=28)

    cv = Canvas(256, 64, bg=0x111216)
    cv.text("1N4007", 128, 32, 34, color=0xd8dce4)
    add_plane("dio_lbl", 0.24, 0.07, make_tex_mat("M_Dio_Lbl", cv.to_blender_image("dio_lbl_tex"), roughness=0.4), pos=(-0.05, 0.413, 0), normal='+y')

    for s in (-1, 1):
        add_tube(f"dio_leg_{s}", [(s * 0.22, 0.30, 0), (s * 0.52, 0.30, 0), (s * 0.58, 0.26, 0), (s * 0.58, 0.02, 0)],
                 0.024, mats['tin'], segs_per_span=5, ring_segs=10)

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "Diode_1N4007")
    export_glb(os.path.join(out_dir_glb, "diode.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "diode.webp"), dir_gltf=(0.65, 0.55, 1.25))


def build_pi(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    # Raspberry Pi-style SBC (4.25 x 0.85 x 2.75), base y=0
    add_box("pi_pcb", 4.25, 0.09, 2.75, mats['pcb_green'], pos=(0, 0.045, 0), bevel=0.04)
    pcb_img = make_pcb_texture(
        "pi_pcb_tex", w=1024, h=680, bg=0x116638, trace_col=0x228b52, seed=161, traces=26,
        holes=[(0.06, 0.08, 16), (0.94, 0.08, 16), (0.06, 0.92, 16), (0.94, 0.92, 16)],
        texts=[("RASPBERRY SBC", 0.34, 0.36, 26), ("GPIO 40-PIN", 0.58, 0.78, 18), ("HDMI  USB-C  LAN", 0.35, 0.14, 15)],
    )
    add_plane("pi_pcb_top", 4.18, 2.68, make_tex_mat("M_Pi_PCB", pcb_img, roughness=0.44, coat=0.14), pos=(0, 0.092, 0), normal='+y')
    add_mounting_holes("pi_mh", [(-1.88, -1.14), (1.88, -1.14), (-1.88, 1.14), (1.88, 1.14)], 0.092, 0.09, 0.062, mats)

    # 40-pin 2x20 gold GPIO header
    add_box("pi_gpio_blk", 2.58, 0.14, 0.25, mats['black'], pos=(0.55, 0.16, -1.14), bevel=0.015)
    for i in range(20):
        px = -0.66 + i * 0.127
        for gz in (-1.19, -1.09):
            add_box(f"pi_gp_{i}_{gz}", 0.042, 0.22, 0.042, mats['gold'], pos=(px, 0.26, gz), bevel=0.004)

    # Brushed aluminum Broadcom SoC + black LPDDR RAM + Wi-Fi metal shield
    add_box("pi_soc", 0.68, 0.09, 0.68, mats['silver'], pos=(-0.10, 0.135, -0.22), bevel=0.018)
    add_box("pi_ram", 0.56, 0.06, 0.46, mats['ic'], pos=(0.82, 0.12, 0.25), bevel=0.012)
    add_box("pi_wifi", 0.72, 0.08, 0.54, mats['silver'], pos=(-1.25, 0.13, -0.65), bevel=0.015)

    # Stacked dual USB-A cages + RJ45 Ethernet cage on +X/+Z edge
    add_box("pi_eth", 0.88, 0.62, 0.72, mats['silver'], pos=(1.72, 0.40, -0.52), bevel=0.02)
    add_box("pi_eth_hole", 0.06, 0.44, 0.52, mats['dark'], pos=(2.14, 0.40, -0.52))
    for uz in (0.28, 0.96):
        add_box(f"pi_usb_{uz}", 0.76, 0.62, 0.60, mats['silver'], pos=(1.78, 0.40, uz), bevel=0.02)
        for sy in (0.26, 0.54):
            add_box(f"pi_usbh_{uz}_{sy}", 0.06, 0.16, 0.46, mats['dark'], pos=(2.14, sy, uz))
            add_box(f"pi_usbt_{uz}_{sy}", 0.08, 0.04, 0.40, mats['blue'] if uz < 0.5 else mats['black'], pos=(2.11, sy + 0.03, uz))

    # Micro-HDMI, USB-C power, 3.5mm audio jack along bottom edge (+Z) + microSD slot on -X
    add_box("pi_usbc", 0.42, 0.18, 0.34, mats['silver'], pos=(-1.42, 0.18, 1.24), bevel=0.02)
    add_box("pi_usbch", 0.30, 0.08, 0.06, mats['dark'], pos=(-1.42, 0.18, 1.39))
    add_box("pi_hdmi1", 0.36, 0.16, 0.30, mats['silver'], pos=(-0.78, 0.17, 1.26), bevel=0.015)
    add_box("pi_hdmi1h", 0.24, 0.06, 0.06, mats['dark'], pos=(-0.78, 0.17, 1.39))
    add_box("pi_hdmi2", 0.36, 0.16, 0.30, mats['silver'], pos=(-0.22, 0.17, 1.26), bevel=0.015)
    add_box("pi_hdmi2h", 0.24, 0.06, 0.06, mats['dark'], pos=(-0.22, 0.17, 1.39))
    add_box("pi_sd", 0.48, 0.06, 0.56, mats['silver'], pos=(-1.92, -0.02, 0.0), bevel=0.01)
    add_box("pi_sd_card", 0.14, 0.035, 0.44, mats['dark'], pos=(-2.12, -0.02, 0.0))
    add_cyl("pi_audio", 0.12, 0.12, 0.42, mats['black'], pos=(0.45, 0.21, 1.18), axis='z', segs=20)
    add_cyl("pi_aud_r", 0.09, 0.09, 0.04, mats['brass'], pos=(0.45, 0.21, 1.39), axis='z', segs=18)

    # CSI/DSI flat flex connectors
    add_box("pi_csi", 0.14, 0.14, 0.92, mats['white'], pos=(0.15, 0.16, 0.65), bevel=0.01)
    add_box("pi_dsi", 0.14, 0.14, 0.92, mats['white'], pos=(-1.85, 0.16, 0.0), bevel=0.01)

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "Raspberry_Pi_SBC")
    export_glb(os.path.join(out_dir_glb, "pi.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "pi.webp"), dir_gltf=(0.78, 0.68, 1.15))
