"""Write app/content.js (Nina's texts, Czech only) for the Mini App. Keys "ru" and "_..." are editing notes and stay out."""
import json, glob, os, re
ROOT = os.path.dirname(os.path.abspath(__file__)); C = os.path.join(ROOT, "content")
def strip(d):
    if isinstance(d, dict): return {k: strip(v) for k, v in d.items() if k != "ru" and not k.startswith("_")}
    if isinstance(d, list): return [strip(x) for x in d]
    return d
def load(sub):
    out = {}
    for f in sorted(glob.glob(os.path.join(C, sub, "*.json"))):
        b = os.path.basename(f)[:-5]
        if re.fullmatch(r"\d{2}", b): out[str(int(b))] = strip(json.load(open(f)))
    return out
def one(name): return strip(json.load(open(os.path.join(C, name))))
data = {"day": load("day"), "month": load("month"), "year": load("year"), "tarot": load("tarot"),
        "dayM": {str(n): strip(json.load(open(os.path.join(C, "day", f"{n:02d}_m.json")))) for n in (3, 4)},
        "kolo": one("kolo.json"), "positions": one("positions.json"), "anketa": one("anketa.json"), "dayShort": one("day_short.json"), "minor": one("minor.json"), "vzkaz": one("vzkaz.json"), "intro": one("intro.json")}
out = os.path.join(ROOT, "app", "content.js")
open(out, "w").write("window.NM_CONTENT=" + json.dumps(data, ensure_ascii=False) + ";\n")
print("content.js", os.path.getsize(out) // 1024, "KB")
