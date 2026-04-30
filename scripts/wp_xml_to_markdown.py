#!/usr/bin/env python3

from __future__ import annotations

import argparse
import html
import re
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import urlopen
from urllib.parse import parse_qs, unquote, urlparse


NS = {
    "content": "http://purl.org/rss/1.0/modules/content/",
    "wp": "http://wordpress.org/export/1.2/",
}


def clean_text(value: str) -> str:
    value = html.unescape(value.replace("\xa0", " "))
    value = re.sub(r"\s+", " ", value)
    return value.strip()


def code_language(attrs: dict[str, str | None]) -> str:
    data_lang = clean_text(attrs.get("data-lang") or "").lower()
    if data_lang and data_lang != "plain":
        return data_lang
    classes = (attrs.get("class") or "").split()
    for class_name in classes:
        if class_name.startswith("lang-"):
            lang = class_name.removeprefix("lang-")
            return "" if lang in {"plain", "text"} else lang
        if class_name.startswith("language-"):
            lang = class_name.removeprefix("language-")
            return "" if lang in {"plain", "text"} else lang
    return ""


def quote_yaml(value: str) -> str:
    return '"' + value.replace("\\", "\\\\").replace('"', '\\"') + '"'


def normalize_markdown(value: str) -> str:
    def normalize_strong(match: re.Match[str]) -> str:
        inner = match.group(1)
        stripped = inner.strip()
        if not stripped:
            return ""
        before = value[match.start() - 1] if match.start() > 0 else ""
        after = value[match.end()] if match.end() < len(value) else ""
        prefix = " " if (inner[:1].isspace() or (before and not before.isspace())) else ""
        suffix = " " if (inner[-1:].isspace() or (after and not after.isspace())) else ""
        return f"{prefix}**{stripped}**{suffix}"

    value = re.sub(r"\*\*([^*\n]+?)\*\*", normalize_strong, value)
    value = re.sub(r"^(\s*) (\*\*[^*\n]+?\*\*)", r"\1\2", value, flags=re.MULTILINE)
    value = re.sub(r"(\*\*[^*\n]+?\*\*) \n", r"\1\n", value)
    return value


def attachment_filename(url: str) -> str:
    path = urlparse(url).path
    filename = Path(path).name
    return filename or "image"


def gyazo_id(url: str) -> str:
    match = re.search(r"(?:gyazo\.com|i\.gyazo\.com)/(?:[a-z]+/)?([a-f0-9]{16,})", url, re.IGNORECASE)
    return match.group(1) if match else ""


def is_gyazo_url(url: str) -> bool:
    return bool(gyazo_id(url))


def gyazo_mode(url: str) -> str:
    return "loop" if urlparse(url).path.lower().endswith(".gif") else "image"


def youtube_id(url: str) -> str:
    parsed = urlparse(html.unescape(str(url or "").strip()))
    host = parsed.netloc.lower().removeprefix("www.")
    if host == "youtu.be":
        return parsed.path.strip("/").split("/")[0]
    if host in {"youtube.com", "m.youtube.com", "music.youtube.com"}:
        if parsed.path == "/watch":
            return parse_qs(parsed.query).get("v", [""])[0]
        if parsed.path.startswith("/embed/") or parsed.path.startswith("/shorts/"):
            return parsed.path.strip("/").split("/")[1]
    return ""


def is_youtube_url(url: str) -> bool:
    return bool(youtube_id(url))


def youtube_embed_html(url: str, caption: str = "") -> str:
    video_id = youtube_id(url)
    if not video_id:
        return ""
    safe_id = html.escape(video_id, quote=True)
    safe_caption = html.escape(clean_text(caption), quote=False)
    caption_html = f"<figcaption>{safe_caption}</figcaption>" if safe_caption else ""
    return (
        '<figure class="article-embed article-embed--youtube">'
        '<div class="article-embed__frame">'
        f'<iframe src="https://www.youtube-nocookie.com/embed/{safe_id}" '
        'title="YouTube video player" loading="lazy" '
        'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" '
        'allowfullscreen></iframe>'
        '</div>'
        f'{caption_html}'
        '</figure>'
    )


class MarkdownRenderer(HTMLParser):
    def __init__(self, slug: str):
        super().__init__(convert_charrefs=True)
        self.slug = slug
        self.chunks: list[str] = []
        self.link_href: str | None = None
        self.link_text_started = False
        self.figure_depth = 0
        self.figure_image: str | None = None
        self.figure_table: str | None = None
        self.figure_embed_provider: str | None = None
        self.figure_embed_url: str | None = None
        self.figure_link_href: str | None = None
        self.figure_caption: str = ""
        self.figure_caption_active = False
        self.list_stack: list[str] = []
        self.li_buffer: list[str] | None = None
        self.table_depth = 0
        self.table_rows: list[list[str]] = []
        self.table_row: list[str] | None = None
        self.table_cell: list[str] | None = None
        self.code_buffer: list[str] | None = None
        self.code_lang = ""

    def render(self, source: str) -> str:
        self.feed(source)
        self.close()
        text = "".join(self.chunks)
        text = re.sub(r"\[\[([^\]]+)\]\(([^)]+)\)", r"[\1](\2)", text)
        text = re.sub(r"^(#{1,6} .*[^\s#]) #$", r"\1 \\#", text, flags=re.MULTILINE)
        text = re.sub(r"\n{3,}", "\n\n", text)
        return normalize_markdown(text.strip()) + "\n"

    def push(self, text: str) -> None:
        if self.table_cell is not None:
            self.table_cell.append(text)
        elif self.li_buffer is not None:
            self.li_buffer.append(text)
        elif self.figure_caption_active:
            self.figure_caption += text
        else:
            self.chunks.append(text)

    def table_markdown(self) -> str:
        rows = [
            [clean_text(cell).replace("|", "\\|") for cell in row]
            for row in self.table_rows
            if any(clean_text(cell) for cell in row)
        ]
        if not rows:
            return ""
        width = max(len(row) for row in rows)
        rows = [row + [""] * (width - len(row)) for row in rows]
        header = rows[0]
        separator = ["---"] * width
        body = rows[1:]
        lines = [
            "| " + " | ".join(header) + " |",
            "| " + " | ".join(separator) + " |",
        ]
        lines.extend("| " + " | ".join(row) + " |" for row in body)
        return "\n".join(lines)

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attr = dict(attrs)
        if tag == "pre":
            self.code_buffer = []
            self.code_lang = code_language(attr)
            return
        if tag == "code" and self.code_buffer is not None:
            self.code_lang = self.code_lang or code_language(attr)
            return
        if self.code_buffer is not None:
            return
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
            self.figure_table = None
            self.figure_embed_provider = "youtube" if "youtube" in (attr.get("class") or "").lower() else None
            self.figure_embed_url = None
            self.figure_caption = ""
            return
        if tag == "figcaption":
            self.figure_caption_active = True
            return
        if tag == "table":
            self.table_depth += 1
            self.table_rows = []
            return
        if tag == "tr" and self.table_depth:
            self.table_row = []
            return
        if tag in {"td", "th"} and self.table_depth:
            self.table_cell = []
            return
        if tag == "img":
            src = attr.get("src") or ""
            alt = clean_text(attr.get("alt") or "")
            target_url = self.figure_link_href or src
            if is_gyazo_url(target_url) or is_gyazo_url(src):
                id_source = target_url if is_gyazo_url(target_url) else src
                image_md = f"![{alt}](https://gyazo.com/{gyazo_id(id_source)}) {{gyazo={gyazo_mode(src)}}}"
            else:
                target = f"/assets/images/{self.slug}/{attachment_filename(target_url)}"
                image_md = f"![{alt}]({target})"
            if self.figure_depth:
                self.figure_image = image_md
            else:
                self.push(f"\n\n{image_md}\n")
        if tag == "iframe":
            src = attr.get("src") or ""
            if is_youtube_url(src):
                self.figure_embed_provider = "youtube"
                self.figure_embed_url = src
            return

    def handle_endtag(self, tag: str) -> None:
        if tag == "pre" and self.code_buffer is not None:
            code = "".join(self.code_buffer).strip("\n")
            fence = "```"
            self.push(f"\n\n{fence}{self.code_lang}\n{code}\n{fence}\n")
            self.code_buffer = None
            self.code_lang = ""
            return
        if tag == "code" and self.code_buffer is not None:
            return
        if self.code_buffer is not None:
            return
        if tag in {"strong", "b"}:
            self.push("**")
            return
        if tag in {"em", "i"}:
            self.push("*")
            return
        if tag == "a":
            href = self.link_href or ""
            if self.link_text_started:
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
        if tag in {"td", "th"} and self.table_depth:
            if self.table_row is not None:
                self.table_row.append("".join(self.table_cell or []))
            self.table_cell = None
            return
        if tag == "tr" and self.table_depth:
            if self.table_row is not None:
                self.table_rows.append(self.table_row)
            self.table_row = None
            return
        if tag == "table":
            table = self.table_markdown()
            self.table_depth = max(0, self.table_depth - 1)
            self.table_rows = []
            self.table_row = None
            self.table_cell = None
            if table:
                if self.figure_depth:
                    self.figure_table = table
                else:
                    self.push(f"\n\n{table}\n")
            return
        if tag == "figure":
            self.figure_depth = max(0, self.figure_depth - 1)
            if self.figure_embed_provider == "youtube" and self.figure_embed_url:
                embed = youtube_embed_html(self.figure_embed_url, self.figure_caption)
                if embed:
                    self.push(f"\n\n{embed}\n")
            elif self.figure_image:
                caption = clean_text(self.figure_caption)
                line = self.figure_image if not caption else f"{self.figure_image}\n*{caption}*"
                self.push(f"\n\n{line}\n")
            elif self.figure_table:
                caption = clean_text(self.figure_caption)
                line = self.figure_table if not caption else f"{self.figure_table}\n\n*{caption}*"
                self.push(f"\n\n{line}\n")
            self.figure_image = None
            self.figure_table = None
            self.figure_embed_provider = None
            self.figure_embed_url = None
            self.figure_link_href = None
            self.figure_caption = ""

    def handle_data(self, data: str) -> None:
        if self.code_buffer is not None:
            self.code_buffer.append(data)
            return
        if not data.strip():
            return
        if self.figure_embed_provider == "youtube" and is_youtube_url(data):
            self.figure_embed_url = clean_text(data)
            return
        if self.link_href and not self.link_text_started and (not self.figure_depth or self.table_cell is not None or self.figure_caption_active):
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
            if candidate and not is_gyazo_url(candidate) and candidate not in self.urls:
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
