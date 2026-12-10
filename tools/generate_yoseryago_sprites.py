#!/usr/bin/env python3
"""Genera los sprites PNG de YOSERYAGO (Futaba Sakura, estilo chibi).

Los sprites se dibujan a 1024x1024 y se reducen a 512x512 con antialiasing.
El retrato recorta el busto para que se vea grande en la selección y el duelo.
Ejecutar desde la raíz del proyecto:
    python3 tools/generate_yoseryago_sprites.py
"""
from __future__ import annotations

import math
import pathlib

from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "sprites" / "yoseryago"

SS = 2  # supersampling extra (1024 -> 512)
SIZE = 512 * SS
GROUND = 505
CX = 256

HAIR = (255, 138, 58, 255)
HAIR_DARK = (206, 88, 22, 255)
HAIR_LIGHT = (255, 190, 122, 255)
SKIN = (255, 220, 191, 255)
SKIN_SHADE = (238, 180, 148, 255)
JACKET = (35, 33, 47, 255)
JACKET_LIGHT = (62, 58, 82, 255)
NEON = (64, 255, 158, 255)
NEON_DARK = (24, 150, 94, 255)
PANTS = (28, 27, 39, 255)
BOOT = (23, 21, 31, 255)
BLACK = (20, 17, 27, 255)
GLASS = (24, 22, 34, 255)
LENS = (150, 255, 215, 255)
WHITE = (252, 252, 255, 255)
IRIS = (66, 224, 150, 255)
MOUTH = (120, 42, 54, 255)
BLUSH = (255, 150, 148, 160)


def sc(v: float) -> int:
    return int(round(v * SS))


def pt(x: float, y: float) -> tuple[int, int]:
    return sc(x), sc(y)


def pts(points) -> list[tuple[int, int]]:
    return [pt(x, y) for (x, y) in points]


def poly(d: ImageDraw.ImageDraw, points, fill, outline=BLACK, width=4):
    d.polygon(pts(points), fill=fill, outline=outline, width=sc(width))


def ellipse(d: ImageDraw.ImageDraw, cx, cy, rx, ry, fill, outline=None, width=0):
    box = [pt(cx - rx, cy - ry), pt(cx + rx, cy + ry)]
    d.ellipse(box, fill=fill, outline=outline if width else None, width=sc(width))


def limb(d: ImageDraw.ImageDraw, a, b, width, color, outline=BLACK):
    d.line([pt(*a), pt(*b)], fill=outline, width=sc(width + 5), joint="curve")
    d.line([pt(*a), pt(*b)], fill=color, width=sc(width), joint="curve")


def polyline(d: ImageDraw.ImageDraw, points, width, color, outline=BLACK):
    d.line(pts(points), fill=outline, width=sc(width + 5), joint="curve")
    d.line(pts(points), fill=color, width=sc(width), joint="curve")


def rounded(d: ImageDraw.ImageDraw, x0, y0, x1, y1, r, fill, outline=None, width=0):
    d.rounded_rectangle([pt(x0, y0), pt(x1, y1)], radius=sc(r), fill=fill,
                        outline=outline if width else None, width=sc(width))


def default_rig():
    return {
        "head_dx": 0.0,
        "head_dy": 0.0,
        "bob": 0.0,
        "lean": 0.0,
        "hair_sway": 0.0,
        "hair_up": 0.0,
        "arm_r": {"elbow": (CX + 64, 320), "hand": (CX + 70, 368)},
        "arm_l": {"elbow": (CX - 64, 320), "hand": (CX - 70, 368)},
        "leg_r": {"knee": (CX + 30, 432), "foot": (CX + 36, GROUND)},
        "leg_l": {"knee": (CX - 30, 432), "foot": (CX - 36, GROUND)},
        "expr": "smile",
        "holo": False,
        "strain": 0.0,
    }


def rig_for(pose: str) -> dict:
    r = default_rig()
    if pose == "walking_1":
        r["leg_r"] = {"knee": (CX + 46, 428), "foot": (CX + 70, GROUND - 2)}
        r["leg_l"] = {"knee": (CX - 34, 436), "foot": (CX - 58, GROUND - 10)}
        r["arm_r"] = {"elbow": (CX + 70, 316), "hand": (CX + 54, 362)}
        r["arm_l"] = {"elbow": (CX - 58, 322), "hand": (CX - 78, 366)}
        r["bob"] = 3.0
        r["hair_sway"] = 7.0
    elif pose == "walking_2":
        r["leg_r"] = {"knee": (CX + 34, 436), "foot": (CX + 58, GROUND - 10)}
        r["leg_l"] = {"knee": (CX - 46, 428), "foot": (CX - 70, GROUND - 2)}
        r["arm_r"] = {"elbow": (CX + 58, 322), "hand": (CX + 78, 366)}
        r["arm_l"] = {"elbow": (CX - 70, 316), "hand": (CX - 54, 362)}
        r["bob"] = 3.0
        r["hair_sway"] = -7.0
    elif pose == "jump":
        r["head_dy"] = -6.0
        r["leg_r"] = {"knee": (CX + 44, 412), "foot": (CX + 20, 448)}
        r["leg_l"] = {"knee": (CX - 44, 412), "foot": (CX - 20, 448)}
        r["arm_r"] = {"elbow": (CX + 80, 300), "hand": (CX + 98, 252)}
        r["arm_l"] = {"elbow": (CX - 80, 300), "hand": (CX - 98, 252)}
        r["hair_sway"] = 4.0
        r["hair_up"] = 10.0
        r["expr"] = "grin"
    elif pose == "crouch":
        r["head_dy"] = 40.0
        r["bob"] = 34.0
        r["lean"] = 4.0
        r["leg_r"] = {"knee": (CX + 56, 454), "foot": (CX + 72, GROUND)}
        r["leg_l"] = {"knee": (CX - 56, 454), "foot": (CX - 72, GROUND)}
        r["arm_r"] = {"elbow": (CX + 58, 380), "hand": (CX + 30, 408)}
        r["arm_l"] = {"elbow": (CX - 58, 380), "hand": (CX - 30, 408)}
        r["hair_sway"] = 5.0
    elif pose == "punch":
        # YAGO: onda corta. Mano derecha extendida, la izquierda teclea.
        r["lean"] = 5.0
        r["head_dx"] = 3.0
        r["arm_r"] = {"elbow": (CX + 102, 300), "hand": (CX + 150, 304)}
        r["arm_l"] = {"elbow": (CX - 40, 330), "hand": (CX - 10, 348)}
        r["leg_r"] = {"knee": (CX + 52, 428), "foot": (CX + 70, GROUND)}
        r["leg_l"] = {"knee": (CX - 34, 436), "foot": (CX - 64, GROUND)}
        r["hair_sway"] = -8.0
        r["expr"] = "grin"
        r["holo"] = True
    elif pose == "punch_up":
        r["head_dy"] = -6.0
        r["arm_r"] = {"elbow": (CX + 70, 256), "hand": (CX + 86, 172)}
        r["arm_l"] = {"elbow": (CX - 70, 256), "hand": (CX - 76, 160)}
        r["leg_r"] = {"knee": (CX + 40, 428), "foot": (CX + 52, GROUND)}
        r["leg_l"] = {"knee": (CX - 40, 428), "foot": (CX - 52, GROUND)}
        r["hair_up"] = 8.0
        r["expr"] = "grin"
        r["holo"] = True
    elif pose == "punch_down":
        r["bob"] = 12.0
        r["head_dy"] = 6.0
        r["lean"] = 6.0
        r["arm_r"] = {"elbow": (CX + 80, 340), "hand": (CX + 120, 414)}
        r["arm_l"] = {"elbow": (CX - 44, 348), "hand": (CX - 6, 406)}
        r["leg_r"] = {"knee": (CX + 48, 440), "foot": (CX + 78, GROUND)}
        r["leg_l"] = {"knee": (CX - 40, 440), "foot": (CX - 66, GROUND)}
        r["expr"] = "grin"
        r["holo"] = True
    elif pose == "kick":
        # YOSER: onda expansiva. Las dos manos empujan hacia delante.
        r["lean"] = 8.0
        r["head_dx"] = 4.0
        r["arm_r"] = {"elbow": (CX + 96, 294), "hand": (CX + 156, 300)}
        r["arm_l"] = {"elbow": (CX - 24, 318), "hand": (CX + 118, 330)}
        r["leg_r"] = {"knee": (CX + 58, 428), "foot": (CX + 92, GROUND)}
        r["leg_l"] = {"knee": (CX - 44, 436), "foot": (CX - 84, GROUND)}
        r["hair_sway"] = -14.0
        r["expr"] = "shout"
        r["holo"] = True
    elif pose == "kick_up":
        r["head_dy"] = -8.0
        r["lean"] = -3.0
        r["arm_r"] = {"elbow": (CX + 66, 242), "hand": (CX + 110, 154)}
        r["arm_l"] = {"elbow": (CX - 66, 242), "hand": (CX - 104, 144)}
        r["leg_r"] = {"knee": (CX + 44, 430), "foot": (CX + 60, GROUND)}
        r["leg_l"] = {"knee": (CX - 44, 430), "foot": (CX - 60, GROUND)}
        r["hair_up"] = 12.0
        r["expr"] = "shout"
        r["holo"] = True
    elif pose == "kick_down":
        r["bob"] = 24.0
        r["head_dy"] = 12.0
        r["lean"] = 10.0
        r["arm_r"] = {"elbow": (CX + 84, 352), "hand": (CX + 132, 436)}
        r["arm_l"] = {"elbow": (CX - 60, 360), "hand": (CX - 14, 444)}
        r["leg_r"] = {"knee": (CX + 56, 448), "foot": (CX + 86, GROUND)}
        r["leg_l"] = {"knee": (CX - 52, 448), "foot": (CX - 82, GROUND)}
        r["expr"] = "shout"
        r["holo"] = True
    elif pose == "hit":
        r["head_dx"] = -14.0
        r["head_dy"] = 2.0
        r["lean"] = -12.0
        r["arm_r"] = {"elbow": (CX + 86, 292), "hand": (CX + 108, 248)}
        r["arm_l"] = {"elbow": (CX - 74, 304), "hand": (CX - 96, 266)}
        r["leg_r"] = {"knee": (CX + 48, 434), "foot": (CX + 76, GROUND)}
        r["leg_l"] = {"knee": (CX - 40, 440), "foot": (CX - 62, GROUND)}
        r["hair_sway"] = 12.0
        r["expr"] = "hurt"
        r["strain"] = 1.0
    elif pose == "portrait":
        r["head_dy"] = -2.0
        r["arm_r"] = {"elbow": (CX + 74, 332), "hand": (CX + 116, 372)}
        r["arm_l"] = {"elbow": (CX - 74, 332), "hand": (CX - 116, 372)}
        r["expr"] = "grin"
    return r


def draw_back_hair(d: ImageDraw.ImageDraw, r: dict):
    sway = r["hair_sway"]
    lift = r["hair_up"]
    top = 128 - lift + r["head_dy"] * 0.4
    body = [(184 + sway * 0.4, top + 20), (328 + sway * 0.4, top + 20),
            (352 + sway, 270), (344 + sway * 1.2, 420 - lift * 0.4),
            (318 + sway, 452 - lift), (292 + sway * 0.6, 414 - lift),
            (270 + sway * 0.3, 448 - lift), (256 + sway * 0.2, 404 - lift),
            (242 + sway * 0.3, 448 - lift), (220 + sway * 0.6, 414 - lift),
            (194 + sway, 452 - lift), (168 + sway * 1.2, 420 - lift * 0.4),
            (160 + sway, 270)]
    poly(d, body, HAIR, HAIR_DARK, 5)
    # mechones interiores más claros
    poly(d, [(212, 168), (256, 156), (300, 168), (288, 260), (256, 232), (224, 260)],
         HAIR_DARK, None, 0)
    d.line(pts([(176, 240), (170, 386)]), fill=HAIR_LIGHT, width=sc(7))
    d.line(pts([(336, 240), (342, 386)]), fill=HAIR_LIGHT, width=sc(7))


def draw_leg(d: ImageDraw.ImageDraw, hip, joint, back=False):
    col = PANTS
    limb(d, hip, joint["knee"], 17, col)
    # bota alta
    knee = joint["knee"]
    foot = joint["foot"]
    mid = (knee[0] * 0.35 + foot[0] * 0.65, knee[1] * 0.35 + foot[1] * 0.65)
    limb(d, knee, mid, 19, BOOT)
    limb(d, mid, foot, 19, BOOT)
    # suela neón
    d.line([pt(foot[0] - 14, foot[1] - 1), pt(foot[0] + 14, foot[1] - 1)],
           fill=NEON, width=sc(6))
    # brillo de la bota
    d.line([pt(knee[0] - 4, knee[1] + 10), pt(mid[0] - 4, mid[1])],
           fill=NEON_DARK, width=sc(4))


def draw_arm(d: ImageDraw.ImageDraw, shoulder, joint, back=False):
    elbow = joint["elbow"]
    hand = joint["hand"]
    col = JACKET if not back else (28, 26, 38, 255)
    limb(d, shoulder, elbow, 15, col)
    limb(d, elbow, hand, 13, col)
    # puño/cuff neón
    dx = hand[0] - elbow[0]
    dy = hand[1] - elbow[1]
    ln = max(math.hypot(dx, dy), 1.0)
    ux, uy = dx / ln, dy / ln
    cuff = (hand[0] - ux * 14, hand[1] - uy * 14)
    d.line([pt(cuff[0], cuff[1]), pt(hand[0] - ux * 4, hand[1] - uy * 4)],
           fill=NEON, width=sc(5))
    ellipse(d, hand[0], hand[1], 10, 10, (255, 214, 182, 255), BLACK, 3)
    d.line([pt(hand[0] - 5, hand[1] - 2), pt(hand[0] + 3, hand[1] - 6)],
           fill=NEON, width=sc(3))


def draw_torso(d: ImageDraw.ImageDraw, r: dict):
    lean = r["lean"]
    bob = r["bob"]
    top = 262 + bob
    hip = 384 + bob
    tx = CX + lean
    body = [(tx - 46, top), (tx + 46, top), (tx + 40, hip - 20), (tx + 30, hip),
            (tx - 30, hip), (tx - 40, hip - 20)]
    poly(d, body, JACKET, BLACK, 5)
    # camiseta interior
    poly(d, [(tx - 22, top + 4), (tx + 22, top + 4), (tx + 12, top + 52), (tx - 12, top + 52)],
         (232, 238, 245, 255), BLACK, 3)
    # cremallera y líneas neón
    d.line([pt(tx, top + 8), pt(tx, hip - 8)], fill=JACKET_LIGHT, width=sc(6))
    d.line([pt(tx - 34, top + 26), pt(tx - 24, top + 62)], fill=NEON, width=sc(5))
    d.line([pt(tx + 34, top + 26), pt(tx + 24, top + 62)], fill=NEON, width=sc(5))
    d.line([pt(tx - 26, top + 66), pt(tx + 26, top + 66)], fill=NEON, width=sc(4))
    # shorts
    poly(d, [(tx - 34, hip - 10), (tx + 34, hip - 10), (tx + 30, hip + 34), (tx + 6, hip + 30),
             (tx, hip + 44), (tx - 6, hip + 30), (tx - 30, hip + 34)], PANTS, BLACK, 4)
    d.line([pt(tx - 24, hip + 6), pt(tx - 22, hip + 26)], fill=NEON, width=sc(3))
    d.line([pt(tx + 24, hip + 6), pt(tx + 22, hip + 26)], fill=NEON, width=sc(3))


def draw_face(d: ImageDraw.ImageDraw, r: dict):
    hx = CX + r["head_dx"]
    hy = 186 + r["head_dy"]
    expr = r["expr"]

    # cuello
    rounded(d, hx - 12, hy + 44, hx + 12, hy + 66, 8, SKIN, BLACK, 3)
    # cabeza
    ellipse(d, hx, hy, 57, 58, SKIN, BLACK, 4)
    # orejas
    ellipse(d, hx - 56, hy + 6, 9, 13, SKIN, BLACK, 3)
    ellipse(d, hx + 56, hy + 6, 9, 13, SKIN, BLACK, 3)

    # pelo: casquete
    ellipse(d, hx, hy - 50, 66, 32, HAIR, HAIR_DARK, 4)

    # flequillo (deja la cara y las gafas despejadas)
    poly(d, [(hx - 64, hy - 34), (hx - 26, hy - 60), (hx - 20, hy - 8), (hx - 44, hy - 18)],
         HAIR, HAIR_DARK, 4)
    poly(d, [(hx - 30, hy - 62), (hx + 10, hy - 70), (hx - 2, hy - 6), (hx - 20, hy - 22)],
         HAIR_LIGHT, HAIR_DARK, 4)
    poly(d, [(hx + 2, hy - 70), (hx + 42, hy - 56), (hx + 26, hy - 10), (hx + 10, hy - 24)],
         HAIR, HAIR_DARK, 4)
    poly(d, [(hx + 34, hy - 50), (hx + 64, hy - 26), (hx + 44, hy + 2), (hx + 22, hy - 16)],
         HAIR, HAIR_DARK, 4)
    # ahoge
    d.line([pt(hx + 6, hy - 78), pt(hx + 26, hy - 100), pt(hx + 48, hy - 86)],
           fill=HAIR_DARK, width=sc(6), joint="curve")

    # ojos
    eye_y = hy + 8
    if expr == "hurt":
        for ex in (hx - 23, hx + 23):
            d.line([pt(ex - 9, eye_y - 6), pt(ex + 6, eye_y), pt(ex - 9, eye_y + 7)],
                   fill=BLACK, width=sc(5), joint="curve")
            d.line([pt(ex - 12, eye_y - 22), pt(ex + 10, eye_y - 26)],
                   fill=HAIR_DARK, width=sc(4))
    else:
        for ex in (hx - 23, hx + 23):
            ellipse(d, ex, eye_y, 12, 15, WHITE, BLACK, 2)
            ellipse(d, ex, eye_y + 2, 8, 11, IRIS)
            ellipse(d, ex, eye_y + 3, 4, 7, BLACK)
            ellipse(d, ex - 3, eye_y - 3, 3, 4, WHITE)
            # ceja
            d.line([pt(ex - 12, eye_y - 24), pt(ex + 10, eye_y - 28)],
                   fill=HAIR_DARK, width=sc(4))

    # gafas
    gx = hx
    gy = eye_y - 2
    tilt = -4 if expr == "hurt" else 0
    for sx in (-1, 1):
        cx = gx + sx * 24
        d.rounded_rectangle([pt(cx - 21, gy - 16 + tilt * sx), pt(cx + 21, gy + 15 + tilt * sx)],
                            radius=sc(9), outline=GLASS, width=sc(5))
        # reflejo
        d.line([pt(cx - 12, gy + 8 + tilt * sx), pt(cx - 2, gy - 8 + tilt * sx)],
               fill=LENS, width=sc(4))
    d.line([pt(gx - 3, gy - 2), pt(gx + 3, gy - 2)], fill=GLASS, width=sc(5))
    d.line([pt(gx - 45, gy - 4), pt(gx - 56, gy - 2)], fill=GLASS, width=sc(4))
    d.line([pt(gx + 45, gy - 4), pt(gx + 56, gy - 2)], fill=GLASS, width=sc(4))

    # mejillas y boca
    ellipse(d, hx - 38, hy + 30, 9, 5, BLUSH)
    ellipse(d, hx + 38, hy + 30, 9, 5, BLUSH)
    my = hy + 38
    if expr == "hurt":
        poly(d, [(hx - 16, my), (hx - 6, my + 6), (hx + 4, my - 2), (hx + 14, my + 5), (hx + 18, my + 1)],
             WHITE, BLACK, 3)
        d.line([pt(hx - 10, my + 2), pt(hx + 10, my + 4)], fill=MOUTH, width=sc(4))
    elif expr == "grin":
        ellipse(d, hx, my + 1, 15, 11, MOUTH, BLACK, 3)
        ellipse(d, hx, my + 6, 9, 5, (255, 120, 130, 255))
        d.line([pt(hx - 12, my - 4), pt(hx + 12, my - 4)], fill=WHITE, width=sc(3))
    elif expr == "shout":
        ellipse(d, hx, my + 2, 13, 15, MOUTH, BLACK, 3)
        ellipse(d, hx, my + 8, 7, 6, (255, 140, 145, 255))
    else:
        d.arc([pt(hx - 13, my - 6), pt(hx + 13, my + 10)], start=20, end=160,
              fill=MOUTH, width=sc(5))

    # mechones laterales delanteros
    poly(d, [(hx - 58, hy - 26), (hx - 42, hy - 10), (hx - 50, hy + 132), (hx - 64, hy + 180),
             (hx - 74, hy + 120)], HAIR, HAIR_DARK, 4)
    poly(d, [(hx + 58, hy - 26), (hx + 42, hy - 10), (hx + 50, hy + 132), (hx + 64, hy + 180),
             (hx + 74, hy + 120)], HAIR, HAIR_DARK, 4)

    # auriculares
    for sx in (-1, 1):
        ex = hx + sx * 66
        ellipse(d, ex, hy + 4, 18, 18, JACKET, BLACK, 4)
        ellipse(d, ex, hy + 4, 11, 11, JACKET_LIGHT, BLACK, 2)
        d.arc([pt(ex - 14, hy - 10), pt(ex + 14, hy + 18)], start=200, end=340,
              fill=NEON, width=sc(4))
    d.arc([pt(hx - 96, hy - 86), pt(hx + 96, hy + 40)], start=215, end=325,
          fill=JACKET, width=sc(10))
    d.arc([pt(hx - 96, hy - 86), pt(hx + 96, hy + 40)], start=220, end=320,
          fill=NEON, width=sc(3))


def draw_holo(d: ImageDraw.ImageDraw, r: dict):
    if not r["holo"]:
        return
    hx = CX + r["head_dx"] + 58
    hy = 300 + r["bob"] + r["lean"] * 0.5
    tiles = [(hx + 46, hy - 34, 22, 20), (hx + 74, hy - 4, 18, 17),
             (hx + 44, hy + 18, 15, 14), (hx + 92, hy + 26, 12, 12)]
    for i, (x, y, w, h) in enumerate(tiles):
        col = NEON if i % 2 == 0 else (255, 168, 96, 230)
        rounded(d, x, y, x + w, y + h, 3, col, BLACK, 2)
        # tecla: barra oscura
        d.line([pt(x + 5, y + h * 0.55), pt(x + w - 5, y + h * 0.55)],
               fill=BLACK, width=sc(3))


def draw_futaba(pose: str) -> Image.Image:
    img = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = rig_for(pose)
    lean = r["lean"]
    bob = r["bob"]
    hx = CX + r["head_dx"]

    # pelo trasero
    draw_back_hair(d, r)

    # brazo y pierna del fondo
    draw_arm(d, (CX - 44, 276 + bob), r["arm_l"], True)
    draw_leg(d, (CX - 20, 372 + bob), r["leg_l"], True)

    # pierna delantera
    draw_leg(d, (CX + 20, 372 + bob), r["leg_r"])

    # torso
    draw_torso(d, r)

    # cabeza y cara (incluye pelo delantero y auriculares)
    draw_face(d, r)

    # brazo delantero por encima del pelo para que los gestos se lean bien
    draw_arm(d, (CX + 44, 276 + bob), r["arm_r"])
    draw_holo(d, r)

    return img


def make_portrait(img: Image.Image) -> Image.Image:
    # Recorta el busto en el canvas 1024 y lo devuelve a 512.
    box = (int(104 * SS), int(92 * SS), int(408 * SS), int(396 * SS))
    crop = img.crop(box)
    return crop.resize((512, 512), Image.LANCZOS)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    poses = [
        "idle", "walking_1", "walking_2", "jump", "crouch",
        "punch", "punch_up", "punch_down",
        "kick", "kick_up", "kick_down", "hit", "portrait",
    ]
    for pose in poses:
        img = draw_futaba(pose)
        if pose == "portrait":
            out = make_portrait(img)
        else:
            out = img.resize((512, 512), Image.LANCZOS)
        out.save(OUT / f"yoseryago_{pose}.png")
    print(f"Generados {len(poses)} sprites en {OUT}")


if __name__ == "__main__":
    main()
