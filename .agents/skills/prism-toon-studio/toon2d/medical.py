"""1929 medical sets (4-plane pinhole parallax + practicals), Prism callouts & ribbons, and Cartoon-3D impact FX."""
import math

import skia

from .paint import (C, fill, stroke, ink, shade, mix, path_poly, path_smooth, rrect, ellipse,
                    lin_grad, rad_grad, argb, rng, draw_in_quad, PLUM, INK)
from . import textures as tx
from . import setkit as sk
from . import props as pr
from .interiors import room_box, NIGHT
from .light import MOODS, halo, pool, god_rays, window_slash
from .text import draw_text, text_width, font, FONT_PATH


def _clamp(x, lo=0.0, hi=1.0):
    return max(lo, min(hi, x))


def _sstep(e0, e1, x):
    u = _clamp((x - e0) / max(1e-6, e1 - e0))
    return u * u * (3.0 - 2.0 * u)


def _ease_out_back(t, s=1.45):
    t = _clamp(t) - 1.0
    return 1.0 + t * t * ((s + 1.0) * t + s)


# ============================================================================ SET 1: 1929 OPERATING ROOM
def operating_room(mood):
    m = MOODS[mood]
    night = mood in NIGHT
    E = {'wall': [], 'table': []}
    back = (30, 170, 1050, 1280)

    def wall(cv):
        room_box(cv, back,
                 back_tex=tx.wallpaper(1020, 1110, base='#e8ebd8', motif='#dce2cc', stripe='#eef0e0', seed=21, step=90),
                 left_tex=tx.wallpaper(1200, 1600, base='#d8dfd0', motif='#c9d4c2', stripe='#e0e6d8', seed=22),
                 right_tex=tx.wallpaper(1200, 1600, base='#d8dfd0', motif='#c9d4c2', stripe='#e0e6d8', seed=23),
                 floor_tex=tx.checker_tiles(1400, 1400, size=140, c1='#e5eadf', c2='#9eb3a8', seed=24, gloss=True),
                 ceil_tex=tx.ceiling_tiles(1400, 1200, size=180, base='#dfe4de', seed=25))
        # Sage-green hospital tile wainscoting across lower back wall
        tiles = tx.checker_tiles(1020, 520, size=72, c1='#92b6a4', c2='#87ac9a', seed=26, gloss=False)
        cv.drawImageRect(tiles, skia.Rect.MakeLTRB(30, 760, 1050, 1280))
        cv.drawRect(skia.Rect.MakeLTRB(30, 746, 1050, 766), fill('#5f8374'))
        cv.drawRect(skia.Rect.MakeLTRB(30, 746, 1050, 766), ink(3.2))

        # Arched / tall frosted hospital window (left)
        sk.window(cv, 75, 330, 290, 400, frame='#f4f1ea', glass='#b6d7eb', curtain=None,
                  E=E['wall'], lit=True, panes=(2, 3), ink_w=3.8)
        # Glass-door surgical instrument cabinet (center-right)
        cx0, cy0, cw, ch = 435, 370, 290, 470
        cv.drawPath(rrect(cx0, cy0, cw, ch, 10), fill('#eef3f4'))
        cv.drawPath(rrect(cx0, cy0, cw, ch, 10), ink(4.0))
        cv.drawRect(skia.Rect.MakeXYWH(cx0 + 18, cy0 + 22, cw - 36, ch - 44), fill('#cde0e5'))
        for row in range(3):
            sy = cy0 + 120 + row * 120
            cv.drawRect(skia.Rect.MakeXYWH(cx0 + 18, sy, cw - 36, 10), fill('#8ea3ad'))
            for j in range(4):
                bx = cx0 + 42 + j * 58
                bh = 52 + ((row + j) % 3) * 14
                col = ['#4a90b8', '#c85042', '#e8c468', '#5fa88a'][(row * 3 + j) % 4]
                cv.drawPath(rrect(bx, sy - bh, 30, bh, 5), fill(col))
                cv.drawPath(rrect(bx, sy - bh, 30, bh, 5), ink(2.2))
                cv.drawRect(skia.Rect.MakeXYWH(bx + 7, sy - bh - 12, 16, 12), fill('#f4efe4'))
        cv.drawLine(cx0 + cw / 2, cy0 + 22, cx0 + cw / 2, cy0 + ch - 22, stroke('#7c919b', 4))
        cv.drawCircle(cx0 + cw / 2 - 14, cy0 + ch / 2, 6, fill('#d9b45a'))
        cv.drawCircle(cx0 + cw / 2 + 14, cy0 + ch / 2, 6, fill('#d9b45a'))
        cv.drawPath(path_poly([(cx0 + 30, cy0 + 30), (cx0 + 95, cy0 + 30), (cx0 + 45, cy0 + 210), (cx0 + 30, cy0 + 210)]),
                    fill('#ffffff', 0.25))

        # Wall clock + 1929 anatomical heart poster
        sk.wall_clock(cv, 895, 345, 58)
        px0, py0, pw, ph = 790, 470, 210, 260
        cv.drawPath(rrect(px0, py0, pw, ph, 6), fill('#f5efe0'))
        cv.drawPath(rrect(px0, py0, pw, ph, 6), ink(3.5))
        draw_text(cv, 'COR HUMANUM', px0 + pw / 2, py0 + 34, 22, '#2a2232')
        hcx, hcy = px0 + pw / 2, py0 + 138
        hp = path_smooth([(hcx, hcy + 58), (hcx - 48, hcy + 8), (hcx - 42, hcy - 36), (hcx - 12, hcy - 44),
                          (hcx, hcy - 20), (hcx + 14, hcy - 44), (hcx + 46, hcy - 34), (hcx + 48, hcy + 10)])
        cv.drawPath(hp, fill('#c83b42')); cv.drawPath(hp, ink(3.0))
        cv.drawPath(path_smooth([(hcx - 6, hcy - 34), (hcx - 6, hcy - 68), (hcx + 18, hcy - 68)], close=False),
                    stroke('#3b6fa8', 9))
        for k in range(3):
            cv.drawLine(px0 + 24, py0 + 214 + k * 14, px0 + pw - 24 - (k % 2) * 35, py0 + 214 + k * 14, stroke('#7c7682', 3))

        # Overhead surgical dome lamp (glowing emitter)
        lx, ly = 480, 145
        cv.drawLine(lx, -300, lx, ly - 55, stroke('#4f5b66', 14))
        dome = skia.Path()
        dome.moveTo(lx - 135, ly + 10)
        dome.quadTo(lx - 125, ly - 75, lx, ly - 80)
        dome.quadTo(lx + 125, ly - 75, lx + 135, ly + 10)
        dome.close()
        cv.drawPath(dome, fill('#d7e0e6')); cv.drawPath(dome, ink(4.2))
        cv.drawPath(ellipse(lx, ly + 14, 134, 24), fill('#fffbe6'))
        cv.drawPath(ellipse(lx, ly + 14, 134, 24), ink(3.5))
        E['wall'].append(dict(kind='lamp', pos=(lx, ly + 18), r=340, lit=True, ground=None))

    def table(cv):
        # 1929 Operating Table on LEFT-CENTER (x=95..520, top surface y=1320)
        tx0, ty0, tw = 95, 1320, 425
        # Pedestal & chrome base
        cv.drawPath(rrect(tx0 + 150, ty0 + 48, 125, 250, 10), fill('#4a5662'))
        cv.drawPath(rrect(tx0 + 150, ty0 + 48, 125, 250, 10), ink(4.0))
        cv.drawPath(rrect(tx0 + 80, ty0 + 282, 265, 34, 12), fill('#7e8d99'))
        cv.drawPath(rrect(tx0 + 80, ty0 + 282, 265, 34, 12), ink(4.0))
        # Steel rails & white surgical pad
        cv.drawPath(rrect(tx0 - 10, ty0 + 28, tw + 20, 32, 8), fill('#8ea0ad'))
        cv.drawPath(rrect(tx0 - 10, ty0 + 28, tw + 20, 32, 8), ink(4.0))
        cv.drawPath(rrect(tx0, ty0 - 8, tw, 40, 14), fill('#f7f7f2'))
        cv.drawPath(rrect(tx0, ty0 - 8, tw, 40, 14), ink(4.0))
        # Head pillow on left end of operating table
        cv.drawPath(rrect(tx0 + 16, ty0 - 30, 86, 26, 12), fill('#e6eef5'))
        cv.drawPath(rrect(tx0 + 16, ty0 - 30, 86, 26, 12), ink(3.2))

        # Mayo surgical instrument tray on RIGHT (x=760..985)
        mx = 875
        cv.drawLine(mx, 1325, mx, 1600, stroke('#6b7a87', 12))
        cv.drawPath(rrect(mx - 65, 1592, 130, 22, 8), fill('#6b7a87')); cv.drawPath(rrect(mx - 65, 1592, 130, 22, 8), ink(3.5))
        cv.drawPath(rrect(mx - 125, 1300, 250, 28, 8), fill('#c8d4dc')); cv.drawPath(rrect(mx - 125, 1300, 250, 28, 8), ink(3.8))
        # Novocain bottle, kidney dish, coiled amber rubber catheter, "65 cm" tag
        cv.drawPath(rrect(mx - 95, 1244, 38, 56, 6), fill('#5ca4d6')); cv.drawPath(rrect(mx - 95, 1244, 38, 56, 6), ink(2.6))
        cv.drawRect(skia.Rect.MakeXYWH(mx - 88, 1262, 24, 24), fill('#f8f4e8'))
        cv.drawPath(ellipse(mx + 22, 1292, 68, 14), fill('#a6b6c2')); cv.drawPath(ellipse(mx + 22, 1292, 68, 14), ink(2.8))
        for k in range(3):
            cv.drawCircle(mx + 22, 1286 - k * 2, 34 - k * 5, stroke('#c98b5a', 5.0))
        pr.price_tag(cv, mx + 68, 1352, '65 CM', s=0.50, col='#fff8df', ink_col='#b91c1c', angle=-9)

    def near(cv):
        # Blurred foreground IV stand pole on far left (out of close-up pan way) & steel bowl corner (right)
        cv.drawLine(-55, 700, -55, 2100, stroke('#7c8b96', 22))
        cv.drawPath(rrect(-95, 1340, 72, 110, 16), fill('#a3d4ef'))
        cv.drawPath(ellipse(1150, 2000, 240, 130), fill('#4f5c68'))

    def L(key, rays=False):
        def f(cv, mm):
            sk.draw_emitters(cv, E[key], mm, night or key == 'wall')
            if rays:
                god_rays(cv, (480, 165), 90, 58, 1350, n=7, col=mm['key'], a=0.14 if not night else 0.22)
                window_slash(cv, [(75, 730), (365, 730), (540, 1280), (140, 1280)], mm['key'], 0.14)
        return f

    return [
        ('wall', 1.55, wall, dict(lights=L('wall', True), blur=0.5)),
        ('table', 1.0, table, dict(lights=L('table'))),
        ('near', 0.58, near, dict(blur=10)),
    ], dict(ground_y=1620, table_top=1320)


# ============================================================================ SET 2: HOSPITAL STAIRWELL
def hospital_stairs(mood):
    m = MOODS[mood]
    night = mood in NIGHT
    E = []
    back = (-40, 160, 1120, 1780)

    def wall(cv):
        room_box(cv, back,
                 back_tex=tx.bricks(1160, 1620, bw=120, bh=58, base='#b5bfa8', mortar='#949f8a', seed=31, ink_a=0.25),
                 left_tex=tx.wood_planks(1200, 1800, plank=130, base='#6d4c3b', vertical=True, seed=32, nails=False),
                 right_tex=tx.wood_planks(1200, 1800, plank=130, base='#6d4c3b', vertical=True, seed=33, nails=False),
                 floor_tex=tx.checker_tiles(1400, 1400, size=140, c1='#d7ddd4', c2='#7a8e87', seed=34),
                 ceil_tex=tx.ceiling_tiles(1400, 1200, size=180, base='#ced6ce', seed=35))
        # Stairwell dado rail & darker green lower plaster along slope
        cv.drawPath(path_poly([(-40, 820), (1120, 1140), (1120, 1780), (-40, 1780)]), fill('#729285'))
        cv.drawLine(-40, 820, 1120, 1140, stroke('#496358', 18))
        cv.drawLine(-40, 811, 1120, 1131, ink(3.5))
        # Tall corridor window + X-RAY ROOM directional sign (unobstructed)
        sk.window(cv, 100, 310, 220, 380, frame='#ece6d8', glass='#9cc0d9', curtain=None,
                  E=E, lit=True, panes=(2, 3), ink_w=3.5)
        sk.frame_pic(cv, 370, 340, 128, 165)
        pr.sign_board(cv, 770, 495, 'X-RAY ROOM ->', s=0.70, col='#1f3a36', txt='#facc15', post=False)
        # Wall sconces
        for sx, sy in ((390, 560), (960, 680)):
            cv.drawPath(rrect(sx - 12, sy, 24, 52, 6), fill('#504238'))
            cv.drawCircle(sx, sy - 16, 22, fill('#fff0b8'))
            cv.drawCircle(sx, sy - 16, 22, ink(2.6))
            E.append(dict(kind='lamp', pos=(sx, sy - 16), r=280, lit=True, ground=None))

    def stairs(cv):
        # Descending stone steps & iron banister rail
        steps = 8
        for k in range(steps):
            sx0 = -80 + k * 145
            sy0 = 1230 + k * 64
            cv.drawPath(rrect(sx0, sy0, 185, 68, 4), fill('#cfd5cc'))
            cv.drawPath(rrect(sx0, sy0, 185, 22, 4), fill('#eef2eb'))
            cv.drawPath(rrect(sx0, sy0, 185, 68, 4), ink(3.6))
        # Iron banister posts + sloped handrail
        for k in range(0, steps, 2):
            bx = 40 + k * 145
            by = 1230 + k * 64
            cv.drawLine(bx, by, bx, by - 190, stroke('#2f2a38', 10))
            cv.drawCircle(bx, by - 196, 12, fill('#564b66')); cv.drawCircle(bx, by - 196, 12, ink(2.5))
        cv.drawLine(-40, 1018, 1140, 1344, stroke('#3b2d26', 18))
        cv.drawLine(-40, 1010, 1140, 1336, stroke('#6b4f3a', 8))

    def near(cv):
        # Foreground archway column on left & hanging lamp corner top-right
        cv.drawRect(skia.Rect.MakeXYWH(-110, -200, 160, 2400), fill('#4d635b'))
        cv.drawPath(ellipse(1060, 160, 150, 52), fill('#f5dc88'))

    def lights_wall(cv, mm):
        sk.draw_emitters(cv, E, mm, night or True)
        god_rays(cv, (235, 420), 62, 34, 1150, n=5, col=mm['key'], a=0.12)

    return [
        ('wall', 1.6, wall, dict(lights=lights_wall, blur=0.5)),
        ('stairs', 1.0, stairs, dict()),
        ('near', 0.58, near, dict(blur=10)),
    ], dict(ground_y=1580)


# ============================================================================ SET 3: 1929 X-RAY / FLUOROSCOPE LAB
def xray_room(mood):
    m = MOODS[mood]
    night = mood in NIGHT
    E = {'wall': [], 'machine': []}
    back = (30, 180, 1050, 1300)

    def wall(cv):
        room_box(cv, back,
                 back_tex=tx.bricks(1020, 1120, bw=120, bh=56, base='#45526e', mortar='#303b52', seed=41, ink_a=0.35),
                 left_tex=tx.wood_planks(1200, 1600, plank=130, base='#374057', vertical=True, seed=42, nails=False),
                 right_tex=tx.wood_planks(1200, 1600, plank=130, base='#374057', vertical=True, seed=43, nails=False),
                 floor_tex=tx.checker_tiles(1400, 1400, size=140, c1='#485266', c2='#2c3344', seed=44, gloss=True),
                 ceil_tex=tx.ceiling_tiles(1400, 1200, size=180, base='#2e374b', seed=45))
        # High-voltage copper coils & brass dial switchboard (left wall)
        cv.drawPath(rrect(75, 460, 215, 360, 12), fill('#2b3242')); cv.drawPath(rrect(75, 460, 215, 360, 12), ink(4.0))
        for k in range(4):
            cx, cy = 135 + (k % 2) * 90, 540 + (k // 2) * 100
            cv.drawCircle(cx, cy, 32, fill('#f4ecd8')); cv.drawCircle(cx, cy, 32, ink(2.8))
            cv.drawLine(cx, cy, cx + 18, cy - 16, stroke('#c8343c', 4))
        cv.drawPath(rrect(110, 725, 145, 55, 8), fill('#b8783a')); cv.drawPath(rrect(110, 725, 145, 55, 8), ink(3))
        # 1929 medical textbook poster on RIGHT wall ("NEVER TOUCH HEART")
        cv.drawPath(rrect(755, 410, 245, 290, 8), fill('#efe6cf')); cv.drawPath(rrect(755, 410, 245, 290, 8), ink(3.8))
        draw_text(cv, 'CARDIAC DOGMA', 877, 452, 22, '#2a2232')
        cv.drawCircle(877, 555, 62, fill('#d4c4a8')); cv.drawCircle(877, 555, 62, ink(2.5))
        cv.drawLine(835, 515, 919, 595, stroke('#dc2626', 10)); cv.drawLine(919, 515, 835, 595, stroke('#dc2626', 10))
        draw_text(cv, 'FATAL!', 877, 668, 30, '#b91c1c')
        # Overhead pendant lamp
        cv.drawLine(540, -250, 540, 210, stroke('#222638', 10))
        cone = path_poly([(450, 250), (630, 250), (575, 200), (505, 200)])
        cv.drawPath(cone, fill('#3d4e66')); cv.drawPath(cone, ink(3.5))
        E['wall'].append(dict(kind='lamp', pos=(540, 258), r=320, lit=True, ground=None))

    def machine(cv):
        # Upright X-Ray Fluoroscope Stand in center (behind doctor's chest area / next to doctor)
        fx0, fy0, fw, fh = 395, 760, 290, 580
        # Heavy iron base & side rails
        cv.drawPath(rrect(fx0 + 20, fy0 + fh, fw - 40, 62, 10), fill('#2f394a')); cv.drawPath(rrect(fx0 + 20, fy0 + fh, fw - 40, 62, 10), ink(4))
        cv.drawPath(rrect(fx0, fy0, 24, fh + 10, 8), fill('#4f5d75')); cv.drawPath(rrect(fx0, fy0, 24, fh + 10, 8), ink(3.5))
        cv.drawPath(rrect(fx0 + fw - 24, fy0, 24, fh + 10, 8), fill('#4f5d75')); cv.drawPath(rrect(fx0 + fw - 24, fy0, 24, fh + 10, 8), ink(3.5))
        # Glowing fluoroscope frame + cyan-green screen
        cv.drawPath(rrect(fx0 - 14, fy0 + 50, fw + 28, 330, 16), fill('#293344')); cv.drawPath(rrect(fx0 - 14, fy0 + 50, fw + 28, 330, 16), ink(4.5))
        sx, sy, sw, sh = fx0 + 12, fy0 + 74, fw - 24, 282
        cv.drawPath(rrect(sx, sy, sw, sh, 10), fill('#133840'))
        E['machine'].append(dict(kind='glowrect', rect=(sx, sy, sw, sh), col=(90, 240, 220)))
        # Ribcage + spinal column X-ray projection
        rcx, rcy = sx + sw / 2, sy + 145
        cv.drawLine(rcx, sy + 24, rcx, sy + 258, stroke('#7ae8dc', 10, 0.55))
        for k in range(5):
            yy = sy + 64 + k * 34
            cv.drawPath(path_smooth([(rcx - 84, yy), (rcx, yy - 16), (rcx + 84, yy)], close=False), stroke('#9cf5ec', 7, 0.55))
        # Heart silhouette & catheter line inside the X-ray screen
        hp = path_smooth([(rcx + 10, rcy + 45), (rcx - 36, rcy + 8), (rcx - 30, rcy - 28), (rcx + 6, rcy - 36),
                          (rcx + 42, rcy - 18), (rcx + 42, rcy + 14)])
        cv.drawPath(hp, fill('#e04b5a', 0.85)); cv.drawPath(hp, stroke('#ffadb5', 3))
        cv.drawPath(path_smooth([(rcx + 95, rcy - 40), (rcx + 48, rcy - 48), (rcx + 12, rcy - 24), (rcx + 6, rcy + 6)], close=False),
                    stroke('#fde047', 6.0))
        cv.drawCircle(rcx + 6, rcy + 6, 7, fill('#fef08a'))

    def near(cv):
        # Blurred X-ray emitter horn (left) & thick rubber power cables (right)
        cv.drawPath(rrect(-90, 1080, 190, 260, 28), fill('#202636'))
        cv.drawPath(path_smooth([(1080, 900), (980, 1280), (1120, 1650)], close=False), stroke('#1d2230', 28))

    def L(key):
        def f(cv, mm):
            for e in E[key]:
                if e['kind'] == 'glowrect':
                    x, y, w, h = e['rect']
                    halo(cv, x + w / 2, y + h / 2, w * 1.15, e['col'], 0.34 if key == 'machine' else 0.16, core=0.45, hot=True)
            if key == 'machine' and mood == 'golden':
                god_rays(cv, (540, 975), -90, 360, 820, n=14, col=(140, 245, 225), a=0.14, width=0.65)
            sk.draw_emitters(cv, [e for e in E[key] if e['kind'] != 'glowrect'], mm, True)
        return f

    return [
        ('wall', 1.55, wall, dict(lights=L('wall'), blur=0.5)),
        ('machine', 1.0, machine, dict(lights=L('machine'))),
        ('near', 0.58, near, dict(blur=11)),
    ], dict(ground_y=1640, screen=(540, 975))


# ============================================================================ SET 4: 1929 CHIEF SURGEON'S OFFICE
def hospital_office(mood):
    m = MOODS[mood]
    night = mood in NIGHT
    E = []
    back = (-40, 240, 860, 1260)

    def room(cv):
        room_box(cv, back,
                 back_tex=tx.wood_planks(900, 1020, plank=120, base='#7e5438', vertical=True, seed=51, nails=False),
                 left_tex=tx.bricks(1200, 1600, bw=120, bh=56, base='#b39b7e', mortar='#947e65', seed=52, ink_a=0.3),
                 right_tex=tx.wood_planks(1200, 1600, plank=140, base='#6e472f', vertical=True, seed=53, nails=False),
                 floor_tex=tx.carpet(1400, 1400, base='#6f2a33', border='#c99a44', inner='#2e385c', seed=54),
                 ceil_tex=tx.ceiling_tiles(1400, 1200, size=160, base='#ded7ca', seed=55))
        # Blinds window left + medical diploma + oak door with UROLOGY plaque
        sk.window(cv, 40, 420, 300, 390, frame='#ece6d8', glass='#9ec2e0', curtain=None, E=E, lit=True, panes=(2, 2))
        sk.frame_pic(cv, 400, 340, 190, 140)
        draw_text(cv, 'BERLIN MD', 495, 420, 22, '#2a2232')
        sk.door(cv, 620, 480, 210, 770, col='#5a3524', frame='#e6dccb', glass=True, E=E, lit=True)
        pr.sign_board(cv, 725, 575, 'UROLOGY', s=0.45, col='#1f3a36', txt='#facc15', post=False)
        # Hanging brass office lamp
        cv.drawLine(390, -250, 390, 180, stroke('#2a2232', 6))
        sh = path_poly([(300, 230), (480, 230), (435, 170), (345, 170)])
        cv.drawPath(sh, fill('#2f7a58')); cv.drawPath(sh, ink(3.5))
        E.append(dict(kind='lamp', pos=(390, 235), r=320, lit=True, ground=None))

    def desk(cv):
        top = 1420
        draw_in_quad_poly = [(-100, 1270), (1180, 1270), (1400, top), (-320, top)]
        tex = tx.wood_planks(2000, 500, plank=120, base='#8c5532', seed=56, nails=False)
        from .paint import draw_tex_quad
        draw_tex_quad(cv, tex, draw_in_quad_poly)
        cv.drawLine(-320, top, 1400, top, ink(4))
        cv.drawRect(skia.Rect.MakeLTRB(-320, top, 1400, top + 38), fill('#5e341e'))
        cv.drawImage(tx.wood_planks(1800, 1000, plank=150, base='#6d3c23', vertical=True, seed=57, nails=False), -320, top + 38)
        # Red-stamped DISMISSAL / FIRED dossier in center + rubber stamp + brass nameplate
        cv.save(); cv.translate(540, 1320); cv.rotate(-5)
        cv.drawPath(rrect(-95, -52, 190, 104, 6), fill('#f7f2e4')); cv.drawPath(rrect(-95, -52, 190, 104, 6), ink(3))
        cv.drawPath(rrect(-65, -24, 130, 50, 6), stroke('#dc2626', 5))
        draw_text(cv, 'FIRED', 0, 13, 36, '#dc2626')
        cv.restore()
        cv.drawPath(rrect(425, 1378, 230, 56, 8), fill('#2a2232'))
        draw_text(cv, 'CHIEF SURGEON', 540, 1415, 24, '#e6c25a')
        # Stamp + ink pad
        cv.drawPath(rrect(860, 1378, 70, 24, 4), fill('#b91c1c')); cv.drawPath(rrect(860, 1378, 70, 24, 4), ink(2.6))
        cv.drawPath(rrect(878, 1326, 34, 52, 6), fill('#7a4e32')); cv.drawPath(rrect(878, 1326, 34, 52, 6), ink(2.6))

    def near(cv):
        # Blurred coat stand corner left
        cv.drawLine(18, 520, 18, 2200, stroke('#4a2e20', 22))
        cv.drawPath(rrect(-50, 560, 120, 320, 26), fill('#2f3b52'))

    def lights_room(cv, mm):
        sk.draw_emitters(cv, E, mm, True)
        for k in range(6):
            y = 1480 + k * 70
            window_slash(cv, [(50, y), (640, y - 60), (690, y - 24), (80, y + 32)], mm['key'], 0.16)

    return [
        ('room', 1.4, room, dict(lights=lights_room, blur=0.5)),
        ('desk', 1.0, desk, dict()),
        ('near', 0.58, near, dict(blur=10)),
    ], dict(ground_y=1640)


# ============================================================================ SET 5: MODERN SCIENCE LAB
def science_lab(mood):
    m = MOODS[mood]
    night = mood in NIGHT
    E = {'wall': [], 'bench': []}
    back = (30, 175, 1050, 1270)

    def wall(cv):
        room_box(cv, back,
                 back_tex=tx.wallpaper(1020, 1095, base='#dce5ea', motif='#cfd9df', stripe='#e4ecef', seed=61, step=96),
                 left_tex=tx.wallpaper(1200, 1600, base='#cfd9e0', motif='#c2cfd7', stripe='#dae3e9', seed=62),
                 right_tex=tx.wallpaper(1200, 1600, base='#cfd9e0', motif='#c2cfd7', stripe='#dae3e9', seed=63),
                 floor_tex=tx.checker_tiles(1400, 1400, size=140, c1='#e2e8f0', c2='#94a3b8', seed=64),
                 ceil_tex=tx.ceiling_tiles(1400, 1200, size=180, base='#e2e8f0', seed=65))
        # Large green chalkboard with equations & wave graph
        cv.drawPath(rrect(75, 360, 560, 340, 12), fill('#78350f')); cv.drawPath(rrect(75, 360, 560, 340, 12), ink(4))
        cv.drawPath(rrect(95, 380, 520, 300, 6), fill('#1e3a34'))
        draw_text(cv, 'E = mc^2   dN/dt = rN', 355, 445, 34, '#e2e8f0')
        pts = [(140 + k * 28, 575 - math.sin(k * 0.55) * 48) for k in range(16)]
        cv.drawPath(path_smooth(pts, close=False), stroke('#38bdf8', 6.0))
        # Shelf with glowing specimen jars (right wall)
        cv.drawPath(rrect(685, 515, 315, 22, 6), fill('#64748b')); cv.drawPath(rrect(685, 515, 315, 22, 6), ink(3))
        for j, (col, gcol) in enumerate((('#34d399', (80, 245, 180)), ('#38bdf8', (90, 200, 255)),
                                         ('#facc15', (250, 210, 80)), ('#f472b6', (245, 120, 190)))):
            jx = 715 + j * 70
            cv.drawPath(rrect(jx, 415, 46, 100, 10), fill(col, 0.85)); cv.drawPath(rrect(jx, 415, 46, 100, 10), ink(2.6))
            E['wall'].append(dict(kind='glowrect', rect=(jx, 415, 46, 100), col=gcol))
        sk.wall_clock(cv, 845, 315, 54)
        for lx in (300, 780):
            cv.drawLine(lx, -250, lx, 165, stroke('#334155', 8))
            cv.drawPath(rrect(lx - 85, 165, 170, 26, 8), fill('#cbd5e1')); cv.drawPath(rrect(lx - 85, 165, 170, 26, 8), ink(3))
            E['wall'].append(dict(kind='lamp', pos=(lx, 198), r=320, lit=True, ground=None))

    def bench(cv):
        # Foreground lab counter on right + microscope & bubbling Erlenmeyer flasks
        cv.drawPath(rrect(580, 1300, 480, 340, 12), fill('#475569')); cv.drawPath(rrect(580, 1300, 480, 340, 12), ink(4))
        cv.drawPath(rrect(560, 1280, 520, 36, 8), fill('#1e293b')); cv.drawPath(rrect(560, 1280, 520, 36, 8), ink(4))
        # Microscope
        cv.drawPath(rrect(640, 1252, 100, 28, 6), fill('#cbd5e1')); cv.drawPath(rrect(640, 1252, 100, 28, 6), ink(3))
        cv.drawLine(720, 1254, 720, 1140, stroke('#94a3b8', 16))
        cv.drawLine(720, 1145, 675, 1110, stroke('#38bdf8', 18))
        # Glowing flasks
        for fx, col, gc in ((840, '#34d399', (80, 245, 180)), (950, '#a855f7', (190, 120, 255))):
            fp = path_poly([(fx - 12, 1185), (fx + 12, 1185), (fx + 42, 1280), (fx - 42, 1280)])
            cv.drawPath(fp, fill(col, 0.85)); cv.drawPath(fp, ink(3))
            E['bench'].append(dict(kind='glowrect', rect=(fx - 35, 1200, 70, 75), col=gc))

    def near(cv):
        cv.drawPath(ellipse(-30, 1960, 210, 140), fill('#1e293b'))
        cv.drawPath(rrect(1030, 1780, 160, 240, 28), fill('#38bdf8', 0.45))

    def L(key):
        def f(cv, mm):
            for e in E[key]:
                if e['kind'] == 'glowrect':
                    x, y, w, h = e['rect']
                    halo(cv, x + w / 2, y + h / 2, max(w, h) * 1.4, e['col'], 0.25 if night else 0.14, core=0.35)
            sk.draw_emitters(cv, [e for e in E[key] if e['kind'] != 'glowrect'], mm, True)
        return f

    return [
        ('wall', 1.55, wall, dict(lights=L('wall'), blur=0.5)),
        ('bench', 1.0, bench, dict(lights=L('bench'))),
        ('near', 0.58, near, dict(blur=10)),
    ], dict(ground_y=1640)


# ============================================================================ SET 6: TECH KEYNOTE / AI DATA STAGE
def tech_keynote(mood):
    m = MOODS[mood]
    E = []
    back = (20, 160, 1060, 1320)

    def stage(cv):
        room_box(cv, back,
                 back_tex=tx.checker_tiles(1040, 1160, size=140, c1='#141b2d', c2='#0f1524', seed=71, gloss=False),
                 left_tex=tx.bricks(1200, 1600, bw=140, bh=70, base='#161e31', mortar='#1f2b47', seed=72, ink_a=0.4),
                 right_tex=tx.bricks(1200, 1600, bw=140, bh=70, base='#161e31', mortar='#1f2b47', seed=73, ink_a=0.4),
                 floor_tex=tx.checker_tiles(1400, 1400, size=160, c1='#1f2937', c2='#111827', seed=74),
                 ceil_tex=tx.ceiling_tiles(1400, 1200, size=180, base='#0f172a', seed=75))
        # Huge glowing LED keynote screen center-back
        cv.drawPath(rrect(110, 260, 860, 500, 20), fill('#090d16')); cv.drawPath(rrect(110, 260, 860, 500, 20), stroke('#38bdf8', 8))
        for k in range(6):
            yy = 310 + k * 70
            cv.drawLine(150, yy, 930, yy, stroke('#1e3a8a', 2, 0.5))
        cv.drawPath(path_smooth([(170, 620), (340, 560), (520, 490), (700, 380), (900, 310)], close=False), stroke('#22c55e', 10))
        draw_text(cv, 'NEXT-GEN COMPUTE', 540, 420, 44, '#f8fafc')
        E.append(dict(kind='glowrect', rect=(140, 290, 800, 440), col=(56, 189, 248)))
        # Server racks flanking the stage
        for rx in (70, 875):
            cv.drawPath(rrect(rx, 800, 135, 500, 10), fill('#1e293b')); cv.drawPath(rrect(rx, 800, 135, 500, 10), ink(3.5))
            for k in range(7):
                sy = 835 + k * 62
                cv.drawRect(skia.Rect.MakeXYWH(rx + 18, sy, 98, 36), fill('#0f172a'))
                cv.drawCircle(rx + 36, sy + 18, 6, fill('#22c55e' if k % 2 == 0 else '#38bdf8'))
                cv.drawCircle(rx + 56, sy + 18, 6, fill('#facc15' if k % 3 == 0 else '#22c55e'))
        # Overhead spotlight truss
        for lx in (240, 540, 840):
            E.append(dict(kind='lamp', pos=(lx, 180), r=340, lit=True, ground=None))

    def podium(cv):
        # Sleek glass/dark lectern + GPU wafer stand on right
        cv.drawPath(rrect(720, 1260, 190, 380, 12), fill('#1e293b')); cv.drawPath(rrect(720, 1260, 190, 380, 12), ink(3.5))
        cv.drawPath(rrect(695, 1230, 240, 34, 8), fill('#38bdf8', 0.85)); cv.drawPath(rrect(695, 1230, 240, 34, 8), ink(3))

    def near(cv):
        cv.drawPath(ellipse(-40, 1960, 220, 160), fill('#0f172a'))
        cv.drawPath(ellipse(1120, 1960, 220, 160), fill('#0f172a'))

    def L_stage(cv, mm):
        for e in E:
            if e['kind'] == 'glowrect':
                x, y, w, h = e['rect']
                halo(cv, x + w / 2, y + h / 2, w * 0.7, e['col'], 0.24, core=0.2, hot=False)
        god_rays(cv, (540, 175), 90, 62, 1300, n=7, col=(140, 220, 255), a=0.14)
        sk.draw_emitters(cv, [e for e in E if e['kind'] != 'glowrect'], mm, True)

    return [
        ('stage', 1.55, stage, dict(lights=L_stage, blur=0.5)),
        ('podium', 1.0, podium, dict()),
        ('near', 0.58, near, dict(blur=10)),
    ], dict(ground_y=1640)


# ============================================================================ SET 7: COZY LIVING ROOM
def living_room(mood):
    m = MOODS[mood]
    night = mood in NIGHT
    E = []
    back = (30, 180, 1050, 1290)

    def room(cv):
        room_box(cv, back,
                 back_tex=tx.wallpaper(1020, 1110, base='#ebd9b7', motif='#dec89f', stripe='#f0e2c5', seed=81, step=90),
                 left_tex=tx.wallpaper(1200, 1600, base='#dfd0b0', motif='#cfb88f', stripe='#e7dac0', seed=82),
                 right_tex=tx.wallpaper(1200, 1600, base='#dfd0b0', motif='#cfb88f', stripe='#e7dac0', seed=83),
                 floor_tex=tx.wood_planks(1400, 1400, plank=120, base='#9e663d', seed=84),
                 ceil_tex=tx.ceiling_tiles(1400, 1200, size=180, base='#efe9dd', seed=85))
        # Wide window with night stars/day sky + bookshelf + framed Saturn art + clock
        sk.window(cv, 90, 360, 320, 420, frame='#f4efe6', glass='#7cb5dc', curtain='#c84b3c', E=E, lit=True, panes=(2, 2))
        sk.wall_clock(cv, 540, 340, 56)
        sk.frame_pic(cv, 720, 360, 220, 175)
        pr.planet_kind(cv, 830, 448, 52, 'ringed', seed=3)
        # Bookcase on right
        cv.drawPath(rrect(710, 620, 290, 660, 10), fill('#7c4a2b')); cv.drawPath(rrect(710, 620, 290, 660, 10), ink(4))
        for r in range(3):
            sy = 780 + r * 175
            cv.drawRect(skia.Rect.MakeXYWH(728, sy, 254, 18), fill('#5c331a'))
            for b in range(6):
                bx = 738 + b * 40
                bh = 95 + ((r + b) % 3) * 18
                cv.drawPath(rrect(bx, sy - bh, 32, bh, 4), fill(['#ef4444', '#3b82f6', '#eab308', '#10b981', '#8b5cf6'][(r + b) % 5]))
                cv.drawPath(rrect(bx, sy - bh, 32, bh, 4), ink(2))
        sk.plant_pot(cv, 155, 1280, 1.5)
        # Floor lamp left
        cv.drawLine(145, 760, 145, 1280, stroke('#3b2c26', 10))
        cv.drawPath(path_poly([(85, 770), (205, 770), (180, 675), (110, 675)]), fill('#f59e0b')); cv.drawPath(path_poly([(85, 770), (205, 770), (180, 675), (110, 675)]), ink(3))
        E.append(dict(kind='lamp', pos=(145, 775), r=340, lit=True, ground=None))

    def sofa(cv):
        # Cozy couch center-left (leaving right & center walkable)
        cv.drawPath(rrect(160, 1260, 480, 240, 28), fill('#2b6cb0')); cv.drawPath(rrect(160, 1260, 480, 240, 28), ink(4))
        cv.drawPath(rrect(140, 1340, 75, 160, 20), fill('#1e4e8c')); cv.drawPath(rrect(140, 1340, 75, 160, 20), ink(4))
        cv.drawPath(rrect(585, 1340, 75, 160, 20), fill('#1e4e8c')); cv.drawPath(rrect(585, 1340, 75, 160, 20), ink(4))

    def near(cv):
        cv.drawPath(ellipse(-40, 1980, 210, 140), fill('#5c3a21'))

    def L_room(cv, mm):
        sk.draw_emitters(cv, E, mm, night or True)

    return [
        ('room', 1.55, room, dict(lights=L_room, blur=0.5)),
        ('sofa', 1.0, sofa, dict()),
        ('near', 0.58, near, dict(blur=10)),
    ], dict(ground_y=1640)


REGISTRY = {
    'operating_room': operating_room,
    'hospital_stairs': hospital_stairs,
    'xray_room': xray_room,
    'hospital_office': hospital_office,
    'science_lab': science_lab,
    'tech_keynote': tech_keynote,
    'living_room': living_room,
}


# ============================================================================ PRISM IN-WORLD MAGNIFYING CALLOUTS
def _draw_vein_interior(cv, cx, cy, r, t, prog):
    # Warm anatomical arm slice + deep crimson brachial vein + sliding 65cm catheter + blood cells
    cv.drawRect(skia.Rect.MakeLTRB(cx - r - 10, cy - r - 10, cx + r + 10, cy + r + 10), fill('#4a2030'))
    # Tissue layers
    cv.drawPath(path_smooth([(cx - r, cy - r * 0.55), (cx + r, cy - r * 0.42), (cx + r, cy + r), (cx - r, cy + r)]),
                fill('#7d3242'))
    # Diagonal brachial vein lumen
    p0 = (cx - r * 0.85, cy + r * 0.65)
    p1 = (cx + r * 0.85, cy - r * 0.65)
    vein = skia.Path()
    vein.moveTo(p0[0], p0[1])
    vein.quadTo(cx - r * 0.1, cy - r * 0.05, p1[0], p1[1])
    cv.drawPath(vein, stroke('#991b1b', r * 0.46))
    cv.drawPath(vein, stroke('#dc2626', r * 0.34))
    # Moving red blood cells inside vein
    for k in range(6):
        u = ((t * 0.75 + k / 6.0) % 1.0)
        bx = p0[0] + (p1[0] - p0[0]) * u
        by = p0[1] + (p1[1] - p0[1]) * u - 14 * math.sin(u * math.pi)
        cv.drawPath(ellipse(bx, by, 14, 9), fill('#f87171', 0.85))
    # Feeding 65cm amber catheter tube along the vein centerline
    tip_u = 0.15 + 0.78 * prog
    pts = []
    for k in range(17):
        u = tip_u * (k / 16.0)
        ux = (1 - u) * (1 - u) * p0[0] + 2 * (1 - u) * u * (cx - r * 0.1) + u * u * p1[0]
        uy = (1 - u) * (1 - u) * p0[1] + 2 * (1 - u) * u * (cy - r * 0.05) + u * u * p1[1]
        pts.append((ux, uy))
    cath = path_smooth(pts, close=False)
    cv.drawPath(cath, stroke('#facc15', 14.0, 0.35))
    cv.drawPath(cath, stroke('#f59e0b', 8.5))
    tx, ty = pts[-1]
    cv.drawCircle(tx, ty, 10, fill('#fef08a')); cv.drawCircle(tx, ty, 10, ink(2.2))
    # Small top badge
    cv.drawPath(rrect(cx - r * 0.48, cy - r * 0.78, r * 0.96, 38, 12), fill('#0f172a', 0.85))
    draw_text(cv, 'VEIN + 65 CM', cx, cy - r * 0.78 + 27, 22, '#facc15')


def _draw_heart_interior(cv, cx, cy, r, t, prog):
    cv.drawRect(skia.Rect.MakeLTRB(cx - r - 10, cy - r - 10, cx + r + 10, cy + r + 10), fill('#0f242c'))
    beat = 1.0 + 0.08 * math.sin(t * 9.5) + 0.04 * math.sin(t * 19.0)
    # Concentric Cartoon-3D pulse rings radiating around beating heart
    for k in range(3):
        ru = ((t * 1.1 + k / 3.0) % 1.0)
        cv.drawCircle(cx, cy, r * (0.35 + 0.58 * ru), stroke('#fde047', 4.0, (1.0 - ru) * 0.65))
    # Anatomical beating heart inside fluoroscope glow
    cv.save(); cv.translate(cx, cy); cv.scale(beat, beat)
    hr = r * 0.52
    hp = path_smooth([(0, hr * 0.92), (-hr * 0.82, hr * 0.14), (-hr * 0.74, -hr * 0.62),
                      (-hr * 0.22, -hr * 0.76), (0, -hr * 0.34), (hr * 0.24, -hr * 0.76),
                      (hr * 0.78, -hr * 0.58), (hr * 0.80, hr * 0.16)])
    cv.drawPath(hp, fill('#e11d48')); cv.drawPath(hp, stroke('#fda4af', 4.5))
    # Right atrium cutaway window + golden catheter tip inside chamber
    cv.drawPath(ellipse(hr * 0.20, -hr * 0.06, hr * 0.30, hr * 0.38), fill('#881337', 0.85))
    tube = path_smooth([(hr * 1.18, -hr * 0.95), (hr * 0.55, -hr * 0.72), (hr * 0.26, -hr * 0.24), (hr * 0.16, hr * 0.08)],
                       close=False)
    cv.drawPath(tube, stroke('#facc15', 13, 0.4))
    cv.drawPath(tube, stroke('#fde047', 7.5))
    cv.drawCircle(hr * 0.16, hr * 0.08, 9, fill('#ffffff'))
    cv.restore()
    cv.drawPath(rrect(cx - r * 0.54, cy + r * 0.50, r * 1.08, 36, 12), fill('#0f172a', 0.85))
    draw_text(cv, 'INSIDE HEART!', cx, cy + r * 0.50 + 26, 22, '#6ee7b7')


def _draw_brain_neuron(cv, cx, cy, r, t, label):
    cv.drawRect(skia.Rect.MakeLTRB(cx - r - 10, cy - r - 10, cx + r + 10, cy + r + 10), fill('#13112b'))
    pts = [(cx - r * 0.52, cy - r * 0.20), (cx, cy + r * 0.05), (cx + r * 0.48, cy - r * 0.25), (cx + r * 0.32, cy + r * 0.42)]
    for a, b in ((0, 1), (1, 2), (1, 3)):
        cv.drawLine(pts[a][0], pts[a][1], pts[b][0], pts[b][1], stroke('#38bdf8', 6.0, 0.6))
        u = (t * 1.4 + a * 0.3) % 1.0
        px = pts[a][0] + (pts[b][0] - pts[a][0]) * u
        py = pts[a][1] + (pts[b][1] - pts[a][1]) * u
        cv.drawCircle(px, py, 9, fill('#fde047'))
    for px, py in pts:
        cv.drawCircle(px, py, 18, fill('#6366f1')); cv.drawCircle(px, py, 18, stroke('#c7d2fe', 3.5))
    cv.drawPath(rrect(cx - r * 0.56, cy + r * 0.50, r * 1.12, 34, 10), fill('#0f172a', 0.85))
    draw_text(cv, label or 'NEURAL SYNAPSE', cx, cy + r * 0.50 + 24, 20, '#38bdf8')


def _draw_dna_cell(cv, cx, cy, r, t, label):
    cv.drawRect(skia.Rect.MakeLTRB(cx - r - 10, cy - r - 10, cx + r + 10, cy + r + 10), fill('#0f232c'))
    cv.drawCircle(cx, cy, r * 0.72, fill('#134e4a', 0.55)); cv.drawCircle(cx, cy, r * 0.72, stroke('#2dd4bf', 4.0))
    for k in range(-4, 5):
        yy = cy + k * (r * 0.14)
        ph = t * 3.5 + k * 0.65
        x1, x2 = cx + math.sin(ph) * r * 0.34, cx - math.sin(ph) * r * 0.34
        cv.drawLine(x1, yy, x2, yy, stroke('#fde047', 4.0, 0.85))
        cv.drawCircle(x1, yy, 7, fill('#38bdf8')); cv.drawCircle(x2, yy, 7, fill('#f472b6'))
    cv.drawPath(rrect(cx - r * 0.52, cy + r * 0.50, r * 1.04, 34, 10), fill('#0f172a', 0.85))
    draw_text(cv, label or 'CELL / DNA', cx, cy + r * 0.50 + 24, 20, '#2dd4bf')


def _draw_atom_quantum(cv, cx, cy, r, t, label):
    cv.drawRect(skia.Rect.MakeLTRB(cx - r - 10, cy - r - 10, cx + r + 10, cy + r + 10), fill('#10132e'))
    for ang in (0, 60, -60):
        cv.save(); cv.translate(cx, cy); cv.rotate(ang)
        cv.drawPath(ellipse(0, 0, r * 0.68, r * 0.24), stroke('#38bdf8', 3.5, 0.75))
        eang = t * 4.5 + ang
        cv.drawCircle(math.cos(eang) * r * 0.68, math.sin(eang) * r * 0.24, 8, fill('#facc15'))
        cv.restore()
    cv.drawCircle(cx, cy, r * 0.16, fill('#ef4444')); cv.drawCircle(cx, cy, r * 0.16, stroke('#fca5a5', 3))
    cv.drawPath(rrect(cx - r * 0.56, cy + r * 0.52, r * 1.12, 34, 10), fill('#0f172a', 0.85))
    draw_text(cv, label or 'QUANTUM ATOM', cx, cy + r * 0.52 + 24, 20, '#facc15')


def _draw_microchip_gpu(cv, cx, cy, r, t, label):
    cv.drawRect(skia.Rect.MakeLTRB(cx - r - 10, cy - r - 10, cx + r + 10, cy + r + 10), fill('#0b1f18'))
    d = r * 0.40
    for k in range(-2, 3):
        off = k * (r * 0.15)
        cv.drawLine(cx - r * 0.85, cy + off, cx + r * 0.85, cy + off, stroke('#f59e0b', 4.0, 0.7))
        cv.drawLine(cx + off, cy - r * 0.85, cx + off, cy + r * 0.85, stroke('#f59e0b', 4.0, 0.7))
        px = cx - r * 0.8 + ((t * 160 + k * 45) % (r * 1.6))
        cv.drawCircle(px, cy + off, 5, fill('#34d399'))
    cv.drawPath(rrect(cx - d, cy - d, 2 * d, 2 * d, 12), fill('#1e293b'))
    cv.drawPath(rrect(cx - d, cy - d, 2 * d, 2 * d, 12), stroke('#34d399', 5))
    draw_text(cv, label or 'SILICON DIE', cx, cy + 8, 22, '#6ee7b7')


def _draw_market_chart(cv, cx, cy, r, t, label):
    cv.drawRect(skia.Rect.MakeLTRB(cx - r - 10, cy - r - 10, cx + r + 10, cy + r + 10), fill('#0f172a'))
    pts = [(cx - r * 0.68, cy + r * 0.35), (cx - r * 0.34, cy + r * 0.15), (cx - r * 0.06, cy + r * 0.25),
           (cx + r * 0.28, cy - r * 0.22), (cx + r * 0.65, cy - r * 0.48)]
    cv.drawPath(path_smooth(pts, close=False), stroke('#22c55e', 8.0))
    pulse = 9 + 4 * math.sin(t * 8.0)
    cv.drawCircle(pts[-1][0], pts[-1][1], pulse, fill('#facc15'))
    cv.drawPath(rrect(cx - r * 0.56, cy + r * 0.48, r * 1.12, 34, 10), fill('#1e293b', 0.9))
    draw_text(cv, label or 'GROWTH / DATA', cx, cy + r * 0.48 + 24, 20, '#4ade80')


def _draw_clockwork_gear(cv, cx, cy, r, t, label):
    cv.drawRect(skia.Rect.MakeLTRB(cx - r - 10, cy - r - 10, cx + r + 10, cy + r + 10), fill('#1e1828'))
    for gx, gy, gr, spd, col in ((cx - r * 0.22, cy - r * 0.1, r * 0.34, 1.2, '#f59e0b'),
                                 (cx + r * 0.28, cy + r * 0.16, r * 0.26, -1.6, '#cbd5e1')):
        cv.save(); cv.translate(gx, gy); cv.rotate(t * 45 * spd)
        for k in range(8):
            cv.save(); cv.rotate(k * 45); cv.drawRect(skia.Rect.MakeXYWH(-6, -gr - 9, 12, 16), fill(col)); cv.restore()
        cv.drawCircle(0, 0, gr, fill(col)); cv.drawCircle(0, 0, gr * 0.38, fill('#1e1828'))
        cv.restore()
    cv.drawPath(rrect(cx - r * 0.52, cy + r * 0.50, r * 1.04, 34, 10), fill('#0f172a', 0.85))
    draw_text(cv, label or 'MECHANISM', cx, cy + r * 0.50 + 24, 20, '#facc15')


def _draw_planet_core(cv, cx, cy, r, t, label):
    cv.drawRect(skia.Rect.MakeLTRB(cx - r - 10, cy - r - 10, cx + r + 10, cy + r + 10), fill('#0b1026'))
    for frac, col in ((0.72, '#3b82f6'), (0.58, '#b45309'), (0.36, '#ef4444'), (0.18, '#fef08a')):
        cv.drawCircle(cx, cy, r * frac, fill(col))
    cv.drawPath(rrect(cx - r * 0.52, cy + r * 0.50, r * 1.04, 34, 10), fill('#0f172a', 0.85))
    draw_text(cv, label or 'PLANET CORE', cx, cy + r * 0.50 + 24, 20, '#fde047')


def _draw_spotlight(cv, cx, cy, r, t, label):
    cv.drawRect(skia.Rect.MakeLTRB(cx - r - 10, cy - r - 10, cx + r + 10, cy + r + 10), fill('#141028'))
    for k in range(3):
        ru = (t * 0.9 + k / 3.0) % 1.0
        cv.drawCircle(cx, cy, r * (0.3 + 0.55 * ru), stroke('#facc15', 4.0, (1.0 - ru) * 0.7))
    draw_text(cv, label or 'KEY INSIGHT', cx, cy + 10, 26, '#facc15')


def draw_callout(cv, t, mood, spec, actors):
    t0, t1 = spec['t0'], spec['t1']
    if t < t0 or t > t1:
        return
    pop = _ease_out_back(_clamp((t - t0) / 0.35), s=1.25) * (1.0 - _sstep(t1 - 0.25, t1, t))
    if pop <= 0.03:
        return
    if spec.get('who') and spec['who'] in actors:
        ax, ay = actors[spec['who']].anchor(t, spec.get('part', 'elbowF'))
    else:
        ax, ay = spec.get('anchor', (540.0, 1100.0))
    bx, by = spec['center']
    rad = spec.get('r', 165.0) * pop
    border_hex = spec.get('border', '#FACC15')
    vx, vy = bx - ax, by - ay
    L = math.hypot(vx, vy) or 1.0
    nx, ny = -vy / L, vx / L
    cone = path_poly([(ax, ay), (bx + nx * rad * 0.55, by + ny * rad * 0.55), (bx - nx * rad * 0.55, by - ny * rad * 0.55)])
    cv.drawPath(cone, fill(border_hex, 0.34 * pop))
    cv.drawPath(ellipse(bx + 6, by + 10, rad, rad), fill('#1b1220', 0.45 * pop))
    circ = ellipse(bx, by, rad, rad)
    cv.drawPath(circ, fill(spec.get('bg', '#141028')))
    cv.save(); cv.clipPath(circ, doAntiAlias=True)
    prog = _clamp((t - t0 - 1.4) / max(0.5, t1 - t0 - 2.0))
    kind = spec.get('kind', 'vein')
    lbl = spec.get('label')
    if kind == 'heart':
        _draw_heart_interior(cv, bx, by, rad, t, prog)
    elif kind == 'brain_neuron':
        _draw_brain_neuron(cv, bx, by, rad, t, lbl)
    elif kind == 'dna_cell':
        _draw_dna_cell(cv, bx, by, rad, t, lbl)
    elif kind == 'atom_quantum':
        _draw_atom_quantum(cv, bx, by, rad, t, lbl)
    elif kind == 'microchip_gpu':
        _draw_microchip_gpu(cv, bx, by, rad, t, lbl)
    elif kind == 'market_chart':
        _draw_market_chart(cv, bx, by, rad, t, lbl)
    elif kind == 'clockwork_gear':
        _draw_clockwork_gear(cv, bx, by, rad, t, lbl)
    elif kind == 'planet_core':
        _draw_planet_core(cv, bx, by, rad, t, lbl)
    elif kind == 'spotlight':
        _draw_spotlight(cv, bx, by, rad, t, lbl)
    else:
        _draw_vein_interior(cv, bx, by, rad, t, prog)
    cv.restore()
    cv.drawPath(circ, stroke(border_hex, 8.0 * pop))
    cv.drawPath(circ, ink(3.2 * pop))


# ============================================================================ CARTOON-3D IMPACT FX
def draw_fx(cv, t, mood, spec, actors):
    t0, t1 = spec['t0'], spec['t1']
    if t < t0 or t > t1:
        return
    u = _clamp((t - t0) / max(0.05, t1 - t0))
    fade = 1.0 - _sstep(0.72, 1.0, u)
    if spec.get('who') and spec['who'] in actors:
        cx, cy = actors[spec['who']].anchor(t, spec.get('part', 'head'))
        cx += spec.get('dx', 0.0); cy += spec.get('dy', -95.0)
    else:
        cx, cy = spec.get('pos', (540.0, 960.0))
    kind = spec.get('kind', 'shock_lines')
    if kind == 'anger_burst':
        pop = 0.75 + 0.30 * math.sin(t * 14.0)
        for k in range(8):
            a = k * math.pi / 4.0 + 0.2 * math.sin(t * 9.0)
            r0, r1 = 36 * pop, 78 * pop
            cv.drawLine(cx + math.cos(a) * r0, cy + math.sin(a) * r0,
                        cx + math.cos(a) * r1, cy + math.sin(a) * r1, stroke('#ef4444', 9.0, 0.9 * fade))
        for k in range(3):
            puff = ((t * 1.6 + k * 0.33) % 1.0)
            cv.drawCircle(cx + (k - 1) * 32, cy - 30 - puff * 65, 16 * (1.0 - puff * 0.5),
                          fill('#fca5a5', (1.0 - puff) * 0.7 * fade))
    elif kind == 'shock_lines':
        pop = _ease_out_back(min(1.0, u * 3.0))
        for k in range(7):
            a = math.radians(-195 + k * 35)
            r0, r1 = 92 * pop, 142 * pop
            cv.drawLine(cx + math.cos(a) * r0, cy + math.sin(a) * r0,
                        cx + math.cos(a) * r1, cy + math.sin(a) * r1, stroke('#facc15', 7.5, 0.95 * fade))
    elif kind == 'pulse_rings':
        for k in range(3):
            ru = ((u * 2.4 + k / 3.0) % 1.0)
            cv.drawCircle(cx, cy, 30 + ru * 170, stroke('#34d399', 6.0, (1.0 - ru) * 0.8 * fade))


# ============================================================================ PRISM ELASTIC TILTED RIBBON BANNER
def draw_ribbon(cv, t, mood, cam, spec):
    t0, t1 = spec['t0'], spec['t1']
    if t < t0 or t > t1:
        return
    sc = _ease_out_back(_clamp((t - t0) / 0.28), s=1.5) * (1.0 - _sstep(t1 - 0.22, t1, t))
    if sc <= 0.03:
        return
    txt = spec['text']
    sub = spec.get('sub')
    cx = spec.get('x', 540.0)
    cy = spec.get('y', 210.0)
    tilt = spec.get('tilt', -3.5)
    f_main = font(42 if sub is None else 36)
    tw = f_main.measureText(txt)
    bw = max(460.0, tw + 92.0)
    if sub:
        bw = max(bw, font(24).measureText(sub) + 92.0)
    bh = 92.0 if sub is None else 118.0
    cv.save()
    cv.translate(cx, cy)
    cv.rotate(tilt)
    cv.scale(sc, sc)
    # Offset plum drop shadow + crisp white border + tilted pill banner
    cv.drawPath(rrect(-bw / 2 + 8, -bh / 2 + 10, bw, bh, 22), fill('#1b1220', 0.48))
    rr = rrect(-bw / 2, -bh / 2, bw, bh, 22)
    cv.drawPath(rr, fill(spec.get('bg', '#FACC15')))
    cv.drawPath(rr, stroke(spec.get('border', '#FFFFFF'), 6.0))
    cv.drawPath(rr, stroke('#1b1220', 2.5))
    draw_text(cv, txt, 0, (-10 if sub else 14), (42 if sub is None else 36), spec.get('fg', '#1E1B4B'))
    if sub:
        draw_text(cv, sub, 0, 32, 24, spec.get('fg', '#1E1B4B'))
    cv.restore()
