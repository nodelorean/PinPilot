"""Crisp anti-aliased procedural 2D texture generator for PinPilot Blender assets.
Uses pure NumPy + bpy.data.images (no PIL required) with vector-stroke font rendering,
FR4 solder-mask gradients, copper traces, gold pads, and display graphics.
"""
import math
import numpy as np
import bpy

# Vector stroke glyphs in normalized [0..1] x [0..1] box (x right, y up from bottom)
# Each glyph is a list of polylines [(x0, y0), (x1, y1), ...]
_GLYPHS = {
    'A': [[(0.1, 0), (0.5, 1), (0.9, 0)], [(0.24, 0.35), (0.76, 0.35)]],
    'B': [[(0.15, 0), (0.15, 1), (0.65, 1), (0.85, 0.85), (0.85, 0.62), (0.65, 0.52), (0.15, 0.52)], [(0.65, 0.52), (0.88, 0.38), (0.88, 0.14), (0.68, 0), (0.15, 0)]],
    'C': [[(0.88, 0.82), (0.68, 1), (0.32, 1), (0.12, 0.8), (0.12, 0.2), (0.32, 0), (0.68, 0), (0.88, 0.18)]],
    'D': [[(0.15, 0), (0.15, 1), (0.6, 1), (0.88, 0.78), (0.88, 0.22), (0.6, 0), (0.15, 0)]],
    'E': [[(0.85, 1), (0.15, 1), (0.15, 0), (0.85, 0)], [(0.15, 0.52), (0.7, 0.52)]],
    'F': [[(0.85, 1), (0.15, 1), (0.15, 0)], [(0.15, 0.52), (0.7, 0.52)]],
    'G': [[(0.88, 0.82), (0.68, 1), (0.32, 1), (0.12, 0.8), (0.12, 0.2), (0.32, 0), (0.72, 0), (0.88, 0.18), (0.88, 0.48), (0.52, 0.48)]],
    'H': [[(0.15, 0), (0.15, 1)], [(0.85, 0), (0.85, 1)], [(0.15, 0.5), (0.85, 0.5)]],
    'I': [[(0.28, 1), (0.72, 1)], [(0.5, 1), (0.5, 0)], [(0.28, 0), (0.72, 0)]],
    'J': [[(0.75, 1), (0.75, 0.22), (0.58, 0), (0.3, 0), (0.15, 0.18)]],
    'K': [[(0.15, 0), (0.15, 1)], [(0.85, 1), (0.15, 0.45), (0.88, 0)]],
    'L': [[(0.18, 1), (0.18, 0), (0.86, 0)]],
    'M': [[(0.1, 0), (0.1, 1), (0.5, 0.38), (0.9, 1), (0.9, 0)]],
    'N': [[(0.15, 0), (0.15, 1), (0.85, 0), (0.85, 1)]],
    'O': [[(0.32, 1), (0.68, 1), (0.88, 0.8), (0.88, 0.2), (0.68, 0), (0.32, 0), (0.12, 0.2), (0.12, 0.8), (0.32, 1)]],
    'P': [[(0.15, 0), (0.15, 1), (0.68, 1), (0.88, 0.85), (0.88, 0.62), (0.68, 0.48), (0.15, 0.48)]],
    'Q': [[(0.32, 1), (0.68, 1), (0.88, 0.8), (0.88, 0.2), (0.68, 0), (0.32, 0), (0.12, 0.2), (0.12, 0.8), (0.32, 1)], [(0.58, 0.25), (0.92, -0.05)]],
    'R': [[(0.15, 0), (0.15, 1), (0.68, 1), (0.88, 0.85), (0.88, 0.62), (0.68, 0.48), (0.15, 0.48)], [(0.55, 0.48), (0.88, 0)]],
    'S': [[(0.84, 0.84), (0.66, 1), (0.32, 1), (0.14, 0.84), (0.14, 0.64), (0.32, 0.52), (0.68, 0.46), (0.86, 0.32), (0.86, 0.14), (0.68, 0), (0.32, 0), (0.14, 0.16)]],
    'T': [[(0.1, 1), (0.9, 1)], [(0.5, 1), (0.5, 0)]],
    'U': [[(0.15, 1), (0.15, 0.22), (0.32, 0), (0.68, 0), (0.85, 0.22), (0.85, 1)]],
    'V': [[(0.1, 1), (0.5, 0), (0.9, 1)]],
    'W': [[(0.08, 1), (0.28, 0), (0.5, 0.58), (0.72, 0), (0.92, 1)]],
    'X': [[(0.12, 1), (0.88, 0)], [(0.88, 1), (0.12, 0)]],
    'Y': [[(0.12, 1), (0.5, 0.48), (0.88, 1)], [(0.5, 0.48), (0.5, 0)]],
    'Z': [[(0.12, 1), (0.88, 1), (0.12, 0), (0.88, 0)]],
    '0': [[(0.32, 1), (0.68, 1), (0.86, 0.8), (0.86, 0.2), (0.68, 0), (0.32, 0), (0.14, 0.2), (0.14, 0.8), (0.32, 1)], [(0.22, 0.22), (0.78, 0.78)]],
    '1': [[(0.28, 0.78), (0.54, 1), (0.54, 0)], [(0.26, 0), (0.8, 0)]],
    '2': [[(0.14, 0.78), (0.34, 1), (0.68, 1), (0.86, 0.8), (0.86, 0.6), (0.14, 0), (0.88, 0)]],
    '3': [[(0.14, 0.84), (0.34, 1), (0.68, 1), (0.86, 0.84), (0.86, 0.64), (0.64, 0.52), (0.4, 0.52)], [(0.64, 0.52), (0.86, 0.36), (0.86, 0.16), (0.68, 0), (0.32, 0), (0.14, 0.16)]],
    '4': [[(0.7, 0), (0.7, 1), (0.12, 0.32), (0.9, 0.32)]],
    '5': [[(0.84, 1), (0.2, 1), (0.16, 0.55), (0.66, 0.55), (0.86, 0.4), (0.86, 0.16), (0.68, 0), (0.3, 0), (0.14, 0.16)]],
    '6': [[(0.82, 0.86), (0.64, 1), (0.34, 1), (0.14, 0.78), (0.14, 0.2), (0.34, 0), (0.68, 0), (0.86, 0.18), (0.86, 0.42), (0.68, 0.55), (0.14, 0.55)]],
    '7': [[(0.12, 1), (0.88, 1), (0.36, 0)]],
    '8': [[(0.32, 0.52), (0.16, 0.66), (0.16, 0.84), (0.34, 1), (0.66, 1), (0.84, 0.84), (0.84, 0.66), (0.68, 0.52), (0.32, 0.52), (0.14, 0.36), (0.14, 0.16), (0.34, 0), (0.66, 0), (0.86, 0.16), (0.86, 0.36), (0.68, 0.52)]],
    '9': [[(0.86, 0.45), (0.32, 0.45), (0.14, 0.6), (0.14, 0.84), (0.32, 1), (0.68, 1), (0.86, 0.82), (0.86, 0.2), (0.66, 0), (0.32, 0), (0.16, 0.14)]],
    '+': [[(0.15, 0.5), (0.85, 0.5)], [(0.5, 0.15), (0.5, 0.85)]],
    '-': [[(0.18, 0.5), (0.82, 0.5)]],
    '−': [[(0.18, 0.5), (0.82, 0.5)]],
    '.': [[(0.45, 0.04), (0.55, 0.04), (0.55, 0.14), (0.45, 0.14), (0.45, 0.04)]],
    ':': [[(0.45, 0.22), (0.55, 0.22), (0.55, 0.32), (0.45, 0.32), (0.45, 0.22)], [(0.45, 0.68), (0.55, 0.68), (0.55, 0.78), (0.45, 0.78), (0.45, 0.68)]],
    '/': [[(0.15, 0), (0.85, 1)]],
    '(': [[(0.68, 1), (0.42, 0.72), (0.42, 0.28), (0.68, 0)]],
    ')': [[(0.32, 1), (0.58, 0.72), (0.58, 0.28), (0.32, 0)]],
    '~': [[(0.1, 0.48), (0.32, 0.68), (0.68, 0.32), (0.9, 0.52)]],
    '·': [[(0.44, 0.46), (0.56, 0.46), (0.56, 0.58), (0.44, 0.58), (0.44, 0.46)]],
    '%': [[(0.16, 0), (0.84, 1)], [(0.24, 0.84), (0.36, 0.84), (0.36, 0.72), (0.24, 0.72), (0.24, 0.84)], [(0.64, 0.28), (0.76, 0.28), (0.76, 0.16), (0.64, 0.16), (0.64, 0.28)]],
    '!': [[(0.5, 1), (0.5, 0.32)], [(0.45, 0.04), (0.55, 0.04), (0.55, 0.14), (0.45, 0.14), (0.45, 0.04)]],
    '"': [[(0.32, 1), (0.32, 0.72)], [(0.68, 1), (0.68, 0.72)]],
    'µ': [[(0.2, -0.2), (0.2, 0.72)], [(0.2, 0.16), (0.4, 0), (0.7, 0), (0.82, 0.18), (0.82, 0.72)]],
    'u': [[(0.16, 0.72), (0.16, 0.18), (0.34, 0), (0.66, 0), (0.84, 0.18), (0.84, 0.72)]],
    '°': [[(0.34, 0.94), (0.66, 0.94), (0.66, 0.66), (0.34, 0.66), (0.34, 0.94)]],
    '_': [[(0.1, 0), (0.9, 0)]],
    ' ': [],
}
for _ch in 'abcdefghijklmnopqrstuvwxyz':
    if _ch not in _GLYPHS and _ch.upper() in _GLYPHS:
        _GLYPHS[_ch] = _GLYPHS[_ch.upper()]


def hex_rgba(h, a=1.0):
    if isinstance(h, (tuple, list)):
        if len(h) == 4:
            return tuple(float(v) for v in h)
        return (float(h[0]), float(h[1]), float(h[2]), float(a))
    return (((h >> 16) & 255) / 255.0, ((h >> 8) & 255) / 255.0, (h & 255) / 255.0, float(a))


class Canvas:
    """Anti-aliased RGBA float32 buffer in [0..1], origin (0,0) at bottom-left (Blender image convention)."""

    def __init__(self, w, h, bg=0x1f4f9c):
        self.w = int(w)
        self.h = int(h)
        self.buf = np.empty((self.h, self.w, 4), dtype=np.float32)
        c = hex_rgba(bg)
        self.buf[:, :, 0] = c[0]
        self.buf[:, :, 1] = c[1]
        self.buf[:, :, 2] = c[2]
        self.buf[:, :, 3] = c[3]

    def _blend_mask(self, y0, y1, x0, x1, mask, color):
        y0i, y1i = max(0, y0), min(self.h, y1)
        x0i, x1i = max(0, x0), min(self.w, x1)
        if y0i >= y1i or x0i >= x1i:
            return
        m = mask[y0i - y0 : y1i - y0, x0i - x0 : x1i - x0] * color[3]
        inv = 1.0 - m
        for c in range(3):
            self.buf[y0i:y1i, x0i:x1i, c] = self.buf[y0i:y1i, x0i:x1i, c] * inv + color[c] * m
        self.buf[y0i:y1i, x0i:x1i, 3] = np.clip(self.buf[y0i:y1i, x0i:x1i, 3] + m * (1.0 - self.buf[y0i:y1i, x0i:x1i, 3]), 0.0, 1.0)

    def rect(self, x0, y0, x1, y1, color, alpha=1.0):
        col = hex_rgba(color, alpha)
        ix0, iy0 = max(0, int(math.floor(min(x0, x1)))), max(0, int(math.floor(min(y0, y1))))
        ix1, iy1 = min(self.w, int(math.ceil(max(x0, x1)))), min(self.h, int(math.ceil(max(y0, y1))))
        if ix0 >= ix1 or iy0 >= iy1:
            return
        a = col[3]
        if a >= 0.999:
            self.buf[iy0:iy1, ix0:ix1, :] = col
        else:
            inv = 1.0 - a
            for c in range(3):
                self.buf[iy0:iy1, ix0:ix1, c] = self.buf[iy0:iy1, ix0:ix1, c] * inv + col[c] * a
            self.buf[iy0:iy1, ix0:ix1, 3] = np.clip(self.buf[iy0:iy1, ix0:ix1, 3] + a * (1.0 - self.buf[iy0:iy1, ix0:ix1, 3]), 0.0, 1.0)

    def circle(self, cx, cy, r, color, alpha=1.0):
        col = hex_rgba(color, alpha)
        pad = r + 1.5
        x0, x1 = int(math.floor(cx - pad)), int(math.ceil(cx + pad))
        y0, y1 = int(math.floor(cy - pad)), int(math.ceil(cy + pad))
        if x1 <= 0 or x0 >= self.w or y1 <= 0 or y0 >= self.h:
            return
        xs = np.arange(x0, x1, dtype=np.float32) + 0.5 - cx
        ys = np.arange(y0, y1, dtype=np.float32) + 0.5 - cy
        d = np.sqrt(xs[None, :] ** 2 + ys[:, None] ** 2)
        mask = np.clip(r + 0.5 - d, 0.0, 1.0)
        self._blend_mask(y0, y1, x0, x1, mask, col)

    def ring(self, cx, cy, r_in, r_out, color, alpha=1.0):
        col = hex_rgba(color, alpha)
        pad = r_out + 1.5
        x0, x1 = int(math.floor(cx - pad)), int(math.ceil(cx + pad))
        y0, y1 = int(math.floor(cy - pad)), int(math.ceil(cy + pad))
        if x1 <= 0 or x0 >= self.w or y1 <= 0 or y0 >= self.h:
            return
        xs = np.arange(x0, x1, dtype=np.float32) + 0.5 - cx
        ys = np.arange(y0, y1, dtype=np.float32) + 0.5 - cy
        d = np.sqrt(xs[None, :] ** 2 + ys[:, None] ** 2)
        mask = np.clip(r_out + 0.5 - d, 0.0, 1.0) * np.clip(d - (r_in - 0.5), 0.0, 1.0)
        self._blend_mask(y0, y1, x0, x1, mask, col)

    def line(self, x0f, y0f, x1f, y1f, width, color, alpha=1.0):
        col = hex_rgba(color, alpha)
        r = width * 0.5
        pad = r + 1.5
        x0 = int(math.floor(min(x0f, x1f) - pad))
        x1 = int(math.ceil(max(x0f, x1f) + pad))
        y0 = int(math.floor(min(y0f, y1f) - pad))
        y1 = int(math.ceil(max(y0f, y1f) + pad))
        if x1 <= 0 or x0 >= self.w or y1 <= 0 or y0 >= self.h:
            return
        xs = np.arange(x0, x1, dtype=np.float32) + 0.5
        ys = np.arange(y0, y1, dtype=np.float32) + 0.5
        dx = x1f - x0f
        dy = y1f - y0f
        l2 = dx * dx + dy * dy
        if l2 < 1e-9:
            d = np.sqrt((xs[None, :] - x0f) ** 2 + (ys[:, None] - y0f) ** 2)
        else:
            t = np.clip(((xs[None, :] - x0f) * dx + (ys[:, None] - y0f) * dy) / l2, 0.0, 1.0)
            px = x0f + t * dx
            py = y0f + t * dy
            d = np.sqrt((xs[None, :] - px) ** 2 + (ys[:, None] - py) ** 2)
        mask = np.clip(r + 0.5 - d, 0.0, 1.0)
        self._blend_mask(y0, y1, x0, x1, mask, col)

    def polyline(self, pts, width, color, alpha=1.0):
        for i in range(len(pts) - 1):
            self.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], width, color, alpha)

    def stroke_rect(self, x0, y0, x1, y1, width, color, alpha=1.0):
        self.polyline([(x0, y0), (x1, y0), (x1, y1), (x0, y1), (x0, y0)], width, color, alpha)

    def text(self, s, cx, cy, size, color=0xf4f8ff, align='center', angle_deg=0.0, stroke=None, alpha=1.0):
        s = str(s)
        if not s:
            return
        char_w = size * 0.62
        gap = size * 0.14
        step = char_w + gap
        total_w = len(s) * char_w + max(0, len(s) - 1) * gap
        if align == 'center':
            ox = -total_w * 0.5
        elif align == 'right':
            ox = -total_w
        else:
            ox = 0.0
        oy = -size * 0.5
        lw = stroke if stroke is not None else max(1.6, size * 0.13)
        rad = math.radians(angle_deg)
        ca, sa = math.cos(rad), math.sin(rad)

        def xform(px, py):
            return (cx + px * ca - py * sa, cy + px * sa + py * ca)

        for idx, ch in enumerate(s):
            strokes = _GLYPHS.get(ch)
            if strokes is None:
                strokes = _GLYPHS.get(ch.upper(), [])
            gx0 = ox + idx * step
            for poly in strokes:
                pts = [xform(gx0 + u * char_w, oy + v * size) for (u, v) in poly]
                self.polyline(pts, lw, color, alpha)

    def add_solder_mask_variation(self, seed=1, amount=0.02):
        # Smooth low-frequency gradient variation (compresses cleanly in PNG while breaking flat look)
        rs = np.random.RandomState(seed)
        small = rs.uniform(-amount, amount, (6, 8)).astype(np.float32)
        yy = np.linspace(0, small.shape[0] - 1, self.h)
        xx = np.linspace(0, small.shape[1] - 1, self.w)
        y0 = np.floor(yy).astype(int)
        x0 = np.floor(xx).astype(int)
        y1 = np.minimum(y0 + 1, small.shape[0] - 1)
        x1 = np.minimum(x0 + 1, small.shape[1] - 1)
        wy = (yy - y0)[:, None]
        wx = (xx - x0)[None, :]
        n = (
            small[np.ix_(y0, x0)] * (1 - wy) * (1 - wx)
            + small[np.ix_(y0, x1)] * (1 - wy) * wx
            + small[np.ix_(y1, x0)] * wy * (1 - wx)
            + small[np.ix_(y1, x1)] * wy * wx
        )
        for c in range(3):
            self.buf[:, :, c] = np.clip(self.buf[:, :, c] + n, 0.0, 1.0)

    def to_blender_image(self, name, colorspace='sRGB'):
        img = bpy.data.images.get(name)
        if img is not None:
            bpy.data.images.remove(img)
        img = bpy.data.images.new(name, width=self.w, height=self.h, alpha=True)
        img.colorspace_settings.name = colorspace
        img.pixels.foreach_set(self.buf.ravel())
        img.pack()
        return img


def make_pcb_texture(name, w=1024, h=768, bg=0x164a96, trace_col=0x2a69c2, mask_col=0xedf3ff,
                     seed=1, traces=14, pads=(), holes=(), outlines=(), texts=()):
    """Create a rich FR4 PCB texture with copper traces, vias, gold pads, holes, and silkscreen."""
    cv = Canvas(w, h, bg=bg)
    cv.add_solder_mask_variation(seed=seed, amount=0.035)
    rs = np.random.RandomState(seed)

    # Copper traces under solder mask
    for _ in range(traces):
        x = rs.uniform(0.08, 0.92) * w
        y = rs.uniform(0.08, 0.92) * h
        horiz = rs.rand() > 0.5
        pts = [(x, y)]
        for s in range(2 + rs.randint(0, 3)):
            ln = rs.uniform(0.06, 0.20) * min(w, h)
            sgn = 1 if rs.rand() > 0.5 else -1
            if (s % 2 == 0) == horiz:
                x = np.clip(x + sgn * ln, 12, w - 12)
            else:
                y = np.clip(y + sgn * ln, 12, h - 12)
            pts.append((float(x), float(y)))
        cv.polyline(pts, max(3.5, w * 0.008), trace_col, alpha=0.72)
        # End via
        cv.circle(pts[-1][0], pts[-1][1], max(3.5, w * 0.007), 0xd4ad52)
        cv.circle(pts[-1][0], pts[-1][1], max(1.5, w * 0.003), 0x0b1628)

    # Silkscreen outlines (u0, v0, u1, v1) with v from bottom
    for x0, y0, x1, y1 in outlines:
        cv.stroke_rect(x0 * w, y0 * h, x1 * w, y1 * h, max(2.0, w * 0.004), mask_col, alpha=0.82)

    # Gold pads (u, v, radius_px)
    for item in pads:
        u, v = item[0], item[1]
        rad = item[2] if len(item) > 2 else max(7.0, w * 0.015)
        cv.circle(u * w, v * h, rad, 0xd8b156)
        cv.circle(u * w, v * h, rad * 0.42, 0x0b1220)

    # Mounting holes
    for item in holes:
        u, v = item[0], item[1]
        rad = item[2] if len(item) > 2 else max(12.0, w * 0.024)
        cv.circle(u * w, v * h, rad, 0xd8b156)
        cv.circle(u * w, v * h, rad * 0.62, 0x080a0e)

    # Silkscreen texts: (str, u, v, size_px[, align[, angle]])
    for item in texts:
        txt, u, v = item[0], item[1], item[2]
        sz = item[3] if len(item) > 3 else 24
        align = item[4] if len(item) > 4 else 'center'
        ang = item[5] if len(item) > 5 else 0.0
        cv.text(txt, u * w, v * h, sz, color=mask_col, align=align, angle_deg=ang, alpha=0.92)

    return cv.to_blender_image(name)
