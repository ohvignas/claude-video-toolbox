#!/usr/bin/env python3
"""Récupère une vidéo de référence depuis un lien ou un fichier, pour l'analyser (pas pour la republier).

  fetch_video.py <lien|fichier.mp4> [--out dossier] [--cookies-navigateur chrome|safari|firefox] [--max 1080]
Liens : YouTube (et Shorts), Instagram (Reels), Facebook, X / Twitter, TikTok, Vimeo, LinkedIn,
Dailymotion et ~1 800 autres sites via yt-dlp. Un fichier local est copié tel quel.
Sortie (défaut : 1-sources/references/<nom>/ du projet courant, sinon Projets video/References/<nom>/) :
  video.mp4      la vidéo (H.264/AAC si possible, 1080p max)
  source.json    lien, titre, auteur, plateforme, durée, date de récupération
Comptes privés ou contenus réservés (Instagram, Facebook) : --cookies-navigateur lit la session
du navigateur choisi, sur demande explicite de l'utilisateur seulement. Rien n'est jamais publié.
"""
import argparse, datetime, json, os, re, shutil, subprocess, sys, unicodedata
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)


def slug(s, n=48):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    s = re.sub(r"[^A-Za-z0-9]+", "-", s).strip("-").lower()
    return (s[:n].strip("-") or "reference")


def default_root():
    try:
        import projet
        r = projet.find(None, fallback=False)
        if r:
            return os.path.join(str(r), "1-sources", "references")
        return os.path.join(str(projet.root()), "References")
    except Exception:
        return os.path.join(os.path.expanduser("~/Movies/Projets video"), "References")


def is_url(s):
    return bool(re.match(r"^https?://", s.strip(), re.I))


def fetch(src, out=None, cookies=None, maxh=1080):
    """Renvoie (dossier, chemin vidéo, infos)."""
    now = datetime.datetime.now().isoformat(timespec="seconds")
    if not is_url(src):
        if not os.path.isfile(src):
            sys.exit(f"Fichier introuvable : {src}")
        name = slug(os.path.splitext(os.path.basename(src))[0])
        d = out or os.path.join(default_root(), name)
        os.makedirs(d, exist_ok=True)
        dst = os.path.join(d, "video" + os.path.splitext(src)[1].lower())
        if os.path.abspath(src) != os.path.abspath(dst):
            shutil.copy2(src, dst)
        info = {"source": os.path.abspath(src), "titre": os.path.basename(src), "plateforme": "fichier", "recupere": now}
    else:
        import yt_dlp
        base = {"quiet": True, "no_warnings": True, "noplaylist": True, "noprogress": True,
                "js_runtimes": {"deno": {}, "node": {}}}  # YouTube demande un moteur JavaScript : node est déjà installé
        if cookies:
            base["cookiesfrombrowser"] = (cookies,)
        with yt_dlp.YoutubeDL(base) as y:
            meta = y.extract_info(src, download=False)
        if meta.get("_type") == "playlist" and meta.get("entries"):
            meta = next(e for e in meta["entries"] if e)
        name = slug(f"{meta.get('extractor_key', 'web')}-{meta.get('title') or meta.get('id', '')}")
        d = out or os.path.join(default_root(), name)
        os.makedirs(d, exist_ok=True)
        opts = dict(base, outtmpl=os.path.join(d, "video.%(ext)s"), merge_output_format="mp4",
                    format=(f"bv*[height<={maxh}][vcodec^=avc1]+ba[ext=m4a]/bv*[height<={maxh}]+ba/"
                            f"b[height<={maxh}]/bv*+ba/b"))
        with yt_dlp.YoutubeDL(opts) as y:
            y.download([meta.get("webpage_url") or src])
        info = {"source": src, "titre": meta.get("title"), "auteur": meta.get("uploader") or meta.get("channel"),
                "plateforme": meta.get("extractor_key"), "id": meta.get("id"), "duree_s": meta.get("duration"),
                "publie": meta.get("upload_date"), "vues": meta.get("view_count"), "recupere": now}
    vids = [f for f in os.listdir(d) if f.startswith("video.") and not f.endswith((".part", ".json"))]
    if not vids:
        sys.exit("Téléchargement sans fichier vidéo : le lien est-il public ? (sinon --cookies-navigateur)")
    path = os.path.join(d, sorted(vids)[0])
    # Codec lisible partout (Gemini, imageio, navigateur) : H.264 + AAC en mp4.
    codec = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=codec_name",
                            "-of", "csv=p=0", path], capture_output=True, text=True).stdout.strip()
    if codec != "h264" or not path.endswith(".mp4"):
        mp4 = os.path.join(d, "video.mp4.tmp.mp4")
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", path, "-c:v", "libx264", "-preset", "fast", "-crf", "18",
                        "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", mp4], check=True)
        if path != os.path.join(d, "video.mp4"):
            os.remove(path)
        path = os.path.join(d, "video.mp4")
        os.replace(mp4, path)
    info["fichier"] = os.path.basename(path)
    info["usage"] = "référence d'analyse et d'inspiration, ne pas republier ni réutiliser ses images, sa musique ou son logo"
    json.dump(info, open(os.path.join(d, "source.json"), "w"), ensure_ascii=False, indent=1)
    return d, path, info


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("source", help="lien (YouTube, Instagram, X, TikTok, Facebook…) ou fichier vidéo")
    ap.add_argument("--out"); ap.add_argument("--cookies-navigateur", dest="cookies")
    ap.add_argument("--max", type=int, default=1080, help="hauteur max en px (défaut 1080)")
    a = ap.parse_args()
    d, path, info = fetch(a.source, a.out, a.cookies, a.max)
    dur = info.get("duree_s")
    print(f"{info.get('plateforme')} · {info.get('titre')} · {info.get('auteur') or ''} · {dur or '?'} s\n-> {path}")


if __name__ == "__main__":
    main()
