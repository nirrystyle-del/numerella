"""Copy the knowledge Numerella needs at runtime into backend/data."""
import json, glob, os, re, shutil
ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "backend", "data")
os.makedirs(OUT, exist_ok=True)
shutil.copy(os.path.join(ROOT, "knowledge", "energies.json"), OUT)
shutil.copy(os.path.join(ROOT, "content", "numerella_system_cs.md"), OUT)
for extra in ("anketa.json", "positions.json", "minor.json", "vzkaz.json"):
    d = json.load(open(os.path.join(ROOT, "content", extra), encoding="utf8"))
    def strip(x):
        if isinstance(x, dict): return {k: strip(v) for k, v in x.items() if k != "ru" and not k.startswith("_")}
        if isinstance(x, list): return [strip(v) for v in x]
        return x
    json.dump(strip(d), open(os.path.join(OUT, extra), "w"), ensure_ascii=False)
tarot, names = {}, {}
for f in sorted(glob.glob(os.path.join(ROOT, "content", "tarot", "*.json"))):
    b = os.path.basename(f)[:-5]
    if not re.fullmatch(r"\d{2}", b):
        continue
    d = json.load(open(f)); d.pop("ru", None)
    tarot[str(int(b))] = d
    names[str(int(b))] = d["name"]
json.dump(tarot, open(os.path.join(OUT, "tarot.json"), "w"), ensure_ascii=False)
json.dump(names, open(os.path.join(OUT, "names.json"), "w"), ensure_ascii=False)
print("backend data:", os.listdir(OUT))

# Morning messages for the cron: Czech "poselstvi" per day energy (women's / default texts),
# plus men's variants for energies 3 and 4 (03_m.json, 04_m.json).
day_msgs, day_msgs_m = {}, {}
for f in sorted(glob.glob(os.path.join(ROOT, "content", "day", "*.json"))):
    b = os.path.basename(f)[:-5]
    m = re.fullmatch(r"(\d{2})(_m)?", b)
    if not m:
        continue
    d = json.load(open(f, encoding="utf8"))
    msgs = [s.strip() for s in (d.get("poselstvi") or []) if isinstance(s, str) and s.strip()]
    if not msgs:
        continue
    (day_msgs_m if m.group(2) else day_msgs)[str(int(m.group(1)))] = msgs
json.dump(day_msgs, open(os.path.join(OUT, "day_messages.json"), "w"), ensure_ascii=False, indent=1)
json.dump(day_msgs_m, open(os.path.join(OUT, "day_messages_m.json"), "w"), ensure_ascii=False, indent=1)
print("day messages:", len(day_msgs), "energies, men's:", sorted(day_msgs_m))
