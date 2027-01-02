#!/usr/bin/env python3
"""Atlas des corps : python3 scripts/humans-atlas.py <ara3d-data/assets> src/art/humans.webp

Source : textures MakeHuman CC0 1.0 (voir src/art/humans-credit.txt).
Les logos des vêtements sont retirés et les plis des cartes de normales sont
imprimés dans la couleur. La disposition est partagée avec bake-humans.mjs.
"""
import os
import sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageFilter

source, output = sys.argv[1], sys.argv[2]
SIZE = (2048, 4096)
# x, y, largeur, hauteur : même tableau que `cells` dans scripts/bake-humans.mjs.
skins = [
    "middleage_caucasian_male",
    "old_caucasian_male",
    "young_african_male",
    "young_caucasian_female",
    "middleage_asian_male",
    "young_caucasian_male",
    "middleage_african_female",
    "old_caucasian_female",
    "middleage_asian_female",
    "old_african_male",
]
outfits = ["m03", "suit", "m05", "f01", "sport", "m02", "work", "uniform", "hood", "crew", "tee", "shorts", "stripe", "floral"]


def image(name, mode="RGB"):
    im = Image.open(os.path.join(source, "textures", name)).convert(mode)
    return im if im.size == (2048, 2048) else im.resize((2048, 2048), Image.LANCZOS)


def array(im):
    return np.asarray(im, dtype=np.float32) / 255


def picture(a):
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))


def folds(color, normal, strength=1.0):
    """Lumière zénithale et creux des plis, lus dans la carte de normales."""
    n = array(image(normal).resize((color.shape[1], color.shape[0]), Image.LANCZOS)) * 2 - 1
    flat = n.sum(2) < -2.9
    slope = np.where(flat, 0, n[..., 1])
    side = np.where(flat, 0, n[..., 0])
    shade = 1 + strength * (0.62 * slope + 0.25 * side)
    return color * np.clip(shade, 0.35, 1.6)[..., None]


def bleed(a, holes, rounds=6):
    """Étend les bords des îlots sur le fond, pour les niveaux de mip."""
    im, mask = a.copy(), ~holes
    for radius in [2, 4, 8, 16, 32, 64][:rounds]:
        weight = Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(radius))
        w = np.asarray(weight, np.float32) / 255
        out = np.zeros_like(im)
        for c in range(3):
            ch = Image.fromarray((np.clip(im[..., c] * mask, 0, 1) * 255).astype(np.uint8))
            out[..., c] = np.asarray(ch.filter(ImageFilter.BoxBlur(radius)), np.float32) / 255
        fill = (w > 0.02) & ~mask
        im[fill] = out[fill] / w[fill][:, None]
        mask = mask | fill
    im[~mask] = a[~holes].mean(0)
    return im


def void(a):
    """Fond noir des planches, sans confondre une rayure sombre et le vide."""
    light = Image.fromarray((np.clip(a.sum(2), 0, 1) * 255).astype(np.uint8))
    return np.asarray(light.filter(ImageFilter.BoxBlur(7)), np.float32) / 255 < 0.16


def pale(a):
    """Fond blanc d'une planche : large et uni, donc jamais un liseré."""
    light = Image.fromarray(((a.min(2) > 0.72) * 255).astype(np.uint8))
    wide = np.asarray(light.filter(ImageFilter.BoxBlur(26)), np.float32) / 255 > 0.55
    # Les pointes claires entre deux patrons touchent le fond : elles en sont.
    near = Image.fromarray((wide * 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(56))
    return wide | ((np.asarray(near, np.float32) > 2) & (a.min(2) > 0.5))


def grime(a, seed, amount=0.3):
    """Usure large et sale, identique à chaque cuisson."""
    rng = np.random.default_rng(seed)
    total = np.zeros(a.shape[:2], np.float32)
    for cells, gain in [(6, 0.5), (17, 0.3), (61, 0.2)]:
        noise = Image.fromarray((rng.random((cells, cells)) * 255).astype(np.uint8))
        total += gain * np.asarray(noise.resize(a.shape[1::-1], Image.BICUBIC), np.float32) / 255
    k = np.clip((total - 0.42) * 2.4, 0, 1)[..., None] * amount
    return a * (1 - k) + a * np.array([0.47, 0.4, 0.3]) * k


def outfit(key):
    a = garment(key)
    # Les signatures hors des patrons ne partent pas dans le jeu.
    for box in [(0, 40, 0, 340), (0, 60, 1690, 2048), (1985, 2048, 1660, 2048)]:
        y0, y1, x0, x1 = box
        a[y0:y1, x0:x1] = a[y1 if y1 < 2048 else y0 - 1, x0:x1].mean(0)
    return np.asarray(picture(a).resize((512, 512), Image.LANCZOS), np.float32) / 255


def garment(key):
    if key == "m03":
        a = array(image("outfit_male_casualsuit03.jpg"))
        holes = void(a)
        a = folds(a, "outfit_male_casualsuit03_normal.jpg")
    elif key == "m05":
        a = array(image("outfit_male_casualsuit05.jpg"))
        holes = void(a)
        a = folds(a, "outfit_male_casualsuit05_normal.jpg")
    elif key == "suit":
        a = array(image("outfit_male_elegantsuit01.jpg"))
        holes = np.zeros(a.shape[:2], bool)
        a = np.clip(a * 1.9 + 0.02, 0, 1)
    elif key in ("f01", "sport"):
        a = array(image("outfit_female_sportsuit01_solid.jpg"))
        holes = np.abs(a - a[4, 4]).sum(2) < 0.02
        if key == "sport":
            plain = array(image("outfit_female_sportsuit01.jpg"))
            a[860:] = plain[860:]
            a[1000:1800, 1500:] = array(image("outfit_female_sportsuit01_solid.jpg"))[1000:1800, 1500:]
            holes[860:] = pale(plain)[860:]
            a = folds(a, "outfit_female_sportsuit01_normal.jpg")
        else:
            jeans = array(image("outfit_female_casualsuit01.jpg"))
            a[860:, :1450] = jeans[860:, :1450]
            holes[860:, :1450] = pale(jeans)[860:, :1450]
            a = folds(a, "outfit_female_casualsuit01_normal.jpg")
    elif key == "m02":
        a = array(image("outfit_male_casualsuit02_solid.jpg"))
        jeans = array(image("outfit_male_casualsuit02.jpg"))
        # Le logo de la poitrine laisse place au même tissu, pris dans le dos.
        a[180:520, 980:1300] = a[180:520, 180:500]
        a[840:, :1560] = jeans[840:, :1560]
        holes = np.zeros(a.shape[:2], bool)
        holes[840:, :1560] = np.abs(jeans - jeans[1000, 1560]).sum(2)[840:, :1560] < 0.03
        a = folds(a, "outfit_male_casualsuit02_normal.jpg")
    elif key == "hood":
        a = array(image("outfit_male_casualsuit01.jpg"))
        holes = np.abs(a - a[2030, 1024]).sum(2) < 0.02
        # Le haut bleu nuit devient un coton clair que le jeu teint.
        cool = (a[..., 2] - a[..., 0] > 0.1) & ~holes
        a[cool] = (a[cool].mean(1, keepdims=True) * 2.1 + 0.05).clip(0, 1)
        a = folds(a, "outfit_male_casualsuit01_normal.jpg")
    elif key in ("crew", "tee", "shorts"):
        name = {"crew": "male_casualsuit04", "tee": "male_casualsuit06", "shorts": "female_casualsuit02"}[key]
        a = array(image(f"outfit_{name}_solid.jpg"))
        real = array(image(f"outfit_{name}.jpg"))
        cut = 840
        # Le logo de la poitrine laisse place au même tissu, pris dans le dos.
        if key == "crew":
            a[200:480, 1000:1290] = a[200:480, 250:540]
        elif key == "shorts":
            a[290:610, 1430:1790] = a[290:610, 380:740]
        else:
            a[:cut] = (0.8, 0.8, 0.78)
        right = 1470 if key == "shorts" else 2048
        a[cut:, :right] = real[cut:, :right]
        holes = np.zeros(a.shape[:2], bool)
        holes[cut:, :right] = np.abs(real - real[2044, 20]).sum(2)[cut:, :right] < 0.03
        a = folds(a, f"outfit_{name}_normal.jpg")
    elif key == "stripe":
        a = array(image("outfit_female_elegantsuit01.jpg"))
        a = folds(a, "outfit_female_elegantsuit01_normal.jpg")
        holes = np.zeros(a.shape[:2], bool)
    elif key == "floral":
        a = array(image("outfit_toigo_dress_with_tiered_skirt.jpg")) * np.array([0.8, 0.76, 0.66])
        holes = np.zeros(a.shape[:2], bool)
    elif key == "work":
        a = array(image("outfit_male_worksuit01.jpg"))
        holes = void(a)
        a = folds(a, "outfit_male_worksuit01_normal.jpg")
    else:
        base = array(image("outfit_male_casualsuit03.jpg"))
        holes = void(base)
        rng = np.random.default_rng(20)
        layers = []
        for cells in (26, 34, 47):
            n = Image.fromarray((rng.random((cells, cells * 2 // 3)) * 255).astype(np.uint8))
            layers.append(np.asarray(n.resize(base.shape[1::-1], Image.BICUBIC), np.float32) / 255)
        a = np.empty_like(base)
        a[:] = (0.66, 0.62, 0.5)
        a[layers[0] > 0.56] = (0.47, 0.49, 0.36)
        a[layers[1] > 0.63] = (0.36, 0.31, 0.24)
        a[layers[2] > 0.71] = (0.78, 0.74, 0.62)
        weave = 1 + 0.05 * np.sin(np.arange(2048) * 2.1)[None, :, None]
        a = folds(a * weave, "outfit_male_casualsuit03_normal.jpg")
    return bleed(grime(a, len(key) * 7 + ord(key[0])), holes)


atlas = np.zeros((SIZE[1], SIZE[0], 4), np.float32)
atlas[..., 3] = 1


def place(a, x, y, w, h, alpha=None):
    im = picture(a).resize((w, h), Image.LANCZOS)
    atlas[y : y + h, x : x + w, :3] = array(im)
    if alpha is not None:
        al = Image.fromarray((alpha * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)
        atlas[y : y + h, x : x + w, 3] = np.asarray(al, np.float32) / 255


for i, name in enumerate(skins):
    a = array(image(f"skin_{name}.jpg"))
    n = 2048
    # La signature du bord droit ne fait pas partie de la peau.
    a[int(0.74 * n) :, int(0.965 * n) :] = a[10, 10]
    head = a[int(0.17 * n) : int(0.86 * n), int(0.62 * n) : int(0.997 * n)]
    row = i // 5 * 2048
    place(head, i % 5 * 408, row, 400, 736)
    place(a, i % 5 * 260, row + 740, 256, 256)

with ProcessPoolExecutor(4) as pool:
    for i, cloth in enumerate(pool.map(outfit, outfits)):
        place(cloth, (i % 4) * 512, 1024 + i // 8 * 2048 + i % 8 // 4 * 512, 512, 512)

hairs = ["hair_short02", "hair_ponytail01", "hair_short04", "hair_short01", "hair_bob01", "hair_long01", "hair_afro01"]
for i, name in enumerate(hairs):
    x, y = (1300 + 188 * i, 740) if i < 3 else (1300 + 188 * (i - 3), 2788)
    im = image(name + ".png", "RGBA")
    a = array(im)
    color, alpha = a[..., :3], a[..., 3].copy()
    # Les signatures au bord des planches sortent de la texture.
    alpha[2000:] = 0
    alpha[:40, 1600:] = 0
    place(bleed(color, alpha < 0.3), x, y, 184, 184, np.clip(alpha * 1.35, 0, 1))
shoe = array(image("outfit_shoes02.jpg"))
place(bleed(shoe, void(shoe)), 1864, 740, 184, 184)
# Dents, gencive et blanc de l'œil : aplats légèrement tramés.
for i, tone in enumerate([(0.74, 0.68, 0.53), (0.3, 0.08, 0.08), (0.66, 0.62, 0.56)]):
    atlas[940:990, 1310 + i * 60 : 1360 + i * 60, :3] = tone

rgba = (np.clip(atlas, 0, 1) * 255).astype(np.uint8)
Image.fromarray(rgba, "RGBA").save(output, "WEBP", quality=82, method=6, exact=True)
print(output, os.path.getsize(output))
