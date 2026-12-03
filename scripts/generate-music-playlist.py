#!/usr/bin/env python3
"""Verify local MP3s against an R2 inventory and export explicitly approved tracks."""

import argparse
import csv
import hashlib
import json
import re
import unicodedata
from pathlib import Path
from urllib.parse import quote, urlsplit

from mutagen.id3 import ID3, ID3NoHeaderError

NUMBERED_NAME = re.compile(r"^(\d+) - (.+?) - (.+)$")
PREFIX = "touhou/"
DEFAULT_COVER = "../images/taichi.png"


def digests(path):
    md5 = hashlib.md5(usedforsecurity=False)
    sha256 = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            md5.update(block)
            sha256.update(block)
    return md5.hexdigest(), sha256.hexdigest()


def metadata(path, artist, title):
    try:
        tags = ID3(path)
    except ID3NoHeaderError:
        tags = {}

    def text(field, fallback):
        tag = tags.get(field)
        if not tag:
            return fallback
        candidate = " / ".join(value.strip() for value in tag.text if value.strip())
        if not candidate or any(char == "\ufffd" or unicodedata.category(char) in {"Cc", "Cs"} for char in candidate):
            return fallback
        return candidate

    return text("TIT2", title), text("TPE1", artist)


def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(path.suffix + ".tmp")
    temporary.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")
    temporary.replace(path)


def main():
    root = Path(__file__).resolve().parents[1]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("local", type=Path)
    parser.add_argument("inventory", type=Path, help="rclone lsjson --recursive --files-only --hash --hash-type MD5")
    parser.add_argument("--audit", type=Path, help="Local CSV with all files, including private ones")
    parser.add_argument("--approvals", type=Path, help="Private JSON mapping approved relative paths to SHA-256")
    parser.add_argument("--authorize-current-inventory", action="store_true",
                        help="Explicitly publish every MP3 in the verified inventory")
    parser.add_argument("--public-base", help="HTTPS origin of the Worker")
    parser.add_argument("--preview", action="store_true", help="Permit a loopback HTTP origin for local tests")
    parser.add_argument("--playlist", type=Path, default=root / "static/music/playlist.json")
    parser.add_argument("--worker-allowlist", type=Path, default=root / "music-worker/allowed-tracks.json")
    args = parser.parse_args()

    if args.authorize_current_inventory and args.approvals:
        parser.error("use either --approvals or --authorize-current-inventory")
    if args.approvals or args.authorize_current_inventory:
        base = urlsplit(args.public_base or "")
        local_preview = args.preview and base.scheme == "http" and base.hostname in {"localhost", "127.0.0.1"}
        if (base.scheme != "https" and not local_preview) or not base.hostname or base.username is not None \
                or base.path not in ("", "/") or base.query or base.fragment:
            parser.error("approved tracks require an HTTPS Worker origin")
    approvals = json.loads(args.approvals.read_text()) if args.approvals else {}
    inventory = json.loads(args.inventory.read_text())
    objects = {row["Path"]: row for row in inventory}
    paths = {file.relative_to(args.local).as_posix(): file for file in args.local.rglob("*")
             if file.is_file() and not any(part.startswith(".") for part in file.relative_to(args.local).parts)}
    if len(objects) != len(inventory) or paths.keys() != objects.keys():
        raise SystemExit(f"Inventory mismatch: {len(paths.keys() - objects.keys())} local-only, "
                         f"{len(objects.keys() - paths.keys())} R2-only objects")

    audit = []
    songs = []
    for name, file in sorted(paths.items()):
        obj = objects[name]
        md5, sha256 = digests(file)
        if obj["Size"] != file.stat().st_size or (obj.get("Hashes", {}).get("md5") or "").lower() != md5:
            raise SystemExit(f"Content verification failed for {name}")
        entry = {"filename": name, "bytes": obj["Size"], "md5": md5, "sha256": sha256, "verified": "yes"}
        audit.append(entry)
        if file.suffix.lower() != ".mp3":
            continue
        match = NUMBERED_NAME.fullmatch(file.stem)
        if not match:
            raise SystemExit(f"Numbered playlist filename expected: {name}")
        order, artist, title = match.groups()
        title, artist = metadata(file, artist, title)
        approved = args.authorize_current_inventory or approvals.get(name) == sha256
        entry.update(position=int(order), name=title, artist=artist, approved="yes" if approved else "no")
        songs.append((int(order), name, entry, approved))

    songs.sort()
    if [row[0] for row in songs] != list(range(1, len(songs) + 1)):
        raise SystemExit("Numbered tracks must be unique and contiguous")
    if approvals.keys() - {name for _, name, _, approved in songs if approved}:
        raise SystemExit("An approved track is missing or its SHA-256 has changed")

    playlist = []
    allowlist = {}
    for order, name, entry, approved in songs:
        if not approved:
            continue
        key = PREFIX + name
        url = args.public_base.rstrip("/") + "/audio/" + quote(key, safe="/")
        playlist.append({"id": str(order), "name": entry["name"], "artist": entry["artist"],
                         "url": url, "cover": DEFAULT_COVER})
        allowlist[key] = {"size": entry["bytes"], "etag": entry["md5"]}

    write_json(args.playlist, playlist)
    write_json(args.worker_allowlist, allowlist)
    if args.audit:
        with args.audit.open("w", encoding="utf-8-sig", newline="") as stream:
            writer = csv.DictWriter(stream, fieldnames=("position", "name", "artist", "filename", "bytes",
                                                        "md5", "sha256", "verified", "approved"))
            writer.writeheader()
            writer.writerows(sorted(audit, key=lambda row: row.get("position", 0)))
    print(f"Verified {len(audit)} R2 objects, {len(songs)} MP3 tracks, {len(playlist)} approved entries.")


if __name__ == "__main__":
    main()
