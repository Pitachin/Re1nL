#!/usr/bin/env python3
"""Attach verified, approved R2 covers without changing existing audio URLs."""

import argparse
import json
from pathlib import Path
from urllib.parse import quote, unquote, urlsplit

DEFAULT_COVER = "../images/taichi.png"


def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(path.suffix + ".tmp")
    temporary.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    temporary.replace(path)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("playlist", type=Path)
    parser.add_argument("album_art", type=Path, help="Cross-verified track-to-album matches and approved images")
    parser.add_argument("cover_inventory", type=Path, help="rclone lsjson covers inventory, including MD5")
    parser.add_argument("--cover-base", required=True, help="Origin for the verified Worker /covers/ route")
    parser.add_argument("--preview", action="store_true", help="Allow local HTTP for tests")
    parser.add_argument("--output", type=Path, help="Defaults to updating the input playlist")
    parser.add_argument("--worker-covers", type=Path, required=True)
    args = parser.parse_args()

    origin = urlsplit(args.cover_base)
    preview = args.preview and origin.scheme == "http" and origin.hostname in {"localhost", "127.0.0.1"}
    if ((origin.scheme != "https" and not preview) or not origin.hostname or origin.username is not None
            or origin.path not in ("", "/") or origin.query or origin.fragment):
        parser.error("cover base must be an HTTPS origin")

    playlist = json.loads(args.playlist.read_text())
    catalog = json.loads(args.album_art.read_text())
    matches = {str(row["position"]): row for row in catalog["matches"]}
    remote = {row["Path"]: row for row in json.loads(args.cover_inventory.read_text())}
    images = {image["key"]: image for image in catalog["images"].values() if image["status"] == "ready"}
    allowed = {}
    available = 0
    for track in playlist:
        row = matches.get(track["id"])
        pathname = unquote(urlsplit(track["url"]).path)
        if (row is None
                or pathname not in ("/audio/touhou/" + row["filename"], "/" + row["filename"])):
            raise SystemExit(f"Audio object does not match original song at position {track['id']}")
        key = row["cover_key"]
        track["cover"] = DEFAULT_COVER
        if row["qualified"]:
            track["album"] = row["album"]
            track["albumId"] = row["album_id"]
        if not key:
            continue
        if key != f"covers/album_{row['album_id']}.jpg" or not row["album_id"].isdecimal():
            raise SystemExit(f"Invalid album image key at position {track['id']}")
        image = images[key]
        obj = remote.get(key.removeprefix("covers/"))
        if obj is None or obj["Size"] != image["size"] or obj.get("Hashes", {}).get("md5") != image["etag"]:
            raise SystemExit(f"R2 image missing or differs: {key}")
        track["cover"] = args.cover_base.rstrip("/") + "/" + quote(key, safe="/")
        allowed[key] = {"size": image["size"], "etag": image["etag"]}
        available += 1

    write_json(args.output or args.playlist, playlist)
    write_json(args.worker_covers, allowed)
    print(f"{available}/{len(playlist)} tracks have verified artwork from {len(allowed)} albums.")


if __name__ == "__main__":
    main()
