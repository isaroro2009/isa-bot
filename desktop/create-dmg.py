"""Create a UDIF DMG from an existing .app, preserving modes and symlinks.

Requires mkfs.hfsplus (hfsprogs), hfsplus and dmg (libdmg-hfsplus).
Usage: python3 create-dmg.py APP OUTPUT --mkfs PATH --hfs PATH --dmg PATH
On macOS prefer hdiutil; validate final installers on macOS before release.
"""
import argparse
import os
from pathlib import Path
import stat
import subprocess
import tempfile


def run(*args):
    subprocess.run([str(arg) for arg in args], check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("app", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--mkfs", default="mkfs.hfsplus")
    parser.add_argument("--hfs", default="hfsplus")
    parser.add_argument("--dmg", default="dmg")
    args = parser.parse_args()
    app = args.app.resolve()
    if not app.is_dir() or app.suffix != ".app":
        parser.error("Expected an existing .app bundle")
    entries = [app, *app.rglob("*")]
    size = sum(p.lstat().st_size for p in entries if p.is_file() and not p.is_symlink())
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="isahaven-dmg-") as temp:
        image = Path(temp) / "disk.hfs"
        with image.open("wb") as f:
            f.truncate(max(128 * 1024**2, size + 64 * 1024**2))
        run(args.mkfs, "-v", "IsaHaven", image)
        # Never use addall: upstream follows symlinks and drops executable modes.
        for p in sorted(entries, key=lambda p: (len(p.parts), str(p))):
            dest = "/" + str(p.relative_to(app.parent))
            if p.is_symlink():
                run(args.hfs, image, "symlink", dest, os.readlink(p))
            elif p.is_dir():
                run(args.hfs, image, "mkdir", dest)
                run(args.hfs, image, "chmod", format(stat.S_IMODE(p.stat().st_mode), "o"), dest)
            else:
                run(args.hfs, image, "add", p, dest)
                run(args.hfs, image, "chmod", format(stat.S_IMODE(p.stat().st_mode), "o"), dest)
        run(args.hfs, image, "symlink", "/Applications", "/Applications")
        run(args.dmg, "build", image, args.output.resolve())
    with args.output.open("rb") as f:
        f.seek(-512, os.SEEK_END)
        if f.read(4) != b"koly":
            raise RuntimeError("Output is not a UDIF DMG")


if __name__ == "__main__":
    main()