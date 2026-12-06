"""V2: 'Will It Break?' saw-splitting ball simulation.
python3 overflow_v2.py OUT_DIR [--dry] [--seconds N]"""
import sys, math, random, json, os, subprocess
import pymunk, cairo

W, H, FPS, SUB = 1080, 1920, 30, 8
CX, CY, R = 540, 880, 440
BALL_R, DRAW_R = 10.0, 12.8
PERIOD, SWING = 3.1, math.radians(36)
T_SHAKE, T_SHATTER, T_END = 58.3, 60.0, 65.5
BURST_EXTRA = 200
TARGET = [(0, 1), (5, 2), (9, 3), (13, 4), (17, 6), (21, 9), (25, 13), (28, 19), (31, 28), (34, 42), (37, 63),
          (40, 100), (43, 165), (46, 260), (49, 390), (52, 560), (55, 760), (58, 1000), (59.5, 1100)]
PALETTE = [(0.93, 0.25, 0.60), (1.0, 0.42, 0.35), (1.0, 0.70, 0.22), (1.0, 0.88, 0.36), (1.0, 0.48, 0.71), (0.66, 0.42, 1.0)]
FONT = "Lilita One"
HOOK = "WILL IT BREAK?"

random.seed(11)
OUT = sys.argv[1]; DRY = "--dry" in sys.argv
if "--seconds" in sys.argv: T_END = float(sys.argv[sys.argv.index("--seconds") + 1])
os.makedirs(OUT, exist_ok=True)

def target(t):
    for (t0, n0), (t1, n1) in zip(TARGET, TARGET[1:]):
        if t <= t1:
            f = (t - t0) / (t1 - t0)
            return n0 * (n1 / n0) ** f
    return TARGET[-1][1]

# ---------------------------------------------------------------- geometry
def on_circle(deg, r=R):
    a = math.radians(deg); return (CX + r * math.cos(a), CY + r * math.sin(a))
PIV = (CX, CY + 0.86 * R)
HUB_R = 0.17 * R
A_L, A_R = on_circle(176), on_circle(4)            # V edge outer ends
V_L0 = (CX - 0.16 * R, PIV[1] - 0.06 * R)          # V edge inner ends (beside hub)
V_R0 = (CX + 0.16 * R, PIV[1] - 0.06 * R)
SAW_L, SAW_B, SAW_T = 0.88 * R, 0.06 * R, 0.19 * R  # length, base half-width, top half-width

# ---------------------------------------------------------------- physics
space = pymunk.Space(); space.gravity = (0, 1500); space.iterations = 25
sb = space.static_body
BALL, SAW, WALL = 1, 2, 3
ring = []
N_RING = 144
for i in range(N_RING):
    p0, p1 = on_circle(360 * i / N_RING, R + 7), on_circle(360 * (i + 1) / N_RING, R + 7)
    s = pymunk.Segment(sb, p0, p1, 7); s.elasticity, s.friction, s.collision_type = 0.7, 0.2, WALL
    ring.append(s)
space.add(*ring)
for a, b in ((V_L0, A_L), (V_R0, A_R)):
    s = pymunk.Segment(sb, a, b, 6); s.elasticity, s.friction, s.collision_type = 0.6, 0.3, WALL; space.add(s)
hub = pymunk.Circle(sb, HUB_R, PIV); hub.elasticity = 0.6; space.add(hub)

saw = pymunk.Body(body_type=pymunk.Body.KINEMATIC); saw.position = PIV
saw_shape = pymunk.Poly(saw, [(-SAW_B, 0), (SAW_B, 0), (SAW_T, -SAW_L), (-SAW_T, -SAW_L)], radius=4)
saw_shape.elasticity, saw_shape.friction, saw_shape.collision_type = 0.95, 0.2, SAW
space.add(saw, saw_shape)

def saw_angle(t):
    return SWING * math.sin(2 * math.pi * t / PERIOD)

t = 0.0
balls, pending, particles, shards, events = [], [], [], [], []
total = 0
phase = "grow"

def color_for(n):
    g = int(math.log2(max(1, n)))
    return (g % len(PALETTE)) * 3 + random.randrange(3)

def make_ball(pos, vel, col=None):
    global total
    b = pymunk.Body(1, pymunk.moment_for_circle(1, 0, BALL_R)); b.position, b.velocity = pos, vel
    s = pymunk.Circle(b, BALL_R); s.elasticity, s.friction, s.collision_type = 0.72, 0.15, BALL
    space.add(b, s)
    total += 1
    d = dict(b=b, s=s, col=color_for(total) if col is None else col, born=t, cd=t + 0.3)
    s.ball = d; balls.append(d); return d

def splash(p, col, n=7, speed=380):
    if len(particles) > 900: return
    for _ in range(n):
        a = random.uniform(0, 2 * math.pi); v = random.uniform(0.3, 1) * speed
        particles.append([p[0], p[1], math.cos(a) * v, math.sin(a) * v - 120, t, random.uniform(0.25, 0.5), col, random.uniform(2.2, 4.5)])

def on_hit(arb, sp, data):
    if phase == "shatter": return
    d = getattr(arb.shapes[0], "ball", None) or getattr(arb.shapes[1], "ball", None)
    if not d or t < d["cd"]: return
    if len(balls) + len(pending) >= target(t): return
    d["cd"] = t + 0.3
    cps = arb.contact_point_set
    cp = cps.points[0].point_a if cps.points else d["b"].position
    pending.append((d, pymunk.Vec2d(*cp), cps.normal))
space.on_collision(BALL, SAW, pre_solve=on_hit)

make_ball((CX - 150, CY - 260), (260, 0))
events.append(("ding", 0.05))

def step(dt):
    global t, phase
    a_next = saw_angle(t + dt)
    saw.angular_velocity = (a_next - saw.angle) / dt
    space.step(dt); t += dt
    while pending:
        d, cp, n = pending.pop()
        p = d["b"].position
        nrm = pymunk.Vec2d(*n) if n.length > 0 else (p - cp).normalized()
        side = nrm.perpendicular()
        v = d["b"].velocity
        d["b"].velocity = v + side * 180 - nrm * 120
        nb = make_ball(p + side * (BALL_R * 1.05), v - side * 180 - nrm * 120)
        d["b"].position = p - side * (BALL_R * 0.4)
        splash(cp, nb["col"]); events.append(("cut", t))
    # safety: keep balls inside before the break
    if phase != "shatter":
        for d in balls:
            q = d["b"].position - (CX, CY)
            if q.length > R + 4:
                d["b"].position = (CX, CY) + q.normalized() * (R - BALL_R - 2); d["b"].velocity *= 0.3
    if phase == "grow" and t >= T_SHAKE: phase = "shake"
    if phase == "shake" and t >= T_SHATTER: shatter()

def shatter():
    global phase
    phase = "shatter"; events.append(("shatter", t))
    space.remove(*ring)
    for i in range(N_RING // 2):
        a = 2 * math.pi * (i + 0.5) / (N_RING / 2)
        sp = random.uniform(500, 1300)
        shards.append(dict(x=CX + (R + 7) * math.cos(a), y=CY + (R + 7) * math.sin(a), vx=math.cos(a) * sp, vy=math.sin(a) * sp - 300,
                           ang=a + math.pi / 2, va=random.uniform(-14, 14), L=random.uniform(18, 42)))
    for d in balls:
        q = d["b"].position - (CX, CY)
        n = q.normalized() if q.length > 1 else pymunk.Vec2d(0, -1)
        d["b"].velocity += n * random.uniform(700, 1700) + (0, -random.uniform(200, 700))

def burst_spawn():
    # the counter jumps during the burst: extra splits in the first 0.5s
    if phase == "shatter" and total < TARGET[-1][1] + BURST_EXTRA and balls:
        for _ in range(random.randint(10, 16)):
            src = random.choice(balls); p = src["b"].position
            nb = make_ball(p + (random.uniform(-4, 4), random.uniform(-4, 4)), src["b"].velocity.rotated(random.uniform(-0.6, 0.6)), src["col"])
            if random.random() < 0.4: splash(p, nb["col"], 4, 300)
            events.append(("cut", t))

# ---------------------------------------------------------------- art (pre-rendered)
def surf(w, h): s = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h); return s, cairo.Context(s)

def font(c, size):
    c.select_font_face(FONT, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL); c.set_font_size(size)

BG, c = surf(W, H)
g = cairo.RadialGradient(CX, CY, 40, CX, CY, 1250)
g.add_color_stop_rgb(0, 0.15, 0.19, 0.27); g.add_color_stop_rgb(0.55, 0.08, 0.10, 0.15); g.add_color_stop_rgb(1, 0.03, 0.04, 0.06)
c.set_source(g); c.paint()

def brushed(c, x0, y0, x1, y1, angle_deg=-28, density=900, seed=3):
    """fill current clip with brushed steel"""
    rnd = random.Random(seed)
    lg = cairo.LinearGradient(x0, y0, x1, y1)
    lg.add_color_stop_rgb(0, 0.62, 0.65, 0.72); lg.add_color_stop_rgb(0.35, 0.90, 0.91, 0.95)
    lg.add_color_stop_rgb(0.55, 0.76, 0.78, 0.85); lg.add_color_stop_rgb(0.8, 0.95, 0.96, 0.98); lg.add_color_stop_rgb(1, 0.66, 0.69, 0.76)
    c.set_source(lg); c.paint()
    a = math.radians(angle_deg); dx, dy = math.cos(a), math.sin(a)
    for _ in range(density):
        x, y = rnd.uniform(x0 - 200, x1 + 200), rnd.uniform(y0 - 200, y1 + 200)
        L = rnd.uniform(40, 260)
        c.move_to(x, y); c.line_to(x + dx * L, y + dy * L)
        if rnd.random() < 0.5: c.set_source_rgba(1, 1, 1, rnd.uniform(0.05, 0.22))
        else: c.set_source_rgba(0.35, 0.38, 0.46, rnd.uniform(0.04, 0.14))
        c.set_line_width(rnd.uniform(0.8, 2.2)); c.stroke()

def teeth_path(p0, p1, n, depth):
    """saw teeth along p0->p1 rising to the 'up' side (normal pointing to -y-ish). returns points."""
    (x0, y0), (x1, y1) = p0, p1
    L = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / L, (y1 - y0) / L
    nx, ny = uy, -ux
    if ny > 0: nx, ny = -nx, -ny
    pts = []
    for i in range(n):
        bx, by = x0 + ux * L * i / n, y0 + uy * L * i / n
        ex, ey = x0 + ux * L * (i + 1) / n, y0 + uy * L * (i + 1) / n
        pts.append((bx - nx * depth, by - ny * depth))
        pts.append((bx, by))                      # vertical riser to the tip
        pts.append((ex - nx * depth, ey - ny * depth))
    return pts, (nx, ny)

DEPTH = 0.05 * R
BOWL, c = surf(W, H)
bl, nl = teeth_path(A_L, V_L0, 13, DEPTH)
br, nr = teeth_path(V_R0, A_R, 13, DEPTH)
c.move_to(*bl[0])
for p in bl[1:]: c.line_to(*p)
c.arc(PIV[0], PIV[1], HUB_R + 6, math.radians(200), math.radians(340))
for p in br: c.line_to(*p)
c.arc(CX, CY, R + 1, math.radians(4), math.radians(176))
c.close_path()
path = c.copy_path()
c.save(); c.clip(); brushed(c, CX - R, CY, CX + R, CY + R, -24, 1400, 5); c.restore()
# inner shading toward the bottom
c.append_path(path); sh = cairo.LinearGradient(0, CY, 0, CY + R)
sh.add_color_stop_rgba(0, 0, 0, 0, 0); sh.add_color_stop_rgba(1, 0.05, 0.06, 0.1, 0.25); c.set_source(sh); c.fill()
c.append_path(path); c.set_source_rgb(0.20, 0.22, 0.29); c.set_line_width(3.5); c.stroke()
for (p0, p1), (nx, ny) in (((A_L, V_L0), nl), ((V_R0, A_R), nr)):
    for i in range(1, 12):
        f = (i + 0.5) / 13
        x = p0[0] + (p1[0] - p0[0]) * f - nx * 0.085 * R; y = p0[1] + (p1[1] - p0[1]) * f - ny * 0.085 * R
        c.arc(x, y, 6.5, 0, 6.3); c.set_source_rgb(0.97, 0.98, 1); c.fill_preserve(); c.set_source_rgb(0.3, 0.32, 0.4); c.set_line_width(2); c.stroke()

SW, SHh = int(2 * SAW_T + 80), int(SAW_L + 40)
SAWS, c = surf(SW, SHh)
ox, oy = SW / 2, SAW_L + 10   # pivot inside sprite
def sawpts():
    pts = []
    n, dep = 9, 0.045 * R
    for side in (-1, 1):
        seq = []
        for i in range(n + 1):
            f = i / n
            hw = SAW_B + (SAW_T - SAW_B) * f
            seq.append((side * hw, -SAW_L * f))
        tooth = []
        for i in range(n):
            (xa, ya), (xb, yb) = seq[i], seq[i + 1]
            tooth += [(xa, ya), (xb + side * dep, yb + 4), (xb, yb)]
        pts.append(tooth)
    left, right = pts
    return left + [(SAW_T, -SAW_L)] + list(reversed(right))
pts = sawpts()
c.translate(ox, oy)
c.move_to(*pts[0])
for p in pts[1:]: c.line_to(*p)
c.close_path(); spath = c.copy_path()
c.save(); c.clip(); brushed(c, -SAW_T, -SAW_L, SAW_T, 0, -62, 500, 9)
c.move_to(-SAW_T, -SAW_L * 0.14); c.line_to(SAW_T, -SAW_L * 0.10); c.set_source_rgba(0.25, 0.27, 0.35, 0.55); c.set_line_width(2.5); c.stroke()
c.restore()
c.append_path(spath); c.set_source_rgb(0.20, 0.22, 0.29); c.set_line_width(3.5); c.stroke()

HS = int(2 * HUB_R + 20)
HUBS, c = surf(HS, HS)
hc = HS / 2
rg = cairo.RadialGradient(hc - HUB_R * 0.35, hc - HUB_R * 0.4, 4, hc, hc, HUB_R)
rg.add_color_stop_rgb(0, 0.98, 0.98, 1); rg.add_color_stop_rgb(0.6, 0.72, 0.74, 0.8); rg.add_color_stop_rgb(1, 0.42, 0.44, 0.52)
c.arc(hc, hc, HUB_R, 0, 6.3); c.set_source(rg); c.fill_preserve(); c.set_source_rgb(0.2, 0.22, 0.29); c.set_line_width(3.5); c.stroke()
for k in range(6):
    a = 2 * math.pi * k / 6
    c.save(); c.translate(hc, hc); c.rotate(a)
    c.move_to(HUB_R * 0.2, 0); c.curve_to(HUB_R * 0.45, HUB_R * 0.18, HUB_R * 0.65, HUB_R * 0.2, HUB_R * 0.78, HUB_R * 0.05)
    c.set_source_rgba(0.25, 0.27, 0.34, 0.85); c.set_line_width(3); c.stroke(); c.restore()
c.arc(hc, hc, 6, 0, 6.3); c.set_source_rgb(0.3, 0.32, 0.4); c.fill()

BALL_SPR = []
BS = int(2 * DRAW_R + 6)
for (r_, g_, b_) in PALETTE:
    for k in range(3):
        m = (0.88, 1.0, 1.08)[k]
        cr, cg, cb = [min(1, v * m) for v in (r_, g_, b_)]
        s, c = surf(BS, BS); q = BS / 2
        c.arc(q, q, DRAW_R, 0, 6.3); c.set_source_rgba(cr * 0.55, cg * 0.55, cb * 0.55, 0.95); c.fill()
        rg = cairo.RadialGradient(q - DRAW_R * 0.3, q - DRAW_R * 0.35, 1, q, q, DRAW_R * 0.95)
        rg.add_color_stop_rgba(0, min(1, cr + 0.35), min(1, cg + 0.35), min(1, cb + 0.35), 0.95)
        rg.add_color_stop_rgba(0.55, cr, cg, cb, 0.82); rg.add_color_stop_rgba(1, cr * 0.8, cg * 0.8, cb * 0.8, 0.9)
        c.arc(q, q, DRAW_R - 1.6, 0, 6.3); c.set_source(rg); c.fill()
        c.save(); c.translate(q - DRAW_R * 0.32, q - DRAW_R * 0.4); c.scale(1, 0.62)
        c.arc(0, 0, DRAW_R * 0.3, 0, 6.3); c.restore(); c.set_source_rgba(1, 1, 1, 0.85); c.fill()
        BALL_SPR.append(s)

# ---------------------------------------------------------------- frame
FR, ctx = surf(W, H)
RING_COL = (0.62, 0.48, 1.0)
last_total, pop_t = 0, -1

def text_c(txt, y, size, alpha=1.0, color=(1, 1, 1), ol=12, scale=1.0):
    ctx.save(); font(ctx, size * scale)
    xb, yb, w, h, xa, ya = ctx.text_extents(txt)
    x = W / 2 - (w / 2 + xb)
    ctx.move_to(x + 4, y + 6); ctx.text_path(txt); ctx.set_source_rgba(0, 0, 0, 0.35 * alpha); ctx.set_line_width(ol); ctx.stroke_preserve(); ctx.fill()
    ctx.move_to(x, y); ctx.text_path(txt)
    ctx.set_source_rgba(0.05, 0.05, 0.08, alpha); ctx.set_line_width(ol); ctx.set_line_join(cairo.LINE_JOIN_ROUND); ctx.stroke_preserve()
    ctx.set_source_rgba(*color, alpha); ctx.fill(); ctx.restore()

def draw():
    global last_total, pop_t
    ctx.set_source_surface(BG, 0, 0); ctx.paint()
    shake = (0, 0)
    if phase == "shake":
        k = (t - T_SHAKE) / (T_SHATTER - T_SHAKE); amp = 2 + 7 * k * k
        shake = (random.uniform(-amp, amp), random.uniform(-amp, amp))
    ctx.save(); ctx.translate(*shake)
    if phase != "shatter":
        ctx.arc(CX, CY, R, 0, 6.3); ctx.set_source_rgba(0.12, 0.14, 0.22, 0.35); ctx.fill()
    ctx.set_source_surface(BOWL, 0, 0); ctx.paint()
    for d in balls:
        x, y = d["b"].position
        if -20 < x < W + 20 and -20 < y < H + 20:
            age = t - d["born"]
            if age < 0.12:
                sc = 0.6 + 0.4 * age / 0.12
                ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.set_source_surface(BALL_SPR[d["col"]], -BS / 2, -BS / 2); ctx.paint(); ctx.restore()
            else:
                ctx.set_source_surface(BALL_SPR[d["col"]], x - BS / 2, y - BS / 2); ctx.paint()
    for p in particles:
        life = (t - p[4]) / p[5]
        col = PALETTE[p[6] // 3]
        ctx.arc(p[0], p[1], p[7] * (1 - 0.6 * life), 0, 6.3); ctx.set_source_rgba(*col, 0.9 * (1 - life)); ctx.fill()
    ctx.save(); ctx.translate(*PIV); ctx.rotate(saw.angle); ctx.set_source_surface(SAWS, -ox, -oy); ctx.paint(); ctx.restore()
    ctx.save(); ctx.translate(*PIV); ctx.rotate(saw.angle * 1.5); ctx.set_source_surface(HUBS, -HS / 2, -HS / 2); ctx.paint(); ctx.restore()
    if phase != "shatter":
        col = RING_COL
        if phase == "shake":
            k = (t - T_SHAKE) / (T_SHATTER - T_SHAKE); fl = 0.5 + 0.5 * math.sin(t * (20 + 30 * k))
            col = tuple(v + (1 - v) * fl * k * 0.8 for v in RING_COL)
        ctx.arc(CX, CY, R + 7, 0, 6.3); ctx.set_source_rgba(*col, 0.18); ctx.set_line_width(18); ctx.stroke()
        ctx.arc(CX, CY, R + 7, 0, 6.3); ctx.set_source_rgb(*col); ctx.set_line_width(7); ctx.stroke()
    ctx.restore()
    for s in shards:
        ctx.save(); ctx.translate(s["x"], s["y"]); ctx.rotate(s["ang"])
        ctx.move_to(-s["L"] / 2, 0); ctx.line_to(s["L"] / 2, 0); ctx.set_source_rgb(*RING_COL); ctx.set_line_width(5); ctx.stroke(); ctx.restore()
    # flash at the break
    if phase == "shatter" and t - T_SHATTER < 0.25:
        ctx.set_source_rgba(1, 1, 1, 0.35 * (1 - (t - T_SHATTER) / 0.25)); ctx.paint()
    if total != last_total: pop_t, last_total = t, total
    pop = max(0, 1 - (t - pop_t) / 0.15)
    hook_a = 1.0
    text_c(HOOK, 270, 96, hook_a)
    text_c(f"{total:,} BALL" + ("" if total == 1 else "S"), CY + R + 175, 104, scale=1 + 0.07 * pop)

# ---------------------------------------------------------------- run
ff = None
if not DRY:
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgra", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                           "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p", f"{OUT}/video_noaudio.mp4"], stdin=subprocess.PIPE)
frame = 0
dt = 1.0 / (FPS * SUB)
while t < T_END:
    for _ in range(SUB): step(dt)
    if phase == "shatter" and t - T_SHATTER < 0.5: burst_spawn()
    fdt = 1.0 / FPS
    for p in particles:
        p[0] += p[2] * fdt; p[1] += p[3] * fdt; p[3] += 1500 * fdt
    particles[:] = [p for p in particles if t - p[4] < p[5]]
    for s in shards:
        s["x"] += s["vx"] * fdt; s["y"] += s["vy"] * fdt; s["vy"] += 1500 * fdt; s["ang"] += s["va"] * fdt
    if phase == "shatter":
        for d in [d for d in balls if d["b"].position.y > H + 80 or not -200 < d["b"].position.x < W + 200]:
            space.remove(d["b"], d["s"]); balls.remove(d)
    if frame % (FPS * 3) == 0: print(round(t, 1), total, round(target(t)), phase, flush=True)
    if not DRY:
        draw(); FR.flush(); ff.stdin.write(FR.get_data())
    frame += 1
if ff: ff.stdin.close(); ff.wait()
events.append(("end", t))
json.dump(dict(events=events, period=PERIOD, duration=t, shatter=T_SHATTER, shake=T_SHAKE), open(f"{OUT}/events.json", "w"))
print("done", round(t, 2), total)
