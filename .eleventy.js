import markdownIt from "markdown-it";
import syntaxHighlight from "@11ty/eleventy-plugin-syntaxhighlight";
import fs from "node:fs";
import path from "node:path";

const imageInfoCache = new Map();
const videoInfoCache = new Map();

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function headingSlug(value = "") {
  const slug = String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}_\-\s]/gu, "")
    .replace(/\s+/g, "-");
  return slug || "section";
}

function normalizeTag(value) {
  return String(value || "").trim();
}

function postText(post) {
  return [
    post?.data?.title,
    ...(post?.data?.tags || []),
    post?.data?.slug,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function stripHtml(value = "") {
  return String(value || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function publicAssetPath(src = "") {
  let value = String(src || "").trim();
  try {
    value = decodeURI(value);
  } catch {
    // Keep the original path when it is not a valid URI sequence.
  }
  if (!value.startsWith("/assets/")) {
    return "";
  }
  return path.join(process.cwd(), "src", value.slice(1));
}

function readPngSize(buffer) {
  if (
    buffer.length >= 24 &&
    buffer.toString("ascii", 1, 4) === "PNG"
  ) {
    return {
      width: buffer.readUInt32BE(16),
      height: buffer.readUInt32BE(20),
    };
  }
  return null;
}

function readJpegSize(buffer) {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
    return null;
  }
  let offset = 2;
  while (offset < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buffer[offset + 1];
    const length = buffer.readUInt16BE(offset + 2);
    if (marker >= 0xc0 && marker <= 0xc3) {
      return {
        height: buffer.readUInt16BE(offset + 5),
        width: buffer.readUInt16BE(offset + 7),
      };
    }
    offset += 2 + length;
  }
  return null;
}

function imageInfo(src = "") {
  const filePath = publicAssetPath(src);
  if (!filePath) {
    return null;
  }
  if (imageInfoCache.has(filePath)) {
    return imageInfoCache.get(filePath);
  }
  let info = null;
  try {
    const buffer = fs.readFileSync(filePath);
    info = readPngSize(buffer) || readJpegSize(buffer);
    if (info) {
      info.aspect = `${info.width} / ${info.height}`;
    }
  } catch {
    info = null;
  }
  imageInfoCache.set(filePath, info);
  return info;
}

function imageAttrs(src = "") {
  const info = imageInfo(src);
  if (!info) {
    return "";
  }
  return ` width="${info.width}" height="${info.height}" style="aspect-ratio:${info.aspect};"`;
}

function imageFrameStyle(info) {
  if (!info) {
    return "";
  }
  return ` style="--image-width:${info.width}px;"`;
}

function readMp4Size(buffer) {
  function walk(start = 0, end = buffer.length) {
    let offset = start;
    while (offset + 8 <= end) {
      let size = buffer.readUInt32BE(offset);
      const type = buffer.toString("latin1", offset + 4, offset + 8);
      let headerSize = 8;
      if (size === 1 && offset + 16 <= end) {
        size = Number(buffer.readBigUInt64BE(offset + 8));
        headerSize = 16;
      } else if (size === 0) {
        size = end - offset;
      }
      if (size < headerSize || offset + size > end) {
        break;
      }

      const contentStart = offset + headerSize;
      const contentEnd = offset + size;
      if (["avc1", "mp4v", "hvc1", "hev1"].includes(type) && contentStart + 28 <= contentEnd) {
        const width = buffer.readUInt16BE(contentStart + 24);
        const height = buffer.readUInt16BE(contentStart + 26);
        if (width && height) {
          return { width, height, aspect: `${width} / ${height}` };
        }
      }
      if (type === "stsd") {
        const found = walk(contentStart + 8, contentEnd);
        if (found) {
          return found;
        }
      } else if (["moov", "trak", "mdia", "minf", "stbl"].includes(type)) {
        const found = walk(contentStart, contentEnd);
        if (found) {
          return found;
        }
      }
      offset += size;
    }
    return null;
  }
  return walk();
}

function videoInfo(src = "") {
  const filePath = publicAssetPath(src);
  if (!filePath) {
    return null;
  }
  if (videoInfoCache.has(filePath)) {
    return videoInfoCache.get(filePath);
  }
  let info = null;
  try {
    const buffer = fs.readFileSync(filePath);
    info = readMp4Size(buffer);
  } catch {
    info = null;
  }
  videoInfoCache.set(filePath, info);
  return info;
}

function videoFrameStyle(src = "", aspect = "", width = "") {
  const info = videoInfo(src);
  const frameAspect = String(aspect || info?.aspect || "16 / 9").trim();
  const frameWidth = String(width || (info?.width ? `${info.width}px` : "")).trim();
  const widthDecl = frameWidth ? `--image-width:${frameWidth};` : "";
  return ` style="${widthDecl}--video-aspect:${frameAspect};"`;
}

function renderVideo(src = "", caption = "", aspect = "", width = "") {
  const source = escapeHtml(src);
  const safeCaption = escapeHtml(caption);
  return `<figure class="article-video"><div class="article-video__frame"${videoFrameStyle(src, aspect, width)}><video autoplay loop muted playsinline preload="metadata" src="${source}"></video></div>${safeCaption ? `<figcaption>${safeCaption}</figcaption>` : ""}</figure>`;
}

function renderAudio(src = "", caption = "") {
  const source = escapeHtml(src);
  const safeCaption = escapeHtml(caption);
  return `<figure class="article-audio"><audio controls preload="metadata" src="${source}"></audio>${safeCaption ? `<figcaption>${safeCaption}</figcaption>` : ""}</figure>`;
}

function gyazoFrameStyle(src = "", fallbackAspect = "16 / 9") {
  const info = imageInfo(src);
  if (info) {
    return imageFrameStyle(info);
  }
  return ` style="aspect-ratio:${fallbackAspect};"`;
}

function fadeImageAttrs() {
  return " onload=\"this.classList.add('is-loaded')\" onerror=\"this.classList.add('is-loaded')\"";
}

function gyazoId(url) {
  const match = String(url || "").match(/gyazo\.com\/(?:[a-z]+\/)?([a-f0-9]{16,})/i);
  return match ? match[1] : "";
}

function isPlaceholderCaption(value = "") {
  return /^image from gyazo$/i.test(String(value || "").trim());
}

function renderGyazo(src, alt, mode = "image") {
  const safeAlt = escapeHtml(alt);
  const visibleCaption = isPlaceholderCaption(alt) ? "" : safeAlt;
  const id = gyazoId(src);
  const normalizedMode = String(mode || "image").toLowerCase();

  if (normalizedMode === "loop" || normalizedMode === "player") {
    const source = id ? `https://i.gyazo.com/${id}.mp4` : src;
    const attrs = normalizedMode === "player"
      ? "controls playsinline preload=\"metadata\""
      : "muted loop autoplay playsinline";
    return `<figure class="article-video article-video--${normalizedMode}"><div class="article-video__frame"${gyazoFrameStyle(source)}><video src="${escapeHtml(source)}" ${attrs}></video></div>${visibleCaption ? `<figcaption>${visibleCaption}</figcaption>` : ""}</figure>`;
  }

  const imageSrc = id ? `https://i.gyazo.com/${id}.png` : src;
  const frameStyle = gyazoFrameStyle(imageSrc);
  return `<figure class="article-media"><div class="article-media__frame"${frameStyle}><img class="fade-image" src="${escapeHtml(imageSrc)}" alt="${safeAlt}" loading="lazy" decoding="async"${imageAttrs(imageSrc)}${fadeImageAttrs()}></div>${visibleCaption ? `<figcaption>${visibleCaption}</figcaption>` : ""}</figure>`;
}

function normalizedTags(post) {
  return (post?.data?.tags || []).map((tag) => normalizeTag(tag).toLowerCase()).filter(Boolean);
}

function extractLinks(content = "") {
  const links = new Set();
  const htmlHref = String(content).matchAll(/href=["']([^"']+)["']/gi);
  const markdownHref = String(content).matchAll(/\[[^\]]+\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g);

  for (const match of [...htmlHref, ...markdownHref]) {
    const href = String(match[1] || "").trim();
    if (href && !href.startsWith("#")) {
      links.add(href);
    }
  }

  return links;
}

function linkKeys(content = "") {
  const keys = new Set();
  for (const href of extractLinks(content)) {
    keys.add(href);
    try {
      const url = new URL(href, "https://nomadoor.local");
      if (url.hostname && url.hostname !== "nomadoor.local") {
        keys.add(url.hostname.replace(/^www\./, ""));
      }
      if (url.pathname && url.pathname !== "/") {
        keys.add(`${url.hostname.replace(/^www\./, "")}${url.pathname.replace(/\/$/, "")}`);
      }
    } catch {
      // Keep the raw href only.
    }
  }
  return keys;
}

function textTerms(post) {
  const text = [
    post?.data?.title,
    post?.data?.slug,
    stripHtml(post?.templateContent || ""),
  ].filter(Boolean).join(" ").toLowerCase();
  const terms = new Set();
  for (const term of text.match(/[a-z0-9]{3,}|[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]{2,}/gu) || []) {
    terms.add(term);
  }
  return terms;
}

function intersectionScore(a, b, weight = 1) {
  let score = 0;
  for (const value of a) {
    if (b.has(value)) {
      score += weight;
    }
  }
  return score;
}

function buildRelatedPosts(posts, currentUrl, limit = 4) {
  const allPosts = posts || [];
  const current = allPosts.find((post) => post.url === currentUrl);
  if (!current) {
    return [];
  }

  const tagCounts = new Map();
  for (const post of allPosts) {
    for (const tag of normalizedTags(post)) {
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
    }
  }

  const currentTags = new Set(normalizedTags(current));
  const currentLinks = linkKeys(current.templateContent || "");
  const currentTerms = textTerms(current);

  const related = [];
  for (const candidate of allPosts) {
    if (candidate.url === currentUrl) {
      continue;
    }

    const candidateTags = new Set(normalizedTags(candidate));
    const candidateLinks = linkKeys(candidate.templateContent || "");
    const candidateTerms = textTerms(candidate);
    let score = 0;
    const reasons = [];

    for (const tag of currentTags) {
      if (candidateTags.has(tag)) {
        const rarity = Math.log((allPosts.length + 1) / ((tagCounts.get(tag) || 0) + 1)) + 1;
        score += 14 * rarity;
        reasons.push(`#${tag}`);
      }
    }

    const linkScore = intersectionScore(currentLinks, candidateLinks, 10);
    if (linkScore) {
      score += linkScore;
      reasons.push("同じ参照先");
    }

    const termScore = Math.min(intersectionScore(currentTerms, candidateTerms, 0.65), 8);
    if (termScore) {
      score += termScore;
    }

    // Cosenseの2-hopリンクに近い考え方。現在の記事と候補記事の両方に近い
    // 「橋渡し記事」がある場合、直接一致が少なくても少しだけ上げる。
    let hopScore = 0;
    for (const bridge of allPosts) {
      if (bridge.url === currentUrl || bridge.url === candidate.url) {
        continue;
      }
      const bridgeTags = new Set(normalizedTags(bridge));
      const fromCurrent = intersectionScore(currentTags, bridgeTags);
      const toCandidate = intersectionScore(candidateTags, bridgeTags);
      if (fromCurrent && toCandidate) {
        hopScore += Math.sqrt(fromCurrent * toCandidate);
      }
    }
    if (hopScore) {
      score += Math.min(hopScore * 1.7, 10);
      reasons.push("2-hop");
    }

    if (score > 0) {
      related.push({ post: candidate, score, reasons: [...new Set(reasons)].slice(0, 3) });
    }
  }

  const sorted = related
    .sort((a, b) => b.score - a.score || b.post.date - a.post.date)
    .slice(0, limit);

  if (!sorted.length) {
    return allPosts
      .filter((post) => post.url !== currentUrl)
      .sort((a, b) => b.date - a.date)
      .slice(0, limit);
  }

  return sorted.map((item) => {
    item.post.data.relatedReasons = item.reasons;
    item.post.data.relatedScore = Math.round(item.score);
    return item.post;
  });
}

export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/_redirects": "_redirects" });
  eleventyConfig.addPassthroughCopy({ "src/robots.txt": "robots.txt" });
  eleventyConfig.addPassthroughCopy({ "src/llms.txt": "llms.txt" });
  eleventyConfig.addPlugin(syntaxHighlight, {
    templateFormats: ["md"],
    languages: ["autohotkey", "python"],
    init({ Prism }) {
      Prism.languages.ahk = Prism.languages.autohotkey;
    },
    preAttributes: { tabindex: 0 },
  });

  const md = markdownIt({
    html: true,
    linkify: true,
    typographer: false,
  });

  md.core.ruler.after("inline", "nomadoor_heading_ids", function (state) {
    const used = new Map();
    for (let i = 0; i < state.tokens.length - 1; i += 1) {
      const token = state.tokens[i];
      const next = state.tokens[i + 1];
      if (!/^h[2-4]$/.test(token.tag) || token.type !== "heading_open" || token.attrGet("id") || next?.type !== "inline") {
        continue;
      }
      const base = headingSlug(next.content);
      const count = used.get(base) || 0;
      used.set(base, count + 1);
      token.attrSet("id", count ? `${base}-${count + 1}` : base);
    }
  });

  md.core.ruler.after("inline", "nomadoor_gyazo_attrs", function (state) {
    for (const token of state.tokens) {
      if (token.type !== "inline" || !token.children) {
        continue;
      }
      for (let i = 0; i < token.children.length - 1; i += 1) {
        const image = token.children[i];
        const text = token.children[i + 1];
        const match = text?.type === "text" ? text.content.match(/^\s*\{gyazo=(image|loop|player)\}\s*/i) : null;
        if (image.type === "image" && match) {
          image.attrSet("gyazo", match[1].toLowerCase());
          image.meta = image.meta || {};
          image.meta.isGyazo = true;
          text.content = text.content.replace(match[0], "");
          if (!text.content) {
            token.children.splice(i + 1, 1);
          }
        }
      }
    }
  });

  md.core.ruler.after("nomadoor_gyazo_attrs", "nomadoor_media_row", function (state) {
    const tokens = state.tokens;
    for (let i = 0; i < tokens.length - 2; i += 1) {
      const open = tokens[i];
      const inline = tokens[i + 1];
      const close = tokens[i + 2];
      if (
        open.type !== "paragraph_open" ||
        inline.type !== "inline" ||
        close.type !== "paragraph_close" ||
        !inline.children?.length
      ) {
        continue;
      }

      const imageCount = inline.children.filter((child) => child.type === "image").length;
      const onlyImages = inline.children.every((child) => {
        return child.type === "image" ||
          (child.type === "text" && !child.content.trim());
      });
      if (!onlyImages || imageCount < 2) {
        continue;
      }

      for (const child of inline.children) {
        if (child.type === "image") {
          child.meta = child.meta || {};
          child.meta.inMediaRow = true;
        }
      }

      open.type = "media_row_open";
      open.tag = "div";
      open.attrSet("class", "article-media-row");
      close.type = "media_row_close";
      close.tag = "div";
    }
  });

  md.renderer.rules.media_row_open = (tokens, idx) => `<div class="${tokens[idx].attrGet("class")}">`;
  md.renderer.rules.media_row_close = () => "</div>";

  const defaultImageRenderer = md.renderer.rules.image || function (tokens, idx, options, env, self) {
    return self.renderToken(tokens, idx, options);
  };

  md.renderer.rules.image = function (tokens, idx, options, env, self) {
    const token = tokens[idx];
    if (token.meta?.isGyazo || token.attrGet("gyazo")) {
      return renderGyazo(token.attrGet("src"), token.content || token.attrGet("alt"), token.attrGet("gyazo"));
    }

    token.attrSet("loading", token.attrGet("loading") || "lazy");
    token.attrSet("decoding", token.attrGet("decoding") || "async");
    token.attrJoin("class", "fade-image");
    token.attrSet("onload", token.attrGet("onload") || "this.classList.add('is-loaded')");
    token.attrSet("onerror", token.attrGet("onerror") || "this.classList.add('is-loaded')");
    const info = imageInfo(token.attrGet("src"));
    if (token.meta?.inMediaRow) {
      const caption = escapeHtml(token.content || token.attrGet("alt"));
      return `<figure class="article-media article-media--row-image">${defaultImageRenderer(tokens, idx, options, env, self)}${caption ? `<figcaption>${caption}</figcaption>` : ""}</figure>`;
    }
    if (info) {
      token.attrSet("width", token.attrGet("width") || String(info.width));
      token.attrSet("height", token.attrGet("height") || String(info.height));
      token.attrSet("style", token.attrGet("style") || `aspect-ratio:${info.aspect};`);
      const caption = escapeHtml(token.content || token.attrGet("alt"));
      const image = defaultImageRenderer(tokens, idx, options, env, self);
      if (caption) {
        return `<figure class="article-media article-media--image"${imageFrameStyle(info)}><div class="article-media__frame">${image}</div><figcaption>${caption}</figcaption></figure>`;
      }
      return `<span class="inline-image-frame"${imageFrameStyle(info)}>${image}</span>`;
    }
    return defaultImageRenderer(tokens, idx, options, env, self);
  };

  eleventyConfig.setLibrary("md", md);

  eleventyConfig.addShortcode("audio", renderAudio);

  eleventyConfig.addPairedShortcode("mediaFooter", function (content = "") {
    return `@@MEDIA_FOOTER_START@@${content}@@MEDIA_FOOTER_END@@`;
  });

  eleventyConfig.addPairedShortcode("mediaRow", function (content, opts = {}) {
    let { img = "", video = "", alt = "", caption = "", align = "left", width = 36, gyazo = "image", mode = "" } = opts;
    const footerRegex = /@@MEDIA_FOOTER_START@@([\s\S]*?)@@MEDIA_FOOTER_END@@/g;
    let footer = "";
    const matches = Array.from(String(content || "").matchAll(footerRegex));
    if (matches.length) {
      footer = matches.map((match) => match[1]).join("\n");
      content = String(content).replace(footerRegex, "");
    }

    const braceMatch = String(img).match(/\{gyazo=([^}]+)\}/i);
    if (braceMatch) {
      gyazo = braceMatch[1];
      img = String(img).replace(/\s*\{gyazo=[^}]+\}\s*/i, "");
    }

    const gyazoMode = String(mode || gyazo || "image").toLowerCase();
    const isReverse = String(align).toLowerCase() === "right";
    const renderedMedia = video
      ? renderVideo(video, caption || alt)
      : img
        ? renderGyazo(img, alt, gyazoMode)
        : "";
    const media = renderedMedia
      ? `<div class="media-inline__media-stack" style="--media-inline-width:${Number(width) || 36}%;">${renderedMedia}${footer.trim() ? `<div class="media-inline__footer">${md.render(footer)}</div>` : ""}</div>`
      : "";
    const body = `<div class="media-inline__body">${md.render(content)}</div>`;
    return `<div class="media-inline${isReverse ? " media-inline--reverse" : ""}">${isReverse ? `${body}${media}` : `${media}${body}`}</div>`;
  });

  eleventyConfig.addShortcode("video", function (src = "", caption = "", aspect = "", width = "") {
    return renderVideo(src, caption, aspect, width);
  });

  eleventyConfig.addCollection("postsJa", function (collectionApi) {
    return collectionApi
      .getFilteredByGlob("src/content/ja/*.md")
      .sort((a, b) => b.date - a.date);
  });

  eleventyConfig.addCollection("tagsJa", function (collectionApi) {
    const tagMap = new Map();
    for (const post of collectionApi.getFilteredByGlob("src/content/ja/*.md")) {
      for (const tag of post.data.tags || []) {
        const key = String(tag).trim();
        if (!key) {
          continue;
        }
        tagMap.set(key, (tagMap.get(key) || 0) + 1);
      }
    }

    return [...tagMap.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name, "ja"));
  });

  eleventyConfig.addFilter("ymd", function (value) {
    const date = value instanceof Date ? value : new Date(value);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  });

  eleventyConfig.addFilter("plainTag", function (value) {
    return String(value || "").trim();
  });

  eleventyConfig.addFilter("take", function (values, count) {
    if (!Array.isArray(values)) {
      return [];
    }
    return values.slice(0, count);
  });

  eleventyConfig.addFilter("findByCode", function (values, code) {
    return (values || []).find((item) => item.code === code) || null;
  });

  eleventyConfig.addFilter("getLabelOrDefault", function (value, fallback = "") {
    return value?.label || fallback;
  });

  eleventyConfig.addFilter("imageInfo", function (src) {
    return imageInfo(src);
  });

  eleventyConfig.addFilter("searchText", function (post) {
    return postText(post);
  });

  eleventyConfig.addFilter("searchIndexJson", function (posts) {
    const items = (posts || []).map((post) => ({
      url: post.url,
      lang: post.data.lang,
      slug: post.data.slug,
      title: post.data.title,
      summary: post.data.description || post.data.summary || "",
      tags: post.data.tags || [],
      content: stripHtml(post.templateContent || ""),
    }));
    return JSON.stringify(items, null, 2);
  });

  eleventyConfig.addFilter("relatedPosts", function (posts, currentUrl, limit = 4) {
    return buildRelatedPosts(posts, currentUrl, limit);
  });

  eleventyConfig.addFilter("previousPost", function (posts, currentUrl) {
    const index = (posts || []).findIndex((post) => post.url === currentUrl);
    return index >= 0 ? posts[index + 1] : null;
  });

  eleventyConfig.addFilter("nextPost", function (posts, currentUrl) {
    const index = (posts || []).findIndex((post) => post.url === currentUrl);
    return index > 0 ? posts[index - 1] : null;
  });

  return {
    dir: {
      input: "src",
      includes: "includes",
      layouts: "layouts",
      data: "_data",
      output: "_site",
    },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
