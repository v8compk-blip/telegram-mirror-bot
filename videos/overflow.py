"""'Can it hold?' ball-splitting physics video. Renders frames with cairo, pipes to ffmpeg.
Usage: python3 overflow.py OUT_DIR [--dry]"""
import sys, math, random, colorsys, subprocess, json, os
import pymunk, cairo

W, H, FPS = 1080, 1920, 30
SUB = 6                       # physics substeps per frame
CX, CY, R = 540, 930, 470     # container
BALL_R = 10.5
CAP = 1500
SPLIT_COOLDOWN = 0.40
MAX_T = 70.0
TITLE = "Can It Hold 1,500 Balls?"
SUB_T = "every hit splits a ball"

random.seed(7)
DRY = "--dry" in sys.argv
OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)

space = pymunk.Space()
space.gravity = (0, 1400)
space.iterations = 20
sb = space.static_body

BALL, PADDLE, WALL = 1, 2, 3
wall_segs = []
N_WALL = 120
for i in range(N_WALL):
    a0, a1 = 2 * math.pi * i / N_WALL, 2 * math.pi * (i + 1) / N_WALL
    p0 = (CX + (R + 8) * math.cos(a0), CY + (R + 8) * math.sin(a0))
    p1 = (CX + (R + 8) * math.cos(a1), CY + (R + 8) * math.sin(a1))
    s = pymunk.Segment(sb, p0, p1, 8)
    s.elasticity, s.friction, s.collision_type = 0.6, 0.3, WALL
    wall_segs.append(s)
space.add(*wall_segs)

# V-shaped ramps
PIV = (CX, CY + R - 70)
def ramp_end(deg):
    a = math.radians(deg)
    return (CX + R * math.cos(a), CY + R * math.sin(a))
RAMP_L = ((CX - 55, CY + R - 40), ramp_end(165))
RAMP_R = ((CX + 55, CY + R - 40), ramp_end(15))
for a, b in (RAMP_L, RAMP_R):
    s = pymunk.Segment(sb, a, b, 16)
    s.elasticity, s.friction, s.collision_type = 0.55, 0.4, WALL
    space.add(s)
hub = pymunk.Circle(sb, 52, PIV); hub.elasticity = 0.6; space.add(hub)

# rotating paddle (kinematic)
PL = 340
paddle = pymunk.Body(body_type=pymunk.Body.KINEMATIC)
paddle.position = PIV
pv = [(-14, 0), (14, 0), (40, -PL), (-40, -PL)]
pshape = pymunk.Poly(paddle, pv, radius=3)
pshape.elasticity, pshape.friction, pshape.collision_type = 0.9, 0.3, PADDLE
space.add(paddle, pshape)
SWING, PERIOD = math.radians(62), 3.2

balls = []          # dicts: body, shape, hue, born, cd
pending = []
events = []         # (t, pitch_idx) for audio
t = 0.0
hue_base = random.random()

def make_ball(pos, vel, hue):
    b = pymunk.Body(1, pymunk.moment_for_circle(1, 0, BALL_R))
    b.position, b.velocity = pos, vel
    s = pymunk.Circle(b, BALL_R)
    s.elasticity, s.friction, s.collision_type = 0.75, 0.2, BALL
    space.add(b, s)
    d = dict(body=b, shape=s, hue=hue, born=t, cd=t + SPLIT_COOLDOWN)
    s.ball = d
    balls.append(d)
    return d

def cur_hue():
    return (hue_base + t / 14.0) % 1.0

make_ball((CX - 120, CY - 200), (300, 0), cur_hue())

phase = "grow"   # grow -> full -> shatter
full_t = shatter_t = None
shards = []

def on_paddle_hit(arbiter, space_, data):
    if phase != "grow":
        return
    for s in arbiter.shapes:
        d = getattr(s, "ball", None)
        if d and t >= d["cd"] and len(balls) + len(pending) < CAP:
            n = len(balls)
            d["cd"] = t + SPLIT_COOLDOWN + 2.2 * max(0.0, 1 - n / 250) ** 2
            v = d["body"].velocity
            pending.append((d, v))
space.on_collision(BALL, PADDLE, pre_solve=on_paddle_hit)

def step_physics(dt):
    global t, phase, full_t, shatter_t
    tt = t
    target = SWING * math.sin(2 * math.pi * tt / PERIOD)
    tnext = SWING * math.sin(2 * math.pi * (tt + dt) / PERIOD)
    paddle.angular_velocity = (tnext - paddle.angle) / dt if phase != "shatter" else 0
    space.step(dt)
    t += dt
    while pending:
        d, v = pending.pop()
        p = d["body"].position
        ang = random.uniform(-0.9, 0.9)
        nv = v.rotated(ang) * 0.9 + (random.uniform(-120, 120), -random.uniform(80, 240))
        off = pymunk.Vec2d(BALL_R * 1.1, 0).rotated(random.uniform(0, 6.28))
        make_ball(p + off, nv, cur_hue())
        events.append((t, len(balls)))
    if phase == "grow" and len(balls) >= CAP:
        phase, full_t = "full", t
    if phase == "full" and t - full_t > 2.2:
        phase, shatter_t = "shatter", t
        # break the ring into flying shards
        for i in range(0, N_WALL, 5):
            segs = wall_segs[i:i + 5]
            space.remove(*segs)
            a = 2 * math.pi * (i + 2.5) / N_WALL
            if 0.2 < a < math.pi - 0.2:   # keep lower ring (below ramps) mostly intact visually? no: all fly
                pass
            b = pymunk.Body(2, 2000)
            b.position = (CX + (R + 8) * math.cos(a), CY + (R + 8) * math.sin(a))
            b.velocity = (math.cos(a) * random.uniform(400, 900), math.sin(a) * random.uniform(400, 900) - 300)
            b.angular_velocity = random.uniform(-8, 8)
            shards.append(dict(body=b, ang=a))
            space.add(b)   # body only (no shape): visual debris
        for d in balls:
            dx, dy = d["body"].position - (CX, CY)
            n = math.hypot(dx, dy) + 1
            d["body"].velocity += (dx / n * random.uniform(200, 700), dy / n * random.uniform(100, 500) - 250)
        events.append((t, -1))

# ------------------------------------------------------------------ rendering
def rgb(h, s=0.75, v=1.0):
    return colorsys.hsv_to_rgb(h, s, v)

surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
ctx = cairo.Context(surf)

def text_center(txt, y, size, color=(1, 1, 1), outline=0, face="Inter Display", weight=cairo.FONT_WEIGHT_BOLD, alpha=1):
    ctx.select_font_face(face, cairo.FONT_SLANT_NORMAL, weight)
    ctx.set_font_size(size)
    xb, yb, w, h, xa, ya = ctx.text_extents(txt)
    x = W / 2 - (w / 2 + xb)
    ctx.move_to(x, y)
    ctx.text_path(txt)
    if outline:
        ctx.set_source_rgba(0, 0, 0, alpha); ctx.set_line_width(outline); ctx.stroke_preserve()
    ctx.set_source_rgba(*color, alpha); ctx.fill()

def serrated(p0, p1, teeth, depth, side):
    """polygon of a thick serrated ramp from p0 to p1; teeth on 'side' normal."""
    (x0, y0), (x1, y1) = p0, p1
    L = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / L, (y1 - y0) / L
    nx, ny = -uy * side, ux * side
    pts = []
    for i in range(teeth + 1):
        f = i / teeth
        bx, by = x0 + ux * L * f, y0 + uy * L * f
        pts.append((bx + nx * 16, by + ny * 16))
        if i < teeth:
            f2 = (i + 0.5) / teeth
            pts.append((x0 + ux * L * f2 + nx * (16 + depth), y0 + uy * L * f2 + ny * (16 + depth)))
    return pts

bg = cairo.RadialGradient(CX, CY, 50, CX, CY, 1300)
bg.add_color_stop_rgb(0, 0.10, 0.07, 0.17)
bg.add_color_stop_rgb(1, 0.02, 0.02, 0.05)

def metal(x0, y0, x1, y1):
    g = cairo.LinearGradient(x0, y0, x1, y1)
    g.add_color_stop_rgb(0, 0.55, 0.58, 0.68)
    g.add_color_stop_rgb(0.5, 0.86, 0.88, 0.95)
    g.add_color_stop_rgb(1, 0.50, 0.53, 0.63)
    return g

def draw(frame_t):
    ctx.set_source(bg); ctx.paint()
    ring_col = rgb(cur_hue() + 0.5, 0.55, 1.0)
    # glow inside container
    if phase != "shatter":
        g = cairo.RadialGradient(CX, CY, 0, CX, CY, R)
        g.add_color_stop_rgba(0, *ring_col, 0.06); g.add_color_stop_rgba(1, *ring_col, 0.0)
        ctx.set_source(g); ctx.arc(CX, CY, R, 0, 2 * math.pi); ctx.fill()
    # floor fill below ramps
    # ramps (clipped to the container)
    ctx.save(); ctx.arc(CX, CY, R + 2, 0, 6.3); ctx.clip()
    for (a, b), side in ((RAMP_L, -1), (RAMP_R, 1)):
        pts = serrated(a, b, 14, 18, side)
        ctx.move_to(*pts[0])
        for p in pts[1:]: ctx.line_to(*p)
        # back side (bottom edge toward circle bottom)
        ctx.line_to(b[0], CY + R + 6 if phase != "shatter" else b[1] + 30)
        ctx.line_to(a[0], CY + R + 6)
        ctx.close_path()
        ctx.set_source(metal(a[0], a[1], b[0], b[1])); ctx.fill_preserve()
        ctx.set_source_rgb(0.25, 0.26, 0.33); ctx.set_line_width(3); ctx.stroke()
        # rivets
        for i in range(1, 9):
            f = i / 9
            x, y = a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + 26
            ctx.arc(x, y, 5, 0, 6.3); ctx.set_source_rgb(0.97, 0.97, 1); ctx.fill()
    ctx.restore()
    # balls
    for d in balls:
        x, y = d["body"].position
        if not (-30 < x < W + 30 and -30 < y < H + 30): continue
        c = rgb(d["hue"], 0.72, 1.0)
        age = frame_t - d["born"]
        r = BALL_R * (1 + 0.5 * max(0, 1 - age / 0.15))
        ctx.arc(x, y, r, 0, 6.2832); ctx.set_source_rgb(*[v * 0.75 for v in c]); ctx.fill()
        ctx.arc(x - 1, y - 1, r * 0.78, 0, 6.2832); ctx.set_source_rgb(*c); ctx.fill()
        ctx.arc(x - r * 0.35, y - r * 0.38, r * 0.28, 0, 6.2832); ctx.set_source_rgba(1, 1, 1, 0.8); ctx.fill()
    # paddle
    ctx.save(); ctx.translate(*paddle.position); ctx.rotate(paddle.angle)
    ctx.move_to(-14, 0)
    for i in range(12):
        f0, f1 = i / 12, (i + 0.5) / 12
        ctx.line_to(-14 - 26 * f0, -PL * f0); ctx.line_to(-14 - 26 * f1 - 12, -PL * f1)
    ctx.line_to(-40, -PL); ctx.line_to(40, -PL)
    for i in range(12, 0, -1):
        f0, f1 = i / 12, (i - 0.5) / 12
        ctx.line_to(14 + 26 * f0, -PL * f0); ctx.line_to(14 + 26 * f1 + 12, -PL * f1)
    ctx.line_to(14, 0); ctx.close_path()
    ctx.set_source(metal(-40, 0, 40, 0)); ctx.fill_preserve()
    ctx.set_source_rgb(0.25, 0.26, 0.33); ctx.set_line_width(3); ctx.stroke()
    for k in range(1, 6):
        ctx.move_to(-12, -PL * k / 6); ctx.line_to(12, -PL * k / 6)
    ctx.set_source_rgba(0.3, 0.3, 0.4, 0.6); ctx.set_line_width(4); ctx.stroke()
    ctx.restore()
    # hub
    ctx.arc(*PIV, 52, 0, 6.3); ctx.set_source(metal(PIV[0] - 52, 0, PIV[0] + 52, 0)); ctx.fill_preserve()
    ctx.set_source_rgb(0.25, 0.26, 0.33); ctx.set_line_width(4); ctx.stroke()
    ctx.save(); ctx.translate(*PIV); ctx.rotate(frame_t * 3)
    for k in range(5):
        ctx.rotate(2 * math.pi / 5); ctx.move_to(8, 0); ctx.curve_to(20, 10, 30, 10, 36, 4)
    ctx.set_source_rgb(0.3, 0.3, 0.38); ctx.set_line_width(3); ctx.stroke(); ctx.restore()
    # ring
    ctx.set_line_width(14)
    if phase != "shatter":
        pulse = 0
        if phase == "full":
            pulse = 0.5 + 0.5 * math.sin((frame_t - full_t) * 18)
            ring = (1, 0.25 + 0.3 * (1 - pulse), 0.3)
        else:
            ring = ring_col
        ctx.set_source_rgba(*ring, 0.25); ctx.set_line_width(30); ctx.arc(CX, CY, R + 8, 0, 6.3); ctx.stroke()
        ctx.set_source_rgb(*ring); ctx.set_line_width(12); ctx.arc(CX, CY, R + 8, 0, 6.3); ctx.stroke()
    else:
        for s in shards:
            ctx.save(); ctx.translate(*s["body"].position); ctx.rotate(s["body"].angle + s["ang"] + math.pi / 2)
            ctx.set_source_rgb(1, 0.4, 0.35); ctx.set_line_width(12)
            ctx.move_to(-60, 0); ctx.line_to(60, 0); ctx.stroke(); ctx.restore()
    # texts
    text_center(TITLE, 235, 74, outline=0)
    text_center(SUB_T, 300, 36, color=(0.75, 0.75, 0.85), weight=cairo.FONT_WEIGHT_NORMAL)
    n = len(balls) if phase == "grow" else CAP
    pop = 0
    if events:
        pop = max(0, 1 - (frame_t - events[-1][0]) / 0.12)
    size = 92 * (1 + 0.08 * pop)
    text_center(f"{n:,} BALLS", CY + R + 190, size, outline=14)
    if phase == "full":
        a = min(1, (frame_t - full_t) / 0.3)
        text_center("IT'S FULL...", 450, 70, color=(1, 0.35, 0.35), outline=10, alpha=a)
    if phase == "shatter":
        a = min(1, (frame_t - shatter_t) / 0.2)
        sc = 1 + 0.4 * max(0, 1 - (frame_t - shatter_t) / 0.3)
        text_center("OVERFLOW!", 410, 120 * sc, color=(1, 0.85, 0.2), outline=16, alpha=a)

# ------------------------------------------------------------------ main loop
ff = None
if not DRY:
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgra", "-s", f"{W}x{H}",
                           "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "18",
                           "-pix_fmt", "yuv420p", f"{OUT}/video_noaudio.mp4"], stdin=subprocess.PIPE)
frame = 0
log = []
while True:
    for _ in range(SUB):
        step_physics(1.0 / (FPS * SUB))
    # drop off-screen balls after shatter
    if phase == "shatter":
        for d in [d for d in balls if d["body"].position.y > H + 60]:
            space.remove(d["body"], d["shape"]); balls.remove(d)
    if frame % FPS == 0:
        log.append((round(t, 1), len(balls), phase)); print(log[-1], flush=True)
    if not DRY:
        draw(t)
        surf.flush()
        ff.stdin.write(surf.get_data())
    frame += 1
    if (phase == "shatter" and t - shatter_t > 4.5) or t > MAX_T:
        break
if ff:
    ff.stdin.close(); ff.wait()
json.dump(dict(events=events, duration=t, shatter=shatter_t, full=full_t), open(f"{OUT}/events.json", "w"))
print("done", t, len(events))
