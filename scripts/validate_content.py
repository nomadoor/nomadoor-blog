#!/usr/bin/env python3

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path


IMAGE_RE = re.compile(r"!\[[^\]]*]\(([^)]+)\)")
STRONG_RE = re.compile(r"\*\*([^*\n]+?)\*\*")
CODE_IN_HEADING_RE = re.compile(r"^#{1,6}\s+.*(?:[A-Z]\d{1,2}::|Send,|run,|MEDIA_|LButton|RButton)")


def validate_missing_assets(content_dir: Path) -> list[str]:
    errors: list[str] = []
    for path in sorted(content_dir.glob("*.md")):
        text = path.read_text(encoding="utf-8")
        for src in IMAGE_RE.findall(text):
            if not src.startswith("/assets/"):
                continue
            target = Path("src") / src.lstrip("/")
            if not target.exists():
                errors.append(f"{path}: missing asset {src}")
    return errors


def validate_bold_spacing(content_dir: Path) -> list[str]:
    errors: list[str] = []
    for path in sorted(content_dir.glob("*.md")):
        for lineno, line in enumerate(path.read_text(encoding="utf-8").splitlines(), start=1):
            for match in STRONG_RE.finditer(line):
                before = line[match.start() - 1] if match.start() > 0 else ""
                after = line[match.end()] if match.end() < len(line) else ""
                if (before and not before.isspace()) or (after and not after.isspace()):
                    errors.append(f"{path}:{lineno}: bold marker should have surrounding spaces")
                    break
    return errors


def validate_extensionless_assets(assets_dir: Path) -> list[str]:
    errors: list[str] = []
    for path in sorted(assets_dir.rglob("*")):
        if path.is_file() and "." not in path.name:
            errors.append(f"{path}: asset has no extension")
    return errors


def validate_code_in_headings(content_dir: Path) -> list[str]:
    errors: list[str] = []
    for path in sorted(content_dir.glob("*.md")):
        in_code = False
        for lineno, line in enumerate(path.read_text(encoding="utf-8").splitlines(), start=1):
            if line.startswith("```"):
                in_code = not in_code
                continue
            if not in_code and CODE_IN_HEADING_RE.search(line):
                errors.append(f"{path}:{lineno}: code-like text found in heading")
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate migrated Markdown content.")
    parser.add_argument("--content-dir", type=Path, default=Path("src/content/ja"))
    parser.add_argument("--assets-dir", type=Path, default=Path("src/assets/images"))
    args = parser.parse_args()

    errors = [
        *validate_missing_assets(args.content_dir),
        *validate_bold_spacing(args.content_dir),
        *validate_extensionless_assets(args.assets_dir),
        *validate_code_in_headings(args.content_dir),
    ]
    if errors:
        for error in errors:
            print(error, file=sys.stderr)
        return 1

    print("content ok")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
