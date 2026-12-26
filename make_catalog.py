#!/usr/bin/env python3
"""Builds catalog.json from a folder of albums.
Folder layout:  music/<album-id>/01 Track name.mp3 ... and optional cover.jpg/cover.webp
Usage: python3 make_catalog.py music "https://YOUR-BUCKET-URL/mp3/" "Your Name" "My Music"
Needs: pip install mutagen   (to read durations)"""
import sys, os, json, re
from mutagen.mp3 import MP3
src, base, artist, title = sys.argv[1:5]
albums = []
for d in sorted(os.listdir(src)):
    p = os.path.join(src, d)
    if not os.path.isdir(p): continue
    tracks = []
    for f in sorted(os.listdir(p)):
        if f.lower().endswith(".mp3"):
            name = re.sub(r"^\d+[\s._-]*", "", os.path.splitext(f)[0])
            tracks.append({"title": name, "file": f"{d}/{f}", "dur": int(MP3(os.path.join(p, f)).info.length)})
    if not tracks: continue
    cover = next((c for c in ("cover.webp", "cover.jpg", "cover.png") if os.path.exists(os.path.join(p, c))), None)
    al = {"id": d, "title": d.replace("-", " ").title(), "sub": "", "year": "", "tracks": tracks}
    if cover: al["cover"] = f"{d}/{cover}"
    albums.append(al)
json.dump({"title": title, "artist": artist, "base": base, "albums": albums}, open("catalog.json", "w"), ensure_ascii=False, indent=1)
print(len(albums), "albums written to catalog.json. Edit titles, years and subtitles by hand.")
