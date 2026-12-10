#!/usr/bin/env python3
"""Sube la versión del juego y actualiza todos los puntos de cache-busting.

Uso:
    python3 tools/bump_version.py "resumen del cambio"
    python3 tools/bump_version.py --minor "nueva función grande"
    python3 tools/bump_version.py --major "cambio incompatible"
"""
from __future__ import annotations

import datetime as _dt
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
VERSION_JS = ROOT / "src" / "version.js"
VERSION_MD = ROOT / "VERSION.md"
INDEX_HTML = ROOT / "index.html"

SEMVER_RE = re.compile(r"(\d+)\.(\d+)\.(\d+)")


def read_current() -> tuple[int, int, int]:
    text = VERSION_JS.read_text(encoding="utf-8")
    match = re.search(r'APP_VERSION\s*=\s*"(\d+)\.(\d+)\.(\d+)"', text)
    if not match:
        raise SystemExit("No se pudo leer APP_VERSION de src/version.js")
    return tuple(int(x) for x in match.groups())  # type: ignore[return-value]


def bump(version: tuple[int, int, int], kind: str) -> tuple[int, int, int]:
    major, minor, patch = version
    if kind == "major":
        return major + 1, 0, 0
    if kind == "minor":
        return major, minor + 1, 0
    return major, minor, patch + 1


def replace_cache_busting(files: list[pathlib.Path], new_version: str) -> None:
    pattern = re.compile(r"\?v=\d+\.\d+\.\d+")
    for path in files:
        text = path.read_text(encoding="utf-8")
        updated = pattern.sub(f"?v={new_version}", text)
        if updated != text:
            path.write_text(updated, encoding="utf-8")


def main() -> None:
    args = [a for a in sys.argv[1:]]
    kind = "patch"
    for flag in ("--major", "--minor"):
        if flag in args:
            kind = flag[2:]
            args.remove(flag)
    message = " ".join(args).strip() or "Cambio sin descripción"
    today = _dt.date.today().isoformat()

    old_version = read_current()
    new_version = bump(old_version, kind)
    old_str = ".".join(map(str, old_version))
    new_str = ".".join(map(str, new_version))
    label = f"Alpha {new_str}"

    version_js = VERSION_JS.read_text(encoding="utf-8")
    version_js = re.sub(r'APP_VERSION\s*=\s*"[^"]+"', f'APP_VERSION = "{new_str}"', version_js)
    version_js = re.sub(r'APP_VERSION_LABEL\s*=\s*"[^"]+"', f'APP_VERSION_LABEL = "{label}"', version_js)
    version_js = re.sub(r'APP_BUILD\s*=\s*"[^"]+"', f'APP_BUILD = "{today}"', version_js)
    VERSION_JS.write_text(version_js, encoding="utf-8")

    markdown = VERSION_MD.read_text(encoding="utf-8")
    markdown = re.sub(r"Versión actual: \*\*[^*]+\*\* — [^\n]+",
                      f"Versión actual: **{new_str}** — {label}", markdown)
    markdown = re.sub(r"Última actualización: \d{4}-\d{2}-\d{2}",
                      f"Última actualización: {today}", markdown)
    entry = f"### {new_str} — {today}\n- {message}\n\n"
    if "## Historial\n" in markdown:
        markdown = markdown.replace("## Historial\n", "## Historial\n\n" + entry, 1)
    else:
        markdown += "\n## Historial\n\n" + entry
    VERSION_MD.write_text(markdown, encoding="utf-8")

    if INDEX_HTML.exists():
        html = INDEX_HTML.read_text(encoding="utf-8")
        html = re.sub(r'(<meta name="app-version" content=")[^"]*(")',
                      rf"\g<1>{new_str}\g<2>", html)
        INDEX_HTML.write_text(html, encoding="utf-8")

    files = [INDEX_HTML, *sorted((ROOT / "src").glob("*.js"))]
    replace_cache_busting(files, new_str)

    print(f"Versión actualizada: {old_str} → {new_str} ({label})")
    print(f"Registrado en VERSION.md: {message}")


if __name__ == "__main__":
    main()
