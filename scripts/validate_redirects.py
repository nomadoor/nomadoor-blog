#!/usr/bin/env python3

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path
from urllib.parse import unquote


def front_matter_slug(markdown: str) -> str:
    match = re.search(r'^slug:\s*["\']?(.+?)["\']?\s*$', markdown, re.MULTILINE)
    return match.group(1).strip() if match else ""


def site_urls(content_dir: Path) -> set[str]:
    urls: set[str] = set()
    for path in content_dir.glob("*.md"):
        slug = front_matter_slug(path.read_text(encoding="utf-8"))
        if slug:
            urls.add(f"/ja/{slug.strip('/')}/")
    return urls


def parse_redirects(path: Path) -> list[tuple[int, str, str, str]]:
    redirects: list[tuple[int, str, str, str]] = []
    for lineno, line in enumerate(path.read_text(encoding="utf-8").splitlines(), start=1):
        stripped = line.strip()
        if not stripped or stripped.startswith("#"):
            continue
        parts = stripped.split()
        if len(parts) < 2:
            redirects.append((lineno, stripped, "", ""))
            continue
        status = parts[2] if len(parts) >= 3 else ""
        redirects.append((lineno, parts[0], parts[1], status))
    return redirects


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate static redirect definitions.")
    parser.add_argument("--content-dir", type=Path, default=Path("src/content/ja"))
    parser.add_argument("--redirects", type=Path, default=Path("src/_redirects"))
    args = parser.parse_args()

    urls = site_urls(args.content_dir)
    seen: dict[str, int] = {}
    errors: list[str] = []

    for lineno, source, target, status in parse_redirects(args.redirects):
        if not target:
            errors.append(f"line {lineno}: invalid redirect line")
            continue
        if source in seen:
            errors.append(f"line {lineno}: duplicate source {source} already defined on line {seen[source]}")
        seen[source] = lineno
        if source == target:
            errors.append(f"line {lineno}: self redirect {source}")
        if status and status not in {"301", "302", "200", "404"}:
            errors.append(f"line {lineno}: unexpected status {status}")
        if target.startswith("/ja/") and unquote(target) not in urls and unquote(target) != "/ja/":
            errors.append(f"line {lineno}: target does not exist {target}")

    if errors:
        for error in errors:
            print(error, file=sys.stderr)
        return 1

    print(f"redirects={len(seen)} ok")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
