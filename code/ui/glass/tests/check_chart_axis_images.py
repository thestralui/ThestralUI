"""Check settled UIKit chart pixels against native reference glyphs from ChartAxisWindowTests."""
import json
import math
import sys
from pathlib import Path
from PIL import Image

count = getattr(int, "bit_count", lambda n: bin(n).count("1"))

def dark_mask(image):
    return image.convert("L").point(lambda value: 255 if value < 152 else 0)

def bit_rows(mask):
    pixels = mask.load()
    return [
        sum(1 << x for x in range(mask.width) if pixels[x, y])
        for y in range(mask.height)
    ]

def fit_label(rows, template, center, spacing, start_y):
    width, height = template.size
    needle = bit_rows(template)
    n = sum(map(count, needle))
    limit = (1 << width) - 1
    best = (0.0, 0, 0)
    left = center - width / 2
    for x in range(max(0, math.floor(left - spacing * .34)), math.ceil(left + spacing * .34) + 1):
        for y in range(start_y, len(rows) - height + 1):
            section = [(row >> x) & limit for row in rows[y:y + height]]
            overlap = sum(count(a & b) for a, b in zip(needle, section))
            score = 2 * overlap / (n + sum(map(count, section)))
            if score > best[0]:
                best = (score, x, y)
    return best

def verify(directory):
    info = json.loads((directory / "window.json").read_text())
    assert info["inWindow"] and info["audioValues"] == len(info["categories"]) == 7
    assert "Accessibility" in info["category"], info
    with Image.open(directory / "chart.png") as source:
        picture = source.convert("RGB")
    pixels = picture.load()
    blue = [
        x for x in range(picture.width)
        if any(pixels[x, y][2] - pixels[x, y][0] > 32 for y in range(20, picture.height - 50))
    ]
    # Swift Charts positions the seven categories at equal intervals on its plot.
    spacing = (max(blue) - min(blue)) / 6
    rows = bit_rows(dark_mask(picture))
    matches = []
    for i, label in enumerate(info["categories"]):
        with Image.open(directory / f"label-{i}.png") as image:
            template = dark_mask(image)
        template = template.crop(template.getbbox())
        center = max(blue) - i * spacing
        score, x, y = fit_label(rows, template, center, spacing, picture.height - 85)
        if score >= .78:
            matches.append({"label": label, "score": round(score, 3),
                            "box": [x, y, x + template.width, y + template.height]})
    ordered = sorted(matches, key=lambda match: match["box"][0])
    gaps = [a["box"][0] - b["box"][2] for a, b in zip(ordered[1:], ordered)]
    covered = []
    if ordered:
        left = max(0, round(min(blue) - spacing / 2))
        right = min(picture.width, round(max(blue) + spacing / 2))
        top = min(match["box"][1] for match in ordered) - 2
        for y in range(top, picture.height):
            axis_ink = rows[y] & (((1 << (right - left)) - 1) << left)
            area = 0
            for match in ordered:
                x1, y1, x2, y2 = match["box"]
                if y1 - 2 <= y <= y2 + 2:
                    area |= ((1 << (x2 - x1 + 4)) - 1) << max(0, x1 - 2)
            covered.append((count(axis_ink & area), count(axis_ink)))
    full_ink = sum(pair[1] for pair in covered)
    coverage = sum(pair[0] for pair in covered) / max(1, full_ink)
    result = {**info, "completePrintedLabels": matches, "minimumClearPixels": min(gaps, default=0),
              "proportionOfAxisInkExplainedByWholeLabels": round(coverage, 3)}
    (directory / "axis-check.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
    print(directory.name, len(matches), "complete labels,", min(gaps, default=0), "clear pixels,", round(coverage, 3), "ink coverage")
    assert len(matches) >= (3 if info["chartWidth"] < 400 else 5)
    assert gaps and min(gaps) >= 4
    assert coverage >= .95

def verify_voice(directory):
    for mark in ["bar", "line", "area", "point"]:
        details = json.loads((directory / (mark + "-checked.json")).read_text())["window"]
        tree = json.loads((directory / (mark + ".json")).read_text())["axElement"]
        def walk(node):
            yield node
            for child in node.get("children", []):
                yield from walk(child)
        plot = next(node for node in walk(tree) if node.get("label") == "أوقات الازدحام")
        points = [(node.get("label"), node.get("value")) for node in walk(plot) if node.get("value")]
        assert points == list(zip(details["categories"], details["valueLabels"])), (mark, points)
        print(directory.name, mark, len(points), "localized VoiceOver data points")

for argument in sys.argv[1:]:
    directory = Path(argument)
    if (directory / "bar.json").exists():
        verify_voice(directory)
    else:
        verify(directory)
