const storageKey = "nomadoor-theme";
const root = document.documentElement;
const themeToggle = document.querySelector("[data-theme-toggle]");

function readStorage(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return "";
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // The UI should keep working even when storage is blocked.
  }
}

function removeStorage(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage failures; the visible state can still update.
  }
}

function resolveInitialTheme() {
  const saved = readStorage(storageKey);
  if (saved === "light" || saved === "dark") {
    return saved;
  }
  return "system";
}

function effectiveTheme(mode) {
  if (mode === "system") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return mode;
}

function applyTheme(mode) {
  const resolved = effectiveTheme(mode);
  root.dataset.theme = mode;
  if (themeToggle) {
    themeToggle.dataset.theme = resolved;
    themeToggle.setAttribute("aria-pressed", resolved === "dark" ? "true" : "false");
  }
}

let currentTheme = resolveInitialTheme();
applyTheme(currentTheme);

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    currentTheme = effectiveTheme(currentTheme) === "dark" ? "light" : "dark";
    writeStorage(storageKey, currentTheme);
    applyTheme(currentTheme);
  });
}

const caretCanvas = document.createElement("canvas");
const caretContext = caretCanvas.getContext("2d");

function installSoftCaret(input) {
  const field = input.closest(".header-search, .listing-search");
  if (!field || !caretContext) {
    return;
  }

  const caret = document.createElement("span");
  caret.className = "search-caret";
  caret.setAttribute("aria-hidden", "true");
  input.insertAdjacentElement("afterend", caret);
  field.classList.add("has-soft-caret");

  function updateCaret() {
    if (document.activeElement !== input) {
      field.classList.remove("is-caret-visible");
      return;
    }

    const style = window.getComputedStyle(input);
    caretContext.font = `${style.fontStyle} ${style.fontVariant} ${style.fontWeight} ${style.fontSize} / ${style.lineHeight} ${style.fontFamily}`;

    const start = input.selectionStart ?? input.value.length;
    const text = input.value.slice(0, start);
    const paddingLeft = Number.parseFloat(style.paddingLeft) || 0;
    const paddingRight = Number.parseFloat(style.paddingRight) || 0;
    const measuredText = caretContext.measureText(text).width;
    const minX = input.offsetLeft + paddingLeft;
    const maxX = input.offsetLeft + input.clientWidth - paddingRight - caret.offsetWidth;
    const x = Math.min(Math.max(minX + measuredText - input.scrollLeft, minX), maxX);
    const y = input.offsetTop + Math.round((input.clientHeight - caret.offsetHeight) / 2);

    caret.style.transform = `translate3d(${Math.round(x)}px, ${y}px, 0)`;
    field.classList.add("is-caret-visible");
  }

  input.addEventListener("focus", updateCaret);
  input.addEventListener("blur", () => field.classList.remove("is-caret-visible"));
  input.addEventListener("input", updateCaret);
  input.addEventListener("keyup", updateCaret);
  input.addEventListener("click", updateCaret);
  input.addEventListener("select", updateCaret);
  input.addEventListener("compositionupdate", updateCaret);
  input.addEventListener("scroll", updateCaret);
  window.addEventListener("resize", updateCaret);
}

for (const input of document.querySelectorAll(".header-search input, .listing-search input")) {
  installSoftCaret(input);
}

for (const image of document.querySelectorAll(".fade-image")) {
  function showImage() {
    image.classList.add("is-loaded");
  }

  if (image.complete && image.naturalWidth > 0) {
    showImage();
  } else {
    image.addEventListener("load", showImage, { once: true });
    image.addEventListener("error", showImage, { once: true });
  }
}

const codeCopyIcon = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M17.5 14H19C20.1046 14 21 13.1046 21 12V5C21 3.89543 20.1046 3 19 3H12C10.8954 3 10 3.89543 10 5V6.5M5 10H12C13.1046 10 14 10.8954 14 12V19C14 20.1046 13.1046 21 12 21H5C3.89543 21 3 20.1046 3 19V12C3 10.8954 3.89543 10 5 10Z" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const codeCopyTimers = new WeakMap();

async function copyText(text) {
  if (!text) {
    return false;
  }
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back to the legacy path below.
    }
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "-9999px";
  document.body.append(textarea);
  textarea.select();
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }
  textarea.remove();
  return copied;
}

function markCodeCopied(button) {
  button.classList.add("is-copied");
  const previousTimer = codeCopyTimers.get(button);
  if (previousTimer) {
    window.clearTimeout(previousTimer);
  }
  codeCopyTimers.set(button, window.setTimeout(() => {
    button.classList.remove("is-copied");
    codeCopyTimers.delete(button);
  }, 1000));
}

for (const pre of document.querySelectorAll(".article__body pre")) {
  const code = pre.querySelector("code");
  if (!code || pre.closest(".code-block")) {
    continue;
  }

  const wrapper = document.createElement("div");
  wrapper.className = "code-block";
  pre.insertAdjacentElement("beforebegin", wrapper);
  wrapper.append(pre);

  const button = document.createElement("button");
  button.type = "button";
  button.className = "code-copy";
  button.setAttribute("aria-label", "コードをコピー");
  button.dataset.label = "Copy";
  button.dataset.successLabel = "Copied";
  button.innerHTML = `${codeCopyIcon}<span class="sr-only">コードをコピー</span>`;
  button.addEventListener("click", async () => {
    const copied = await copyText(code.textContent || "");
    if (copied) {
      markCodeCopied(button);
    }
  });
  wrapper.append(button);
}

function renderBoundPaperRings(rail) {
  const height = rail.clientHeight;
  const pitch = Number.parseFloat(getComputedStyle(rail).getPropertyValue("--ring-pitch")) || 92;
  const count = Math.floor(height / pitch);

  rail.classList.add("is-enhanced");
  if (count < 1) {
    rail.replaceChildren();
    rail.dataset.ringCount = "0";
    return;
  }

  const heightKey = Math.round(height).toString();
  const pitchKey = Math.round(pitch).toString();
  if (
    rail.dataset.ringCount === String(count)
    && rail.dataset.ringHeight === heightKey
    && rail.dataset.ringPitch === pitchKey
  ) {
    return;
  }

  const fragment = document.createDocumentFragment();
  const available = Math.max(0, height - pitch);
  const step = count > 1 ? available / (count - 1) : 0;

  for (let index = 0; index < count; index += 1) {
    const ring = document.createElement("span");
    ring.className = "bound-paper__ring";
    ring.setAttribute("aria-hidden", "true");
    ring.style.top = `${Math.round(count > 1 ? index * step : available / 2)}px`;
    fragment.append(ring);
  }

  rail.replaceChildren(fragment);
  rail.dataset.ringCount = String(count);
  rail.dataset.ringHeight = heightKey;
  rail.dataset.ringPitch = pitchKey;
}

const boundPaperRings = [...document.querySelectorAll(".bound-paper__rings")];
if (boundPaperRings.length) {
  for (const rail of boundPaperRings) {
    renderBoundPaperRings(rail);
  }

  if ("ResizeObserver" in window) {
    const ringObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        renderBoundPaperRings(entry.target);
      }
    });
    for (const rail of boundPaperRings) {
      ringObserver.observe(rail);
    }
  } else {
    window.addEventListener("resize", () => {
      for (const rail of boundPaperRings) {
        renderBoundPaperRings(rail);
      }
    });
  }
}

const languageMenuButton = document.querySelector("[data-language-menu]");
if (languageMenuButton) {
  const menu = languageMenuButton.closest(".language-menu");
  const menuItems = [...menu.querySelectorAll("[role='menuitem']")];

  function setLanguageMenu(open) {
    menu.classList.toggle("is-open", open);
    languageMenuButton.setAttribute("aria-expanded", open ? "true" : "false");
  }

  languageMenuButton.addEventListener("click", () => {
    setLanguageMenu(!menu.classList.contains("is-open"));
  });

  document.addEventListener("click", (event) => {
    if (!menu.contains(event.target)) {
      setLanguageMenu(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (!menu.classList.contains("is-open")) {
      return;
    }
    if (event.key === "Escape") {
      setLanguageMenu(false);
      languageMenuButton.focus();
    }
  });

  for (const item of menuItems) {
    item.addEventListener("click", () => setLanguageMenu(false));
  }
}

for (const menu of document.querySelectorAll(".language-menu")) {
  menu.addEventListener("keydown", (event) => {
    const items = [...menu.querySelectorAll("[role='menuitem']")];
    const index = items.indexOf(document.activeElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      items[index + 1]?.focus() || items[0]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[index - 1]?.focus() || items.at(-1)?.focus();
    }
  });
}

function isExternalLink(href) {
  if (!href || href.startsWith("#") || href.startsWith("/") || href.startsWith("./") || href.startsWith("../")) {
    return false;
  }
  if (href.startsWith("mailto:") || href.startsWith("tel:")) {
    return true;
  }
  try {
    return new URL(href, window.location.origin).origin !== window.location.origin;
  } catch {
    return false;
  }
}

for (const link of document.querySelectorAll("a[href]")) {
  const href = link.getAttribute("href") || "";
  if (isExternalLink(href)) {
    link.setAttribute("target", "_blank");
    link.setAttribute("rel", "noopener noreferrer");
  }
}

for (const link of document.querySelectorAll(".article__body a[href], .profile-paper__places a[href]")) {
  const href = link.getAttribute("href") || "";
  if (isExternalLink(href)) {
    link.classList.add("link--external");
    link.setAttribute("target", "_blank");
    link.setAttribute("rel", "noopener noreferrer");
  } else {
    link.classList.add("link--internal");
  }
}

const prefetchedPages = new Set();
const prefetchTimers = new Map();
const maxPrefetches = 10;

function shouldPrefetchPage(anchor) {
  if (!anchor || prefetchedPages.size >= maxPrefetches) {
    return false;
  }
  if (anchor.target && anchor.target !== "_self") {
    return false;
  }
  if (anchor.hasAttribute("download")) {
    return false;
  }
  const href = anchor.getAttribute("href") || "";
  if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
    return false;
  }
  try {
    const url = new URL(href, window.location.href);
    if (url.origin !== window.location.origin) {
      return false;
    }
    if (url.pathname === window.location.pathname && url.search === window.location.search) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function prefetchPage(anchor) {
  if (!shouldPrefetchPage(anchor)) {
    return;
  }
  const url = new URL(anchor.getAttribute("href"), window.location.href);
  const key = url.pathname + url.search;
  if (prefetchedPages.has(key)) {
    return;
  }
  prefetchedPages.add(key);

  const link = document.createElement("link");
  link.rel = "prefetch";
  link.href = key;
  link.as = "document";
  document.head.append(link);
}

function schedulePrefetch(anchor, delay = 90) {
  if (!shouldPrefetchPage(anchor)) {
    return;
  }
  const url = new URL(anchor.getAttribute("href"), window.location.href);
  const key = url.pathname + url.search;
  if (prefetchTimers.has(key) || prefetchedPages.has(key)) {
    return;
  }
  const timer = window.setTimeout(() => {
    prefetchTimers.delete(key);
    prefetchPage(anchor);
  }, delay);
  prefetchTimers.set(key, timer);
}

document.addEventListener("pointerenter", (event) => {
  schedulePrefetch(event.target.closest("a[href]"), 40);
}, true);

document.addEventListener("focusin", (event) => {
  schedulePrefetch(event.target.closest("a[href]"), 40);
});

document.addEventListener("touchstart", (event) => {
  schedulePrefetch(event.target.closest("a[href]"), 0);
}, { passive: true });

const siteSearch = document.querySelector("[data-site-search]");
if (siteSearch) {
  const input = siteSearch.querySelector("[data-site-search-input]");
  const resultsEl = siteSearch.querySelector("[data-site-search-results]");
  const focusButton = siteSearch.querySelector("[data-site-search-focus]");
  const lang = document.documentElement.lang || "ja";
  const storageKey = `nomadoor-search-history:${lang}`;
  const maxResults = 5;
  const historyLimit = 5;
  const minChars = 2;
  let index = [];
  let loaded = false;
  let loading = false;
  let activeIndex = -1;
  let debounceTimer = null;

  function escapeHtml(value) {
    return String(value || "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function normalizeSearch(value) {
    return String(value || "").trim().toLowerCase();
  }

  function hideSiteResults() {
    if (!resultsEl) {
      return;
    }
    resultsEl.hidden = true;
    resultsEl.innerHTML = "";
    activeIndex = -1;
  }

  function loadHistory() {
    try {
      const parsed = JSON.parse(readStorage(storageKey) || "[]");
      return Array.isArray(parsed) ? parsed.map(String).filter(Boolean).slice(0, historyLimit) : [];
    } catch {
      return [];
    }
  }

  function saveHistory(term) {
    const value = String(term || "").trim();
    if (value.length < minChars) {
      return;
    }
    const next = [value, ...loadHistory().filter((item) => normalizeSearch(item) !== normalizeSearch(value))]
      .slice(0, historyLimit);
    writeStorage(storageKey, JSON.stringify(next));
  }

  function renderHistory() {
    const history = loadHistory();
    if (!resultsEl || !history.length) {
      hideSiteResults();
      return;
    }
    resultsEl.innerHTML = `<div class="search-results__heading">最近の検索</div>${history
      .map((term) => `<button class="search-result" type="button" data-history-term="${escapeHtml(term)}"><span class="search-result__title">${escapeHtml(term)}</span><span class="search-result__summary">履歴</span></button>`)
      .join("")}<button class="search-results__clear" type="button" data-clear-search-history>履歴をクリア</button>`;
    resultsEl.hidden = false;
    activeIndex = -1;
  }

  async function loadIndex() {
    if (loaded || loading) {
      return;
    }
    loading = true;
    try {
      const response = await fetch(`/search/index-${lang}.json`);
      if (response.ok) {
        index = await response.json();
        loaded = true;
      }
    } catch {
      index = [];
    } finally {
      loading = false;
    }
  }

  function scoreSearchResult(item, query) {
    const title = normalizeSearch(item.title);
    const slug = normalizeSearch(item.slug);
    const tags = normalizeSearch((item.tags || []).join(" "));
    const summary = normalizeSearch(item.summary);
    const content = normalizeSearch(item.content);
    let score = 0;
    if (title === query) score += 2000;
    else if (title.startsWith(query)) score += 1200;
    else if (title.includes(query)) score += 900;
    if (slug.includes(query)) score += 500;
    if (tags.includes(query)) score += 350;
    if (summary.includes(query)) score += 200;
    if (content.includes(query)) score += 80;
    return score - Math.min(title.length, 120) * 0.1;
  }

  function renderSiteResults(items, query) {
    if (!resultsEl || !items.length) {
      hideSiteResults();
      return;
    }
    resultsEl.innerHTML = items.slice(0, maxResults).map((item) => {
      return `<a class="search-result" href="${escapeHtml(item.url)}" data-search-term="${escapeHtml(query)}"><span class="search-result__title">${escapeHtml(item.title)}</span></a>`;
    }).join("");
    resultsEl.hidden = false;
    activeIndex = -1;
  }

  function performSiteSearch(query) {
    const normalized = normalizeSearch(query);
    if (normalized.length < minChars || !index.length) {
      hideSiteResults();
      return;
    }
    const results = index
      .map((item) => {
        const text = normalizeSearch([item.title, item.summary, (item.tags || []).join(" "), item.content].join(" "));
        return text.includes(normalized) ? { ...item, score: scoreSearchResult(item, normalized) } : null;
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score);
    renderSiteResults(results, query);
  }

  function getResultItems() {
    return [...(resultsEl?.querySelectorAll(".search-result") || [])];
  }

  function keepResultVisible(item) {
    if (!resultsEl || !item) {
      return;
    }
    const itemTop = item.offsetTop;
    const itemBottom = itemTop + item.offsetHeight;
    const visibleTop = resultsEl.scrollTop;
    const visibleBottom = visibleTop + resultsEl.clientHeight;
    if (itemTop < visibleTop) {
      resultsEl.scrollTop = itemTop;
    } else if (itemBottom > visibleBottom) {
      resultsEl.scrollTop = itemBottom - resultsEl.clientHeight;
    }
  }

  function updateActiveResult(items = getResultItems()) {
    items.forEach((item, index) => {
      const isActive = index === activeIndex;
      item.classList.toggle("is-active", isActive);
      if (isActive) {
        keepResultVisible(item);
      }
    });
  }

  function focusSearchInput() {
    if (!input) {
      return;
    }
    input.focus({ preventScroll: true });
  }

  input?.addEventListener("input", () => {
    const value = input.value.trim();
    clearTimeout(debounceTimer);
    if (value.length < minChars) {
      hideSiteResults();
      return;
    }
    debounceTimer = setTimeout(async () => {
      await loadIndex();
      performSiteSearch(value);
    }, 150);
  });

  input?.addEventListener("focus", () => {
    const value = input.value.trim();
    if (value.length >= minChars) {
      loadIndex().then(() => performSiteSearch(value));
      return;
    }
    hideSiteResults();
  });

  input?.addEventListener("keydown", (event) => {
    const items = getResultItems();
    if (event.key === "ArrowDown" && items.length) {
      event.preventDefault();
      activeIndex = activeIndex < 0 ? 0 : (activeIndex + 1) % items.length;
      updateActiveResult(items);
    } else if (event.key === "ArrowUp" && items.length) {
      event.preventDefault();
      activeIndex = activeIndex < 0 ? items.length - 1 : (activeIndex - 1 + items.length) % items.length;
      updateActiveResult(items);
    } else if (event.key === "Enter") {
      if (activeIndex >= 0 && items[activeIndex]) {
        event.preventDefault();
        items[activeIndex].click();
      }
    } else if (event.key === "Escape") {
      hideSiteResults();
    }
  });

  siteSearch.addEventListener("submit", (event) => {
    event.preventDefault();
    const first = resultsEl?.querySelector(".search-result");
    if (first) {
      first.click();
      return;
    }
    const query = input?.value.trim() || "";
    const url = new URL(siteSearch.getAttribute("action") || "/ja/#articles", window.location.origin);
    if (query) {
      url.searchParams.set("q", query);
    } else {
      url.searchParams.delete("q");
    }
    url.hash = "articles";
    window.location.assign(url);
  });

  resultsEl?.addEventListener("click", (event) => {
    const clear = event.target.closest("[data-clear-search-history]");
    if (clear) {
      removeStorage(storageKey);
      hideSiteResults();
      return;
    }
    const history = event.target.closest("[data-history-term]");
    if (history && input) {
      input.value = history.dataset.historyTerm || "";
      input.dispatchEvent(new Event("input"));
      return;
    }
    const result = event.target.closest(".search-result[href]");
    if (result) {
      saveHistory(result.dataset.searchTerm || input?.value || "");
      hideSiteResults();
    }
  });

  focusButton?.addEventListener("click", focusSearchInput);

  document.addEventListener("click", (event) => {
    if (!siteSearch.contains(event.target)) {
      hideSiteResults();
    }
  });
}

const pageList = document.getElementById("page-list");
if (pageList) {
  const filterStatus = document.getElementById("filter-status");
  const emptyState = document.getElementById("empty-state");
  const searchInputs = [...document.querySelectorAll("[data-search-input]")];
  const params = new URLSearchParams(window.location.search);
  let activeTag = params.get("tag") || "";
  let searchTerm = params.get("q") || activeTag;

  function getCards() {
    return [...pageList.querySelectorAll("[data-card]")];
  }

  function getTagControls() {
    return [...document.querySelectorAll("[data-tag-control]")];
  }

  function normalize(value) {
    return String(value || "").trim().toLowerCase();
  }

  function updateStatus(visibleCount) {
    if (!filterStatus) {
      return;
    }
    const pieces = [];
    if (activeTag) {
      pieces.push(`#${activeTag}`);
    }
    if (searchTerm && normalize(searchTerm) !== normalize(activeTag)) {
      pieces.push(`"${searchTerm}"`);
    }
    filterStatus.textContent = pieces.length
      ? `${pieces.join(" / ")} で ${visibleCount} 件`
      : `全 ${getCards().length} 件`;
  }

  function syncSearchInputs(source = null) {
    for (const input of searchInputs) {
      if (input !== source) {
        input.value = searchTerm;
      }
      updateSearchControl(input);
    }
  }

  function updateSearchControl(input) {
    const form = input?.closest(".listing-search");
    const button = form?.querySelector("button");
    const hasValue = Boolean(String(input?.value || "").trim());
    form?.classList.toggle("is-clearable", hasValue);
    if (button) {
      button.setAttribute("aria-label", hasValue ? "検索をクリア" : "検索");
    }
  }

  function clearSearch(sourceInput = null) {
    activeTag = "";
    searchTerm = "";
    if (sourceInput) {
      sourceInput.value = "";
    }
    syncSearchInputs(sourceInput);
    updateUrl();
    applyFilter();
    updateSearchControl(sourceInput);
    sourceInput?.focus();
  }

  function applyFilter() {
    let visibleCount = 0;
    const normalizedTag = normalize(activeTag);
    const normalizedSearch = normalize(searchTerm);

    for (const control of getTagControls()) {
      const isActive = normalizedTag && normalize(control.dataset.tagControl) === normalizedTag;
      control.classList.toggle("is-active", Boolean(isActive));
      if (isActive) {
        control.setAttribute("aria-current", "true");
      } else {
        control.removeAttribute("aria-current");
      }
    }

    for (const card of getCards()) {
      const cardTags = (card.dataset.tags || "").split(",").map(normalize);
      const matchesTag = !normalizedTag || cardTags.includes(normalizedTag);
      const matchesSearch = !normalizedSearch || normalize(card.dataset.search).includes(normalizedSearch);
      const matches = matchesTag && matchesSearch;
      card.hidden = !matches;
      if (matches) {
        visibleCount += 1;
      }
    }

    updateStatus(visibleCount);

    if (emptyState) {
      emptyState.hidden = visibleCount !== 0;
    }
  }

  function updateUrl() {
    const url = new URL(window.location.href);
    if (activeTag) {
      url.searchParams.set("tag", activeTag);
    } else {
      url.searchParams.delete("tag");
    }
    if (searchTerm && normalize(searchTerm) !== normalize(activeTag)) {
      url.searchParams.set("q", searchTerm);
    } else {
      url.searchParams.delete("q");
    }
    url.hash = "articles";
    window.history.replaceState({}, "", url);
  }

  function setFilter(nextTag) {
    const isSameTag = normalize(activeTag) === normalize(nextTag);
    activeTag = isSameTag ? "" : nextTag;
    searchTerm = activeTag;
    syncSearchInputs();
    updateUrl();
    applyFilter();
  }

  for (const control of getTagControls()) {
    control.addEventListener("click", (event) => {
      event.preventDefault();
      setFilter(control.dataset.tagControl || "");
    });
  }

  for (const input of searchInputs) {
    input.value = searchTerm;
    updateSearchControl(input);
    input.closest(".listing-search")?.querySelector("button")?.addEventListener("click", (event) => {
      if (!String(input.value || "").trim()) {
        return;
      }
      event.preventDefault();
      clearSearch(input);
    });
    input.addEventListener("input", () => {
      searchTerm = input.value;
      if (normalize(searchTerm) !== normalize(activeTag)) {
        activeTag = "";
      }
      syncSearchInputs(input);
      updateSearchControl(input);
      updateUrl();
      applyFilter();
    });
    input.form?.addEventListener("submit", (event) => {
      event.preventDefault();
      document.getElementById("articles")?.scrollIntoView({ block: "start" });
    });
  }

  syncSearchInputs();
  applyFilter();
}

const toc = document.querySelector("[data-toc]");
if (toc) {
  const headings = [...document.querySelectorAll(".article__body h2, .article__body h3")];
  const tocState = {
    headings: [],
    activeId: null,
    ticking: false,
    lockedId: null,
    unlockTimer: null,
  };

  function setActiveTocLink(id) {
    if (tocState.activeId === id) {
      return;
    }
    for (const link of toc.querySelectorAll("a")) {
      const active = link.dataset.targetId === id;
      link.classList.toggle("is-active", active);
      if (active) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    }
    tocState.activeId = id;
  }

  function updateToc({ force = false } = {}) {
    tocState.ticking = false;
    if (tocState.lockedId && !force) {
      return;
    }
    if (!tocState.headings.length) {
      return;
    }

    const header = document.querySelector(".site-header");
    const headerHeight = header ? header.getBoundingClientRect().height : 0;
    const checkLine = headerHeight + 34;
    let activeId = tocState.headings[0].id;

    for (const heading of tocState.headings) {
      if (heading.el.getBoundingClientRect().top <= checkLine) {
        activeId = heading.id;
      } else {
        break;
      }
    }

    setActiveTocLink(activeId);
  }

  function requestTocUpdate() {
    if (tocState.lockedId) {
      return;
    }
    if (tocState.ticking) {
      return;
    }
    window.requestAnimationFrame(updateToc);
    tocState.ticking = true;
  }

  for (const [index, heading] of headings.entries()) {
    if (!heading.id) {
      heading.id = `section-${index + 1}`;
    }
    const item = document.createElement("li");
    item.className = `toc-rail__item toc-rail__item--${heading.tagName.toLowerCase()}`;
    const link = document.createElement("a");
    link.href = `#${heading.id}`;
    link.textContent = heading.textContent;
    link.dataset.targetId = heading.id;
    item.append(link);
    toc.append(item);
  }

  tocState.headings = headings.map((heading) => ({ id: heading.id, el: heading }));
  toc.addEventListener("click", (event) => {
    const link = event.target.closest("a[data-target-id]");
    if (!link) {
      return;
    }
    event.preventDefault();
    const target = document.getElementById(link.dataset.targetId);
    if (!target) {
      return;
    }
    const targetId = link.dataset.targetId;
    tocState.lockedId = targetId;
    if (tocState.unlockTimer) {
      window.clearTimeout(tocState.unlockTimer);
    }
    setActiveTocLink(targetId);
    const header = document.querySelector(".site-header");
    const headerHeight = header ? header.getBoundingClientRect().height : 0;
    const targetTop = target.getBoundingClientRect().top + window.scrollY - headerHeight - 22;
    window.scrollTo({ top: targetTop, behavior: "smooth" });
    window.history.pushState({}, "", `#${encodeURIComponent(targetId)}`);
    setTimeout(() => {
      setActiveTocLink(targetId);
    }, 0);
    tocState.unlockTimer = window.setTimeout(() => {
      tocState.lockedId = null;
      updateToc({ force: true });
    }, 1400);
  });

  window.addEventListener("scroll", requestTocUpdate, { passive: true });
  window.addEventListener("resize", requestTocUpdate, { passive: true });
  window.addEventListener("scrollend", () => {
    if (!tocState.lockedId) {
      return;
    }
    const lockedId = tocState.lockedId;
    tocState.lockedId = null;
    if (tocState.unlockTimer) {
      window.clearTimeout(tocState.unlockTimer);
      tocState.unlockTimer = null;
    }
    setActiveTocLink(lockedId);
  }, { passive: true });
  window.addEventListener("load", () => updateToc({ force: true }));
  updateToc();
  setTimeout(() => updateToc({ force: true }), 100);
}
