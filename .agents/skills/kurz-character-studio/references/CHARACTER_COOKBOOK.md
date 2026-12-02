# Kurz Character Studio — Recipes & Code Patterns

## 1. Creating a Custom Humanoid Character
```python
from kurzlab import KurzChar, Timeline, hx, v2, capsule, ellipse, smooth_closed

hero = KurzChar(dict(
    skin="#F49D78", skin_sh="#D97E59",
    hair="#3F2E21", hair_sh="#271B12",
    shirt="#F8FAFC", shirt_sh="#CBD5E1", sleeve_col="#E2E8F0",
    pants="#1E293B", pants_sh="#0F172A", shoes="#6D28D9",
    headW=96, headH=110, head_n=2.8, cheek_bulge=0.05, jaw_taper=0.10,
    hair_style="parted_neat", eye_style="bean",  # or "sclera"
    sleeve="tee",  # or "none" for sleeveless tanks/vests
))
```

## 2. `chest_fn` Pattern (Always Behind Near Arm/Sleeve)
```python
def draw_chest_details(ctx, sk, p):
    sp = sk["spine"]
    turn = p["turn"] + p["body_turn"] * 0.5
    ox = turn * 22.0  # 0 in FRONT, shifts onto visible front chest in 3/4
    for frac in (0.72, 0.52, 0.32):
        pt = sp(ox, frac)
        ctx.arc(pt[0], pt[1], 4.5, 0, 2 * math.pi)
        ctx.set_source_rgb(*hx("#334155")); ctx.fill()

hero.draw(ctx, p, chest_fn=draw_chest_details)
```

## 3. Face-Locked Accessories & Beard Layering
```python
def draw_mustache(ctx, sk, p):
    c = sk["head_c"]
    fx = (p["turn"] + p["body_turn"] * 0.5) * 18.0
    ctx.save(); ctx.translate(c[0], c[1]); ctx.rotate(sk["head_ang"])
    ctx.set_source_rgb(*hx("#3F2E21"))
    ellipse(ctx, fx - 12, 18, 13, 5.5, -0.22); ctx.fill()
    ellipse(ctx, fx + 12, 18, 13, 5.5, 0.22); ctx.fill()
    ctx.restore()

# If drawing a long beard AND raising the near arm (e.g. holding a staff):
# 1. char.draw(ctx, p, chest_fn=...)
# 2. draw_beard(ctx, sk, p)
# 3. char.draw_arm_limb(ctx, sk, p, "L", back=False)
# 4. if char.s["sleeve"] == "tee": char.draw_tee_sleeve(ctx, sk, p, "L", is_near=True)
```

## 4. Prop-to-Hand Anchoring (`arm_pts`)
```python
sk = char.skeleton(p)
_, _, wr, ha, _ = char.arm_pts(sk, p, "R")  # "R" when turn < -0.14, "L" when turn > 0.14
# Anchor rope, pan, staff, or pen directly to `wr` (world = origin + wr * scale)
```

## 5. Volume-Preserving Squash & Stretch + Spring Filter
```python
def spring_filter_series(vals, freq_hz=4.5, zeta=0.60, dt=1.0 / 30.0):
    out, y, v, w = [0.0] * len(vals), float(vals[0]), 0.0, 2.0 * math.pi * freq_hz
    h = dt / 4.0
    for i, target in enumerate(vals):
        for _ in range(4):
            a = w * w * (float(target) - y) - 2.0 * zeta * w * v
            v += a * h; y += v * h
        out[i] = y
    return out

# Apply anchored at feet:
# ctx.scale(base_scale / sy_scale, base_scale * sy_scale)
```
