"""Generate ULTORN PNG icons (used by GitHub Actions before Pages deploy)."""
import math
import os

from PIL import Image, ImageDraw

os.makedirs("icons", exist_ok=True)
for size in (192, 512):
    img = Image.new("RGB", (size, size), (11, 13, 18))
    d = ImageDraw.Draw(img, "RGBA")
    c = size / 2
    for r, w, a in [(0.46, 0.035, 200), (0.36, 0.025, 160)]:
        rr = size * r
        d.ellipse([c - rr, c - rr, c + rr, c + rr], outline=(255, 70, 50, a), width=max(2, int(size * w)))
    for ang in range(0, 360, 30):
        x1 = c + math.cos(math.radians(ang)) * size * 0.38
        y1 = c + math.sin(math.radians(ang)) * size * 0.38
        x2 = c + math.cos(math.radians(ang)) * size * 0.45
        y2 = c + math.sin(math.radians(ang)) * size * 0.45
        d.line([x1, y1, x2, y2], fill=(255, 120, 80, 220), width=max(2, int(size * 0.02)))
    for rr, col in [(0.24, (92, 9, 0)), (0.20, (255, 59, 31)), (0.12, (255, 160, 90)), (0.06, (255, 255, 255))]:
        r = size * rr
        d.ellipse([c - r, c - r, c + r, c + r], fill=col)
    img.save(f"icons/icon-{size}.png")
print("icons generated")
