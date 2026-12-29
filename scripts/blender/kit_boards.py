"""High-realism Blender generators for hero boards: uno, breadboard, lcd."""
import math
import os
import bpy
import bmesh
from common import (
    clear_scene, g2b, get_mats, make_mat, make_tex_mat,
    add_box, add_cyl, add_lathe, add_extrude_poly, add_plane,
    add_pin_header, add_mounting_holes, add_mini_cap, add_smd_parts, join_objects,
    export_glb, render_studio_thumb, hex_rgb,
)
from textures import Canvas, make_pcb_texture


def build_uno(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()
    objs = []

    # 1. Iconic notched Arduino Uno R3 PCB (3.43 x 0.08 x 2.67, base y=0)
    pcb_poly = [
        (-1.715, -1.335),
        (1.48, -1.335),
        (1.60, -1.215),
        (1.60, -0.78),
        (1.715, -0.665),
        (1.715, 0.57),
        (1.60, 0.685),
        (1.60, 1.215),
        (1.48, 1.335),
        (-1.715, 1.335),
    ]
    objs.append(add_extrude_poly("uno_pcb_slab", pcb_poly, 0.08, mats['pcb_blue'], pos=(0, 0.04, 0), plane='xz', bevel=0.008))

    # Crisp 1024x768 FR4 PCB silkscreen + copper traces + gold pads (compact PNG, razor sharp)
    W, H = 1024, 768
    cv = Canvas(W, H, bg=0x12448e)
    cv.add_solder_mask_variation(seed=81, amount=0.018)

    def ux(gx):
        return ((gx + 1.66) / 3.32) * W

    def uy(gz):
        return ((1.28 - gz) / 2.56) * H

    dig_lx = [-0.295, -0.165, -0.035, 0.085, 0.215, 0.345, 0.475, 0.595, 0.655, 0.785, 0.905, 1.035, 1.165, 1.285]
    pwr_lx = [-0.785, -0.655, -0.525, -0.405, -0.275, -0.145, -0.015, 0.105, 0.235, 0.365, 0.485, 0.605, 0.735, 0.855, 0.985, 1.115, 1.245, 1.365]
    pwr_lbls = ['NC', 'IOREF', 'RST', '3V3', '5V', 'GND', 'GND', 'VIN', '', '', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'SDA', 'SCL']

    for i, lx in enumerate(dig_lx):
        tx = -0.55 + i * 0.11
        cv.polyline([(ux(lx), uy(-1.14)), (ux(lx), uy(-0.90)), (ux(tx), uy(-0.62)), (ux(tx), uy(0.15))], 3.5, 0x2a69c4, 0.88)
        cv.circle(ux(lx), uy(-1.205), 7.5, 0xd8b156)
    for i, lx in enumerate(pwr_lx):
        if not pwr_lbls[i]:
            continue
        tx = -0.55 + (i % 10) * 0.12
        cv.polyline([(ux(lx), uy(1.14)), (ux(lx), uy(0.92)), (ux(tx), uy(0.62))], 3.0, 0x245aa8, 0.84)
        cv.circle(ux(lx), uy(1.205), 7.5, 0xd8b156)
    cv.polyline([(ux(-1.35), uy(-0.55)), (ux(-0.95), uy(-0.55)), (ux(-0.72), uy(-0.36))], 4.0, 0x2a69c4, 0.88)
    cv.polyline([(ux(-1.35), uy(0.72)), (ux(-0.90), uy(0.72)), (ux(-0.60), uy(0.55))], 4.0, 0x245aa8, 0.84)

    cv.stroke_rect(ux(-0.62), uy(0.62), ux(1.12), uy(0.08), 2.5, 0xeef5ff, 0.85)
    cv.stroke_rect(ux(-1.55), uy(-0.22), ux(-0.98), uy(-0.88), 2.5, 0xeef5ff, 0.80)
    cv.stroke_rect(ux(-1.55), uy(0.96), ux(-0.95), uy(0.48), 2.5, 0xeef5ff, 0.80)
    cv.text("ARDUINO", ux(0.55), uy(-0.50), 22, color=0xf4f8ff, align='left')
    cv.text("UNO", ux(0.55), uy(-0.22), 56, color=0xf4f8ff, align='left')
    cv.text("R3", ux(1.22), uy(-0.24), 18, color=0x22d3ee, align='left')
    cv.text("DIGITAL (PWM~)", ux(0.48), uy(-0.98), 14, color=0xeef5ff)
    pwm = {3, 5, 6, 9, 10, 11}
    for i, lx in enumerate(dig_lx):
        cv.text(("~" if i in pwm else "") + str(i), ux(lx), uy(-1.07), 12, color=0xeef5ff)
    for i, lx in enumerate(pwr_lx):
        if pwr_lbls[i]:
            cv.text(pwr_lbls[i], ux(lx), uy(0.98), 11, color=0xeef5ff, angle_deg=90.0)
    cv.text("POWER", ux(-0.35), uy(0.82), 12, color=0xeef5ff)
    cv.text("ANALOG IN", ux(0.82), uy(0.82), 12, color=0xeef5ff)
    cv.text("ON", ux(1.12), uy(-0.55), 11, color=0xeef5ff)
    cv.text("L", ux(-0.35), uy(-0.88), 11, color=0xeef5ff)
    cv.text("ICSP", ux(1.42), uy(0.28), 11, color=0xeef5ff, angle_deg=90.0)

    pcb_img = cv.to_blender_image("uno_pcb_tex")
    pcb_mat = make_tex_mat("M_Uno_Top", pcb_img, roughness=0.52, metallic=0.02, coat=0.08, coat_rough=0.35)
    # Map top plane cleanly inside notched PCB outline so it never overhangs chamfers
    top_poly = [
        (-1.69, -1.31),
        (1.46, -1.31),
        (1.57, -1.20),
        (1.57, -0.77),
        (1.68, -0.66),
        (1.68, 0.56),
        (1.57, 0.67),
        (1.57, 1.20),
        (1.46, 1.31),
        (-1.69, 1.31),
    ]
    top_mesh = bpy.data.meshes.new("uno_top_plane")
    tbm = bmesh.new()
    tuv = tbm.loops.layers.uv.new('UVMap')
    tvs = [tbm.verts.new((px, -pz, 0.082)) for (px, pz) in top_poly]
    tf = tbm.faces.new(list(reversed(tvs)))  # reversed because top_poly is clockwise in (x, z) -> CCW in (x, -z)
    for loop, v in zip(tf.loops, list(reversed(top_poly))):
        loop[tuv].uv = ((v[0] + 1.66) / 3.32, (1.28 - v[1]) / 2.56)
    tbm.normal_update()
    tbm.to_mesh(top_mesh)
    tbm.free()
    top_obj = bpy.data.objects.new("uno_top_plane", top_mesh)
    top_obj.data.materials.append(pcb_mat)
    bpy.context.scene.collection.objects.link(top_obj)
    objs.append(top_obj)

    objs.extend(add_mounting_holes("uno_mh", [(-1.08, -1.16), (-1.12, 1.14), (1.34, -1.14), (1.34, 0.96)], 0.082, 0.08, 0.052, mats))

    # 2. Female pin headers at exact DIG_X and PWR_X coordinates
    def add_female_blk(prefix, xs, z):
        x0, x1 = min(xs), max(xs)
        cx = (x0 + x1) * 0.5
        w = (x1 - x0) + 0.14
        objs.append(add_box(f"{prefix}_body", w, 0.56, 0.18, mats['black'], (cx, 0.08 + 0.28, z), bevel=0.014))
        for k, x in enumerate(xs):
            objs.append(add_box(f"{prefix}_hole_{k}", 0.064, 0.04, 0.064, mats['dark'], (x, 0.635, z)))
            objs.append(add_box(f"{prefix}_pin_{k}", 0.025, 0.04, 0.025, mats['gold'], (x, 0.618, z)))
            objs.append(add_box(f"{prefix}_tail_{k}", 0.036, 0.06, 0.036, mats['tin'], (x, 0.05, z)))

    add_female_blk("uno_dig_lo", dig_lx[:8], -1.205)
    add_female_blk("uno_dig_hi", dig_lx[8:], -1.205)
    add_female_blk("uno_pwr", pwr_lx[:8], 1.205)
    add_female_blk("uno_ana", pwr_lx[10:], 1.205)

    # 3. USB-B metallic port centered at opening (-1.54, 0.49, -0.55)
    objs.append(add_box("uno_usb_shell", 0.66, 0.56, 0.60, mats['silver'], (-1.25, 0.36, -0.55), bevel=0.025))
    objs.append(add_box("uno_usb_lip", 0.04, 0.60, 0.64, mats['silver'], (-1.56, 0.36, -0.55), bevel=0.012))
    objs.append(add_box("uno_usb_cav", 0.14, 0.38, 0.40, mats['dark'], (-1.52, 0.42, -0.55)))
    objs.append(add_box("uno_usb_tongue", 0.12, 0.14, 0.20, mats['white'], (-1.50, 0.43, -0.55), bevel=0.01))

    # 4. DC Barrel Jack
    objs.append(add_box("uno_dc_body", 0.64, 0.50, 0.46, mats['black'], (-1.24, 0.33, 0.72), bevel=0.02))
    objs.append(add_cyl("uno_dc_bore", 0.16, 0.16, 0.08, mats['dark'], (-1.53, 0.34, 0.72), axis='x', segs=20))
    objs.append(add_cyl("uno_dc_pin", 0.04, 0.04, 0.12, mats['gold'], (-1.50, 0.34, 0.72), axis='x', segs=12))

    # 5. ATmega328P DIP-28 in IC Socket + crisp top laser marking
    objs.append(add_box("uno_mcu_sock", 1.72, 0.07, 0.42, mats['black'], (0.24, 0.115, 0.36), bevel=0.01))
    objs.append(add_box("uno_mcu_body", 1.66, 0.12, 0.36, mats['ic'], (0.24, 0.21, 0.36), bevel=0.015))
    objs.append(add_cyl("uno_mcu_notch", 0.06, 0.06, 0.13, mats['dark'], (-0.56, 0.215, 0.36), axis='y', segs=16))
    icv = Canvas(512, 128, bg=0x131418)
    icv.text("ATMEGA328P-PU", 256, 64, 34, color=0xb8bec8)
    ic_mat = make_tex_mat("M_Uno_MCU", icv.to_blender_image("uno_mcu_tex"), roughness=0.45, coat=0.1)
    objs.append(add_plane("uno_mcu_lbl", 1.48, 0.28, ic_mat, pos=(0.26, 0.272, 0.36), normal='+y'))
    for i in range(14):
        px = -0.46 + i * 0.108
        for s in (-1, 1):
            objs.append(add_box(f"uno_mcupin_{i}_{s}", 0.036, 0.12, 0.06, mats['tin'], (px, 0.15, 0.36 + s * 0.20)))

    # 6. ATmega16U2 + Crystal + Regulator + Caps + Reset + ICSP
    objs.append(add_box("uno_16u2", 0.26, 0.04, 0.26, mats['ic'], (-0.68, 0.10, -0.52), bevel=0.008))
    objs.append(add_box("uno_xtal", 0.34, 0.10, 0.15, mats['silver'], (-0.42, 0.13, -0.14), bevel=0.035))
    objs.append(add_box("uno_vreg", 0.28, 0.07, 0.18, mats['ic'], (-1.12, 0.115, 0.22), bevel=0.01))
    objs.append(add_box("uno_vreg_tab", 0.14, 0.05, 0.22, mats['silver'], (-1.28, 0.105, 0.22)))
    objs.extend(add_mini_cap("uno_cap1", (-0.58, 0.08, 0.78), r=0.11, h=0.26, mats=mats))
    objs.extend(add_mini_cap("uno_cap2", (-0.30, 0.08, 0.78), r=0.11, h=0.26, mats=mats))
    objs.append(add_box("uno_rst_base", 0.26, 0.08, 0.22, mats['silver'], (-1.36, 0.12, -1.06), bevel=0.015))
    objs.append(add_cyl("uno_rst_cap", 0.07, 0.07, 0.08, mats['red'], (-1.36, 0.18, -1.06), axis='y', segs=16, bevel=0.01))
    for hz, hx in [(0.0, 1.44), (-0.94, -0.60)]:
        add_pin_header(f"uno_icsp_{hx:.1f}", [hx - 0.06, hx + 0.06], 0.08, hz - 0.06, top_h=0.07, up_h=0.14, down_h=0.0, pin_w=0.036, base_d=0.22, mats=mats, solder_fillets=False)
        for dx in (-0.06, 0.06):
            objs.append(add_box(f"uno_icsp_p2_{hx:.1f}_{dx}", 0.036, 0.14, 0.036, mats['gold'], (hx + dx, 0.22, hz + 0.06)))

    objs.extend(add_smd_parts("uno_smd", [
        ('res', 0.0, -0.58, 0), ('res', 0.15, -0.58, 0), ('cap', -0.92, -0.10, 1.57),
        ('cap', -0.82, 0.22, 0), ('res', -0.12, -0.58, 0), ('led_r', -0.35, -0.62, 0),
    ], 0.082, mats=mats))

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "Uno_Body")
    add_box("led_on", 0.09, 0.045, 0.055, mats['led_on'], (1.12, 0.102, -0.45), bevel=0.006)
    add_box("led_l", 0.09, 0.045, 0.055, mats['led_l'], (-0.35, 0.102, -0.78), bevel=0.006)

    export_glb(os.path.join(out_dir_glb, "uno.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "uno.webp"), dir_gltf=(0.75, 0.68, 1.15))


def build_breadboard(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    W_BB, H_BB, D_BB = 8.25, 0.22, 2.75
    TW, TH = 1024, 342
    cv = Canvas(TW, TH, bg=0xded7c7)
    cv.add_solder_mask_variation(seed=17, amount=0.015)

    def bx(gx):
        return ((gx + W_BB * 0.5) / W_BB) * TW

    def by(gz):
        return ((D_BB * 0.5 - gz) / D_BB) * TH

    cv.rect(0, by(0.10), TW, by(-0.14), 0xc4baa6)

    rails = [
        (-1.24, -1.32, 0xb83028, '+'),
        (-1.08, -1.015, 0x1e52a8, '-'),
        (1.08, 1.015, 0xb83028, '+'),
        (1.24, 1.32, 0x1e52a8, '-'),
    ]
    for z_hole, z_line, col, sign in rails:
        cv.line(bx(-3.88), by(z_line), bx(3.88), by(z_line), 3.4, col, 0.92)
        cv.text(sign, bx(-3.98), by(z_hole), 13, color=col)
        cv.text(sign, bx(3.98), by(z_hole), 13, color=col)

    for k in [0, 4, 9, 14, 19, 24, 29, 34, 39, 44, 49, 54]:
        hx = -3.6 + k * 0.125
        lbl = str(k + 1)
        cv.text(lbl, bx(hx), by(-0.96), 8.5, color=0x554c3d)
        cv.text(lbl, bx(hx), by(0.94), 8.5, color=0x554c3d)

    rows_z = [-0.90, -0.74, -0.58, -0.42, -0.26, 0.22, 0.38, 0.54, 0.70, 0.86]
    letters = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j']
    for z_r, ch in zip(rows_z, letters):
        cv.text(ch, bx(-3.88), by(z_r), 10, color=0x554c3d)
        cv.text(ch, bx(3.92), by(z_r), 10, color=0x554c3d)

    bb_img = cv.to_blender_image("bb_top_tex")
    # Matte ABS plastic top (coat=0.0 so it looks like warm cream ABS, never mirror grey)
    bb_top_mat = make_tex_mat("M_BB_Top", bb_img, roughness=0.82, metallic=0.0, coat=0.0)
    hole_wall_mat = make_mat("M_BB_HoleWall", (0.14, 0.13, 0.11), roughness=0.85)
    hole_bottom_mat = make_mat("M_BB_Socket", (0.04, 0.042, 0.048), roughness=0.65)

    # Lower ABS body + dark recessed contact wells
    add_box("bb_base", W_BB, 0.155, D_BB, mats['cream'], pos=(0, 0.0775, 0), bevel=0.024, segs=2)
    add_box("bb_hole_bed", 7.65, 0.014, 2.58, hole_bottom_mat, pos=(0.02, 0.158, 0))

    # Build top perforated face with explicit +Z Blender (+Y glTF) normals
    all_zs = [-1.24, -1.08, 1.08, 1.24] + rows_z
    hole_half = 0.026
    xs_breaks = [-W_BB * 0.5]
    for k in range(59):
        cx = -3.6 + k * 0.125
        xs_breaks.append(cx - hole_half)
        xs_breaks.append(cx + hole_half)
    xs_breaks.append(W_BB * 0.5)

    zs_sorted = sorted(all_zs)
    zs_breaks = [-D_BB * 0.5]
    hole_z_indices = set()
    trough_z_idx = None
    for hz in zs_sorted:
        if hz > 0.0 and trough_z_idx is None:
            zs_breaks.append(-0.14)
            trough_z_idx = len(zs_breaks) - 1
            zs_breaks.append(0.10)
        zs_breaks.append(hz - hole_half)
        hole_z_indices.add(len(zs_breaks) - 1)
        zs_breaks.append(hz + hole_half)
    zs_breaks.append(D_BB * 0.5)

    hole_x_indices = set(range(1, len(xs_breaks) - 1, 2))
    nx, nz = len(xs_breaks), len(zs_breaks)

    mesh = bpy.data.meshes.new("bb_top_perforated")
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new('UVMap')

    top_v = [[bm.verts.new((vx, -vz, 0.22)) for vz in zs_breaks] for vx in xs_breaks]

    def set_uv(face, coords_xz):
        for loop, (cx, cz) in zip(face.loops, coords_xz):
            loop[uv_layer].uv = ((cx + W_BB * 0.5) / W_BB, (D_BB * 0.5 - cz) / D_BB)

    for ix in range(nx - 1):
        x0, x1 = xs_breaks[ix], xs_breaks[ix + 1]
        is_hx = ix in hole_x_indices
        for iz in range(nz - 1):
            z0, z1 = zs_breaks[iz], zs_breaks[iz + 1]
            # Note in Blender: y0 = -z0, y1 = -z1 (so y1 < y0 since z1 > z0).
            # Counter-clockwise looking down from +Z Blender: (x0, -z1) -> (x1, -z1) -> (x1, -z0) -> (x0, -z0)
            if is_hx and (iz in hole_z_indices):
                v_00 = top_v[ix][iz + 1]      # (x0, -z1)
                v_10 = top_v[ix + 1][iz + 1]  # (x1, -z1)
                v_11 = top_v[ix + 1][iz]      # (x1, -z0)
                v_01 = top_v[ix][iz]          # (x0, -z0)
                b_00 = bm.verts.new((x0, -z1, 0.162))
                b_10 = bm.verts.new((x1, -z1, 0.162))
                b_11 = bm.verts.new((x1, -z0, 0.162))
                b_01 = bm.verts.new((x0, -z0, 0.162))
                # Inward-facing walls
                for quad in [(v_00, b_00, b_10, v_10), (v_10, b_10, b_11, v_11), (v_11, b_11, b_01, v_01), (v_01, b_01, b_00, v_00)]:
                    fw = bm.faces.new(quad)
                    fw.material_index = 1
            elif iz == trough_z_idx:
                btl = bm.verts.new((x0, -z1, 0.175))
                btr = bm.verts.new((x1, -z1, 0.175))
                bbr = bm.verts.new((x1, -z0, 0.175))
                bbl = bm.verts.new((x0, -z0, 0.175))
                f = bm.faces.new((btl, btr, bbr, bbl))
                f.material_index = 0
                set_uv(f, [(x0, z1), (x1, z1), (x1, z0), (x0, z0)])
                # Trough walls facing into trough
                for quad in [(top_v[ix][iz], bbl, bbr, top_v[ix + 1][iz]), (top_v[ix + 1][iz + 1], btr, btl, top_v[ix][iz + 1])]:
                    fw = bm.faces.new(quad)
                    fw.material_index = 2
            else:
                f = bm.faces.new((top_v[ix][iz + 1], top_v[ix + 1][iz + 1], top_v[ix + 1][iz], top_v[ix][iz]))
                f.material_index = 0
                set_uv(f, [(x0, z1), (x1, z1), (x1, z0), (x0, z0)])

    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    top_obj = bpy.data.objects.new("bb_top", mesh)
    top_obj.data.materials.append(bb_top_mat)
    top_obj.data.materials.append(hole_wall_mat)
    top_obj.data.materials.append(mats['cream'])
    bpy.context.scene.collection.objects.link(top_obj)

    add_box("bb_wall_n", W_BB, 0.065, 0.025, mats['cream'], pos=(0, 0.1875, -D_BB * 0.5 + 0.0125))
    add_box("bb_wall_s", W_BB, 0.065, 0.025, mats['cream'], pos=(0, 0.1875, D_BB * 0.5 - 0.0125))
    add_box("bb_wall_w", 0.025, 0.065, D_BB, mats['cream'], pos=(-W_BB * 0.5 + 0.0125, 0.1875, 0))
    add_box("bb_wall_e", 0.025, 0.065, D_BB, mats['cream'], pos=(W_BB * 0.5 - 0.0125, 0.1875, 0))

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "Breadboard_830")
    export_glb(os.path.join(out_dir_glb, "breadboard.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "breadboard.webp"), dir_gltf=(0.75, 0.68, 1.15))


def build_lcd(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    # Upright facing +Z, centered at (0,0,0): width 4.0, height 1.8, depth 0.65 (z in [-0.325, +0.325])
    # PCB positioned at z = +0.04 (so front bezel spans +0.08..+0.325 and COB/pads on back reach -0.28)
    pcb_w, pcb_h = 4.0, 1.8
    add_box("lcd_pcb", pcb_w, pcb_h, 0.08, mats['pcb_green'], pos=(0, 0, 0.04), bevel=0.02)

    W, H = 1024, 512
    cv = Canvas(W, H, bg=0x116638)
    cv.add_solder_mask_variation(seed=3, amount=0.015)
    for n in range(1, 17):
        px = 1.5375 - (n - 1) * 0.1275
        u = (px + 2.0) / 4.0
        cv.circle(u * W, 0.08 * H, 10, 0xd8b156)
        cv.text(str(n), u * W, 0.15 * H, 13, color=0xf2f8f4)
    cv.text("1602A", 0.14 * W, 0.12 * H, 20, color=0xf2f8f4)
    cv.text("J204A", 0.88 * W, 0.88 * H, 20, color=0xf2f8f4)
    pcb_img = cv.to_blender_image("lcd_pcb_tex")
    pcb_tex_mat = make_tex_mat("M_LCD_PCB", pcb_img, roughness=0.46, metallic=0.02, coat=0.14)
    add_plane("lcd_pcb_front", 3.92, 1.72, pcb_tex_mat, pos=(0, 0, 0.082), normal='+z')

    for hx in (-1.84, 1.84):
        for hy in (-0.74, 0.74):
            add_lathe(f"lcd_mh_{hx}_{hy}", [(0.055, -0.045), (0.095, -0.045), (0.095, 0.045), (0.055, 0.045)],
                      mats['gold'], pos=(hx, hy, 0.04), axis='z', segs=20)
            add_cyl(f"lcd_mhb_{hx}_{hy}", 0.052, 0.052, 0.10, mats['dark'], pos=(hx, hy, 0.04), axis='z', segs=16)

    # Dark anodized bezel (3.56 x 1.26) from z=+0.08 to z=+0.325
    bezel_mat = make_mat("M_LCD_Bezel", (0.055, 0.065, 0.082), metallic=0.65, roughness=0.35, coat=0.12)
    add_box("lcd_bz_top", 3.56, 0.17, 0.245, bezel_mat, pos=(0, 0.545, 0.2025), bevel=0.014)
    add_box("lcd_bz_bot", 3.56, 0.17, 0.245, bezel_mat, pos=(0, -0.545, 0.2025), bevel=0.014)
    add_box("lcd_bz_left", 0.17, 0.94, 0.245, bezel_mat, pos=(-1.695, 0, 0.2025), bevel=0.014)
    add_box("lcd_bz_right", 0.17, 0.94, 0.245, bezel_mat, pos=(1.695, 0, 0.2025), bevel=0.014)
    add_box("lcd_bl_side", 0.14, 0.92, 0.22, mats['white'], pos=(1.82, 0, 0.19), bevel=0.015)

    # Backside details: COB blobs, resistors, I2C header area
    add_cyl("lcd_cob1", 0.28, 0.26, 0.10, mats['ic'], pos=(-0.45, 0.0, -0.05), axis='z', segs=24, bevel=0.02)
    add_cyl("lcd_cob2", 0.28, 0.26, 0.10, mats['ic'], pos=(0.45, 0.0, -0.05), axis='z', segs=24, bevel=0.02)
    for rx in (-1.2, -1.0, 1.0, 1.2):
        add_box(f"lcd_r_{rx}", 0.10, 0.05, 0.04, mats['black'], pos=(rx, 0.42, -0.02))

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "LCD_Body")

    # Separate `lcd_screen` with clean [0,1]x[0,1] planar UVs facing +Z
    SW, SH = 1024, 288
    scv = Canvas(SW, SH, bg=0x1e5398)
    for py in range(16, SH - 16, 8):
        scv.line(16, py, SW - 16, py, 1.2, 0x2d6cc0, 0.25)
    scv.text("T:22.5C H:48%", 46, 194, 54, color=0xf4fbff, align='left')
    scv.text("Presence ok!", 46, 94, 54, color=0xf4fbff, align='left')
    scr_img = scv.to_blender_image("lcd_screen_tex")
    scr_mat = make_tex_mat("M_LCD_Screen", scr_img, roughness=0.14, metallic=0.0, coat=0.85, coat_rough=0.05, emissive_strength=0.45)
    add_plane("lcd_screen", 3.24, 0.94, scr_mat, pos=(0, 0, 0.305), normal='+z')

    # Separate `lcd_header` (right-angle 16-pin header anchored cleanly into PCB at z=+0.04, bending out to z=+0.30)
    hdr_objs = []
    xs_lcd = [1.5375 - (n - 1) * 0.1275 for n in range(1, 17)]
    cx_h = (min(xs_lcd) + max(xs_lcd)) * 0.5
    hdr_objs.append(add_box("lh_bar", 2.04, 0.11, 0.11, mats['black'], pos=(cx_h, -0.76, 0.13), bevel=0.012))
    for n, px in enumerate(xs_lcd):
        # Horizontal bridge from PCB pad (z=0.04) through shroud (z=0.13) to z=0.30
        hdr_objs.append(add_box(f"lh_horiz_{n}", 0.036, 0.036, 0.28, mats['gold'], pos=(px, -0.76, 0.17), bevel=0.004))
        # Vertical pin descending below -0.90 at z=0.30
        hdr_objs.append(add_box(f"lh_vert_{n}", 0.036, 0.38, 0.036, mats['gold'], pos=(px, -0.935, 0.30), bevel=0.004))
        hdr_objs.append(add_box(f"lh_sol_{n}", 0.055, 0.055, 0.04, mats['solder'], pos=(px, -0.76, 0.02)))
    join_objects(hdr_objs, "lcd_header")

    export_glb(os.path.join(out_dir_glb, "lcd.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "lcd.webp"), dir_gltf=(0.55, 0.38, 1.25))
