# Photoreal-ish COVERALL paint can: label wrapped on a tinplate gallon can, lit by a
# virtual studio (softbox reflections), rolled rim, grooved lid, beads, lugs, shadows.
import math

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

FONT = "C:/Windows/Fonts/GOTHICB.TTF"
# White code panel in the flat label, as fractions of the artwork size
PANEL = (418 / 2000, 878 / 1545, 1580 / 2000, 1188 / 1545)

SIN_A = 0.21  # camera elevation (how much of the lid we see)
COS_A = math.sqrt(1 - SIN_A**2)
V = np.array([0.0, SIN_A, COS_A], np.float32)  # view direction (object space, y up, z to camera)


def fit_font(draw, text, max_w, max_h):
    size = int(max_h)
    while size > 8:
        f = ImageFont.truetype(FONT, size)
        l, t, r, b = draw.textbbox((0, 0), text, font=f)
        if r - l <= max_w and b - t <= max_h:
            return f
        size -= 2
    return ImageFont.truetype(FONT, 8)


def label_with_code(label: Image.Image, code: str) -> Image.Image:
    lab = label.convert("RGB").copy()
    d = ImageDraw.Draw(lab)
    LW, LH = lab.size
    x0, y0, x1, y1 = PANEL[0] * LW, PANEL[1] * LH, PANEL[2] * LW, PANEL[3] * LH
    w, h = x1 - x0, y1 - y0
    ink = (24, 24, 24)
    f1 = fit_font(d, "COVERALL", w * 0.74, h * 0.34)
    f2 = fit_font(d, code, w * 0.86, h * 0.34)
    d.text((x0 + w / 2, y0 + h * 0.30), "COVERALL", font=f1, fill=ink, anchor="mm")
    d.text((x0 + w / 2, y0 + h * 0.71), code, font=f2, fill=ink, anchor="mm")
    return lab


# ── lighting ────────────────────────────────────────────────────────────────

def _band(x, a, b, soft):
    def ss(e0, e1, v):
        t = np.clip((v - e0) / (e1 - e0), 0, 1)
        return t * t * (3 - 2 * t)

    return ss(a - soft, a + soft, x) * (1 - ss(b - soft, b + soft, x))


def env(dx, dy, dz):
    """Studio environment seen in reflections: softboxes, ceiling, floor."""
    # White photo studio: bright sweep, light floor, softboxes, two black flags for contrast
    e = 0.58 + 0.18 * np.clip(dy, 0, 1)  # white sweep / walls
    e = np.where(dy < -0.12, 0.42 + 0.06 * dz, e)  # light grey floor
    front = np.clip(dz + 0.25, 0, 1)
    e = e + 1.35 * _band(dx, -0.86, -0.42, 0.07) * _band(dy, -0.30, 0.85, 0.12) * front  # key softbox
    e = e + 0.95 * _band(dx, 0.60, 0.72, 0.03) * _band(dy, -0.35, 0.80, 0.12) * front  # strip light
    e = e + 0.55 * _band(dy, 0.80, 1.10, 0.10)  # overhead
    flags = _band(dx, -0.30, -0.12, 0.05) + 0.8 * _band(dx, 0.30, 0.46, 0.05)
    e = e - 0.42 * flags * _band(dy, -0.40, 0.75, 0.15) * front  # black flags (dark bands)
    back = np.clip(-dz, 0, 1)
    e = e + 0.35 * back * _band(np.abs(dx), 0.55, 1.05, 0.10)  # rim lights behind
    return np.maximum(e, 0.05)


def tonemap(c):
    c = np.maximum(c, 0)
    return np.clip((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0, 1)


def shade_metal(nx, ny, nz, streak):
    nv = nx * V[0] + ny * V[1] + nz * V[2]
    rx, ry, rz = 2 * nv * nx - V[0], 2 * nv * ny - V[1], 2 * nv * nz - V[2]
    refl = env(rx, ry, rz)
    f0 = np.array([0.80, 0.81, 0.83], np.float32)
    col = f0[None, None, :] * (refl * streak)[..., None] * 1.05 + 0.03
    return tonemap(col)


def shade_label(albedo, nx, ny, nz):
    L1 = np.array([-0.55, 0.42, 0.72]); L1 /= np.linalg.norm(L1)
    L2 = np.array([0.72, 0.18, 0.67]); L2 /= np.linalg.norm(L2)
    d1 = np.clip(nx * L1[0] + ny * L1[1] + nz * L1[2], 0, 1)
    d2 = np.clip(nx * L2[0] + ny * L2[1] + nz * L2[2], 0, 1)
    diffuse = 0.34 + 0.62 * d1 + 0.20 * d2
    nv = np.clip(nx * V[0] + ny * V[1] + nz * V[2], 0, 1)
    rx, ry, rz = 2 * nv * nx - V[0], 2 * nv * ny - V[1], 2 * nv * nz - V[2]
    fres = 0.05 + 0.95 * (1 - nv) ** 5
    sheen = (0.06 + 0.5 * fres) * env(rx, ry, rz)  # coated-paper gloss
    return np.clip(albedo * diffuse[..., None] + sheen[..., None] * 0.55, 0, 1)


# ── geometry ────────────────────────────────────────────────────────────────

def _gauss_sum(h, feats):
    """Radius offset r(h) and its derivative for rolled beads/chimes (units of R)."""
    r = np.zeros_like(h)
    dr = np.zeros_like(h)
    for c, w, a in feats:
        g = np.exp(-(((h - c) / w) ** 2))
        r += a * g
        dr += a * g * (-2 * (h - c) / w**2)
    return r, dr


def render_can(label: Image.Image, r: int = 300, scale: int = 3, height_ratio: float = 2.22):
    """Returns (RGBA image, meta) — meta has radius and base-ellipse info for shadows."""
    R = r * scale
    ry = SIN_A * R
    H = height_ratio * R  # body height (object units, px)
    lab = np.asarray(label.convert("RGB")).astype(np.float32) / 255.0
    LH, LW = lab.shape[:2]

    lug = 0.055 * R
    W = int(2 * R + 2 * lug + 8 * scale)
    Himg = int(H * COS_A + 2 * ry + 0.06 * R + 8 * scale)
    cx = W / 2
    y_top = ry + 0.03 * R + 4 * scale  # screen y of the lid centre
    y_base = y_top + H * COS_A  # screen y of the bottom ellipse centre

    ys, xs = np.mgrid[0:Himg, 0:W].astype(np.float32)
    X = (xs - cx) / R

    # ── body ──
    t = np.clip(X, -1, 1)
    theta = np.arcsin(t)
    ct = np.cos(theta)
    h = (y_base + ry * ct - ys) / COS_A  # height above the bottom (px)
    hn = h / R  # in units of R
    body = (np.abs(X) <= 1) & (h >= 0) & (h <= H)

    Hn = H / R
    feats = [
        (0.025, 0.022, 0.016),  # bottom chime
        (0.11, 0.012, -0.006),  # bottom beads
        (0.15, 0.012, -0.006),
        (Hn - 0.20, 0.012, -0.006),  # top beads
        (Hn - 0.15, 0.012, -0.006),
        (Hn - 0.03, 0.025, 0.014),  # top chime
    ]
    _, dr = _gauss_sum(hn, feats)
    nx, ny, nz = np.sin(theta), -dr, ct
    norm = np.sqrt(nx**2 + ny**2 + nz**2)
    nx, ny, nz = nx / norm, ny / norm, nz / norm

    # fine circumferential brushing (horizontal lines)
    rng = np.random.default_rng(7)
    lines = cv2.GaussianBlur(rng.normal(0, 1, (int(H) + 4, 1)).astype(np.float32), (1, 0), sigmaX=0.1, sigmaY=1.2)[:, 0]
    streak = 1 + 0.035 * lines[np.clip(h, 0, H).astype(int)]
    metal = shade_metal(nx, ny, nz, streak)

    # label
    theta_max = math.radians(80)
    lab_bot, lab_top = 0.235 * R, H - 0.255 * R
    lab_h = lab_top - lab_bot
    in_label = body & (h >= lab_bot) & (h <= lab_top) & (np.abs(theta) <= theta_max)
    u = (theta + theta_max) / (2 * theta_max) * (LW - 1)
    v = (lab_top - h) / lab_h * (LH - 1)
    albedo = cv2.remap(lab, u.astype(np.float32), v.astype(np.float32), cv2.INTER_AREA if False else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    lab_col = shade_label(albedo, nx, ny, nz)
    # label edge falloff where it wraps away + thin contact shadow on metal at label edges
    edge = np.clip((theta_max - np.abs(theta)) / math.radians(6), 0, 1)
    lab_col = lab_col * (0.82 + 0.18 * edge[..., None])
    gap = np.minimum(np.abs(h - lab_bot), np.abs(h - lab_top)) / (0.012 * R)
    ao = 1 - 0.35 * np.exp(-(gap**2)) * (~in_label)
    metal = metal * ao[..., None]

    rgb = np.where(in_label[..., None], lab_col, metal)
    # darken body slightly toward the bottom (ambient occlusion from the floor)
    rgb = rgb * (0.86 + 0.14 * np.clip(hn / 0.6, 0, 1))[..., None]
    alpha = body.astype(np.float32)

    # ── lid (top surface) ──
    Z = (ys - y_top) / ry
    rho = np.sqrt(X**2 + Z**2)
    lid = rho <= 1.0
    # profile p(rho): rolled rim, channel, plug ring, embossed rings
    lid_feats = [(0.962, 0.030, 0.030), (0.895, 0.028, -0.032), (0.838, 0.016, 0.012), (0.56, 0.018, 0.004), (0.36, 0.014, 0.003)]
    p, dp = _gauss_sum(rho, lid_feats)
    safe = np.maximum(rho, 1e-4)
    lnx, lny, lnz = -dp * X / safe, np.ones_like(rho), -dp * Z / safe
    ln = np.sqrt(lnx**2 + lny**2 + lnz**2)
    lnx, lny, lnz = lnx / ln, lny / ln, lnz / ln
    lid_col = shade_metal(lnx, lny, lnz, 1 + 0.02 * np.sin(rho * 900))
    groove = np.exp(-(((rho - 0.895) / 0.03) ** 2))
    lid_col = lid_col * (1 - 0.30 * groove)[..., None]
    rgb = np.where(lid[..., None], lid_col, rgb)
    alpha = np.maximum(alpha, lid.astype(np.float32))

    # ── lugs (handle ears) on both sides near the top ──
    for side in (-1, 1):
        lx0 = cx + side * R
        top = y_top + (0.24 * R) * COS_A
        bot = top + 0.20 * R
        inside = (side * (xs - lx0) >= -0.01 * R) & (side * (xs - lx0) <= lug) & (ys >= top) & (ys <= bot)
        k = np.clip(side * (xs - lx0) / lug, 0, 1)
        lnx2 = side * (0.55 + 0.45 * k)
        lnz2 = np.sqrt(np.clip(1 - lnx2**2, 0, 1))
        col = shade_metal(lnx2 * np.ones_like(xs), np.zeros_like(xs), lnz2, 1.0) * 0.92
        hole = ((xs - (lx0 + side * lug * 0.45)) ** 2 + (ys - (top + bot) / 2) ** 2) < (0.018 * R) ** 2
        col = np.where(hole[..., None], col * 0.25, col)
        rgb = np.where(inside[..., None], col, rgb)
        alpha = np.maximum(alpha, inside.astype(np.float32))

    img = np.dstack([np.clip(rgb, 0, 1), alpha])
    out = Image.fromarray((img * 255).astype(np.uint8), "RGBA")
    out = out.resize((W // scale, Himg // scale), Image.LANCZOS)

    # subtle photographic grain
    a = np.asarray(out).astype(np.float32)
    noise = np.random.default_rng(11).normal(0, 1.6, a.shape[:2])[..., None]
    a[..., :3] = np.clip(a[..., :3] + noise * (a[..., 3:4] > 0), 0, 255)
    out = Image.fromarray(a.astype(np.uint8), "RGBA")

    meta = {
        "r": R / scale,
        "cx": cx / scale,
        "base_y": y_base / scale,
        "ry": ry / scale,
    }
    return out, meta


def compose(single=None, part_a=None, part_b=None) -> Image.Image:
    """Arrange cans with contact + soft cast shadows on a transparent background."""
    cans = [single] if single is not None else [part_a, part_b]
    pad = 60
    gap = -10  # Part B tucks slightly in front/right of Part A
    W = sum(c[0].width for c in cans) + gap * (len(cans) - 1) + 2 * pad
    Hc = max(c[0].height for c in cans)
    H = Hc + 2 * pad
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    soft = Image.new("L", (W, H), 0)
    contact = Image.new("L", (W, H), 0)
    sd, cd = ImageDraw.Draw(soft), ImageDraw.Draw(contact)
    x = pad
    places = []
    for img, m in cans:
        y = pad + Hc - img.height
        bx, by, r, ry = x + m["cx"], y + m["base_y"], m["r"], m["ry"]
        # cast shadow falls back-right (key light is front-left)
        sd.ellipse((bx - r * 0.95 + r * 0.25, by - ry * 1.25, bx + r * 1.15 + r * 0.25, by + ry * 1.05), fill=110)
        cd.ellipse((bx - r * 1.0, by - ry * 0.98, bx + r * 1.0, by + ry * 1.02), fill=200)
        places.append((img, x, y))
        x += img.width + gap
    shadow_a = np.maximum(
        np.asarray(soft.filter(ImageFilter.GaussianBlur(34))).astype(np.float32) * 0.9,
        np.asarray(contact.filter(ImageFilter.GaussianBlur(7))).astype(np.float32),
    )
    shadow = np.zeros((H, W, 4), np.uint8)
    shadow[..., :3] = (14, 22, 28)
    shadow[..., 3] = np.clip(shadow_a, 0, 255).astype(np.uint8)
    out = Image.alpha_composite(out, Image.fromarray(shadow, "RGBA"))
    for img, px, py in places:
        out.alpha_composite(img, (int(px), int(py)))
    return out.crop(out.getbbox())
