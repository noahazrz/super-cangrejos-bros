#!/usr/bin/env python3
"""Genera los sprites PNG de YOSERYAGO (cangrejo luchador).

Los sprites se dibujan a 1024x1024 y se reducen a 512x512 con antialiasing.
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
GROUND = 470
CX = 238

DARK = (93, 20, 9, 255)
SHELL = (255, 90, 54, 255)
SHELL_DARK = (217, 59, 32, 255)
SHELL_LIGHT = (255, 138, 92, 255)
BELLY = (255, 209, 102, 255)
WHITE = (255, 248, 236, 255)
BLACK = (26, 16, 32, 255)
CHEEK = (255, 150, 140, 255)


def sc(v: float) -> int:
    return int(round(v * SS))


def pt(x: float, y: float) -> tuple[int, int]:
    return sc(x), sc(y)


def limb(d: ImageDraw.ImageDraw, a, b, width, color=SHELL_DARK, outline=DARK):
    d.line([pt(*a), pt(*b)], fill=outline, width=sc(width + 6), joint="curve")
    d.line([pt(*a), pt(*b)], fill=color, width=sc(width), joint="curve")


def polyline(d: ImageDraw.ImageDraw, pts, width, color=SHELL_DARK, outline=DARK):
    p = [pt(*q) for q in pts]
    d.line(p, fill=outline, width=sc(width + 6), joint="curve")
    d.line(p, fill=color, width=sc(width), joint="curve")


def ellipse(d: ImageDraw.ImageDraw, cx, cy, rx, ry, fill, outline=DARK, width=0):
    box = [pt(cx - rx, cy - ry), pt(cx + rx, cy + ry)]
    d.ellipse(box, fill=fill, outline=outline if width else None, width=sc(width))


def claw(d: ImageDraw.ImageDraw, shoulder, wrist, direction: float, openness: float, scale: float = 1.0):
    """Dibuja un brazo con pinza. direction/opennes en radianes."""
    limb(d, shoulder, wrist, 20 * scale)
    ellipse(d, wrist[0], wrist[1], 22 * scale, 22 * scale, SHELL, DARK, 6)
    spread = 0.18 + openness * 0.42
    for sign, length in ((-1, 58), (1, 50)):
        ang = direction + sign * spread
        base = (wrist[0] + math.cos(ang) * 8 * scale, wrist[1] + math.sin(ang) * 8 * scale)
        tip = (wrist[0] + math.cos(ang) * length * scale, wrist[1] + math.sin(ang) * length * scale)
        perp = (math.cos(ang + math.pi / 2), math.sin(ang + math.pi / 2))
        w = 15 * scale
        p1 = (base[0] + perp[0] * w, base[1] + perp[1] * w)
        p2 = (base[0] - perp[0] * w, base[1] - perp[1] * w)
        p3 = (tip[0] - perp[0] * 2 * scale, tip[1] - perp[1] * 2 * scale)
        d.polygon([pt(*p1), pt(*p2), pt(*p3)], fill=SHELL, outline=DARK, width=sc(5))
    # highlight
    d.line([pt(wrist[0] - 6 * scale, wrist[1] - 12 * scale), pt(wrist[0] + 8 * scale, wrist[1] - 6 * scale)],
           fill=(255, 170, 130, 210), width=sc(3))


def leg(d: ImageDraw.ImageDraw, start, knee, foot, width=15):
    polyline(d, [start, knee, foot], width)
    d.ellipse([pt(foot[0] - 8, foot[1] - 7), pt(foot[0] + 8, foot[1] + 7)], fill=SHELL_DARK, outline=DARK, width=sc(4))


def eye(d: ImageDraw.ImageDraw, cx, cy, r, mood="normal", tilt=0.0):
    # tallo
    d.line([pt(cx, cy + r * 1.7), pt(cx, cy + 3)], fill=DARK, width=sc(8))
    ellipse(d, cx, cy, r, r, WHITE, DARK, 5)
    if mood == "hurt":
        d.line([pt(cx - r * 0.55, cy - r * 0.55), pt(cx + r * 0.55, cy + r * 0.55)], fill=DARK, width=sc(6))
        d.line([pt(cx + r * 0.55, cy - r * 0.55), pt(cx - r * 0.55, cy + r * 0.55)], fill=DARK, width=sc(6))
    else:
        px = cx + math.sin(tilt) * r * 0.35
        py = cy + math.cos(tilt) * r * 0.18
        ellipse(d, px, py, r * 0.44, r * 0.5, BLACK)
        d.ellipse([pt(px - r * 0.24, py - r * 0.34), pt(px + r * 0.02, py - r * 0.08)], fill=WHITE)


def draw_crab(pose: str) -> Image.Image:
    img = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    body_dy = 0
    body_dx = 0
    body_squash = 1.0
    lean = 0.0
    claw_r = {"shoulder": (CX + 98, 296), "wrist": (CX + 150, 252), "dir": 0.35, "open": 0.35, "scale": 1.0}
    claw_l = {"shoulder": (CX - 98, 296), "wrist": (CX - 150, 252), "dir": math.pi - 0.35, "open": 0.35, "scale": 1.0}
    leg_r = [[(CX + 98, 320), (CX + 160, 388), (CX + 172, GROUND)],
             [(CX + 104, 350), (CX + 176, 402), (CX + 190, GROUND)],
             [(CX + 96, 380), (CX + 156, 428), (CX + 164, GROUND)]]
    leg_l = [[(CX - 98, 320), (CX - 160, 388), (CX - 172, GROUND)],
             [(CX - 104, 350), (CX - 176, 402), (CX - 190, GROUND)],
             [(CX - 96, 380), (CX - 156, 428), (CX - 164, GROUND)]]
    mood = "normal"
    eye_tilt = 0.15

    if pose == "walking_1":
        leg_r[0][2] = (CX + 196, GROUND - 18)
        leg_l[0][2] = (CX - 150, GROUND)
        leg_r[1][2] = (CX + 186, GROUND)
        leg_l[1][2] = (CX - 198, GROUND - 16)
        body_dy = -4
        claw_r["wrist"] = (CX + 154, 246)
        claw_l["wrist"] = (CX - 154, 250)
    elif pose == "walking_2":
        leg_r[0][2] = (CX + 150, GROUND)
        leg_l[0][2] = (CX - 196, GROUND - 16)
        leg_r[1][2] = (CX + 200, GROUND - 18)
        leg_l[1][2] = (CX - 150, GROUND)
        body_dy = -2
        claw_r["wrist"] = (CX + 148, 254)
        claw_l["wrist"] = (CX - 152, 244)
    elif pose == "jump":
        body_dy = -28
        leg_r = [[(CX + 92, 330), (CX + 150, 388), (CX + 138, 412)],
                 [(CX + 100, 356), (CX + 164, 398), (CX + 150, 420)],
                 [(CX + 88, 382), (CX + 142, 418), (CX + 128, 436)]]
        leg_l = [[(CX - 92, 330), (CX - 150, 388), (CX - 138, 412)],
                 [(CX - 100, 356), (CX - 164, 398), (CX - 150, 420)],
                 [(CX - 88, 382), (CX - 142, 418), (CX - 128, 436)]]
        claw_r["wrist"] = (CX + 140, 210)
        claw_l["wrist"] = (CX - 140, 210)
        claw_r["open"] = 0.5
        claw_l["open"] = 0.5
    elif pose == "crouch":
        body_dy = 38
        body_squash = 0.78
        leg_r = [[(CX + 88, 360), (CX + 158, 424), (CX + 176, GROUND)],
                 [(CX + 96, 386), (CX + 172, 430), (CX + 190, GROUND)],
                 [(CX + 84, 402), (CX + 146, 438), (CX + 154, GROUND)]]
        leg_l = [[(CX - 88, 360), (CX - 158, 424), (CX - 176, GROUND)],
                 [(CX - 96, 386), (CX - 172, 430), (CX - 190, GROUND)],
                 [(CX - 84, 402), (CX - 146, 438), (CX - 154, GROUND)]]
        claw_r["wrist"] = (CX + 142, 314)
        claw_l["wrist"] = (CX - 142, 314)
    elif pose == "punch":
        body_dx = 14
        lean = 0.08
        claw_r = {"shoulder": (CX + 98, 292), "wrist": (CX + 194, 292), "dir": 0.0, "open": 0.05, "scale": 1.12}
        claw_l["wrist"] = (CX - 146, 238)
        leg_r[0][2] = (CX + 190, GROUND - 6)
        leg_l[0][2] = (CX - 180, GROUND)
        eye_tilt = 0.35
    elif pose == "punch_up":
        body_dx = 6
        claw_r = {"shoulder": (CX + 96, 276), "wrist": (CX + 182, 174), "dir": -1.15, "open": 0.1, "scale": 1.08}
        claw_l["wrist"] = (CX - 150, 260)
        body_dy = -8
        eye_tilt = 0.1
    elif pose == "punch_down":
        body_dx = 6
        body_dy = 12
        claw_r = {"shoulder": (CX + 96, 318), "wrist": (CX + 196, 414), "dir": 1.0, "open": 0.1, "scale": 1.08}
        claw_l["wrist"] = (CX - 150, 300)
        leg_r[0][2] = (CX + 184, GROUND)
        leg_l[0][2] = (CX - 184, GROUND)
        eye_tilt = 0.5
    elif pose == "kick":
        body_dx = -6
        lean = -0.06
        leg_r[0] = [(CX + 90, 330), (CX + 214, 330), (CX + 250, 350)]
        leg_r[1][2] = (CX + 178, GROUND)
        leg_l[0][2] = (CX - 178, GROUND)
        leg_l[1][2] = (CX - 184, GROUND - 4)
        claw_r["wrist"] = (CX + 142, 230)
        claw_l["wrist"] = (CX - 156, 270)
        eye_tilt = 0.45
    elif pose == "kick_up":
        body_dy = -10
        leg_r[0] = [(CX + 88, 330), (CX + 160, 250), (CX + 188, 188)]
        leg_r[1][2] = (CX + 176, GROUND)
        leg_l[0][2] = (CX - 176, GROUND)
        claw_r["wrist"] = (CX + 138, 246)
        claw_l["wrist"] = (CX - 148, 246)
        eye_tilt = 0.05
    elif pose == "kick_down":
        body_dy = 20
        leg_r[0] = [(CX + 90, 360), (CX + 186, 412), (CX + 246, 408)]
        leg_r[1][2] = (CX + 184, GROUND)
        leg_l[0][2] = (CX - 184, GROUND)
        claw_r["wrist"] = (CX + 140, 320)
        claw_l["wrist"] = (CX - 144, 300)
        eye_tilt = 0.55
    elif pose == "hit":
        body_dx = -22
        body_dy = 6
        lean = -0.16
        mood = "hurt"
        claw_r["wrist"] = (CX + 122, 222)
        claw_l["wrist"] = (CX - 128, 232)
        leg_r[0][2] = (CX + 190, GROUND - 10)
        leg_l[0][2] = (CX - 160, GROUND)
        eye_tilt = -0.4
    elif pose == "portrait":
        body_dy = -10
        claw_r["wrist"] = (CX + 162, 226)
        claw_l["wrist"] = (CX - 162, 226)
        claw_r["open"] = 0.55
        claw_l["open"] = 0.55
        eye_tilt = 0.15

    body_cx = CX + body_dx
    body_cy = 306 + body_dy

    # patas traseras primero
    for chain in leg_l:
        leg(d, chain[0], chain[1], chain[2])
    for chain in leg_r:
        leg(d, chain[0], chain[1], chain[2])

    # pinzas
    claw(d, claw_l["shoulder"], claw_l["wrist"], claw_l["dir"], claw_l["open"], claw_l["scale"])
    claw(d, claw_r["shoulder"], claw_r["wrist"], claw_r["dir"], claw_r["open"], claw_r["scale"])

    # cuerpo
    rx = 116
    ry = 88 * body_squash
    ellipse(d, body_cx, body_cy, rx, ry, SHELL, DARK, 9)
    ellipse(d, body_cx - 8, body_cy - 28, 76, 40 * body_squash, SHELL_LIGHT, width=0)
    ellipse(d, body_cx, body_cy + 38 * body_squash, 66, 36 * body_squash, BELLY, width=0)
    # brillo del caparazón
    d.arc([pt(body_cx - 88, body_cy - 70), pt(body_cx + 88, body_cy + 10)],
          start=205, end=330, fill=(255, 190, 160, 230), width=sc(6))

    # ojos
    eye_x = 34
    eye_y = body_cy - 82 * body_squash + 6
    eye(d, body_cx - eye_x + body_dx * 0.3, eye_y, 22, mood, eye_tilt)
    eye(d, body_cx + eye_x + body_dx * 0.3, eye_y, 22, mood, eye_tilt)

    # mejillas + boca
    ellipse(d, body_cx - 46, body_cy + 16, 10, 7, CHEEK, width=0)
    ellipse(d, body_cx + 46, body_cy + 16, 10, 7, CHEEK, width=0)
    if mood == "hurt":
        d.arc([pt(body_cx - 26, body_cy + 20), pt(body_cx + 26, body_cy + 54)], 200, 340, fill=DARK, width=sc(6))
    else:
        d.arc([pt(body_cx - 27, body_cy + 12), pt(body_cx + 27, body_cy + 48)], 15, 165, fill=DARK, width=sc(6))

    return img.resize((512, 512), Image.LANCZOS)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    poses = [
        "idle", "walking_1", "walking_2", "jump", "crouch",
        "punch", "punch_up", "punch_down",
        "kick", "kick_up", "kick_down", "hit", "portrait",
    ]
    for pose in poses:
        draw_crab(pose).save(OUT / f"yoseryago_{pose}.png")
    print(f"Generados {len(poses)} sprites en {OUT}")


if __name__ == "__main__":
    main()
