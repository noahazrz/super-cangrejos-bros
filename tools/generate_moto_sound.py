#!/usr/bin/env python3
"""Genera sounds/daria_moto.wav (acelerón de moto sintético)."""
import math, pathlib, random, struct, wave

RATE, DUR = 22050, 0.9
data, phase = bytearray(), 0.0
for i in range(int(RATE * DUR)):
    t = i / RATE
    phase += (55 + 130 * math.sin(math.pi * min(t / 0.8, 1))) / RATE
    saw = 2 * (phase % 1) - 1
    pop = 1.0 if (phase % 1) < 0.5 else 0.45
    env = min(1, t / 0.03, (DUR - t) / 0.2)
    v = math.tanh(2.5 * (saw * pop + random.uniform(-0.25, 0.25))) * env * 0.8
    data += struct.pack("<h", int(v * 32767))
out = pathlib.Path(__file__).resolve().parent.parent / "sounds" / "daria_moto.wav"
with wave.open(str(out), "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(RATE)
    w.writeframes(bytes(data))
