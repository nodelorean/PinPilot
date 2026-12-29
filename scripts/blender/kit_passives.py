"""High-realism Blender generators for Kit LEDs, Resistors, Power, Wires, and Auxiliary parts:
led-red, led-green, led-yellow, led-blue, led-rgb, resistor, power, wires-mm, wires-fm,
dupont-housing, usb-power-cable.
"""
import math
import os
import bpy
import bmesh
from common import (
    clear_scene, g2b, rot_g2b, get_mats, make_mat, make_tex_mat,
    add_box, add_cyl, add_sphere, add_lathe, add_tube, add_plane,
    add_pin_header, add_mounting_holes, add_mini_cap, add_mini_resistor, add_smd_parts,
    join_objects, export_glb, render_studio_thumb,
)
from textures import Canvas, make_pcb_texture


def _build_led(name, color_rgb, out_dir_glb, out_dir_thumb, rgb=False):
    clear_scene()
    mats = get_mats()

    # 1. Internal metallic lead frame (`led_leads`)
    lead_objs = []
    if rgb:
        xs = [-0.09, -0.03, 0.03, 0.09]
        for i, lx in enumerate(xs):
            lead_objs.append(add_cyl(f"ll_pin_{i}", 0.018, 0.018, 0.42, mats['tin'], pos=(lx, 0.21, 0), axis='y', segs=10))
            lead_objs.append(add_cyl(f"ll_sh_{i}", 0.026, 0.026, 0.05, mats['tin'], pos=(lx, 0.34, 0), axis='y', segs=10))
        lead_objs.append(add_box("ll_anvil", 0.12, 0.08, 0.09, mats['silver'], pos=(0, 0.48, 0), bevel=0.01))
        join_objects(lead_objs, "led_leads")
        # 3 micro LED chips inside dome
        for dx, col in [(-0.03, (1.0, 0.15, 0.1)), (0.0, (0.15, 0.95, 0.3)), (0.03, (0.15, 0.45, 1.0))]:
            dm = make_mat(f"M_RGB_Die_{dx}", col, roughness=0.2, emissive=col, emissive_strength=1.4)
            add_sphere(f"rgb_die_{dx}", 0.018, dm, pos=(dx, 0.535, 0.015), segs=10, rings=8)
    else:
        # Anode (-0.0635, longer in classic LEDs) & Cathode (+0.0635) + internal anvil & cup
        lead_objs.append(add_cyl("ll_an", 0.021, 0.021, 0.42, mats['tin'], pos=(-0.0635, 0.21, 0), axis='y', segs=10))
        lead_objs.append(add_cyl("ll_ca", 0.021, 0.021, 0.36, mats['tin'], pos=(0.0635, 0.18, 0), axis='y', segs=10))
        lead_objs.append(add_cyl("ll_sha", 0.029, 0.029, 0.06, mats['tin'], pos=(-0.0635, 0.34, 0), axis='y', segs=10))
        lead_objs.append(add_cyl("ll_shc", 0.029, 0.029, 0.06, mats['tin'], pos=(0.0635, 0.33, 0), axis='y', segs=10))
        lead_objs.append(add_box("ll_post", 0.044, 0.14, 0.044, mats['silver'], pos=(-0.05, 0.45, 0), bevel=0.006))
        lead_objs.append(add_box("ll_cup", 0.044, 0.11, 0.044, mats['silver'], pos=(0.05, 0.43, 0), bevel=0.006))
        lead_objs.append(add_cyl("ll_refl", 0.058, 0.036, 0.035, mats['silver'], pos=(0.05, 0.50, 0), axis='y', segs=16))
        join_objects(lead_objs, "led_leads")

    # 2. Translucent epoxy dome (`led_lens`) with flat cathode rim on +X, bounds [-0.20..+0.20, 0.33..0.84, -0.20..+0.20]
    profile = [(0.0, 0.35), (0.195, 0.35), (0.195, 0.388), (0.168, 0.405), (0.168, 0.65)]
    for i in range(1, 10):
        a = (i / 10.0) * (math.pi * 0.5)
        profile.append((0.168 * math.cos(a), 0.65 + 0.168 * math.sin(a)))
    profile.append((0.0, 0.818))

    lens_mat = make_mat(
        f"M_{name}_Lens",
        color_rgb,
        metallic=0.0,
        roughness=0.10,
        coat=0.92,
        coat_rough=0.05,
        alpha=0.62 if rgb else 0.86,
        ior=1.52,
        emissive=(0.12, 0.12, 0.14) if rgb else color_rgb,
        emissive_strength=0.08 if rgb else 0.32,
    )
    lens = add_lathe("led_lens", profile, lens_mat, pos=(0, 0, 0), axis='y', segs=36)
    # Apply cathode flat on +X rim (y < 0.40 and x > 0.172)
    for v in lens.data.vertices:
        if v.co.z < 0.40 and v.co.x > 0.172:
            v.co.x = 0.172
    lens.data.update()

    export_glb(os.path.join(out_dir_glb, f"{name}.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, f"{name}.webp"), dir_gltf=(0.72, 0.48, 1.15))


def build_all_leds(out_dir_glb, out_dir_thumb):
    _build_led("led-red", (0.88, 0.12, 0.10), out_dir_glb, out_dir_thumb, rgb=False)
    _build_led("led-green", (0.12, 0.78, 0.28), out_dir_glb, out_dir_thumb, rgb=False)
    _build_led("led-yellow", (0.94, 0.72, 0.08), out_dir_glb, out_dir_thumb, rgb=False)
    _build_led("led-blue", (0.14, 0.42, 0.92), out_dir_glb, out_dir_thumb, rgb=False)
    _build_led("led-rgb", (0.86, 0.91, 0.96), out_dir_glb, out_dir_thumb, rgb=True)


def build_resistor(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    # Local bounds [-0.19..+0.19, -0.09..+0.09, -0.09..+0.09], axial leads to x=±0.28 bending down to y=-0.10
    prof = [(0.0, -0.185), (0.055, -0.185), (0.086, -0.155), (0.086, -0.115),
            (0.074, -0.075), (0.074, 0.075), (0.086, 0.115), (0.086, 0.155), (0.055, 0.185), (0.0, 0.185)]
    add_lathe("res_body", prof, mats['res_beige'], pos=(0, 0, 0), axis='x', segs=32)

    # 220 ohm 4-band (Red, Red, Brown, Gold)
    bands = [(-0.12, mats['band_red'], 0.087), (-0.045, mats['band_red'], 0.076), (0.03, mats['band_brown'], 0.076), (0.12, mats['gold'], 0.087)]
    for i, (bx, bm, br) in enumerate(bands):
        add_cyl(f"res_b{i}", br, br, 0.028, bm, pos=(bx, 0, 0), axis='x', segs=28)

    # Formed tinned axial leads (seated deep to y=-0.16 -> world y=0.14 inside breadboard holes)
    for s in (-1, 1):
        add_tube(f"res_leg_{s}", [(s * 0.18, 0.0, 0.0), (s * 0.255, 0.0, 0.0), (s * 0.28, -0.025, 0.0), (s * 0.28, -0.16, 0.0)],
                 0.018, mats['tin'], segs_per_span=5, ring_segs=10)

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "Resistor_220")
    export_glb(os.path.join(out_dir_glb, "resistor.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "resistor.webp"), dir_gltf=(0.55, 0.50, 1.25))


def build_power(out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()

    # MB102 Breadboard Power Module (~1.5 x 0.8 x 1.4, centered XZ, base y=0)
    add_box("pwr_pcb", 1.50, 0.07, 1.40, mats['pcb_blue'], pos=(0, 0.42, 0), bevel=0.02)
    pcb_img = make_pcb_texture(
        "pwr_pcb_tex", w=512, h=480, bg=0x164a96, seed=71, traces=14,
        pads=[(0.27, 0.07, 8), (0.37, 0.07, 8), (0.27, 0.93, 8), (0.37, 0.93, 8)],
        holes=[(0.06, 0.09, 12), (0.94, 0.09, 12), (0.06, 0.91, 12), (0.94, 0.91, 12)],
        texts=[("MB102", 0.24, 0.80, 19), ("5V  3.3V", 0.72, 0.16, 15), ("ON", 0.18, 0.56, 13)],
    )
    add_plane("pwr_pcb_top", 1.46, 1.36, make_tex_mat("M_PWR_PCB", pcb_img, roughness=0.45, coat=0.14), pos=(0, 0.457, 0), normal='+y')
    add_mounting_holes("pwr_mh", [(-0.65, -0.58), (0.65, -0.58), (-0.65, 0.58), (0.65, 0.58)], 0.457, 0.07, 0.042, mats)

    # DC barrel jack facing +Z
    add_box("pwr_jack", 0.50, 0.36, 0.44, mats['black'], pos=(0, 0.62, -0.24), bevel=0.02)
    add_cyl("pwr_jring", 0.14, 0.14, 0.05, mats['silver'], pos=(0, 0.62, -0.02), axis='z', segs=24)
    add_cyl("pwr_jbore", 0.08, 0.08, 0.06, mats['dark'], pos=(0, 0.62, -0.01), axis='z', segs=18)
    add_cyl("pwr_jpin", 0.024, 0.024, 0.08, mats['gold'], pos=(0, 0.62, 0.0), axis='z', segs=12)

    # 2 electrolytic caps + AMS1117 + heatsink fins + green/red LEDs + push switch
    add_mini_cap("pwr_c1", (-0.42, 0.455, 0.08), r=0.125, h=0.28, mats=mats)
    add_mini_cap("pwr_c2", (-0.12, 0.455, 0.08), r=0.125, h=0.28, mats=mats)
    add_box("pwr_reg", 0.28, 0.09, 0.18, mats['ic'], pos=(0.34, 0.50, 0.06), bevel=0.01)
    add_box("pwr_hs_base", 0.32, 0.22, 0.04, mats['silver'], pos=(0.34, 0.60, -0.04))
    for i in range(5):
        add_box(f"pwr_fin_{i}", 0.022, 0.24, 0.08, mats['silver'], pos=(0.20 + i * 0.07, 0.61, -0.07))
    add_box("pwr_sw", 0.24, 0.16, 0.24, mats['black'], pos=(-0.48, 0.535, -0.36), bevel=0.015)
    add_cyl("pwr_sw_btn", 0.07, 0.07, 0.12, mats['white'], pos=(-0.48, 0.64, -0.36), axis='y', segs=16)

    # 2x3 voltage selector headers (5V / OFF / 3.3V) + yellow jumper caps
    for hz in (-0.36, 0.36):
        add_pin_header(f"pwr_sel_{hz:.1f}", [0.36, 0.48, 0.60], 0.455, hz, top_h=0.06, up_h=0.12, down_h=0.0, pin_w=0.036, base_d=0.10, mats=mats)
        add_box(f"pwr_jcap_{hz:.1f}", 0.20, 0.13, 0.10, mats['yellow'], pos=(0.42, 0.57, hz), bevel=0.012)

    add_smd_parts("pwr_smd", [('led_g', 0.14, 0.44, 0), ('res', 0.14, 0.32, 1.57)], 0.457, mats=mats)
    # 2x2 breadboard rail pins (top & bottom)
    add_pin_header("pwr_hdr_n", [-0.36, -0.22], 0.455, -0.58, top_h=0.09, up_h=0.08, down_h=0.45, pin_w=0.04, base_d=0.18, mats=mats)
    add_pin_header("pwr_hdr_n2", [-0.36, -0.22], 0.455, -0.46, top_h=0.0, up_h=0.08, down_h=0.45, pin_w=0.04, base_d=0.10, mats=mats, solder_fillets=False)
    add_pin_header("pwr_hdr_s", [-0.36, -0.22], 0.455, 0.58, top_h=0.09, up_h=0.08, down_h=0.45, pin_w=0.04, base_d=0.18, mats=mats)
    add_pin_header("pwr_hdr_s2", [-0.36, -0.22], 0.455, 0.46, top_h=0.0, up_h=0.08, down_h=0.45, pin_w=0.04, base_d=0.10, mats=mats, solder_fillets=False)

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "Power_MB102")
    export_glb(os.path.join(out_dir_glb, "power.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, "power.webp"), dir_gltf=(0.75, 0.62, 1.15))


def _build_wires(female_male, out_dir_glb, out_dir_thumb):
    clear_scene()
    mats = get_mats()
    name = "wires-fm" if female_male else "wires-mm"
    cols = [mats['red'], mats['black'], mats['yellow'], mats['green'], mats['blue']]
    n = 3 if female_male else 5

    for i in range(n):
        lane = (i - (n - 1) * 0.5) * 0.15
        z0 = -0.36 + i * 0.05
        z1 = 0.36 - i * 0.05
        a = z0 - lane * 0.20
        b = z1 + lane * 0.18
        pts = [
            (-0.86, 0.055, a),
            (-0.46, 0.16 + (i % 3) * 0.045, lane * 0.65),
            (0.0, 0.21 + ((i + 1) % 3) * 0.045, lane * 0.5),
            (0.46, 0.15 + (i % 2) * 0.05, lane * 0.3 + z1 * 0.24),
            (0.86, 0.055, b),
        ]
        add_tube(f"w_cord_{i}", pts, 0.026, cols[i], segs_per_span=7, ring_segs=10)
        # Right Dupont 1P male end
        add_box(f"w_rh_{i}", 0.26, 0.092, 0.092, mats['black'], pos=(0.98, 0.055, b), bevel=0.008)
        add_box(f"w_rw_{i}", 0.048, 0.012, 0.038, mats['tin'], pos=(0.96, 0.102, b))
        add_box(f"w_rp_{i}", 0.17, 0.022, 0.022, mats['tin'], pos=(1.18, 0.055, b))
        # Left Dupont 1P (female or male)
        add_box(f"w_lh_{i}", 0.26, 0.092, 0.092, mats['black'], pos=(-0.98, 0.055, a), bevel=0.008)
        add_box(f"w_lw_{i}", 0.048, 0.012, 0.038, mats['tin'], pos=(-0.96, 0.102, a))
        if female_male:
            add_box(f"w_lf_{i}", 0.025, 0.046, 0.046, mats['dark'], pos=(-1.105, 0.055, a))
        else:
            add_box(f"w_lp_{i}", 0.17, 0.022, 0.022, mats['tin'], pos=(-1.18, 0.055, a))

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], f"Wires_{'FM' if female_male else 'MM'}")
    export_glb(os.path.join(out_dir_glb, f"{name}.glb"))
    render_studio_thumb(os.path.join(out_dir_thumb, f"{name}.webp"), dir_gltf=(0.65, 0.65, 1.25))


def build_wires_mm(out_dir_glb, out_dir_thumb):
    _build_wires(False, out_dir_glb, out_dir_thumb)


def build_wires_fm(out_dir_glb, out_dir_thumb):
    _build_wires(True, out_dir_glb, out_dir_thumb)


def build_dupont_housing(out_dir_glb):
    """Auxiliary 1P Dupont housing with origin at pin tip (0,0,0), extending +Y up to 0.31."""
    clear_scene()
    mats = get_mats()
    add_box("dh_body", 0.092, 0.26, 0.092, mats['black'], pos=(0, 0.145, 0), bevel=0.008)
    add_box("dh_pin", 0.024, 0.095, 0.024, mats['tin'], pos=(0, 0.022, 0), bevel=0.003)
    add_cyl("dh_strain", 0.031, 0.036, 0.038, mats['black'], pos=(0, 0.292, 0), axis='y', segs=12)
    add_box("dh_win", 0.038, 0.048, 0.012, mats['silver'], pos=(0, 0.175, 0.044))
    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "Dupont_Housing_1P")
    export_glb(os.path.join(out_dir_glb, "dupont-housing.glb"))


def build_usb_power_cable(out_dir_glb):
    """Auxiliary USB-B cable + 5V power bank anchored at (0,0,0) = USB-B port face, bench at y=-0.49."""
    clear_scene()
    mats = get_mats()
    cable_mat = make_mat("M_USB_Cable", (0.045, 0.05, 0.06), roughness=0.78)
    bank_mat = make_mat("M_PowerBank", (0.07, 0.08, 0.10), metallic=0.35, roughness=0.40, coat=0.12)
    cyan_led = make_mat("M_Cyan_LED", (0.13, 0.83, 0.93), roughness=0.20, emissive=(0.13, 0.83, 0.93), emissive_strength=1.8)

    # USB-B metal plug + ribbed overmold
    add_box("usb_b_metal", 0.28, 0.30, 0.36, mats['silver'], pos=(0.11, 0, 0), bevel=0.02)
    add_box("usb_b_grip", 0.58, 0.40, 0.46, mats['black'], pos=(-0.33, 0, 0), bevel=0.04)
    for rx in (-0.48, -0.40, -0.32):
        add_box(f"usb_rib_{rx}", 0.032, 0.42, 0.48, cable_mat, pos=(rx, 0, 0))
    add_cyl("usb_b_boot", 0.088, 0.135, 0.24, cable_mat, pos=(-0.72, 0, 0), axis='x', segs=16)

    # Curved cable down onto bench (y=-0.49) to USB-A plug
    pts = [(-0.82, 0.0, 0.0), (-1.12, -0.18, 0.08), (-1.38, -0.415, 0.28), (-1.66, -0.415, 0.48), (-1.92, -0.31, 0.55)]
    add_tube("usb_cord", pts, 0.066, cable_mat, segs_per_span=7, ring_segs=12)

    # USB-A plug + Powerbank sitting on bench (bottom y = -0.49)
    add_cyl("usb_a_boot", 0.115, 0.082, 0.20, cable_mat, pos=(-2.00, -0.31, 0.55), axis='x', segs=16)
    add_box("usb_a_grip", 0.44, 0.22, 0.34, mats['black'], pos=(-2.28, -0.31, 0.55), bevel=0.03)
    add_box("usb_a_metal", 0.16, 0.14, 0.26, mats['silver'], pos=(-2.54, -0.31, 0.55), bevel=0.015)

    add_box("pb_body", 1.42, 0.42, 2.16, bank_mat, pos=(-3.28, -0.28, 0.55), bevel=0.06)
    add_box("pb_port_plate", 0.05, 0.24, 0.44, mats['dark'], pos=(-2.57, -0.31, 0.55), bevel=0.01)
    add_box("pb_port_bezel", 0.04, 0.18, 0.32, mats['silver'], pos=(-2.555, -0.31, 0.55), bevel=0.01)
    add_box("pb_groove", 0.03, 0.014, 1.82, mats['dark'], pos=(-2.88, -0.068, 0.55))
    for i in range(4):
        add_cyl(f"pb_led_{i}", 0.026, 0.026, 0.018, cyan_led, pos=(-2.73, -0.068, 0.31 + i * 0.16), axis='y', segs=12)

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "USB_Power_Cable")
    export_glb(os.path.join(out_dir_glb, "usb-power-cable.glb"))


def build_battery_9v(out_dir_glb, out_dir_thumb=None):
    """Kit 9V PP3 battery + snap cap + DC barrel jack (5.5x2.1mm).
    Origin (0,0,0) = Arduino UNO DC barrel jack entry face (-1.56, 0.34, +0.72 local to UNO).
    Bench top y = -0.34 (world y = 0.0).
    """
    clear_scene()
    mats = get_mats()

    cable_mat = make_mat("M_Bat9V_Cable", (0.045, 0.05, 0.06), roughness=0.78)
    bat_body_mat = make_mat("M_Bat9V_Body", (0.075, 0.085, 0.105), metallic=0.45, roughness=0.34, coat=0.22)
    bat_gold_mat = make_mat("M_Bat9V_Collar", (0.85, 0.58, 0.14), metallic=0.82, roughness=0.26, coat=0.18)
    snap_mat = make_mat("M_Bat9V_Snap", (0.035, 0.038, 0.045), roughness=0.64, coat=0.06)
    tip_ring_mat = make_mat("M_Bat9V_Tip", (0.86, 0.72, 0.26), roughness=0.45)

    # 1. DC Barrel Jack Plug (5.5 x 2.1 mm) at origin (0,0,0)
    # Metallic sleeve extends +0.16 into UNO DC bore (r=0.16), grip extends -0.42..-0.0
    add_cyl("dc_sleeve", 0.125, 0.125, 0.16, mats['silver'], pos=(0.08, 0, 0), axis='x', segs=24)
    add_cyl("dc_tip_ring", 0.128, 0.128, 0.02, tip_ring_mat, pos=(0.155, 0, 0), axis='x', segs=24)
    add_cyl("dc_bore", 0.055, 0.055, 0.03, mats['dark'], pos=(0.155, 0, 0), axis='x', segs=16)

    add_box("dc_grip", 0.42, 0.30, 0.30, mats['black'], pos=(-0.21, 0, 0), bevel=0.035)
    for rx in (-0.12, -0.21, -0.30):
        add_box(f"dc_rib_{rx}", 0.028, 0.315, 0.315, cable_mat, pos=(rx, 0, 0), bevel=0.006)
    add_cyl("dc_boot", 0.065, 0.105, 0.16, cable_mat, pos=(-0.49, 0, 0), axis='x', segs=16)

    # 2. 9V PP3 Battery lying flat on ESD mat (y_min = -0.34, height = 0.88 -> y_center = +0.10)
    # Angled -22 deg around Y so the -Z terminal end & snap clip face cleanly toward the UNO DC jack
    bx, by, bz = -2.10, 0.10, 0.90
    ang_y = -0.38  # ~-22 deg
    ca, sa = math.cos(ang_y), math.sin(ang_y)

    def bat_pt(lx, ly, lz):
        # Rotate (lx, lz) by +ang_y around glTF +Y: wx = lx*ca + lz*sa, wz = -lx*sa + lz*ca
        return (bx + lx * ca + lz * sa, by + ly, bz - lx * sa + lz * ca)

    # Body (1.32 x 0.88 x 2.38): main dark charcoal shell (lz = -0.50..+1.18) + gold/amber top collar (lz = -1.18..-0.46)
    b_shell = add_box("bat_shell", 1.32, 0.88, 1.68, bat_body_mat, pos=bat_pt(0, 0, 0.34), rot=(0, ang_y, 0), bevel=0.055)
    b_collar = add_box("bat_collar", 1.32, 0.88, 0.72, bat_gold_mat, pos=bat_pt(0, 0, -0.82), rot=(0, ang_y, 0), bevel=0.055)
    # Black recessed terminal end plate at lz = -1.17
    b_end = add_box("bat_end", 1.18, 0.76, 0.04, mats['dark'], pos=bat_pt(0, 0, -1.17), rot=(0, ang_y, 0), bevel=0.015)

    # Crisp top label on battery ("9V ALKALINE · PINPILOT" + "+ / -")
    cv = Canvas(512, 256, bg=0x11151d)
    cv.rect(0, 0, 154, 256, 0xd49424)
    cv.text("9V", 77, 154, 62, color=0x11151d)
    cv.text("ALKALINE", 77, 74, 22, color=0x11151d)
    cv.text("+", 28, 222, 28, color=0x11151d)
    cv.text("-", 28, 34, 28, color=0x11151d)
    cv.text("PINPILOT", 332, 152, 46, color=0xf4f8ff)
    cv.text("PP3 · 6LR61", 332, 80, 22, color=0x22d3ee)
    lbl_mat = make_tex_mat("M_Bat9V_Label", cv.to_blender_image("bat9v_lbl_tex"), roughness=0.32, coat=0.25)
    # Label plane facing +Y, rotated with battery so "9V" gold side aligns with -Z collar (+ on +lx, - on -lx)
    lbl_obj = add_plane("bat_label", 2.16, 1.10, lbl_mat, pos=bat_pt(0, 0.443, -0.02), normal='+y')
    lbl_obj.rotation_euler = rot_g2b(0.0, ang_y - math.pi * 0.5, 0.0)

    # 3. Brass/silver snap terminals (+ hexagonal male on +lx / - circular female on -lx) & molded black 9V snap-on clip
    snap_p = bat_pt(0.26, 0.0, -1.215)
    snap_m = bat_pt(-0.26, 0.0, -1.215)
    stud_p = add_cyl("bat_stud_p", 0.095, 0.095, 0.09, mats['silver'], pos=snap_p, axis='z', segs=6)
    stud_p.rotation_euler = rot_g2b(0.0, ang_y, 0.0)
    stud_m = add_cyl("bat_stud_m", 0.125, 0.125, 0.09, mats['silver'], pos=snap_m, axis='z', segs=18)
    stud_m.rotation_euler = rot_g2b(0.0, ang_y, 0.0)

    # Snap-on battery clip cap seated cleanly over both top terminals
    snap_cap = add_box("bat_snap_cap", 1.04, 0.46, 0.16, snap_mat, pos=bat_pt(0, 0, -1.30), rot=(0, ang_y, 0), bevel=0.045)
    for tag, sx in (("p", 0.26), ("m", -0.26)):
        boss = add_cyl(f"bat_snap_boss_{tag}", 0.145, 0.135, 0.06, snap_mat, pos=bat_pt(sx, 0.0, -1.37), axis='z', segs=18)
        boss.rotation_euler = rot_g2b(0.0, ang_y, 0.0)
    snap_neck = add_box("bat_snap_neck", 0.26, 0.22, 0.18, snap_mat, pos=bat_pt(0, 0, -1.43), rot=(0, ang_y, 0), bevel=0.025)

    # 4. Dual red (+) / black (-) insulated leads exiting cleanly out of the snap clip (-Z) to the DC barrel jack
    pts_red = [
        (-0.54, 0.015, -0.026),
        (-0.76, -0.14, -0.12),
        (-0.98, -0.295, -0.36),
        (-1.22, -0.295, -0.66),
        bat_pt(0.055, -0.08, -1.76),
        bat_pt(0.055, 0.0, -1.49),
    ]
    pts_blk = [
        (-0.54, -0.015, 0.026),
        (-0.78, -0.16, -0.05),
        (-1.04, -0.295, -0.32),
        (-1.32, -0.295, -0.70),
        bat_pt(-0.055, -0.10, -1.78),
        bat_pt(-0.055, 0.0, -1.49),
    ]
    add_tube("bat_wire_red", pts_red, 0.026, mats['red'], segs_per_span=7, ring_segs=10)
    add_tube("bat_wire_blk", pts_blk, 0.026, mats['black'], segs_per_span=7, ring_segs=10)

    join_objects([o for o in bpy.data.objects if o.type == 'MESH'], "Battery_9V_Pack")
    export_glb(os.path.join(out_dir_glb, "battery-9v.glb"))
    if out_dir_thumb:
        render_studio_thumb(os.path.join(out_dir_thumb, "battery-9v.webp"), dir_gltf=(0.70, 0.65, 1.20))
