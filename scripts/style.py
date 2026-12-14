#!/usr/bin/env python3
"""Style guides video-toolbox : un par client / marque, réutilisable sur tous ses projets.

  style.py list                         styles existants (statut, version, complétude)
  style.py new "Café Lumière" [--from autre-style]
  style.py add <style> fichier... [--as logo|police|son|reference|modele]   range un fichier au bon endroit
  style.py palette <image> [-n 5]       couleurs dominantes d'un logo / d'une image
  style.py css <style>                  CSS complet (anciennes variables + tokens de design)
  style.py js <style>                   window.STYLE = … (style.js lu par les presets : mouvement, etc.)
  style.py check <style>                ce qui manque + contrastes mesurés
  style.py apply <style> [projet]       lie le style au projet et copie ses fichiers dans 3-montage/style/
  style.py current [chemin]             style du projet courant
  style.py check-video <film.mp4> [--style nom]   part de l'image hors palette du style (couleurs + logo du style, mélanges compris)
  style.py path <style> | show <style>
"""
import datetime, json, math, os, pathlib, re, shutil, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import projet

TPL = pathlib.Path(__file__).resolve().parent.parent / "templates" / "style"
BUNDLED = pathlib.Path(__file__).resolve().parent.parent / "styles"   # designs livrés avec le plugin (lecture seule)
SUBS = {"logo": "logos", "police": "polices", "son": "sons", "reference": "references", "modele": "modeles"}
EXT = {"logo": (), "police": (".ttf", ".otf", ".woff", ".woff2"), "son": (".mp3", ".wav", ".aiff", ".aif", ".m4a", ".aac", ".flac", ".ogg"),
       "reference": (".png", ".jpg", ".jpeg", ".webp", ".gif", ".mp4", ".mov", ".pdf"), "modele": (".html", ".glb", ".gltf")}


def styles_root():
    d = projet.root() / "Styles"
    return d


def is_bundled(d):
    return pathlib.Path(d).resolve().parent == BUNDLED.resolve()


def sdir(name):
    """Dossier d'un style : celui de l'utilisateur d'abord, puis le livré ; sinon le seul nom qui contient `name`."""
    slug = projet.slug(name)
    if (styles_root() / slug).is_dir():
        return styles_root() / slug
    if (BUNDLED / slug / "style.json").exists():
        return BUNDLED / slug
    user = [p for p in all_styles() if slug in p.name and not is_bundled(p)]
    cands = user or [p for p in all_styles() if slug in p.name]
    if len(cands) == 1:
        return cands[0]
    sys.exit(f"style introuvable : {name}. Styles : {', '.join(p.name for p in all_styles()) or 'aucun'}")


def all_styles():
    """Styles de l'utilisateur puis styles livrés (un style de l'utilisateur de même nom masque le livré)."""
    out = {}
    for r in (BUNDLED, styles_root()):
        if r.exists():
            out.update({p.name: p for p in r.glob("*") if (p / "style.json").exists()})
    return [out[k] for k in sorted(out)]


def load(d):
    return json.loads((d / "style.json").read_text(encoding="utf-8"))


def save(d, s):
    s["maj"] = datetime.date.today().isoformat()
    (d / "style.json").write_text(json.dumps(s, ensure_ascii=False, indent=2), encoding="utf-8")


def new(name, base=None):
    d = styles_root() / projet.slug(name)
    if d.exists():
        sys.exit(f"existe déjà : {d}")
    if base:
        shutil.copytree(sdir(base), d)
        s = load(d); s["nom"] = name; s["version"] = 1
        if s.get("statut") == "livré":
            s["statut"] = "brouillon"
        save(d, s)
        md = (d / "STYLE.md").read_text(encoding="utf-8")
        md = re.sub(r"^# Style guide : .*$", f"# Style guide : {name}", md, count=1, flags=re.M)
        md = re.sub(r"^statut: livré.*$", "statut: brouillon", md, count=1, flags=re.M)
        (d / "STYLE.md").write_text(md, encoding="utf-8")
        if is_bundled(sdir(base)) and any((d / "logos").glob("*")):
            print(f"logo du plugin copié : remplace-le (style.py add {d.name} logo.png)")
        return d
    d.mkdir(parents=True)
    for sub in SUBS.values():
        (d / sub).mkdir()
    today = datetime.date.today().isoformat()
    for t in TPL.iterdir():
        (d / t.name).write_text(t.read_text(encoding="utf-8").replace("{{NOM}}", name).replace("{{DATE}}", today), encoding="utf-8")
    (d / "glossaire.txt").write_text(f"# Noms propres de {name} pour les sous-titres (un par ligne)\n{name}\n", encoding="utf-8")
    return d


def guess(f):
    n, ext = f.name.lower(), f.suffix.lower()
    if "logo" in n or ext == ".svg":
        return "logo"
    for k in ("police", "son", "modele"):
        if ext in EXT[k]:
            return k
    return "reference"


def image_palette(img, n=5, colors=12):
    """Couleurs dominantes, nuances proches fusionnées (écart < 40 sur 255)."""
    import numpy as np
    from PIL import Image
    im = Image.open(img).convert("RGBA"); im.thumbnail((256, 256))
    a = np.asarray(im).reshape(-1, 4); px = a[a[:, 3] > 200][:, :3]
    if not len(px):
        return []
    q = Image.fromarray(px.reshape(1, -1, 3).astype("uint8")).quantize(colors=colors, method=Image.Quantize.MEDIANCUT)
    pal, groups = q.getpalette(), []
    for c, i in sorted(q.getcolors(), reverse=True):
        rgb = np.array(pal[i * 3:i * 3 + 3], float)
        for g in groups:
            if np.linalg.norm(g[0] - rgb) < 40:
                g[1] += c; break
        else:
            groups.append([rgb, c])
    groups.sort(key=lambda g: -g[1])
    return [("#%02X%02X%02X" % tuple(int(x) for x in g[0]), round(g[1] / len(px), 3)) for g in groups[:n]]


def add(name, files, kind=None):
    d = sdir(name)
    if is_bundled(d):
        sys.exit(f"{d.name} est un style livré (lecture seule). Crée le tien : style.py new \"Mon client\" --from {d.name}")
    s = load(d); notes = []
    for f in map(pathlib.Path, files):
        if not f.exists():
            notes.append(f"introuvable : {f}"); continue
        k = kind or guess(f)
        dest = d / SUBS[k] / f.name
        shutil.copy2(f, dest)
        notes.append(f"{f.name} → {dest.relative_to(d)}")
        if k == "logo":
            key = "fichier" if not s["logo"].get("fichier") else ("fichier_fond_sombre" if not s["logo"].get("fichier_fond_sombre") and ("dark" in f.name.lower() or "sombre" in f.name.lower() or "blanc" in f.name.lower()) else None)
            if key:
                s["logo"][key] = f"logos/{f.name}"
            if f.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp"):
                try:
                    p = image_palette(dest)
                    notes.append("couleurs du logo : " + ", ".join(f"{h} ({int(r*100)} %)" for h, r in p))
                    if not s["couleurs"]["primaire"] and p:
                        notes.append("couleurs vides : propose cette palette à l'utilisateur avant de l'écrire dans style.json")
                except Exception as e:
                    notes.append(f"palette non lue ({e})")
        if k == "police":
            fam = re.sub(r"[-_ ]?(Regular|Bold|Medium|Light|Black|Italic|SemiBold|ExtraBold|Variable).*$", "", f.stem, flags=re.I)
            for role in ("titre", "texte"):
                if not s["polices"][role].get("fichier"):
                    s["polices"][role].update({"famille": fam, "fichier": f"polices/{f.name}"}); notes.append(f"police {role} = {fam}"); break
        if k == "son" and not s["son"]["musique"]:
            s["son"]["musique"] = f"sons/{f.name}"
    save(d, s)
    return notes


def norm_hex(h):
    """#abc ou #aabbcc -> #AABBCC (majuscules, 6 chiffres)."""
    h = h.strip().lstrip("#").upper()
    return "#" + (("".join(ch * 2 for ch in h)) if len(h) == 3 else h)


def lum(h):
    h = norm_hex(h).lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def contrast(a, b):
    la, lb = sorted([lum(a), lum(b)], reverse=True)
    return round((la + 0.05) / (lb + 0.05), 2)


HEX = re.compile(r"^#(?:[0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$")   # #RGB ou #RRGGBB


# --- Tokens de design dérivés (stdlib seule) -------------------------------
# Ordre : bloc `design` du style > clés de `couleurs` > calcul depuis la marque > DEFAUT_TOKENS.
DEFAUT_TOKENS = {
    "bg": "#07070B", "surface": "#121218", "surface-2": "#1C1C24", "line": "rgba(255,255,255,.10)",
    "text": "#F4F4F4", "muted": "#A9A9B8",
    "accent": "#E6007E", "accent-light": "#FF4FA8", "accent-dark": "#8A004B", "accent-2": "#7B3CFF",
    "success": "#2BD67B", "warning": "#FFB547", "glow": "rgba(230,0,126,.55)",
    "font-title": '"Montserrat", sans-serif', "font-body": '"Poppins", sans-serif', "font-mono": '"JetBrains Mono", monospace',
    "title-weight": "800", "title-tracking": "-0.035em", "radius": "24px", "radius-sm": "14px",
    # formes (valeurs de motion.css de motion-library ; var() gardés : ils suivent les couleurs ci-dessus)
    "card-bg": "linear-gradient(180deg,var(--surface-2),var(--surface))",
    "card-edge": "linear-gradient(150deg,rgba(255,255,255,.28),rgba(255,255,255,.04) 40%,color-mix(in srgb,var(--accent) 50%,transparent))",
    "card-border-width": "1px",
    "card-shadow": "inset 0 1px 0 rgba(255,255,255,.18),0 20px 50px -20px var(--glow)",
    "btn-bg": "linear-gradient(180deg,var(--accent),var(--accent-dark))",
    "btn-text": "#fff", "btn-border": "0 solid transparent",
    "btn-shadow": "inset 0 1px 0 rgba(255,255,255,.45),0 10px 30px -10px var(--glow)",
    "dot": "color-mix(in srgb,var(--accent-light) 30%,transparent)",
    "halo-strength": "45%", "text-halo": "color-mix(in srgb,var(--text) 28%,transparent)",
}


def hex_ok(h):
    return isinstance(h, str) and bool(HEX.match(h))


def _lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def _gam(c):
    return 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055


def _oklab(h):
    h = norm_hex(h)
    r, g, b = (_lin(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5))
    l = (0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) ** (1 / 3)
    m = (0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) ** (1 / 3)
    s = (0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b) ** (1 / 3)
    return (0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
            1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
            0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s)


def _oklch(h):
    L, a, b = _oklab(h)
    return L, math.hypot(a, b), math.degrees(math.atan2(b, a)) % 360


def _rgb(L, a, b):
    l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
    m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
    s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3
    return (4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
            -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
            -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)


def _hex(L, c, h):
    """OKLCH -> #RRGGBB ; la chroma est réduite jusqu'à rentrer dans le gamut sRGB."""
    L = min(max(L, 0.0), 1.0)
    for _ in range(40):
        rgb = _rgb(L, c * math.cos(math.radians(h)), c * math.sin(math.radians(h)))
        if all(-0.0005 <= x <= 1.0005 for x in rgb):
            break
        c *= 0.93
    return "#" + "".join(f"{round(min(max(_gam(min(max(x, 0.0), 1.0)), 0.0), 1.0) * 255):02X}" for x in rgb)


def _shift(h, dl=0.0, dh=0.0):
    """Éclaircit (dl>0 : part de la marge restante jusqu'au blanc) ou assombrit (dl<0 : part de L) en OKLCH, décale la teinte de dh degrés."""
    L, c, hh = _oklch(h)
    return _hex(L + (1 - L) * dl if dl > 0 else L * (1 + dl), c, (hh + dh) % 360)


def _mix(fg, bg, a):
    return "#" + "".join(f"{round(int(fg[i:i + 2], 16) * a + int(bg[i:i + 2], 16) * (1 - a)):02X}" for i in (1, 3, 5))


def _rgba(h, a):
    return f"rgba({int(h[1:3], 16)},{int(h[3:5], 16)},{int(h[5:7], 16)},{a})"


def tokens(s, with_source=False):
    """Tokens de design (clés sans `--`) d'un style. with_source=True -> (tokens, origine de chacun : design|couleurs|calcul|defaut)."""
    c = {k: norm_hex(v) for k, v in (s.get("couleurs") or {}).items() if hex_ok(v)}
    pol = s.get("polices") or {}
    design = {str(k).lstrip("-"): str(v) for k, v in (s.get("design") or {}).items() if v not in (None, "")}
    # les valeurs `design` des entrées de base (bg, text, accent, surface) alimentent le calcul des dérivés
    for dk, ck in (("bg", "fond"), ("text", "texte"), ("accent", "accent"), ("surface", "carte")):
        if hex_ok(design.get(dk)):
            c[ck] = norm_hex(design[dk])
    t, src = dict(DEFAUT_TOKENS), {k: "defaut" for k in DEFAUT_TOKENS}

    def put(k, v, origin):
        t[k], src[k] = v, origin

    def pick(k, keys):
        for ck in keys:
            if ck in c:
                put(k, c[ck], "couleurs"); return True
        return False

    pick("bg", ["fond"])
    clair = lum(t["bg"]) > 0.5
    if not pick("text", ["texte"]) and "fond" in c:
        put("text", "#111111" if clair else "#FFFFFF", "calcul")
    marque = "accent" in c or "primaire" in c
    pick("accent", ["accent", "primaire"])
    if marque:
        put("accent-light", _shift(t["accent"], 0.18), "calcul"); put("accent-dark", _shift(t["accent"], -0.18), "calcul")
        put("glow", _rgba(t["accent"], ".55"), "calcul")
        p, sec = c.get("primaire"), c.get("secondaire")
        if p and p != t["accent"]:
            put("accent-2", p, "couleurs")
        elif sec and sec != t["accent"]:
            put("accent-2", sec, "couleurs")
        else:
            put("accent-2", _shift(t["accent"], 0, 40), "calcul")
    if "fond" in c:
        d = -1 if clair else 1
        put("surface", _shift(t["bg"], d * 0.05), "calcul"); put("surface-2", _shift(t["bg"], d * 0.09), "calcul")
        put("line", "rgba(0,0,0,.10)" if clair else "rgba(255,255,255,.10)", "calcul")
    if pick("surface", ["carte"]):   # surface-2 part de la carte : un cran (4 %) plus clair sur fond sombre, plus foncé sur fond clair
        put("surface-2", _shift(t["surface"], -0.04 if clair else 0.04), "calcul")
    if not pick("muted", ["texte_secondaire"]) and ("fond" in c or "texte" in c or src["text"] == "calcul"):
        put("muted", _mix(t["text"], t["bg"], 0.65), "calcul")
    # polices
    for k, role in (("font-title", "titre"), ("font-body", "texte")):
        fam = (pol.get(role) or {}).get("famille")
        if fam:
            put(k, f'"{fam}", sans-serif', "polices")
    g = (pol.get("titre") or {}).get("graisse")
    if g:
        put("title-weight", str(g), "polices")
    for k, v in design.items():
        put(k, v, "design")
    return (t, src) if with_source else t


def check(name):
    d = sdir(name); s = load(d); miss, ok = [], []
    for k, v in s["couleurs"].items():
        (ok if HEX.match(v or "") else miss).append(f"couleur {k}")
    for role, p in s["polices"].items():
        (ok if p.get("famille") else miss).append(f"police {role}")
    (ok if s["logo"].get("fichier") and (d / s["logo"].get("fichier")).exists() else miss).append("logo")
    if s["son"]["voix_elevenlabs"]:
        ok.append("voix ElevenLabs")
    elif is_bundled(d):
        print("note : style livré sans voix, elle se choisit par projet (ElevenLabs)")
    else:
        miss.append("voix ElevenLabs (si voix off)")
    (ok if s["generation"]["suffixe_prompt"] else miss).append("suffixe de prompt IA (si génération)")
    md = (d / "STYLE.md").read_text(encoding="utf-8")
    empty = [m.group(1) for m in re.finditer(r"^- ([^:\n]+) :\s*$", md, re.M)]
    print(f"style {d.name} v{s['version']} — {'validé' if 'statut: validé' in md else 'brouillon'}")
    print(f"complétude : {round(100 * len(ok) / max(1, len(ok) + len(miss)))} % ({len(ok)}/{len(ok) + len(miss)})")
    c = s["couleurs"]
    if HEX.match(c.get("texte", "")) and HEX.match(c.get("fond", "")):
        r = contrast(c["texte"], c["fond"]); print(f"contraste texte/fond = {r}:1 {'PASS' if r >= 4.5 else 'FAIL (< 4.5)'}")
    if HEX.match(c.get("accent", "")) and HEX.match(c.get("fond", "")):
        r = contrast(c["accent"], c["fond"]); print(f"contraste accent/fond = {r}:1 {'PASS' if r >= 3 else 'FAIL (< 3)'}")
    for role, p in s["polices"].items():
        if p.get("famille") and not p.get("fichier") and not tokens(s).get("fonts-url") and p["famille"].lower() not in GENERIC_FONTS:
            print(f"note police {role} '{p['famille']}' sans fichier : chargée depuis Google Fonts au rendu (réseau requis). "
                  f"Hors Google Fonts ou hors ligne : style.py add {d.name} <fichier> --as police")
    if miss:
        print("manque : " + ", ".join(miss))
    if empty:
        print(f"STYLE.md : {len(empty)} lignes vides (ex. {', '.join(empty[:4])})")
    return not miss


def gfonts_url(s, fonts):
    """URL Google Fonts pour les polices nommées sans fichier ni design.fonts-url (sinon le rendu prend la police système)."""
    have = {fam for fam, _, _ in fonts}
    fams = {}
    for p in (s.get("polices") or {}).values():
        fam = p.get("famille")
        if fam and not p.get("fichier") and fam not in have and fam.lower() not in GENERIC_FONTS:
            fams.setdefault(fam, set()).add(int(p.get("graisse") or 400))
    if not fams:
        return ""
    parts = [f"family={f.replace(' ', '+')}:wght@{';'.join(str(w) for w in sorted(ws | {400, 600, 700}))}" for f, ws in fams.items()]
    return "https://fonts.googleapis.com/css2?" + "&".join(parts) + "&display=swap"


GENERIC_FONTS = {"system-ui", "sans-serif", "serif", "monospace", "-apple-system", "helvetica", "arial", "helvetica neue", "sf pro", "sf pro display"}


def css(s, fonts):
    v = [f"  --couleur-{k}: {x};" for k, x in s["couleurs"].items() if x]
    v += [f"  --police-{r}: '{p['famille']}', system-ui, sans-serif;" for r, p in s["polices"].items() if p.get("famille")]
    v += [f"  --titre-min: {s['texte']['titre_min_px']}px;", f"  --texte-min: {s['texte']['texte_min_px']}px;",
          f"  --logo-largeur: {s['logo']['largeur_px']}px;", f"  --logo-marge: {s['logo']['marge_px']}px;"]
    # Une valeur avec « ; » (ex. design.fonts-url, une URL Google Fonts) casserait le bloc : écrite en chaîne CSS
    v += [f"  --{k}: {json.dumps(x, ensure_ascii=False) if ';' in str(x) else x};" for k, x in tokens(s).items()]
    ff = "".join(f"@font-face {{ font-family: '{fam}'; src: url('{rel}'); font-weight: {w}; }}\n" for fam, rel, w in fonts)
    url = tokens(s).get("fonts-url") or gfonts_url(s, fonts)
    imp = f'@import url("{url}");\n' if url else ""
    return f"{imp}/* Généré par style.py depuis {s['nom']} v{s['version']} : ne pas éditer, modifier le style guide. */\n{ff}:root {{\n" + "\n".join(v) + "\n}\n"


def js(s):
    """style.js : le style.json exposé en window.STYLE (mouvement, sous-titres… lus par les presets de library/)."""
    return "window.STYLE = " + json.dumps(s, ensure_ascii=False, indent=1).replace("</", "<\\/") + ";\n"


def design_md(s):
    """design.md : les tokens du style dans un bloc ```tokens (une ligne `--clé: valeur`), lisible par l'agent et par les scripts."""
    lignes = "\n".join(f"--{k}: {v}" for k, v in tokens(s).items())
    return (f"# Design : {s.get('nom', '')}\n\nTokens CSS du style (générés par style.py, ne pas éditer : modifier `design` ou `couleurs` dans style.json).\n"
            f"Utiliser `var(--clé)` dans les scènes, aucune couleur en dur.\n\n```tokens\n{lignes}\n```\n")


def palette(s):
    """Couleurs hex du style : `couleurs` puis tokens couleur (dérivés compris), sans doublon. rgba(), var(), dégradés et transparent ignorés."""
    out = []
    for h in list((s.get("couleurs") or {}).values()) + list(tokens(s).values()):
        if hex_ok(h) and norm_hex(h) not in out:
            out.append(norm_hex(h))
    return out


def tokens_table(s):
    t, src = tokens(s, with_source=True)
    w = max(len(k) for k in t) + 2
    return "\n".join([f"{'token'.ljust(w)}| valeur | source"] + [f"{('--' + k).ljust(w)}| {v} | {src[k]}" for k, v in t.items()])


def apply(name, proj=None):
    d = sdir(name); s = load(d)
    p = projet.find(proj, fallback=False) if proj else projet.find(None, fallback=False)
    if not p:
        sys.exit("aucun projet ici : projet.py new \"nom\" --style " + d.name)
    dst = p / "3-montage" / "style"
    if dst.exists():
        shutil.rmtree(dst)
    dst.mkdir(parents=True)
    for sub in ("logos", "polices", "sons", "modeles"):
        if (d / sub).exists() and any((d / sub).iterdir()):
            shutil.copytree(d / sub, dst / sub)
    fonts = [(pp.get("famille"), pp.get("fichier"), pp.get("graisse", 400)) for pp in s["polices"].values() if pp.get("fichier")]
    (dst / "style.css").write_text(css(s, fonts), encoding="utf-8")
    (dst / "style.js").write_text(js(s), encoding="utf-8")
    (dst / "style.json").write_text(json.dumps(s, ensure_ascii=False, indent=2), encoding="utf-8")
    (dst / "design.md").write_text(design_md(s), encoding="utf-8")
    print(tokens_table(s))
    shutil.copy2(d / "STYLE.md", dst / "STYLE.md")
    pm = p / "PROJET.md"; txt = pm.read_text(encoding="utf-8")
    line = f"style: {d.name} (v{s['version']}) → " + ("livré" if is_bundled(d) else str(d))   # jamais de chemin du plugin
    txt = re.sub(r"^style:.*$", line, txt, flags=re.M) if re.search(r"^style:", txt, re.M) else txt.replace("\n## Brief", f"{line}\n\n## Brief", 1)
    pm.write_text(txt, encoding="utf-8")
    g = d / "glossaire.txt"
    if g.exists():
        shutil.copy2(g, p / "3-montage" / "glossaire.txt")
    return p, dst


def linked(path=None):
    """(projet, style lié dans PROJET.md ou None)."""
    p = projet.find(path, fallback=False) or projet.find(path)
    if not p:
        return None, None
    m = re.search(r"^style:\s*(\S+)", (p / "PROJET.md").read_text(encoding="utf-8"), re.M)
    return p, (m.group(1) if m and m.group(1) not in ("aucun", "-") else None)


def current(path=None):
    """(projet, style) ; sans style lié, le style par défaut `defaut`."""
    p, n = linked(path)
    return (p, n or "defaut") if p else (None, None)


def logo_colors(d, n=10):
    """Couleurs dominantes (hex) de chaque image du dossier logos/ de `d` (dossier d'un style ou 3-montage/style/)."""
    out = []
    for f in sorted((pathlib.Path(d) / "logos").glob("*")) if (pathlib.Path(d) / "logos").is_dir() else []:
        if f.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp"):
            try:
                out += [h for h, _ in image_palette(f, n, colors=32) if h not in out]
            except Exception:
                pass   # un logo illisible (SVG, fichier cassé) ne bloque pas le contrôle
    return out


def offpalette_pixels(px, hexes, core=None, tol=0.12, seg_tol=0.06):
    """Pixels (N×3, 0-255) hors palette. Dans la palette : à moins de `tol` (distance RGB / 441,7) d'une couleur de `hexes`
    (style + logo), ou à moins de `seg_tol` d'un segment ou d'un triangle entre deux ou trois couleurs de `core` (fond, accent, accent
    secondaire, texte : dégradés, lueurs, flous, fondus, bandes claires sur un dégradé). Les couleurs du logo n'ont que le test de point."""
    import numpy as np
    rgb = lambda hs: np.array([[int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in hs], float).reshape(-1, 3)
    pal, cor = rgb(hexes), rgb(core or [])
    px = np.asarray(px, float).reshape(-1, 3)
    if not len(px) or not len(pal):
        return px[:0]
    px = px[np.sqrt(((px[:, None, :] - pal[None]) ** 2).sum(-1)).min(1) >= tol * 441.7]   # hors couleurs seules
    lim = seg_tol * 441.7
    for i in range(len(cor)):
        for j in range(i + 1, len(cor)):
            if not len(px):
                return px
            ab = cor[j] - cor[i]; n2 = float(ab @ ab)
            if n2 == 0:
                continue
            t = np.clip(((px - cor[i]) @ ab) / n2, 0, 1)
            px = px[np.sqrt(((px - (cor[i] + t[:, None] * ab)) ** 2).sum(1)) >= lim]   # hors du segment i-j
    for i in range(len(cor)):   # triangles du noyau (mélanges à trois couleurs) : distance au plan si la projection est dans le triangle ; sinon les bords ci-dessus font foi
        for j in range(i + 1, len(cor)):
            for k in range(j + 1, len(cor)):
                if not len(px):
                    return px
                u, v = cor[j] - cor[i], cor[k] - cor[i]; w = px - cor[i]
                uu, uv, vv = float(u @ u), float(u @ v), float(v @ v); den = uu * vv - uv * uv
                if den < 1e-9:
                    continue   # trois couleurs alignées : déjà des segments
                wu, wv = w @ u, w @ v
                a, b = (vv * wu - uv * wv) / den, (uu * wv - uv * wu) / den
                n = np.cross(u, v); n /= np.linalg.norm(n)
                dist = np.abs(w @ n)
                px = px[~((a >= 0) & (b >= 0) & (a + b <= 1) & (dist < lim))]
    return px


def offpalette_share(px, hexes, core=None, **kw):
    """Part (0-1) des pixels hors palette : voir offpalette_pixels."""
    n = len(px.reshape(-1, 3)) if hasattr(px, 'reshape') else len(px)
    return len(offpalette_pixels(px, hexes, core, **kw)) / max(1, n)


def check_video(video, name=None, every=1.0, limit=0.03):
    """Part de l'image hors palette du style (fond compris), et les couleurs fautives. PASS si < 3 %.
    Palette = couleurs et tokens du style + couleurs du logo du style (écart < 0,12) ; les mélanges de fond, accent,
    accent secondaire et texte (dégradés, lueurs, flous, fondus ; écart < 0,06 d'un segment ou d'un triangle) comptent aussi ; pas ceux du logo."""
    import numpy as np, imageio.v3 as iio
    proj = None
    if not name:
        proj, name = current(video)
        if not name:
            sys.exit("pas de style lié : --style nom")
    d = sdir(name)
    s = load(d)
    ld = proj / "3-montage" / "style" if proj and (proj / "3-montage" / "style" / "logos").is_dir() else d
    pal = palette(s); hexes = pal + [h for h in logo_colors(ld) if h not in pal]
    tk = tokens(s); core = [norm_hex(tk[k]) for k in ('bg', 'accent', 'accent-2', 'text') if k in tk and hex_ok(tk[k])]
    fps = float(iio.immeta(video).get("fps", 30) or 30); step = max(1, int(fps * every))
    offs, bad = [], []
    for i, f in enumerate(iio.imiter(video)):
        if i % step:
            continue
        px = f[::4, ::4, :3].reshape(-1, 3)
        o = offpalette_pixels(px, hexes, core); n = len(px)
        offs.append(len(o) / n)
        if len(o):
            bad.append(o[:: max(1, len(o) // 2000)])
    m, worst = sum(offs) / max(1, len(offs)), max(offs) if offs else 0
    print(f"style {name} : {round(m*100, 1)} % de l'image hors palette en moyenne, pire image {round(worst*100, 1)} % ({len(offs)} images ; palette = style + logo, mélanges fond/accent/texte compris)")
    if bad and worst >= limit:
        from collections import Counter
        allb = (np.concatenate(bad) // 24 * 24 + 12).astype(int)
        top = Counter(map(tuple, allb)).most_common(3)
        print("couleurs hors palette les plus présentes : " + ", ".join("#%02X%02X%02X" % c for c, _ in top))
    print("PASS" if worst < limit else f"FAIL : plus de {int(limit*100)} % hors palette (footage réel : normal, à juger ; motion design : écart au style)")
    return worst < limit


if __name__ == "__main__":
    a = sys.argv[1:] or ["list"]; c = a[0]
    if c == "list":
        ss = all_styles()
        if not ss:
            print(f"aucun style dans {styles_root()} : style.py new \"nom\"")
        for d in ss:
            s = load(d); st = "livré" if is_bundled(d) else "validé" if "statut: validé" in (d / "STYLE.md").read_text(encoding="utf-8") else "brouillon"
            print(f"{d.name}\tv{s['version']}\t{st}\t{s['couleurs'].get('primaire') or '—'}\t{s['polices']['titre']['famille']}")
    elif c == "new":
        base = a[a.index("--from") + 1] if "--from" in a else None
        print(new(a[1], base))
    elif c == "add":
        kind = a[a.index("--as") + 1] if "--as" in a else None
        files = [x for i, x in enumerate(a[2:], 2) if x != "--as" and a[i - 1] != "--as"]
        print("\n".join(add(a[1], files, kind)))
    elif c == "palette":
        n = int(a[a.index("-n") + 1]) if "-n" in a else 5
        for h, r in image_palette(a[1], n):
            print(h, f"{int(r*100)} %")
    elif c == "css":
        if len(a) < 2:
            sys.exit("usage : style.py css <style>")
        s = load(sdir(a[1])); print(css(s, [(pp.get("famille"), pp.get("fichier"), pp.get("graisse", 400)) for pp in s["polices"].values() if pp.get("fichier")]), end="")
    elif c == "js":
        if len(a) < 2:
            sys.exit("usage : style.py js <style>")
        print(js(load(sdir(a[1]))), end="")
    elif c == "check":
        sys.exit(0 if check(a[1]) else 1)
    elif c == "apply":
        p, dst = apply(a[1], a[2] if len(a) > 2 else None); print(f"{p.name} ← style {a[1]} ({dst})")
    elif c == "current":
        p, n = linked(a[1] if len(a) > 1 else None)
        if n:
            print(f"{p} : style {n}")
        elif p:
            print(f"{p} : style defaut (par défaut : aucun style lié ; /video-style pour créer celui d'un client)")
        else:
            print("aucun projet : projet.py new \"nom\""); sys.exit(1)
    elif c == "check-video":
        sys.exit(0 if check_video(a[1], a[a.index("--style") + 1] if "--style" in a else None) else 1)
    elif c == "path":
        print(sdir(a[1]))
    elif c == "show":
        d = sdir(a[1]); print((d / "STYLE.md").read_text(encoding="utf-8")); print((d / "style.json").read_text(encoding="utf-8"))
    else:
        print(__doc__); sys.exit(1)
