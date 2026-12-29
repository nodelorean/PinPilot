"""Batch entry point to generate all 38+2 PinPilot Blender GLBs and 38 512x512 RGBA WebP thumbnails."""
import importlib
import sys

HERE = r"d:\PinPilot\scripts\blender"
if HERE not in sys.path:
    sys.path.insert(0, HERE)

import textures
import common
import kit_boards
import kit_sensors
import kit_actuators
import kit_passives
import bonus_parts

OUT_GLB = r"d:\PinPilot\public\models\blender"
OUT_THUMB = r"d:\PinPilot\public\thumbs"


def reload_all():
    for m in (textures, common, kit_boards, kit_sensors, kit_actuators, kit_passives, bonus_parts):
        importlib.reload(m)


def build_batch_1():
    reload_all()
    for fn in (
        kit_boards.build_uno,
        kit_boards.build_breadboard,
        kit_boards.build_lcd,
        kit_sensors.build_dht,
        kit_sensors.build_hcsr,
        kit_sensors.build_ldr,
        kit_sensors.build_joystick,
        kit_sensors.build_ir,
        kit_sensors.build_button,
        kit_sensors.build_pot,
        kit_actuators.build_servo,
        kit_actuators.build_relay,
        kit_actuators.build_motor,
        kit_actuators.build_buzzer_on,
        kit_actuators.build_buzzer_passive,
        kit_actuators.build_seg1,
        kit_actuators.build_seg4,
        kit_actuators.build_chip,
    ):
        fn(OUT_GLB, OUT_THUMB)
        print("OK:", fn.__name__)


def build_batch_2():
    reload_all()
    kit_passives.build_all_leds(OUT_GLB, OUT_THUMB)
    print("OK: build_all_leds")
    for fn in (
        kit_passives.build_resistor,
        kit_passives.build_power,
        kit_passives.build_wires_mm,
        kit_passives.build_wires_fm,
        bonus_parts.build_oled,
        bonus_parts.build_pir,
        bonus_parts.build_dht22,
        bonus_parts.build_rotary,
        bonus_parts.build_soil,
        bonus_parts.build_stepper,
        bonus_parts.build_uln2003,
        bonus_parts.build_transistor,
        bonus_parts.build_capacitor,
        bonus_parts.build_diode,
        bonus_parts.build_pi,
    ):
        fn(OUT_GLB, OUT_THUMB)
        print("OK:", fn.__name__)
    kit_passives.build_dupont_housing(OUT_GLB)
    kit_passives.build_usb_power_cable(OUT_GLB)
    kit_passives.build_battery_9v(OUT_GLB, OUT_THUMB)
    print("OK: auxiliary GLBs")
