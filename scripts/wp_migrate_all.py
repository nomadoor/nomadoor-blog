#!/usr/bin/env python3

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path
from urllib.parse import quote, unquote, urlparse

from wp_xml_to_markdown import (
    NS,
    download_images,
    image_urls_for,
    markdown_for,
    parse_items,
)


REDIRECT_HEADER = "# WordPress migration redirects"


def front_matter_slug(markdown: str) -> str:
    match = re.search(r'^slug:\s*["\']?(.+?)["\']?\s*$', markdown, re.MULTILINE)
    return match.group(1).strip() if match else ""


def existing_posts(content_dir: Path) -> dict[str, Path]:
    values: dict[str, Path] = {}
    for path in sorted(content_dir.glob("*.md")):
        slug = front_matter_slug(path.read_text(encoding="utf-8"))
        if slug:
            values[slug] = path
    return values


def safe_markdown_path(content_dir: Path, slug: str) -> Path:
    name = slug.strip().replace("/", "-") or "post"
    return content_dir / f"{name}.md"


def redirect_source(item) -> str:
    link = item.findtext("link", default="")
    path = urlparse(link).path
    if path:
        return path if path.startswith("/") else f"/{path}"

    slug = item.findtext("wp:post_name", default="", namespaces=NS)
    return f"/{slug.strip('/')}/"


def has_redirect_whitespace(value: str) -> bool:
    return any(char.isspace() for char in value)


def redirect_sources(item) -> list[str]:
    source = redirect_source(item)
    decoded = unquote(source)
    sources: list[str] = []
    if decoded != source and not has_redirect_whitespace(decoded):
        sources.append(decoded)
    sources.append(source)
    return sources


def redirect_target(slug: str) -> str:
    raw = f"/ja/{slug.strip('/')}/"
    if has_redirect_whitespace(raw):
        return f"/ja/{quote(slug.strip('/'))}/"
    return raw


def redirect_targets(slug: str) -> list[str]:
    raw = f"/ja/{slug.strip('/')}/"
    encoded = f"/ja/{quote(slug.strip('/'))}/"
    if has_redirect_whitespace(raw) or raw == encoded:
        return [encoded]
    return [raw, encoded]


def read_redirect_prefix(path: Path) -> list[str]:
    if not path.exists():
        return []
    lines = path.read_text(encoding="utf-8").splitlines()
    if REDIRECT_HEADER in lines:
        return lines[: lines.index(REDIRECT_HEADER)]
    return lines


def write_redirects(path: Path, entries: list[tuple[str, str]]) -> None:
    generated_sources = {source for source, _ in entries}
    prefix = []
    for line in read_redirect_prefix(path):
        parts = line.split()
        if not parts or parts[0] in generated_sources:
            continue
        prefix.append(line)
    seen: set[str] = set()
    lines = prefix + ["", REDIRECT_HEADER]
    for source, target in entries:
        if source in seen or source == target:
            continue
        seen.add(source)
        lines.append(f"{source} {target} 301")
    path.write_text("\n".join(lines).rstrip() + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="Migrate all published WordPress posts.")
    parser.add_argument("xml_path", type=Path)
    parser.add_argument("--content-dir", type=Path, default=Path("src/content/ja"))
    parser.add_argument("--assets-root", type=Path, default=Path("src/assets/images"))
    parser.add_argument("--redirects", type=Path, default=Path("src/_redirects"))
    parser.add_argument("--skip-existing", action="store_true", default=True)
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()

    attachments, posts = parse_items(args.xml_path)
    args.content_dir.mkdir(parents=True, exist_ok=True)
    args.assets_root.mkdir(parents=True, exist_ok=True)

    existing = existing_posts(args.content_dir)
    redirects: list[tuple[str, str]] = []
    failures: list[str] = []
    created = 0
    skipped = 0

    for item in posts:
        slug = unquote(item.findtext("wp:post_name", default="", namespaces=NS))
        if not slug or slug == "__trashed":
            skipped += 1
            continue

        targets = redirect_targets(slug)
        for index, source in enumerate(redirect_sources(item)):
            target = targets[min(index, len(targets) - 1)]
            redirects.append((source, target))

        output_path = existing.get(slug) or safe_markdown_path(args.content_dir, slug)
        if output_path.exists() and args.skip_existing and not args.force:
            skipped += 1
            continue

        try:
            markdown = markdown_for(item, attachments)
            output_path.write_text(markdown, encoding="utf-8")
            image_urls = image_urls_for(item, attachments)
            if image_urls:
                download_images(image_urls, args.assets_root / slug)
            created += 1
        except Exception as exc:
            failures.append(f"{slug}: {exc}")

    write_redirects(args.redirects, redirects)

    print(f"posts={len(posts)} created={created} skipped={skipped} redirects={len(redirects)}")
    if failures:
        print("Failures:", file=sys.stderr)
        for failure in failures:
            print(f"- {failure}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
