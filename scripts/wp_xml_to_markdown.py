#!/usr/bin/env python3

from __future__ import annotations

import argparse
import html
import re
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import urlopen
from urllib.parse import unquote, urlparse


NS = {
    "content": "http://purl.org/rss/1.0/modules/content/",
    "wp": "http://wordpress.org/export/1.2/",
}


def clean_text(value: str) -> str:
    value = html.unescape(value.replace("\xa0", " "))
    value = re.sub(r"\s+", " ", value)
    return value.strip()


def quote_yaml(value: str) -> str:
    return '"' + value.replace("\\", "\\\\").replace('"', '\\"') + '"'


def attachment_filename(url: str) -> str:
    path = urlparse(url).path
    filename = Path(path).name
    return filename or "image"


class MarkdownRenderer(HTMLParser):
    def __init__(self, slug: str):
        super().__init__(convert_charrefs=True)
        self.slug = slug
        self.chunks: list[str] = []
        self.link_href: str | None = None
        self.link_text_started = False
        self.figure_depth = 0
        self.figure_image: str | None = None
        self.figure_link_href: str | None = None
        self.figure_caption: str = ""
        self.figure_caption_active = False
        self.list_stack: list[str] = []
        self.li_buffer: list[str] | None = None

    def render(self, source: str) -> str:
        self.feed(source)
        self.close()
        text = "".join(self.chunks)
        text = re.sub(r"\[\[([^\]]+)\]\(([^)]+)\)", r"[\1](\2)", text)
        text = re.sub(r"\n{3,}", "\n\n", text)
        return text.strip() + "\n"

    def push(self, text: str) -> None:
        if self.li_buffer is not None:
            self.li_buffer.append(text)
        elif self.figure_caption_active:
            self.figure_caption += text
        else:
            self.chunks.append(text)

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attr = dict(attrs)
        if tag in {"p", "blockquote"}:
            self.push("\n\n")
            return
        if tag in {"h1", "h2", "h3", "h4", "h5", "h6"}:
            level = int(tag[1])
            self.push(f"\n\n{'#' * level} ")
            return
        if tag in {"strong", "b"}:
            self.push("**")
            return
        if tag in {"em", "i"}:
            self.push("*")
            return
        if tag == "br":
            self.push("  \n")
            return
        if tag == "a":
            self.link_href = attr.get("href")
            self.link_text_started = False
            if self.figure_depth:
                self.figure_link_href = self.link_href
            return
        if tag == "ul":
            self.list_stack.append("ul")
            self.push("\n")
            return
        if tag == "ol":
            self.list_stack.append("ol")
            self.push("\n")
            return
        if tag == "li":
            self.li_buffer = []
            return
        if tag == "figure":
            self.figure_depth += 1
            self.figure_image = None
            self.figure_caption = ""
            return
        if tag == "figcaption":
            self.figure_caption_active = True
            return
        if tag == "img":
            src = attr.get("src") or ""
            alt = clean_text(attr.get("alt") or "")
            target_url = self.figure_link_href or src
            target = f"/assets/images/{self.slug}/{attachment_filename(target_url)}"
            image_md = f"![{alt}]({target})"
            if self.figure_depth:
                self.figure_image = image_md
            else:
                self.push(f"\n\n{image_md}\n")

    def handle_endtag(self, tag: str) -> None:
        if tag in {"strong", "b"}:
            self.push("**")
            return
        if tag in {"em", "i"}:
            self.push("*")
            return
        if tag == "a":
            href = self.link_href or ""
            if not self.figure_depth and self.link_text_started:
                self.push(f"]({href})")
            self.link_href = None
            self.link_text_started = False
            return
        if tag == "li":
            item = clean_text("".join(self.li_buffer or []))
            self.li_buffer = None
            if not item:
                return
            prefix = "1. " if self.list_stack and self.list_stack[-1] == "ol" else "- "
            self.push(f"{prefix}{item}\n")
            return
        if tag in {"ul", "ol"}:
            if self.list_stack:
                self.list_stack.pop()
            self.push("\n")
            return
        if tag == "figcaption":
            self.figure_caption_active = False
            return
        if tag == "figure":
            self.figure_depth = max(0, self.figure_depth - 1)
            if self.figure_image:
                caption = clean_text(self.figure_caption)
                line = self.figure_image if not caption else f"{self.figure_image}\n*{caption}*"
                self.push(f"\n\n{line}\n")
            self.figure_image = None
            self.figure_link_href = None
            self.figure_caption = ""

    def handle_data(self, data: str) -> None:
        if not data.strip():
            return
        if self.link_href and not self.figure_depth and not self.link_text_started:
            self.push("[")
            self.link_text_started = True
        self.push(clean_text(data))


class MediaCollector(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.urls: list[str] = []
        self.figure_depth = 0
        self.figure_link_href: str | None = None

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attr = dict(attrs)
        if tag == "figure":
            self.figure_depth += 1
            self.figure_link_href = None
            return
        if tag == "a" and self.figure_depth:
            self.figure_link_href = attr.get("href")
            return
        if tag == "img":
            candidate = self.figure_link_href or attr.get("src")
            if candidate and candidate not in self.urls:
                self.urls.append(candidate)

    def handle_endtag(self, tag: str) -> None:
        if tag == "figure":
            self.figure_depth = max(0, self.figure_depth - 1)
            if self.figure_depth == 0:
                self.figure_link_href = None


def parse_items(xml_path: Path) -> tuple[dict[str, ET.Element], list[ET.Element]]:
    root = ET.parse(xml_path).getroot()
    channel = root.find("channel")
    if channel is None:
        raise ValueError("channel element not found")

    attachments: dict[str, ET.Element] = {}
    posts: list[ET.Element] = []

    for item in channel.findall("item"):
        post_type = item.findtext("wp:post_type", namespaces=NS)
        post_id = item.findtext("wp:post_id", namespaces=NS)
        if post_type == "attachment" and post_id:
            attachments[post_id] = item
        elif post_type == "post" and item.findtext("wp:status", namespaces=NS) == "publish":
            posts.append(item)

    return attachments, posts


def find_post(posts: list[ET.Element], selector: str) -> ET.Element:
    selector_lower = selector.lower()
    for item in posts:
        title = item.findtext("title", default="")
        slug = item.findtext("wp:post_name", default="", namespaces=NS)
        if title == selector or slug == selector or title.lower() == selector_lower or slug.lower() == selector_lower:
            return item
    raise ValueError(f"post not found: {selector}")


def tags_for(item: ET.Element) -> list[str]:
    values: list[str] = []
    seen: set[str] = set()
    for category in item.findall("category"):
        domain = category.attrib.get("domain")
        if domain not in {"post_tag", "category"}:
            continue
        nicename = unquote(category.attrib.get("nicename", "")).strip()
        name = clean_text(category.text or "")
        value = nicename or name
        if not value:
            continue
        lowered = value.lower()
        if lowered in seen:
            continue
        seen.add(lowered)
        values.append(value)
    return values


def thumbnail_url_for(item: ET.Element, attachments: dict[str, ET.Element]) -> str:
    thumbnail_id = ""
    for meta in item.findall("wp:postmeta", NS):
        key = meta.findtext("wp:meta_key", default="", namespaces=NS)
        if key == "_thumbnail_id":
            thumbnail_id = meta.findtext("wp:meta_value", default="", namespaces=NS)
            break

    if not thumbnail_id or thumbnail_id not in attachments:
        return ""

    attachment = attachments[thumbnail_id]
    return attachment.findtext("wp:attachment_url", default="", namespaces=NS)


def image_urls_for(item: ET.Element, attachments: dict[str, ET.Element]) -> list[str]:
    content = item.findtext("content:encoded", default="", namespaces=NS)
    collector = MediaCollector()
    collector.feed(content)
    collector.close()

    urls: list[str] = []
    thumbnail_url = thumbnail_url_for(item, attachments)
    if thumbnail_url:
        urls.append(thumbnail_url)

    for url in collector.urls:
        if url not in urls:
            urls.append(url)
    return urls


def download_images(urls: list[str], assets_dir: Path) -> list[Path]:
    assets_dir.mkdir(parents=True, exist_ok=True)
    saved_paths: list[Path] = []
    for url in urls:
        filename = attachment_filename(url)
        target = assets_dir / filename
        with urlopen(url) as response:
            target.write_bytes(response.read())
        saved_paths.append(target)
    return saved_paths


def markdown_for(item: ET.Element, attachments: dict[str, ET.Element]) -> str:
    title = clean_text(item.findtext("title", default=""))
    date = item.findtext("wp:post_date", default="", namespaces=NS)[:10]
    slug = unquote(item.findtext("wp:post_name", default="", namespaces=NS))
    content = item.findtext("content:encoded", default="", namespaces=NS)
    content = re.sub(r"<em>\s*</em>", "", content, flags=re.IGNORECASE)
    content = re.sub(r"<i>\s*</i>", "", content, flags=re.IGNORECASE)
    content = re.sub(r"<strong>\s*</strong>", "", content, flags=re.IGNORECASE)
    content = re.sub(r"<b>\s*</b>", "", content, flags=re.IGNORECASE)
    renderer = MarkdownRenderer(slug)
    body = renderer.render(content)
    tags = tags_for(item)

    thumbnail = ""
    thumb_url = thumbnail_url_for(item, attachments)
    if thumb_url:
        thumbnail = f"/assets/images/{slug}/{attachment_filename(thumb_url)}"

    lines = [
        "---",
        f"title: {quote_yaml(title)}",
        f"date: {date}",
        "lang: ja",
        f"slug: {quote_yaml(slug)}",
    ]
    if tags:
        lines.append("tags:")
        lines.extend(f"  - {quote_yaml(tag)}" for tag in tags)
    if thumbnail:
        lines.append(f"thumbnail: {quote_yaml(thumbnail)}")
    lines.extend(["---", "", body.rstrip(), ""])
    return "\n".join(lines)


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Extract one WordPress post from XML and convert it to Markdown."
    )
    parser.add_argument("xml_path", type=Path)
    parser.add_argument("selector", help="Post title or wp:post_name")
    parser.add_argument("output_path", type=Path)
    parser.add_argument(
        "--download-images",
        action="store_true",
        help="Download the post thumbnail and body images next to the output.",
    )
    parser.add_argument(
        "--assets-dir",
        type=Path,
        help="Directory to store downloaded images. Defaults to output_path sibling assets/{slug}/",
    )
    args = parser.parse_args()

    attachments, posts = parse_items(args.xml_path)
    post = find_post(posts, args.selector)
    markdown = markdown_for(post, attachments)
    args.output_path.parent.mkdir(parents=True, exist_ok=True)
    args.output_path.write_text(markdown, encoding="utf-8")

    if args.download_images:
        slug = unquote(post.findtext("wp:post_name", default="", namespaces=NS))
        assets_dir = args.assets_dir or (args.output_path.parent / "assets" / slug)
        image_urls = image_urls_for(post, attachments)
        download_images(image_urls, assets_dir)


if __name__ == "__main__":
    main()
