"""Build Numerella knowledge base from Nina's materials.

Sources (her own work):
- book.pdf  "Matice Osudu. Techniky zpracování energie" (her book) -> per-arcana plus/minus, affirmations, practices
- Энергии женские.docx.txt -> her own energy texts (women), primary source
- Мужские энергии.txt -> her energy texts for men (only some energies)
Output: knowledge/energies.json
"""
import json, re, os

SRC = os.path.join(os.path.dirname(__file__), "src")
OUT = os.path.join(os.path.dirname(__file__), "knowledge")
os.makedirs(OUT, exist_ok=True)

NAMES = {1:"Mág",2:"Velekněžka",3:"Císařovna",4:"Císař",5:"Hierofant",6:"Milenci",7:"Vůz",
         8:"Spravedlnost",9:"Poustevník",10:"Kolo štěstí",11:"Síla",12:"Viselec",13:"Smrt",
         14:"Mírnost",15:"Ďábel",16:"Věž",17:"Hvězda",18:"Měsíc",19:"Slunce",20:"Soud",
         21:"Svět",22:"Blázen"}


def clean(s):
    s = re.sub(r"\s+", " ", s).strip()
    s = re.sub(r"\s\d{1,3}$", "", s)          # trailing page number
    return s.strip()


def split_list(s):
    parts = [p.strip(" .") for p in re.split(r"\s-\s?|^-\s?", s) if p.strip(" .")]
    return parts


def parse_book():
    pages = open(os.path.join(SRC, "plain.txt"), encoding="utf8").read().split("\f")
    starts = []
    for i, p in enumerate(pages):
        t = " ".join(p.split())
        m = re.match(r"^(\d(?: \d)?) (?:[A-ZÁ-Ž] )*?A R K Á N A", t)
        if m and i > 3:
            n = int(m.group(1).replace(" ", ""))
            if not starts or n == starts[-1][0] + 1:
                starts.append((n, i))
    book = {}
    for k, (n, i) in enumerate(starts):
        end = starts[k + 1][1] if k + 1 < len(starts) else len(pages)
        chunks = [clean(pages[j]) for j in range(i, end)]
        chunks = [c for c in chunks if c]
        entry = {"tagline": "", "plus": [], "minus": [], "affirmations": [], "commonIssue": "", "practices": []}
        head = chunks[0]
        m = re.search(r"(TOTO JE|TO JE|JEDNÁ SE O)(.*)$", head)
        entry["tagline"] = (m.group(1) + m.group(2)).strip().capitalize() if m else ""
        for c in chunks[1:]:
            if c.startswith("KLADY"):
                m = re.match(r"KLADY:(.*?)M[ÍI]NUSY:(.*)", c)
                if m:
                    entry["plus"] = split_list(m.group(1)); entry["minus"] = split_list(m.group(2))
                else:
                    entry["plus"] = split_list(c[6:])
            elif c.startswith("AFIRMACE"):
                entry["affirmations"] = split_list(c.split(":", 1)[1])
            elif re.match(r"^(Nejčastější|NEJČASTĚJŠÍ)", c) and not entry["commonIssue"]:
                entry["commonIssue"] = c
            else:
                # practice page: title = leading uppercase run
                m = re.match(r"^((?:[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ0-9\"„“”'’\-–:,!?\.()/]+\s){1,14})(.*)$", c)
                if m and len(m.group(1)) > 4:
                    title = m.group(1).strip().strip(":")
                    body = m.group(2).strip()
                else:
                    title, body = "", c
                if entry["practices"] and (not title or len(body) < 40) and not title:
                    entry["practices"][-1]["text"] += " " + c
                else:
                    entry["practices"].append({"title": title.capitalize() if title else "", "text": body})
        book[n] = entry
    return book


def parse_sections(path):
    L = open(path, encoding="utf-8-sig").read().split("\n")
    idx = [i for i, l in enumerate(L) if re.fullmatch(r"\s*([1-9]|1\d|2[0-2])\s*", l)]
    pre = "\n".join(L[:idx[0]]).strip() if idx else ""
    secs = {}
    for k, i in enumerate(idx):
        end = idx[k + 1] if k + 1 < len(idx) else len(L)
        txt = "\n".join(L[i + 1:end])
        txt = re.sub(r"\n{3,}", "\n\n", txt).strip()
        secs[int(L[i].strip())] = txt
    return pre, secs


def main():
    book = parse_book()
    women_general, women = parse_sections(os.path.join(SRC, "Энергии женские.docx.txt"))
    _, men = parse_sections(os.path.join(SRC, "Мужские энергии.txt"))
    energies = {}
    for n in range(1, 23):
        energies[str(n)] = {
            "number": n,
            "name": NAMES[n],
            "women": women.get(n, ""),
            "men": men.get(n, ""),
            "book": book.get(n, {}),
        }
    json.dump({"energies": energies, "womenGeneral": women_general},
              open(os.path.join(OUT, "energies.json"), "w"), ensure_ascii=False, indent=1)
    for n in range(1, 23):
        b = energies[str(n)]["book"]
        print(n, NAMES[n], "| women", len(energies[str(n)]["women"]), "| men", len(energies[str(n)]["men"]),
              "| plus", len(b.get("plus", [])), "minus", len(b.get("minus", [])), "aff", len(b.get("affirmations", [])),
              "| practices:", [p["title"][:30] for p in b.get("practices", [])])


if __name__ == "__main__":
    main()
